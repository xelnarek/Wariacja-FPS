import * as THREE from 'three/webgpu';
import type { GroundBiomeStyle } from './worldRules';

// A flat walkable surface with a world-space macro palette. Detail normals,
// roughness and stone seams belong to materials, never to locomotion height.
const colors:Record<GroundBiomeStyle,[number,number,number]>={
 cathedral:[1.0,.95,.98],crypt:[1.0,.98,.89],port:[.94,.97,.88],hub:[1,.94,.85],corridors:[.93,.98,.94],city:[.88,.94,1],
};
export function makeArenaSurface(radius:number,style:GroundBiomeStyle):THREE.BufferGeometry {
 const rings=40,segs=160;const pos:number[]=[],uv:number[]=[],col:number[]=[],idx:number[]=[];
 const palette=colors[style];
 const vertex=(x:number,z:number)=>{
  const r=Math.hypot(x,z), a=Math.atan2(z,x);
  const patch=.88+.09*Math.sin(x*.17+z*.13)+.055*Math.cos(z*.27-x*.19)+.035*Math.sin(a*8+r*.33);
  pos.push(x,0,z);uv.push(x/18+.5,z/18+.5);col.push(...palette.map(c=>Math.max(.63,Math.min(1,c*patch))));
 };
 vertex(0,0);
 for(let ring=1;ring<=rings;ring++)for(let s=0;s<segs;s++){const a=s/segs*Math.PI*2;vertex(Math.cos(a)*radius*ring/rings,Math.sin(a)*radius*ring/rings);}
 const at=(ring:number,s:number)=>1+(ring-1)*segs+(s%segs);
 for(let s=0;s<segs;s++)idx.push(0,at(1,s+1),at(1,s));
 for(let r=1;r<rings;r++)for(let s=0;s<segs;s++){
  const a=at(r,s),b=at(r,s+1),c=at(r+1,s),d=at(r+1,s+1);
  // XZ plane: clockwise as viewed from +Y generates upward-facing normals.
  idx.push(a,b,c,b,d,c);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}

// Original gothic inlaid masonry: recessed visual brass/stone strips, all in
// one mesh with no physical collider; no emissive or z-fighting decals.
export function makeFloorInlays(radius:number,style:GroundBiomeStyle):THREE.BufferGeometry {
 const pos:number[]=[],cols:number[]=[],idx:number[]=[];const y=.006;
 const gold=new THREE.Color(style==='port'?0x655b3e:style==='city'?0x45675d:0x826b4b),dark=new THREE.Color(0x28252c),ivory=new THREE.Color(style==='crypt'?0x9d8e6e:0x6a6360);
 const quad=(p:number[][],color:THREE.Color)=>{const i=pos.length/3;for(const [x,z] of p){pos.push(x,y,z);cols.push(color.r,color.g,color.b);}idx.push(i,i+1,i+2,i,i+2,i+3);};
 const polar=(r:number,a:number)=>[r*Math.cos(a),r*Math.sin(a)];
 const band=(r:number,width:number,segments:number, color:THREE.Color,gap=.008)=>{
  for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments+gap,b=2*Math.PI*(i+1)/segments-gap;quad([polar(r-width/2,a),polar(r-width/2,b),polar(r+width/2,b),polar(r+width/2,a)],color);}
 };
 for (const [r,w] of [[4.8,.10],[5.06,.07],[11,.14],[11.28,.045],[radius*.62,.18],[radius*.82,.14]])band(r,w,144,r>radius*.5?dark:gold);
 for(let i=0;i<12;i++){
  const a=i/12*Math.PI*2,delta=.004;
  for(const [inner,outer] of [[5.12,6.65],[7.2,8.35],[9,10.82]]) {
    quad([polar(inner,a-delta),polar(inner,a+delta),polar(outer,a+delta*.65),polar(outer,a-delta*.65)],gold);
  }
  quad([polar(6.6,a),polar(6.93,a+.016),polar(7.25,a),polar(6.93,a-.016)],ivory);
  const r=radius*.62;quad([polar(r-.72,a),polar(r,a+.018),polar(r+.72,a),polar(r,a-.018)],gold);
 }
 // Hand-cut radial mosaic: alternating small stone facets, concentric medallion
 // and eight arrow-like wedges, all within the original floor footprint.
 band(3.28,.075,128,gold);band(3.10,.08,128,ivory);
 band(1.58,.045,96,dark);band(1.71,.075,96,gold);
 for(let i=0;i<24;i++){
   const a=i/24*Math.PI*2,b=(i+1)/24*Math.PI*2,m=(a+b)/2;
   quad([polar(1.78,a),polar(2.82,m),polar(3.06,m),polar(1.78,b)],i%2?dark:ivory);
   quad([polar(3.30,m-.015),polar(3.70,m),polar(3.85,m+.012),polar(3.70,m+.025)],gold);
 }
 for(let i=0;i<48;i++){
   const a=i/48*Math.PI*2,b=(i+1)/48*Math.PI*2;
   const r=radius*.82;
   quad([polar(r+.17,a+.006),polar(r+.17,b-.006),polar(r+.36,b-.006),polar(r+.36,a+.006)],i%3?dark:ivory);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();return g;
}

// Bake soft contact shading into existing stone vertices once per layout.
// No screen-space pass or extra draw calls on mobile. Never touch collision data.
export function shadeArchitecture(geometry: THREE.BufferGeometry, obstacles: readonly import('./arenaBuilder').ArenaCollider[]) {
  const pos = geometry.getAttribute('position');
  const colors = geometry.getAttribute('color');
  for (const obstacle of obstacles) {
    if (obstacle.baseY > .3 || obstacle.height < 1) continue;
    const c = Math.cos(obstacle.rotY ?? 0), s = Math.sin(obstacle.rotY ?? 0);
    const falloff = Math.min(3.4, 1.6 + obstacle.height * .25);
    const reachX = (obstacle.halfW ?? obstacle.r) + falloff;
    const reachZ = (obstacle.halfD ?? obstacle.r) + falloff;
    for (let i=0; i<pos.count; i++) {
      const dx = pos.getX(i) - obstacle.x, dz = pos.getZ(i) - obstacle.z;
      const x = Math.abs(c * dx - s * dz), z = Math.abs(s * dx + c * dz);
      if (x >= reachX || z >= reachZ) continue;
      const gap = obstacle.kind === 'box'
        ? Math.hypot(Math.max(0, x - (obstacle.halfW ?? obstacle.r)), Math.max(0, z - (obstacle.halfD ?? obstacle.r)))
        : Math.max(0, Math.hypot(x,z) - obstacle.r);
      const shade = 1 - .42 * Math.max(0, 1 - gap / falloff) ** 2;
      colors.setXYZ(i, colors.getX(i)*shade, colors.getY(i)*shade, colors.getZ(i)*shade);
    }
  }
  colors.needsUpdate = true;
}
