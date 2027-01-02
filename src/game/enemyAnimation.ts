import * as THREE from 'three/webgpu';
import type { EnemyMeshBundle } from './models';
import type { EnemyKind } from './types';

export type EnemyAnimationFrame = {
  age: number;
  bobSeed: number;
  moveFactor: number;
  hitFlash: number;
  staggerTimer: number;
  staggerDirX: number;
  staggerDirZ: number;
  chargeState: number;
  phaseCycle: number;
  enraged: boolean;
  preserveRoot?:boolean;
};

type EnemyAnimationRig = Pick<EnemyMeshBundle, 'group' | 'parts'>;

const baseRotations = new WeakMap<THREE.Object3D, THREE.Euler>();

function baseRotation(object: THREE.Object3D): THREE.Euler {
  let rotation = baseRotations.get(object);
  if (!rotation) {
    rotation = object.rotation.clone();
    baseRotations.set(object, rotation);
  }
  return rotation;
}

function rotateFromRest(object: THREE.Object3D, x = 0, y = 0, z = 0): void {
  const base = baseRotation(object);
  object.rotation.set(base.x + x, base.y + y, base.z + z);
}

function clamp01(value: number): number {
  return THREE.MathUtils.clamp(Number.isFinite(value) ? value : 0, 0, 1);
}

function smooth01(value: number): number {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
}

/**
 * Enemy-only presentation layer. It never changes world position, collision,
 * attack timing, damage, HP or speed. Rest rotations are cached so imported
 * Blender rigs keep their authored pose instead of being flattened each frame.
 */
