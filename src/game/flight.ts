import {TRAIL_STYLE,TrailHistory,trailSegmentStyle,cappedTrailDiameter} from './spectralTrail';
import {makeTrailAccentGeometry,trailAccentFor} from './flightDetail';
import { WEAPON_FEEDBACK, type WeaponFeedback } from './weaponFeedback';
import * as THREE from 'three/webgpu';
import type { FocusMode } from './types';

interface Flight {
  group: THREE.Group;
  halo: THREE.Sprite;
  core: THREE.Mesh;
  trailAnchor: THREE.Vector3;
  fromPlayer: boolean;
  life: number;
  radius: number;
  color: number;
  weaponKind?: FocusMode;
}

const cameraUp=new THREE.Vector3(0,1,0),axisX=new THREE.Vector3(1,0,0),styleColor=new THREE.Color();
function makeTrailBatch(geometry:THREE.BufferGeometry,capacity:number,opacity:number){
  const batch=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}),capacity);
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.setColorAt(0,new THREE.Color());batch.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  batch.frustumCulled=false;batch.count=0;batch.visible=false;return batch;
}

// The same two maps are shared by all pooled shots. The hollow enemy diamond
// stays distinct from a player's split ring even without colour perception.
function marker(hostile: boolean, style:WeaponFeedback['mark']='needle') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(64,64,2,64,64,64);
  glow.addColorStop(0, 'white');
  glow.addColorStop(0.45, 'rgba(255,255,255,.32)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,128,128);
  ctx.translate(64,64);
  ctx.beginPath();
  if(hostile){
    for(let i=0;i<4;i++){ctx.moveTo(-21,-32);ctx.lineTo(0,-54);ctx.lineTo(21,-32);ctx.rotate(Math.PI/2);}
  }else if(style==='needle'){ctx.moveTo(-25,0);ctx.lineTo(0,-40);ctx.lineTo(25,0);ctx.lineTo(0,40);ctx.closePath();}
  else if(style==='scatter'){for(let i=0;i<3;i++){ctx.moveTo(-39,0);ctx.lineTo(-25,0);ctx.rotate(2*Math.PI/3);}}
  else if(style==='fletch'){ctx.moveTo(-20,25);ctx.lineTo(0,-42);ctx.lineTo(20,25);ctx.moveTo(-20,5);ctx.lineTo(20,5);}
  else if(style==='flame'){ctx.moveTo(0,-43);ctx.bezierCurveTo(40,0,26,38,0,40);ctx.bezierCurveTo(-28,35,-34,3,0,-43);}
  else if(style==='eye'){ctx.moveTo(-44,0);ctx.quadraticCurveTo(0,-44,44,0);ctx.quadraticCurveTo(0,44,-44,0);ctx.moveTo(0,-18);ctx.lineTo(0,18);}
  else if(style==='crescent'){ctx.arc(4,0,38,-Math.PI*.78,Math.PI*.78);ctx.moveTo(10,-22);ctx.quadraticCurveTo(42,0,10,22);}
  else if(style==='twin'){ctx.moveTo(-29,-28);ctx.lineTo(-13,28);ctx.moveTo(13,-28);ctx.lineTo(29,28);}
  else {ctx.arc(0,0,31,0,Math.PI*2);ctx.moveTo(46,0);ctx.arc(0,0,46,0,Math.PI*2);}
  ctx.lineWidth = hostile ? 9 : 4.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  return new THREE.CanvasTexture(canvas);
}

