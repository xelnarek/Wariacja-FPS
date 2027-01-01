import * as THREE from 'three/webgpu';
import { segmentVsPointDistSq } from './physics';
import { groundHeightAt } from './worldRules';
import type { ArenaStyle } from './types';

const COUNT = 9;
const LINK = 0.68;
type Point = { x: number; y: number; z: number };
export type Spine = Point[];

// World positions are part of the checkpoint. Each link trails its predecessor,
// so turning the head cannot sweep the entire tail through a player.
export function followHead(spine: Spine, head: Point, radius: number, style: ArenaStyle) {
  let prev = head;
  for (let i = 0; i < COUNT; i++) {
    const p = spine[i] ??= { ...head };
    const x = p.x - prev.x, z = p.z - prev.z;
    const d = Math.hypot(x, z);
    if (d > LINK) {
      p.x = prev.x + x * LINK / d;
      p.z = prev.z + z * LINK / d;
    }
    p.y = groundHeightAt(p.x, p.z, radius, style);
    prev = p;
  }
}

// Skip individual compressed links rather than hiding the entire spine.
// This same bitset gates instanced shells and swept collision.
export function activeSpineMask(spine: Spine, head: Point): number {
  let mask=0, prev=head;
  for(let i=0;i<Math.min(COUNT,spine.length);i++) {
    const p=spine[i];
    if(Math.hypot(prev.x-p.x,prev.z-p.z)<0.34) continue;
    mask |= 1<<i;
    prev=p;
  }
  return mask;
}
export function hitsSpine(spine: Spine, head: Point, from: Point, to: Point, radius: number) {
  const mask=activeSpineMask(spine, head);
  for (let i = 0; i < Math.min(COUNT,spine.length); i++) {
    if (!(mask & (1<<i))) continue;
    const p = spine[i];
    if (segmentVsPointDistSq(from.x, from.y, from.z, to.x, to.y, to.z, p.x, p.y + 0.44, p.z)
        <= (radius + 0.49 - 0.021 * i) ** 2) return true;
  }
  return false;
}

export function makeSpine(parent: THREE.Group, chitin: THREE.Material, ivory: THREE.Material, flesh: THREE.Material) {
  const shells = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), chitin, COUNT);
  const legs = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), ivory, COUNT * 4);
  const seams = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.095, 5, 12), flesh, COUNT);
  for (const mesh of [shells, legs, seams]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), COUNT * LINK + 2);
    mesh.count = 0;
    parent.add(mesh);
  }
  const inverse = new THREE.Matrix4(), local = new THREE.Matrix4();
  const part = new THREE.Object3D();
  function place(mesh: THREE.InstancedMesh) {
    part.updateMatrix();
    part.matrix.premultiply(local);
    mesh.setMatrixAt(mesh.count++, part.matrix);
  }
  return (spine: Spine, age: number) => {
    parent.updateMatrix();
    inverse.copy(parent.matrix).invert();
    shells.count = legs.count = seams.count = 0;
    let prev: Point = parent.position;
    const mask=activeSpineMask(spine,prev);
    for (let i = 0; i < Math.min(COUNT,spine.length); i++) {
      if (!(mask & (1<<i))) continue;
      const p = spine[i];
      const yaw = Math.atan2(prev.x - p.x, prev.z - p.z);
      local.makeRotationY(yaw).setPosition(p.x, p.y + 0.44, p.z).premultiply(inverse);
      const k = 1 - i * 0.052;
      part.rotation.set(0, 0, 0);
      part.position.set(0, 0, 0);
      part.scale.set(0.52 * k, 0.41 * k, 0.5);
      place(shells);
      part.position.z = 0.3;
      part.scale.set(0.41 * k, 0.32 * k, 0.28);
      place(seams);
      for (let side = -1; side <= 1; side += 2) {
        const gait = Math.sin(age * 14 - 1.25 * i) * side;
        part.rotation.set(0, gait * 0.36, -side * 1.14);
        part.position.set(side * 0.55 * k, 0, gait * 0.14);
        part.scale.set(0.115 * k, 0.55 * k, 0.09);
        place(legs);
        part.rotation.set(0, -side * 0.32, -side * 2.82);
        part.position.set(side * 0.87 * k, -0.15 + gait * 0.07, gait * 0.24);
        part.scale.set(0.08 * k, 0.66, 0.07);
        place(legs);
      }
      prev = p;
    }
    for (const mesh of [shells, legs, seams]) mesh.instanceMatrix.needsUpdate = true;
  };
}