export function animateEnemyVisuals(
  rig: EnemyAnimationRig,
  kind: EnemyKind,
  frame: EnemyAnimationFrame
): void {
  const time = Math.max(0, Number.isFinite(frame.age) ? frame.age : 0);
  const seed = Number.isFinite(frame.bobSeed) ? frame.bobSeed : 0;
  const aggression = frame.enraged ? 1.16 : 1;
  const motion = THREE.MathUtils.clamp((Number.isFinite(frame.moveFactor) ? frame.moveFactor : 0) * aggression, 0, 1.8);
  const hit = clamp01(frame.hitFlash);
  const stagger = clamp01(frame.staggerTimer / 0.55);
  const windup = frame.chargeState === 1 ? 1 : 0;
  const lunge = frame.chargeState === 2 ? 1 : 0;
  const bossScale = kind === 'veilboss' || kind === 'oracleboss' ? 0.55 : 1;

  // Small weight shifts and a visible hit kick make even un-rigged enemies feel alive.
  const breathing = Math.sin(time * 2.15 + seed);
  const idleSway = Math.sin(time * 2.7 + seed * 1.7);
  const yaw = rig.group.rotation.y;
  const localHitSide = frame.staggerDirX * Math.cos(yaw) - frame.staggerDirZ * Math.sin(yaw);
  if(!frame.preserveRoot){
    rig.group.rotateX(bossScale * (breathing * 0.012 + windup * 0.025 - lunge * 0.018 - hit * 0.055));
    rig.group.rotateZ(bossScale * (idleSway * 0.012 - localHitSide * stagger * 0.15));
  }

  // Quadrupeds and arachnids use gait timing instead of identical motor-like rotation.
  if (rig.parts.legs?.length) {
    const frequency = kind === 'ripper' ? 7.6 : kind === 'hound' ? 11.5 : 13.2;
    const stride = (kind==='ripper' ? (windup ? .04 : .06 + motion * .32) : kind==='hound'&&windup ? .04 : .12 + motion * .48) * (1 - stagger * 0.78);
    rig.parts.legs.forEach((leg, index) => {
      const phaseOffset = kind==='hound' ? (index===0||index===3?0:Math.PI) : (index % 2 === 0 ? 0 : Math.PI);
      const phase = time * frequency + phaseOffset + seed;
      const lateral = Math.cos(phase) * (kind === 'arachnid' ? 0.13 : 0.075) * stride;
      const lift = Math.max(0, Math.sin(phase)) * (kind === 'hound' ? 0.12 : 0.17) * stride;
      rotateFromRest(
        leg,
        Math.sin(phase) * (kind === 'hound' ? 0.52 : 0.62) * stride - lift,
        lateral,
        Math.sin(phase + Math.PI * 0.5) * 0.045 * stride
      );
    });
  }

  // Every tentacle gets a different phase and a slight twist; the authored rest pose is retained.
  if (rig.parts.tentacles?.length) {
    rig.parts.tentacles.forEach((tentacle, index) => {
      const phase = time * 3.65 + index * 0.93 + seed;
      const amplitude = 1 - stagger * 0.62;
      rotateFromRest(
        tentacle,
        Math.sin(phase) * 0.34 * amplitude + lunge * 0.08,
        Math.sin(phase * 0.78 + index) * 0.13 * amplitude,
        Math.cos(phase * 0.86 + index * 1.1) * 0.24 * amplitude
      );
    });
  }

  // The new claws, sword and flail visibly load up before impact. Their
  // hinges remain independent of hit volumes and the shared warning sector.
  if(kind==='cultist'&&rig.parts.attackArms){
    rig.parts.attackArms.forEach((arm,i)=>rotateFromRest(arm,
      -.48*windup+.68*lunge+Math.sin(time*5+i*Math.PI)*.07*(1-windup-lunge),
      (i===0?-1:1)*(.30*windup-.25*lunge),0));
  }
  if(kind==='paladin'&&rig.parts.bell){
    rotateFromRest(rig.parts.bell,-1.06*windup+.86*lunge,0,-.24*windup+.34*lunge);
  }
  if(kind==='flagellant'&&rig.parts.bell){
    rotateFromRest(rig.parts.bell,-.95*windup+.95*lunge+Math.sin(time*5)*.24*(1-windup-lunge),
      .45*lunge,Math.cos(time*4)*.16*(1-windup-lunge));
  }

  // Hound jaws breathe at rest and open sharply during a rush; mimics flex their lid.
  if (rig.parts.jaw) {
    let jawOpen = 0;
    if (kind === 'hound') {
      jawOpen = 0.035 + (0.5 + 0.5 * Math.sin(time * 4.8 + seed)) * 0.075 + windup*.19 + lunge * 0.35 + hit * 0.08;
    } else if (kind === 'mimic') {
      jawOpen = 0.11 + (0.5 + 0.5 * Math.sin(time * 2.3 + seed)) * 0.16 + windup * 0.16 + lunge*.28;
    } else if (kind === 'centipede') {
      jawOpen = 0.045 + (0.5 + 0.5 * Math.sin(time * 6.2 + seed)) * 0.09 + lunge * 0.12;
    }
    rotateFromRest(rig.parts.jaw, jawOpen);
  }

  // The actual imported centipede mandibles have independent hinges and fangs.
  if(kind==='centipede'&&rig.parts.mandibles?.length){
    const open=.035+(.5+.5*Math.sin(time*6.2+seed))*.10+windup*.15+lunge*.12;
    rig.parts.mandibles.forEach((hinge,i)=>rotateFromRest(hinge,0,0,i===0?open:-open));
  }

  // Bone cleaver anticipation -> committed swing -> recovery, locked to the existing attack cycle.
  if (kind === 'ripper' && rig.parts.bell) {
    const cycle = THREE.MathUtils.euclideanModulo(frame.phaseCycle, 4.6);
    const pullBack = smooth01((cycle - 2.2) / 0.8);
    const release = smooth01((cycle - 3.0) / 0.12);
    const recover = smooth01((cycle - 3.7) / 0.45);
    const swing = cycle >= 3.0 && cycle < 3.7 ? Math.sin(Math.PI * (cycle - 3.0) / 0.7) : 0;
    const anticipation = cycle >= 2.2 && cycle < 3.0 ? pullBack : cycle >= 3.0 && cycle < 3.16 ? 1 - release : 0;
    const armX = -1.05 * anticipation + 1.18 * swing + 0.12 * recover * (1 - recover);
    const armZ = -0.32 * anticipation + 0.48 * swing;
    rotateFromRest(rig.parts.bell, armX, 0.08 * Math.sin(time * 1.9), armZ);
  }

  // Wraith shrouds drift slowly; gargoyle wings keep a distinct, heavier flight beat.
  if (rig.parts.wings?.length) {
    rig.parts.wings.forEach((wing, index) => {
      const side = index % 2 === 0 ? 1 : -1;
      const frequency = kind === 'gargoyle' ? 7.2 : 2.6;
      const amplitude = kind === 'gargoyle' ? 0.48 : 0.11;
      const flap = Math.sin(time * frequency + seed) * amplitude;
      rotateFromRest(wing, Math.cos(time * frequency + seed) * amplitude * 0.35-(kind==='wraith'?.34*windup-.43*lunge:0), 0, side * (flap+(kind==='wraith'?.32*windup:0)));
    });
  }
}
