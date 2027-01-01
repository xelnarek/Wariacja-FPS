import { WEAPON_FEEDBACK, type WeaponFeedback } from './weaponFeedback';
import * as THREE from 'three/webgpu';
import type { FocusMode } from './types';

interface Flight {
  group: THREE.Group;
  halo: THREE.Sprite;
  trailAnchor: THREE.Vector3;
  fromPlayer: boolean;
  life: number;
  radius: number;
  color: number;
  weaponKind?: FocusMode;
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
    scene.add(this.tails);
  }

  update(shots: readonly Flight[], camera: THREE.PerspectiveCamera, height: number, reduced: boolean) {
    const tails = this.tails;
    tails.count = 0;
    const pixel = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(240, height);
    for (const p of shots) {
      const tip = p.group.position;
      const d = tip.distanceTo(camera.position);
      const hostile = !p.fromPlayer;
      const scatter = p.weaponKind === 'lance' || p.weaponKind === 'emberstar';
      const scale = d * pixel;
      const profile=p.weaponKind?WEAPON_FEEDBACK[p.weaponKind]:undefined;
      const minPixels = hostile ? 29 : profile?.minPixels ?? (scatter ? 9 : 15);
      const pulse = hostile && !reduced ? 1 + 0.08 * Math.sin(p.life * 11) : 1;
      const size = THREE.MathUtils.clamp(p.radius * (hostile ? 5.2 : 3.2),
        minPixels * scale, (hostile ? 86 : profile?.maxPixels ?? (scatter ? 23 : 38)) * scale);
      p.halo.scale.setScalar(size * pulse);
      p.halo.material.opacity = hostile ? 1 : scatter ? 0.55 : 0.78;
      // Let the muzzle flash own the first few frames instead of filling the
      // centre of the display with a full-size mesh right in front of the lens.
      const wide = p.weaponKind === 'halberd' || p.weaponKind === 'plaguebell';
      const scaleLimit = size * (wide ? 0.52 : 0.22) / Math.max(0.18,p.radius);
      p.group.scale.setScalar(Math.max(0.01,Math.min(1,scaleLimit)));
      p.halo.scale.divideScalar(p.group.scale.x);
      const len = this.direction.subVectors(tip,p.trailAnchor).length();
      if (len < 0.04 || tails.count >= tails.instanceMatrix.count) continue;
      const width = Math.min(1.7, d * 0.22, Math.max(hostile ? 1.35 : profile?.trail ?? (scatter ? 0.52 : 0.95), scale * 18));
      this.matrix.lookAt(tip,p.trailAnchor,camera.up);
      this.matrix.scale(this.direction.set(width,width,len));
      this.matrix.setPosition(this.direction.lerpVectors(tip,p.trailAnchor,0.5));
      tails.setMatrixAt(tails.count,this.matrix);
      tails.setColorAt(tails.count++,this.color.setHex(hostile ? 0xff532a : p.color));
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
