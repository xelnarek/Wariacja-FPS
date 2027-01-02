import * as THREE from 'three/webgpu';
export type ArmorySurface='iron'|'hide'|'bone'|'parchment';
export type SurfaceMaps={map:THREE.DataTexture;normal:THREE.DataTexture;rough:THREE.DataTexture};
export type ArmorySurfaceMaps=Record<ArmorySurface,SurfaceMaps>;
function hash(x:number,y:number,seed:number){
 let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1274126177);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x:number,y:number,period:number,seed:number){
 const ix=Math.floor(x),iy=Math.floor(y),f=x-ix,g=y-iy,u=f*f*(3-2*f),v=g*g*(3-2*g);
 const w=(n:number)=>((n%period)+period)%period;
 const a=hash(w(ix),w(iy),seed),b=hash(w(ix+1),w(iy),seed),c=hash(w(ix),w(iy+1),seed),d=hash(w(ix+1),w(iy+1),seed);
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
const BASE:Record<ArmorySurface,readonly [number,number,number,number]>={
 iron:[145,153,161,.50],hide:[111,91,76,.88],bone:[196,183,158,.76],parchment:[211,192,158,.9],
};
export function makeSurfaceTile(kind:ArmorySurface,size=512){
 const color=new Uint8Array(size*size*4),height=new Float32Array(size*size),rough=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);
 const [r,g,b,rr]=BASE[kind],seed=Object.keys(BASE).indexOf(kind)+17;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=y*size+x,k=i*4;
  const macro=noise(u*8,v*8,8,seed),micro=noise(u*128,v*128,128,seed+7),grain=hash(x,y,seed+9);
  const fibre=noise(u*32,v*32,32,seed+11),lines=Math.sin((v*96+fibre*.9)*Math.PI*2);
  const d=kind==='iron'?macro*.25+micro*.05+lines*.025:
    kind==='hide'?macro*.34+(micro>.72?-.09:.045)+micro*.075:
    kind==='bone'?macro*.27+Math.abs(lines)*.07+fibre*.19:
    macro*.23+micro*.075+lines*.045;
  // Explicit hand-worn surface features: sparse scoring in metal, old cuts
  // in leather, hairline mineral fissures in ivory and torn paper fibres.
  // Continuous periodic noise/sine preserve the tile seam.
  const wear=noise(u*16,v*16,16,seed+21);
  const groove=Math.pow(Math.max(0,Math.sin((u*31-v*7+fibre*.7)*Math.PI*2)),18)*(.35+.65*wear);
  const pores=kind==='hide'?Math.max(0,(micro-.67)*2.5):0;
  const fissure=kind==='bone'?Math.pow(Math.max(0,Math.sin((u*6+v*15+fibre*1.1)*Math.PI*2)),28)*wear:0;
  const corrosion=kind==='iron'?Math.max(0,macro-.56)*wear:0;
  const cut=kind==='iron'?groove*.065:kind==='hide'?groove*.04+pores*.055:kind==='bone'?fissure*.085:groove*.021;
  const light=.67+d+grain*.035-cut;
  color[k]=Math.round(r*light+corrosion*28);color[k+1]=Math.round(g*light-corrosion*14);color[k+2]=Math.round(b*light-corrosion*23);color[k+3]=255;
  height[i]=(kind==='hide'?(micro*.65+grain*.12+macro*.08-pores*.12):kind==='iron'?lines*.04+macro*.12+micro*.16-corrosion*.10:micro*.20+lines*.08+fibre*.18)-cut*.60;
  const roughness=Math.round(Math.max(.12,Math.min(.98,rr+(macro-.5)*.24+(micro-.5)*.10+corrosion*.22+cut*.20))*255);
  rough[k]=rough[k+1]=rough[k+2]=roughness;rough[k+3]=255;
 }
 const at=(x:number,y:number)=>height[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(at(x+1,y)-at(x-1,y))*.72,dy=(at(x,y+1)-at(x,y-1))*.72,z=1/Math.hypot(dx,dy,1),k=4*(y*size+x);
  normal[k]=Math.round(127.5*(1-dx*z));normal[k+1]=Math.round(127.5*(1-dy*z));normal[k+2]=Math.round(127.5*(1+z));normal[k+3]=255;
 }
 return {color,rough,normal};
}
export function createArmorySurfaces(size=512):ArmorySurfaceMaps{
 const make=(bytes:Uint8Array,srgb=false)=>{
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
 };
 return Object.fromEntries((Object.keys(BASE) as ArmorySurface[]).map(id=>{
  const data=makeSurfaceTile(id,size);return [id,{map:make(data.color,true),normal:make(data.normal),rough:make(data.rough)}];
 })) as ArmorySurfaceMaps;
}
export function disposeArmorySurfaces(m:ArmorySurfaceMaps){for(const s of Object.values(m)){s.map.dispose();s.normal.dispose();s.rough.dispose();}}
