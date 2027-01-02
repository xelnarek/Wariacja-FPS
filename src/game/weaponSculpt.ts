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
 path.moveTo(0,-.076);path.bezierCurveTo(-.092,-.088,-.156,-.113,-.194,-.095);
 path.lineTo(-.185,-.081);path.lineTo(-.224,-.083);
 path.quadraticCurveTo(-.241,-.069,-.247,-.04);
 path.bezierCurveTo(-.265,.002,-.248,.064,-.227,.092);
 path.lineTo(-.213,.087);path.lineTo(-.216,.11);
 path.quadraticCurveTo(-.181,.149,-.143,.164);
 path.bezierCurveTo(-.10,.089,-.045,.086,0,.115);path.lineTo(.013,.052);
 path.lineTo(.013,-.064);path.closePath();
 const eye=new THREE.Path();eye.moveTo(-.143,.045);
 eye.quadraticCurveTo(-.172,.017,-.142,-.021);
 eye.quadraticCurveTo(-.107,.018,-.143,.045);eye.closePath();path.holes.push(eye);
 const geo=new THREE.ExtrudeGeometry(path,{steps:3,depth:.016,curveSegments:30,bevelEnabled:true,bevelSegments:5,bevelSize:.005,bevelThickness:.005});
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
/** Sculpted closed cross-section with varying ridge count. The profile is
 * authored in the existing +Z flight coordinates; radius is presentation only. */
