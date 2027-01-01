import {castRelief} from './relicCraft';
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type {WeaponFeedback} from './weaponFeedback';

// Render-only stylized fantasy sculpture in the local view-model coordinate system.
// Use a closed cross-section for cast pieces, so the rim and inner wall have
// real thickness and react to lighting rather than relying on double-sided cards.
function profile(points: readonly [number,number][],segments=48) {
 return new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),segments);
}
function combine(parts:THREE.BufferGeometry[]) {
 const flat=parts.map(g=>g.index?g.toNonIndexed():g);
 const out=mergeGeometries(flat)!;
 for(const g of flat) if(!parts.includes(g))g.dispose();
 for(const g of parts)g.dispose();
 out.computeBoundingSphere();return out;
}
export function makeReliquaryShell(){
 return castRelief([[.012,.094],[.032,.092],[.047,.082],[.054,.067],[.052,.049],[.058,.026],[.067,.006],[.076,-.023],[.091,-.047],[.109,-.067],[.125,-.083],[.137,-.098],[.138,-.106],[.13,-.111],[.118,-.109],[.115,-.102],[.106,-.087],[.09,-.067],[.073,-.044],[.061,-.018],[.049,.012],[.044,.045],[.035,.066],[.012,.078],[.012,.094]].reverse() as [number,number][],96,4,12,.025);
}
export function makeCenserCage(){
 const parts:THREE.BufferGeometry[]=[];
 // Eight elongated lancet windows and a second ring of smaller pierced arches.
 for(let k=0;k<8;k++){
  const a=k*Math.PI/4,b=a+Math.PI/4;
  const p=(angle:number,r:number,y:number)=>new THREE.Vector3(Math.cos(angle)*r,y,Math.sin(angle)*r);
  const window=new THREE.CatmullRomCurve3([
   p(a,.065,-.073),p(a,.095,-.041),p(a,.104,.005),p(a+.05,.097,.045),p((a+b)/2,.057,.091),
   p(b-.05,.097,.045),p(b,.104,.005),p(b,.095,-.041),p(b,.065,-.073)
  ]);
  parts.push(new THREE.TubeGeometry(window,42,.007,14,false));
 }
 for(const [r,y,t] of [[.065,-.073,.007],[.104,-.01,.006],[.057,.091,.006]]){
  const ring=new THREE.TorusGeometry(r,t,12,80);ring.rotateX(Math.PI/2);ring.translate(0,y,0);parts.push(ring);
 }
 return combine(parts);
}
export function makeForgedBlade(){
 const path=new THREE.Shape();
 path.moveTo(0,-.076);path.bezierCurveTo(-.12,-.1,-.20,-.125,-.247,-.04);
 path.bezierCurveTo(-.28,.018,-.22,.136,-.143,.164);
 path.bezierCurveTo(-.10,.089,-.045,.086,0,.115);path.lineTo(.013,.052);
 path.lineTo(.013,-.064);path.closePath();
 const geo=new THREE.ExtrudeGeometry(path,{steps:3,depth:.016,curveSegments:36,bevelEnabled:true,bevelSegments:7,bevelSize:.008,bevelThickness:.006});
 geo.translate(0,0,-.008);return geo;
}
export function makePageLayers(){
 const parts:THREE.BufferGeometry[]=[];
 for(let n=0;n<16;n++){
  const geo=new THREE.PlaneGeometry(.104,.156,16,12),p=geo.getAttribute('position');
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getY(i);
   p.setXYZ(i,x,n*.00096+.004*Math.sin((x/.104+.5)*Math.PI)+.0013*Math.sin(z*45+n*.23),-z);
  }geo.computeVertexNormals();parts.push(geo);
 }
 return combine(parts);
}
function makeSpellCoreGeometry(mark:WeaponFeedback['mark']):THREE.BufferGeometry {
 // Player-only cores, independent of collision radius and hostile silhouettes.
 switch(mark){
 case 'needle':{const g=profile([[0,-.34],[.022,-.32],[.035,-.27],[.052,-.19],[.06,-.13],[.052,.04],[.045,.15],[.026,.27],[0,.36]],24);g.rotateX(Math.PI/2);return g;}
 case 'scatter':{const g=profile([[0,-.65],[.039,-.58],[.075,-.48],[.087,-.32],[.105,-.18],[.091,-.04],[.055,.23],[.025,.48],[0,.66]],28);g.rotateX(Math.PI/2);return g;}
 case 'fletch':{const shaft=new THREE.CylinderGeometry(.035,.035,.94,20);shaft.rotateX(Math.PI/2);const tip=new THREE.ConeGeometry(.115,.36,16);tip.rotateX(Math.PI/2);tip.translate(0,0,.5);const fins:THREE.BufferGeometry[]=[];for(let i=0;i<3;i++){const f=new THREE.BoxGeometry(.012,.14,.23);f.translate(0,.067,-.38);f.rotateZ(i*Math.PI*2/3);fins.push(f);}return combine([shaft,tip,...fins]);}
 case 'flame':{const g=new THREE.IcosahedronGeometry(.23,5);const p=g.getAttribute('position');for(let i=0;i<p.count;i++){const n=1+.09*Math.sin(p.getX(i)*38)*Math.cos(p.getY(i)*37);p.setXYZ(i,p.getX(i)*n,p.getY(i)*n,p.getZ(i)*n);}g.computeVertexNormals();return g;}
 case 'eye':{const eye=new THREE.SphereGeometry(.18,32,20);eye.scale(1,.7,1);const ring=new THREE.TorusGeometry(.23,.026,10,40);return combine([eye,ring]);}
 case 'crescent':{const g=new THREE.TorusGeometry(.48,.044,12,56,Math.PI*.82);g.rotateX(Math.PI/2);g.rotateY(-Math.PI*.41);return g;}
 case 'twin':{const g=profile([[0,-.35],[.032,-.32],[.06,-.28],[.067,-.2],[.07,-.12],[.052,.08],[.037,.18],[.02,.29],[0,.39]],28);g.rotateX(Math.PI/2);return g;}
 case 'pulse':{const a=new THREE.TorusGeometry(.43,.035,12,56);const b=new THREE.TorusGeometry(.30,.021,10,44);b.translate(0,0,-.08);return combine([a,b]);}
 }
}

/** Baked face radiance gradients supply real shape detail even on the fast
 * unlit particle path. The dynamic weapon/chroma colour remains independent. */
export function makeSpellCore(mark:WeaponFeedback['mark']):THREE.BufferGeometry {
 const g=makeSpellCoreGeometry(mark);const p=g.getAttribute('position'),n=g.getAttribute('normal'),color=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const h=.5+.5*Math.sin(p.getZ(i)*18+p.getY(i)*5);
  const relief=.52+.30*Math.max(0,n.getY(i))+.18*h;
  const fiery=mark==='flame'||mark==='scatter';
  color[i*3]=relief;
  color[i*3+1]=relief*(fiery?.60+.40*h:.88+.12*h);
  color[i*3+2]=relief*(fiery?.29+.66*h:.94);
 }
 g.setAttribute('color',new THREE.BufferAttribute(color,3));g.computeBoundingSphere();return g;
}