// One draw for the whole volley. The tail ends at the interpolated projectile,
// never at a predicted point beyond a wall or an enemy.
export class FlightVisuals {
  readonly friendly = marker(false);
  private readonly weaponMarkers = Object.fromEntries(Object.entries(WEAPON_FEEDBACK).map(([k,p])=>[k,marker(false,p.mark)])) as Record<FocusMode,THREE.CanvasTexture>;
  markerFor(kind?:FocusMode){return kind?this.weaponMarkers[kind]:this.friendly;}
  readonly hostile = marker(true);
  private readonly matrix = new THREE.Matrix4();
  private readonly direction = new THREE.Vector3();
  private readonly color = new THREE.Color();
  private readonly histories=new WeakMap<Flight,TrailHistory>();
  private readonly lastPoint=new THREE.Vector3();
  private readonly samplePoint=new THREE.Vector3();
  private readonly axis=new THREE.Vector3();
  private readonly side=new THREE.Vector3();
  private readonly midpoint=new THREE.Vector3();
  private readonly offset=new THREE.Vector3();
  private readonly quat=new THREE.Quaternion();
  private readonly forward=new THREE.Vector3(0,0,1);
  private readonly scaleVec=new THREE.Vector3();
  private readonly accentColor=new THREE.Color();
  private readonly outer=makeTrailBatch(new THREE.CylinderGeometry(.5,.32,1,12,1,true).rotateX(Math.PI/2),768,.44);
  private readonly inner=makeTrailBatch(new THREE.CylinderGeometry(.5,.5,1,8,1,true).rotateX(Math.PI/2),768,.75);
  private readonly accents={
    ring:makeTrailBatch(makeTrailAccentGeometry('ring'),240,.65),
    ember:makeTrailBatch(makeTrailAccentGeometry('ember'),240,.65),
    feather:makeTrailBatch(makeTrailAccentGeometry('feather'),240,.65),
    shard:makeTrailBatch(makeTrailAccentGeometry('shard'),240,.65),
    blade:makeTrailBatch(makeTrailAccentGeometry('blade'),240,.65),
  };
  private readonly accentBatches=Object.values(this.accents);
  private readonly historyBatches=[this.outer,this.inner,...this.accentBatches];
  private accentCount=0;
  private readonly tails = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.043, 0.005, 1, 6, 1, true).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({transparent:true, opacity:0.72, depthWrite:false,
      blending:THREE.AdditiveBlending, toneMapped:false}), 256);

  constructor(scene: THREE.Scene) {
    this.tails.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.tails.setColorAt(0, this.color);
    this.tails.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.tails.frustumCulled = false;
    this.tails.count = 0;
    this.outer.name="SpellTrailOuter";this.inner.name="SpellTrailInner";
    for(const [key,batch] of Object.entries(this.accents))batch.name="SpellTrailAccent_"+key;
    scene.add(this.tails,...this.historyBatches);
  }

  /** Record just the last completed point before integrating, so the render
   * head can interpolate without the trail running ahead of the actual shot. */
  record(p:Flight,position:THREE.Vector3,time:number){
    if(!p.fromPlayer||!p.weaponKind)return;
    let h=this.histories.get(p);
    if(!h){h=new TrailHistory();this.histories.set(p,h);}
    h.push(time,position.x,position.y,position.z);
  }

  private addSegment(batch:THREE.InstancedMesh,a:THREE.Vector3,b:THREE.Vector3,w:number,tint:THREE.Color,brightness:number,yScale=1){
    if(batch.count>=batch.instanceMatrix.count || brightness<=.015)return;
    this.axis.subVectors(b,a);const len=this.axis.length();if(len<.025)return;
    this.axis.divideScalar(len);
    this.quat.setFromUnitVectors(this.forward,this.axis);
    this.midpoint.copy(a).lerp(b,.5);
    this.matrix.compose(this.midpoint,this.quat,this.scaleVec.set(w,w*yScale,len));
    batch.setMatrixAt(batch.count,this.matrix);
    batch.setColorAt(batch.count++,this.color.copy(tint).multiplyScalar(brightness));
  }

  private renderPlayerTrail(p:Flight,tip:THREE.Vector3,camera:THREE.Camera,pixel:number,low:boolean,reduced:boolean){
    const kind=p.weaponKind;if(!kind)return;
    const style=TRAIL_STYLE[kind],h=this.histories.get(p);
    this.lastPoint.copy(tip);
    const tint=this.accentColor.setHex(p.color).lerp(styleColor.setHex(style.tint),.32);
    let sampled=0,lastAge=0;
    const maxSegments=low?8:16;
    const visit=(x:number,y:number,z:number,age:number,index:number)=>{
      if(sampled>=maxSegments || (low && index%2===1))return;
      this.samplePoint.set(x,y,z);
      if(this.lastPoint.distanceToSquared(this.samplePoint)<.001)return;
      const shape=style.shape,look=trailSegmentStyle(style,age);
      const stepBrightness=shape==='shards'&&index%3===2?.33:1;
      const distance=this.samplePoint.distanceTo(camera.position);
      // Bound the *final* cylinder diameter by its nearest endpoint (not just
      // the older sample). Long end-on streaks no longer balloon near the lens.
      const nearest=Math.min(distance,this.lastPoint.distanceTo(camera.position));
      const cap=cappedTrailDiameter(look.width*2.7,nearest,pixel,kind==='plaguebell'?15:11,.60)/2.7;
      const width=Math.min(look.width,cap)*(reduced?.75:1);
      const strength=look.brightness*stepBrightness;
      this.addSegment(this.outer,this.samplePoint,this.lastPoint,width*2.7,tint,strength,shape==='blade'?.26:1);
      this.addSegment(this.inner,this.samplePoint,this.lastPoint,width*style.inner*2.7,tint,strength*.94);
      if(!low&&!reduced&&(shape==='helix'||shape==='twin')){
        this.axis.subVectors(this.lastPoint,this.samplePoint).normalize();
        this.side.crossVectors(this.axis,cameraUp);
        if(this.side.lengthSq()<.001)this.side.crossVectors(this.axis,axisX);
        this.side.normalize();
        const shift=width*(shape==='helix'?Math.sin(index*1.35+p.life*9)*1.6:1.35);
        this.offset.copy(this.side).multiplyScalar(shift);
        // Twin/helix filaments are local to the same actual segment, not a second projectile.
        this.samplePoint.add(this.offset);this.lastPoint.add(this.offset);
        this.addSegment(this.inner,this.samplePoint,this.lastPoint,width*.48,tint,strength*.72);
        this.samplePoint.addScaledVector(this.offset,-2);this.lastPoint.addScaledVector(this.offset,-2);
        this.addSegment(this.inner,this.samplePoint,this.lastPoint,width*.48,tint,strength*.72);
        this.samplePoint.add(this.offset);this.lastPoint.add(this.offset);
      }
      const marked=shape==='rings'||shape==='embers'||shape==='feather';
      if(!reduced&&(marked||!low)&&index%(low?4:marked?2:4)===0&&this.accentCount<(low?144:240)){
        const accents=this.accents[trailAccentFor(shape)];
        if(accents.count>=accents.instanceMatrix.count)return;
        this.axis.subVectors(this.lastPoint,this.samplePoint).normalize();
        this.quat.setFromUnitVectors(this.forward,this.axis);
        const r=cappedTrailDiameter(width*(shape==='rings'?3.1:shape==='embers'?1.5:1.8),distance,pixel,shape==='rings'?34:16,.42);
        this.matrix.compose(this.samplePoint,this.quat,this.scaleVec.set(r,r,shape==='feather'?.5:1));
        accents.setMatrixAt(accents.count,this.matrix);
        accents.setColorAt(accents.count++,this.color.setHex(style.accent).multiplyScalar(strength*.78));
        this.accentCount++;
      }
      this.lastPoint.copy(this.samplePoint);
      sampled++;lastAge=age;
    };
    h?.visit(p.life,style.seconds,visit);
    // Initial lead-in uses the actual muzzle; once the history matures no
    // old muzzle point is retained. A restored shot starts with a short tail.
    if(!sampled&&p.life<.05&&p.trailAnchor.distanceToSquared(tip)<2.25)
      visit(p.trailAnchor.x,p.trailAnchor.y,p.trailAnchor.z,Math.min(.7,lastAge+.25),0);
  }

  update(shots: readonly Flight[], camera: THREE.PerspectiveCamera, height: number, reduced: boolean, low=false) {
    const tails = this.tails;
    tails.count = 0;
    this.outer.count=this.inner.count=0;this.accentCount=0;
    for(const batch of this.accentBatches)batch.count=0;
    const pixel = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(240, height);
    for (const p of shots) {
      const tip = p.group.position;
      const d = tip.distanceTo(camera.position);
      const hostile = !p.fromPlayer;
      const scatter = p.weaponKind === 'lance' || p.weaponKind === 'emberstar';
      const scale = d * pixel;
      const profile=p.weaponKind?WEAPON_FEEDBACK[p.weaponKind]:undefined;
      const minPixels = hostile ? 29 : profile?.minPixels ?? (scatter ? 9 : 15);
      const hostileFrequency=hostile
        ? p.color===0x4ba870?15.5:p.color===0xff7a24?21:12.5
        : 11;
      const hostileAmplitude=p.color===0x4ba870?.11:p.color===0xff7a24?.065:.085;
      const pulse = hostile && !reduced ? 1 + hostileAmplitude * Math.sin(p.life * hostileFrequency) : 1;
      const size = THREE.MathUtils.clamp(p.radius * (hostile ? 5.2 : 3.2),
        minPixels * scale, (hostile ? 86 : profile?.maxPixels ?? (scatter ? 23 : 38)) * scale);
      p.halo.scale.setScalar(size * pulse);
      p.halo.material.opacity = hostile
        ? .84 + .12 * (.5 + .5 * Math.sin(p.life * hostileFrequency))
        : scatter ? .36 : .49;
      // Let the muzzle flash own the first few frames instead of filling the
      // centre of the display with a full-size mesh right in front of the lens.
      const wide = p.weaponKind === 'halberd' || p.weaponKind === 'plaguebell';
      const coreRadius=p.core.geometry.boundingSphere?.radius??.5;
      const coreScale=Math.max(p.core.scale.x,p.core.scale.y,p.core.scale.z);
      const scaleLimit = hostile ? size*.22/Math.max(.18,p.radius) : size*(wide?.43:.26)/Math.max(.18,coreRadius*coreScale);
      p.group.scale.setScalar(Math.max(0.01,Math.min(1,scaleLimit)));
      p.halo.scale.divideScalar(p.group.scale.x);
      if(p.fromPlayer && p.weaponKind){
        continue;
      }
      const len = this.direction.subVectors(tip,p.trailAnchor).length();
      if (len < 0.04 || tails.count >= tails.instanceMatrix.count) continue;
      const width = Math.min(1.7, d * 0.22, Math.max(hostile ? 1.35 : profile?.trail ?? (scatter ? 0.52 : 0.95), scale * 18));
      this.matrix.lookAt(tip,p.trailAnchor,camera.up);
      this.matrix.scale(this.direction.set(width,width,len));
      this.matrix.setPosition(this.direction.lerpVectors(tip,p.trailAnchor,0.5));
      tails.setMatrixAt(tails.count,this.matrix);
      const hostileTrail=p.color===0x4ba870?0x9bc96d:p.color===0xff7a24?0xff944b:0x65bcb1;
      tails.setColorAt(tails.count++,this.color.setHex(hostile ? hostileTrail : p.color));
    }
    for(let i=shots.length-1;i>=0;i--){const p=shots[i];if(p.fromPlayer&&p.weaponKind)this.renderPlayerTrail(p,p.group.position,camera,pixel,low,reduced);}
    for(const batch of this.historyBatches){
      batch.visible=batch.count>0;
      if(batch.visible){batch.instanceMatrix.needsUpdate=true;batch.instanceColor!.needsUpdate=true;}
    }
    tails.visible = tails.count > 0;
    if (tails.visible) {
      tails.instanceMatrix.needsUpdate = true;
      tails.instanceColor!.needsUpdate = true;
    }
  }

  dispose() {
    this.friendly.dispose();
    for(const tex of Object.values(this.weaponMarkers))tex.dispose();
    this.hostile.dispose();
    // Scene disposal owns the batch mesh and its material.
  }
}
