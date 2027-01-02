import * as THREE from 'three/webgpu';
import type {FocusMode} from './types';
type ImpactStyle={kind:'star'|'shard'|'ring'|'arc';life:number;scale:number;count:number;tint:number};
export const IMPACT_STYLE:Readonly<Record<FocusMode,ImpactStyle>>={
 daggers:{kind:'star',life:.19,scale:.48,count:1,tint:0xe9dbc4},
 lance:{kind:'shard',life:.24,scale:.61,count:3,tint:0xff9b54},
 scythe:{kind:'arc',life:.24,scale:.65,count:1,tint:0xe4c68a},
 emberstar:{kind:'star',life:.38,scale:1.04,count:2,tint:0xff7735},
 stormorb:{kind:'ring',life:.42,scale:1.05,count:2,tint:0x9fe5dd},
 halberd:{kind:'arc',life:.31,scale:1.23,count:2,tint:0xec8490},
 mercurypistol:{kind:'shard',life:.22,scale:.54,count:2,tint:0xb5e0ff},
 plaguebell:{kind:'ring',life:.45,scale:1.46,count:3,tint:0x86dca8},
};
const MAX=32;
interface Impact {mode:FocusMode;position:THREE.Vector3;direction:THREE.Vector3;time:number;color:number;critical:boolean}
function batch(g:THREE.BufferGeometry){
 const b=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({transparent:true,opacity:.74,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}),MAX*3);
 b.setColorAt(0,new THREE.Color());b.instanceColor!.setUsage(THREE.DynamicDrawUsage);b.instanceMatrix.setUsage(THREE.DynamicDrawUsage);b.frustumCulled=false;b.count=0;b.visible=false;return b;
}
function makeStar(points=6){
 const path=new THREE.Shape();
 for(let i=0;i<points*2;i++){const a=i*Math.PI/points,r=i%2?.13:.5,x=Math.cos(a)*r,y=Math.sin(a)*r;if(!i)path.moveTo(x,y);else path.lineTo(x,y);}
 path.closePath();return new THREE.ExtrudeGeometry(path,{depth:.045,curveSegments:1,steps:1,
  bevelEnabled:true,bevelSegments:2,bevelSize:.018,bevelThickness:.014});
}
export class WeaponImpactVisuals {
 private readonly items:Impact[]=Array.from({length:MAX},()=>({mode:'daggers',position:new THREE.Vector3(),direction:new THREE.Vector3(),time:-100,color:0xffffff,critical:false}));
 private cursor=0;
 private readonly shapes={star:batch(makeStar()),shard:batch(makeStar(4)),ring:batch(new THREE.TorusGeometry(.48,.025,10,52)),arc:batch(new THREE.TorusGeometry(.44,.033,9,44,Math.PI*1.35))};
 private readonly matrix=new THREE.Matrix4();private readonly scale=new THREE.Vector3();private readonly axis=new THREE.Vector3();private readonly pos=new THREE.Vector3();
 private readonly q=new THREE.Quaternion();private readonly combined=new THREE.Quaternion();private readonly roll=new THREE.Quaternion();private readonly z=new THREE.Vector3(0,0,1);private readonly col=new THREE.Color();private readonly tint=new THREE.Color();
 constructor(scene:THREE.Scene){scene.add(...Object.values(this.shapes));}
 emit(mode:FocusMode,pos:THREE.Vector3,direction:THREE.Vector3,color:number,time:number,critical=false){
  const item=this.items[this.cursor++%MAX];item.mode=mode;item.position.copy(pos);item.direction.copy(direction).normalize();item.time=time;item.color=color;item.critical=critical;
 }
 clear(){this.cursor=0;for(const e of this.items)e.time=-100;for(const b of Object.values(this.shapes)){b.count=0;b.visible=false;}}
 update(time:number,camera:THREE.Camera,reduced:boolean){
  for(const b of Object.values(this.shapes))b.count=0;
  for(const e of this.items){
   const style=IMPACT_STYLE[e.mode],age=time-e.time;if(age<0||age>=style.life)continue;
   const t=age/style.life,b=this.shapes[style.kind];
   this.axis.copy(e.direction);
   if(this.axis.lengthSq()<.001)this.axis.subVectors(camera.position,e.position).normalize();
   this.q.setFromUnitVectors(this.z,this.axis);
   const count=reduced?1:style.count;
   for(let j=0;j<count;j++){
    const u=Math.max(0,t-j*.11),fade=(1-u)**1.85*(reduced?.60:1);
    const radius=style.scale*(.34+u*1.55)*(e.critical?1.18:1)*(1+j*.17);
    this.pos.copy(e.position).addScaledVector(this.axis,-.045-j*.067);
    this.roll.setFromAxisAngle(this.z,j*1.3+(reduced?0:u*.7));
    this.matrix.compose(this.pos,this.combined.copy(this.q).multiply(this.roll),this.scale.set(radius,radius,Math.max(.15,radius*.35)));
    if(b.count>=b.instanceMatrix.count)break;
    b.setMatrixAt(b.count,this.matrix);b.setColorAt(b.count++,this.col.setHex(e.color).lerp(this.tint.setHex(style.tint),.38).multiplyScalar(fade));
   }
  }
  for(const b of Object.values(this.shapes)){b.visible=b.count>0;if(b.visible){b.instanceMatrix.needsUpdate=true;b.instanceColor!.needsUpdate=true;}}
 }
}
