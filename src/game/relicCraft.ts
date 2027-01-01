import * as THREE from 'three/webgpu';
/** Original fantasy-art surfaces, indexed, continuous UVs and relief modelled
 * in the actual silhouette. Nothing here participates in weapon simulation. */
type Slice=readonly [number,number,number,number]; // z, X radius, Y radius, Y offset
export function sculptStock(slices:readonly Slice[],sides=56,steps=42,carving=.035){
 const xyz:number[]=[],uv:number[]=[],idx:number[]=[];
 for(let j=0;j<=steps;j++){
  const t=j/steps,q=t*(slices.length-1),k=Math.min(slices.length-2,Math.floor(q));
  const f=q-k,h=f*f*(3-2*f),a=slices[k],b=slices[k+1];
  const z=THREE.MathUtils.lerp(a[0],b[0],f);
  const rx=THREE.MathUtils.lerp(a[1],b[1],h),ry=THREE.MathUtils.lerp(a[2],b[2],h),cy=THREE.MathUtils.lerp(a[3],b[3],h);
  for(let i=0;i<=sides;i++){
   const u=i/sides,angle=u*Math.PI*2;
   // Raised leaf ribs, worn hollows and a very gentle carved cord motif.
   const envelope=Math.sin(Math.PI*t)**.65;
   const radial=1+carving*envelope*(.66*Math.cos(8*angle+5*t)+.34*Math.cos(16*angle-7*t));
   xyz.push(Math.cos(angle)*rx*radial,cy+Math.sin(angle)*ry*radial,z);uv.push(u,t);
  }
 }
 for(let j=0;j<steps;j++)for(let i=0;i<sides;i++){const a=j*(sides+1)+i,b=a+1,c=a+sides+1,d=c+1;idx.push(a,b,c,b,d,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 smoothSeam(g,sides,steps+1);g.computeBoundingSphere();return g;
}
function smoothSeam(g:THREE.BufferGeometry,steps:number,rows:number){
 const n=g.getAttribute('normal'),v=new THREE.Vector3(),w=new THREE.Vector3();
 for(let j=0;j<rows;j++){const a=j*(steps+1),b=a+steps;if(b>=n.count)break;v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
 n.needsUpdate=true;
}
/** Sculptured cast shell. Longitudinal ribs are real relief rather than a texture stripe. */
export function castRelief(points:readonly (readonly [number,number])[],sides=96,detail=4,ribs=12,amp=.04){
 const smooth:THREE.Vector2[]=[];
 for(let j=0;j<points.length-1;j++){
  const [r,y]=points[j],[nr,ny]=points[j+1];
  for(let k=0;k<detail;k++){
   const f=k/detail;
   smooth.push(new THREE.Vector2(THREE.MathUtils.lerp(r,nr,f),THREE.MathUtils.lerp(y,ny,f)));
  }
 }
 smooth.push(new THREE.Vector2(...points[points.length-1]));
 const g=new THREE.LatheGeometry(smooth,sides);
 const p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
  const rr=Math.hypot(x,z);
  const raised=(.70*Math.cos(ribs*a)+.30*Math.cos(ribs*2*a+13*y));
  const f=1+amp*raised*Math.min(1,rr/.028);
  p.setXYZ(i,x*f,y,z*f);
 }
 g.computeVertexNormals();
 // LatheGeometry stores points along its profile for each angular sample.
 const n=g.getAttribute('normal'),v=new THREE.Vector3(),w=new THREE.Vector3(),stride=smooth.length;
 for(let j=0;j<stride;j++){const b=sides*stride+j;v.fromBufferAttribute(n,j).add(w.fromBufferAttribute(n,b)).normalize();n.setXYZ(j,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
 g.computeBoundingSphere();return g;
}
export function carvedShaft(length:number,r0:number,r1:number,groove=.055){
 return sculptStock([[-length/2,.0002,.0002,0],[-length*.48,r0,r0,0],[-length*.35,r0*.99,r0*.99,0],[0,(r0+r1)*.52,(r0+r1)*.52,0],[length*.34,r1*.96,r1*.96,0],[length*.48,r1,r1,0],[length/2,.0002,.0002,0]],48,38,groove).rotateX(-Math.PI/2);
}
