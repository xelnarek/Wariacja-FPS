import * as THREE from 'three/webgpu';
import type {TrailStyle} from './spectralTrail';

export type TrailAccent='ring'|'ember'|'feather'|'shard'|'blade';
/** Accent shape is baked once and shares the existing bounded instanced history
 * path. No extrapolation, extra projectile entities or update allocations. */
export function trailAccentFor(shape:TrailStyle['shape']):TrailAccent{
 switch(shape){
  case 'rings':case 'helix':return 'ring';
  case 'embers':return 'ember';
  case 'feather':return 'feather';
  case 'blade':return 'blade';
  case 'silver':case 'shards':case 'twin':return 'shard';
 }
}
export function makeTrailAccentGeometry(type:TrailAccent){
 switch(type){
  case 'ring':return new THREE.TorusGeometry(.45,.065,8,20);
  case 'ember':{
   const g=new THREE.IcosahedronGeometry(.42,1);
   const p=g.getAttribute('position');
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=.86+.14*Math.sin(x*11+y*7);
    p.setXYZ(i,x*w,y*w,z*.54);
   }
   g.computeVertexNormals();return g;
  }
  case 'feather':{
   const s=new THREE.Shape();s.moveTo(0,-.49);s.quadraticCurveTo(.26,-.12,.22,.11);s.quadraticCurveTo(.11,.38,0,.49);
   s.quadraticCurveTo(-.09,.38,-.16,.11);s.quadraticCurveTo(-.24,-.12,0,-.49);
   const g=new THREE.ExtrudeGeometry(s,{depth:.038,curveSegments:6,bevelEnabled:true,bevelSegments:1,bevelSize:.018,bevelThickness:.018});
   return g;
  }
  case 'shard':{
   const g=new THREE.IcosahedronGeometry(.44,0);
   g.scale(.55,1,.75);return g;
  }
  case 'blade':{
   const s=new THREE.Shape();s.moveTo(-.48,-.01);s.quadraticCurveTo(0,.35,.48,-.01);
   s.quadraticCurveTo(0,.12,-.48,-.01);
   return new THREE.ExtrudeGeometry(s,{depth:.025,steps:1,curveSegments:7,bevelEnabled:true,bevelSegments:1,bevelThickness:.015,bevelSize:.015});
  }
 }
}
