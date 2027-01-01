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
function marker(hostile: boolean) {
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
  for (let i=0; i<4; i++) {
    if (hostile) {
      ctx.moveTo(-21,-32);
      ctx.lineTo(0,-54);
      ctx.lineTo(21,-32);
    } else {
      ctx.moveTo(42 * Math.cos(0.3),42 * Math.sin(0.3));
      ctx.arc(0,0,42,0.3,Math.PI/2 - 0.3);
    }
    ctx.rotate(Math.PI/2);
  }
  ctx.lineWidth = hostile ? 9 : 6;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  return new THREE.CanvasTexture(canvas);
}

// One draw for the whole volley. The tail ends at the interpolated projectile,
// never at a predicted point beyond a wall or an enemy.
export class FlightVisuals {
  readonly friendly = marker(false);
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
      const minPixels = hostile ? 29 : scatter ? 9 : 15;
      const pulse = hostile && !reduced ? 1 + 0.08 * Math.sin(p.life * 11) : 1;
      const size = THREE.MathUtils.clamp(p.radius * (hostile ? 5.2 : 3.2),
        minPixels * scale, (hostile ? 86 : scatter ? 23 : 38) * scale);
      p.halo.scale.setScalar(size * pulse);
      p.halo.material.opacity = hostile ? 1 : scatter ? 0.64 : 0.9;
      // Let the muzzle flash own the first few frames instead of filling the
      // centre of the display with a full-size mesh right in front of the lens.
      const wide = p.weaponKind === 'halberd' || p.weaponKind === 'plaguebell';
      const scaleLimit = size * (wide ? 0.52 : 0.22) / Math.max(0.18,p.radius);
      p.group.scale.setScalar(Math.max(0.01,Math.min(1,scaleLimit)));
      p.halo.scale.divideScalar(p.group.scale.x);
      const len = this.direction.subVectors(tip,p.trailAnchor).length();
      if (len < 0.04 || tails.count >= tails.instanceMatrix.count) continue;
      const width = Math.min(1.7, d * 0.22, Math.max(hostile ? 1.35 : scatter ? 0.52 : 0.95, scale * 18));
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
    this.hostile.dispose();
    // Scene disposal owns the batch mesh and its material.
  }
}