function spectralLoft(profilePoints:readonly [number,number][],sides:number,ridges:number,depth:number,twist=0){
 const g=new THREE.LatheGeometry(profilePoints.map(([r,y])=>new THREE.Vector2(r,y)),sides);
 const p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
  const relief=1+depth*(.72*Math.cos(a*ridges+twist*y)+.28*Math.cos(a*ridges*2+twist*y*.6));
  p.setXYZ(i,x*relief,y,z*relief);
 }
 g.computeVertexNormals();g.rotateX(Math.PI/2);return g;
}
function shapedFin(length:number,width:number,offset:number,turn:number){
 const s=new THREE.Shape();s.moveTo(0,-length*.5);s.quadraticCurveTo(width,-length*.45,width,length*.1);
 s.quadraticCurveTo(width*.8,length*.34,0,length*.5);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:.009,curveSegments:9,bevelEnabled:true,bevelSegments:2,bevelThickness:.004,bevelSize:.004});
 g.rotateX(Math.PI/2);g.translate(offset,0,-.30);g.rotateZ(turn);return g;
}
function makeSpellCoreGeometry(mark:WeaponFeedback['mark']):THREE.BufferGeometry {
 // Player-only cores, independent of collision radius and hostile silhouettes.
 switch(mark){
 case 'needle':{
  return spectralLoft([[0,-.34],[.017,-.33],[.026,-.30],[.036,-.265],[.046,-.22],[.056,-.16],
    [.060,-.12],[.054,-.02],[.052,.05],[.046,.13],[.040,.19],[.03,.25],[.020,.29],[.010,.33],[0,.36]],40,8,.12,4);
 }
 case 'scatter':{
  return spectralLoft([[0,-.64],[.03,-.60],[.048,-.55],[.067,-.47],[.081,-.38],[.093,-.25],[.103,-.18],
    [.091,-.08],[.079,.02],[.06,.12],[.052,.23],[.034,.36],[.024,.48],[.011,.58],[0,.65]],36,6,.22,6);
 }
 case 'fletch':{
  const shaft=spectralLoft([[0,-.47],[.024,-.455],[.037,-.43],[.035,-.33],[.025,-.28],
    [.032,-.10],[.035,.13],[.032,.39],[.023,.47],[0,.49]],22,5,.06,3);
  const tip=spectralLoft([[.032,0],[.056,.016],[.104,.038],[.115,.06],[.093,.14],[.056,.25],[.012,.34],[0,.36]],24,4,.17);
  tip.translate(0,0,.32);
  return combine([shaft,tip,...Array.from({length:3},(_,i)=>shapedFin(.23,.067,.032,i*Math.PI*2/3))]);
 }
 case 'flame':{
  const g=new THREE.IcosahedronGeometry(.23,8),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=Math.atan2(x,z);
   const r=1+.13*Math.sin(h*5+y*17)+.055*Math.cos(x*39)*Math.sin(z*29);
   p.setXYZ(i,x*r*.95,y*r,z*r*1.04);
  }g.computeVertexNormals();return g;
 }
 case 'eye':{
  const eye=new THREE.SphereGeometry(.167,36,24);eye.scale(1,.74,1);
  const ring=new THREE.TorusGeometry(.221,.022,10,52);
  // Four asymmetrical talon-like seals frame, but never hide, the ocular core.
  const spurs:THREE.BufferGeometry[]=[];
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const g=new THREE.ConeGeometry(.023,.078,9,3);
   g.rotateZ(Math.PI/2+a);g.translate(.228*Math.cos(a),.228*Math.sin(a),0);spurs.push(g);}
  return combine([eye,ring,...spurs]);
 }
 case 'crescent':{
  // Closed wedge cross-section: real cutting edges and a thicker inner spine.
  const shape=new THREE.Shape();
  const polar=(r:number,a:number)=>[r*Math.cos(a),r*Math.sin(a)] as const;
  const start=-Math.PI*.40,end=Math.PI*.40;
  for(let i=0;i<=42;i++){const t=i/42,a=start+(end-start)*t,r=.48+.019*Math.sin(Math.PI*t)*Math.sin(a*7);
   const [x,y]=polar(r,a);if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
  for(let i=42;i>=0;i--){const t=i/42,a=start+(end-start)*t,r=.48-.105*Math.sin(Math.PI*t)**.65;
   shape.lineTo(...polar(r,a));}
  shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:.025,steps:2,bevelEnabled:true,bevelThickness:.014,bevelSize:.009,bevelSegments:3});
  g.rotateX(Math.PI/2);g.rotateY(-Math.PI*.41);return g;
 }
 case 'twin':{
  return spectralLoft([[0,-.35],[.021,-.33],[.039,-.30],[.060,-.25],[.065,-.20],[.071,-.12],
    [.067,-.03],[.058,.06],[.050,.12],[.042,.19],[.032,.24],[.021,.30],[.013,.35],[0,.39]],40,6,.24,-5);
 }
 case 'pulse':{
  const ringA=new THREE.TorusGeometry(.43,.035,12,72),ringB=new THREE.TorusGeometry(.30,.021,10,56);
  ringB.translate(0,0,-.08);
  const p=ringA.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x);
   const ripple=1+.025*Math.cos(a*12);p.setXYZ(i,x*ripple,y*ripple,z+.012*Math.sin(a*12));}
  ringA.computeVertexNormals();
  const seal=new THREE.TorusGeometry(.365,.009,6,40);seal.translate(0,0,-.035);
  return combine([ringA,ringB,seal]);
 }
 }
}

/** Baked face radiance gradients supply real shape detail even on the fast
 * unlit particle path. The dynamic weapon/chroma colour remains independent. */
export function makeSpellCore(mark:WeaponFeedback['mark']):THREE.BufferGeometry {
 const g=makeSpellCoreGeometry(mark);const p=g.getAttribute('position'),n=g.getAttribute('normal'),color=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const a=Math.atan2(x,y),h=.5+.5*Math.sin(z*18+y*5);
  let relief=.47+.34*Math.max(0,n.getY(i))+.19*h;
  if(mark==='flame')relief*=.50+.50*Math.abs(Math.sin(a*6+y*23));
  if(mark==='eye'&&Math.abs(x)<.042&&Math.abs(y)<.13&&Math.abs(z)>.055)relief*=.32;
  if(mark==='crescent')relief*=.68+.32*Math.abs(n.getZ(i));
  if(mark==='twin')relief*=.69+.31*Math.cos(a*3+z*9)**2;
  const fiery=mark==='flame'||mark==='scatter';
  color[i*3]=relief;
  color[i*3+1]=relief*(fiery?.57+.43*h:.86+.14*h);
  color[i*3+2]=relief*(fiery?.30+.62*h:.94);
 }
 g.setAttribute('color',new THREE.BufferAttribute(color,3));g.computeBoundingSphere();return g;
}
