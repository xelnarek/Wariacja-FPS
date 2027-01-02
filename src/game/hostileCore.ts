import * as THREE from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export type HostileCore='eye'|'venom'|'cinder';
export const hostileCoreFor=(color:number):HostileCore=>color===0x4ba870?'venom':color===0xff7a24?'cinder':'eye';

/** Distinct hostile meshes with baked shadow grooves, one draw each. World
 * bounding radius is normalized; the bright hollow warning marker stays separate. */
export function makeHostileCore(kind:HostileCore):THREE.BufferGeometry {
 const parts:THREE.BufferGeometry[]=[];
 const add=(g:THREE.BufferGeometry,shade:number)=>{
  const flat=g.index?g.toNonIndexed():g;
  if(flat!==g)g.dispose();
  const p=flat.attributes.position,n=flat.attributes.normal,colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x);
   const v=shade*(.50+.32*Math.max(0,n.getY(i))+.18*Math.sin(a*7+z*28)**2);
   colors[i*3]=v;colors[i*3+1]=v;colors[i*3+2]=v;
  }
  flat.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(flat);
 };
 if(kind==='eye'){
  const eye=new THREE.SphereGeometry(.19,24,16).scale(1,.83,1);
  add(eye,.87);
  add(new THREE.TorusGeometry(.205,.021,9,38),.53);
  add(new THREE.TorusGeometry(.17,.016,8,32).rotateY(Math.PI/2),.73);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.24,g=new THREE.ConeGeometry(.035,.12,10,2).rotateZ(Math.PI/2+a).translate(.20*Math.cos(a),.20*Math.sin(a),0);add(g,.66);}
 }else if(kind==='venom'){
  const g=new THREE.LatheGeometry([
   new THREE.Vector2(0,-.34),new THREE.Vector2(.03,-.31),new THREE.Vector2(.075,-.22),
   new THREE.Vector2(.09,-.10),new THREE.Vector2(.10,.02),new THREE.Vector2(.072,.14),new THREE.Vector2(.04,.25),new THREE.Vector2(0,.35)
  ],32).rotateX(Math.PI/2);add(g,.91);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3,fin=new THREE.ConeGeometry(.06,.19,10,2).rotateZ(Math.PI/2+a).translate(.065*Math.cos(a),.065*Math.sin(a),-.19);add(fin,.58);}
 }else{
  const g=new THREE.IcosahedronGeometry(.22,7),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.13*Math.cos(x*31+z*23)*Math.sin(y*34);p.setXYZ(i,x*r,y*r,z*r*1.1);}
  g.computeVertexNormals();add(g,.97);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,crag=new THREE.ConeGeometry(.04,.1,8,2).rotateZ(a+Math.PI/2).translate(.19*Math.cos(a),.19*Math.sin(a),-.04);add(crag,.44);}
 }
 const result=mergeGeometries(parts)!;for(const p of parts)p.dispose();
 result.computeBoundingSphere();result.scale(.26/result.boundingSphere!.radius,.26/result.boundingSphere!.radius,.26/result.boundingSphere!.radius);result.computeBoundingSphere();
 return result;
}
