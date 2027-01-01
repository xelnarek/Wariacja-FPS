import * as THREE from 'three/webgpu';
import { segmentVsVerticalCapsuleDistSq } from './physics';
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

// Keep the same mask for both the authored mesh and physics, including
// a compressed first link followed by a visible tail on sharp turns.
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
  for (let i=0;i<Math.min(COUNT,spine.length);i++) {
    if (!(mask & (1<<i))) continue;
    const p = spine[i];
    const scale = 1 - i * 0.052;
    const shellRadius = 0.49 - 0.021 * i;
    const dorsalRise = .16 * scale;
    if (
      segmentVsVerticalCapsuleDistSq(
        from.x, from.y, from.z,
        to.x, to.y, to.z,
        p.x, p.y + 0.44, p.y + 0.44 + dorsalRise, p.z
      ) <= (radius + shellRadius) ** 2
    ) return true;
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

export interface CentipedeAssetRig {
  mandibles: THREE.Object3D[];
  bodyMat: THREE.MeshStandardMaterial;
  weakMat: THREE.MeshStandardMaterial;
  weakPoint: THREE.Object3D;
  update: (spine: Spine, age: number) => void;
}

/**
 * Replaces the temporary procedural centipede visuals with the Blender GLB.
 * The nine exported pivots are driven by the existing checkpointed spine,
 * so movement and swept-capsule hit detection keep using the same world data.
 */
export function attachCentipedeAsset(parent: THREE.Group, model: THREE.Group, alignEye?:THREE.Object3D): CentipedeAssetRig | null {
  const anchors = Array.from({ length: COUNT }, (_, i) =>
    model.getObjectByName(`RUNTIME_SEGMENT_ANCHOR_${String(i).padStart(2, '0')}`)
  );
  const weakPoint = model.getObjectByName('WEAKPOINT_EYE');
  const head = model.getObjectByName('Head_Skull');
  if (anchors.some((anchor) => !anchor?.parent) || !weakPoint || !head) return null;

  if(!(head as THREE.Mesh).isMesh||!(weakPoint as THREE.Mesh).isMesh)return null;
  const materialClones=new Map<THREE.Material,THREE.Material>();
  const own=(material:THREE.Material)=>{let copy=materialClones.get(material);if(!copy){copy=material.clone();materialClones.set(material,copy);}return copy;};
  // A cloned GLTF scene shares geometry and materials. Clone materials only,
  // because per-enemy hit flash / weak-point emissive values are independent.
  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(own);
    } else {
      mesh.material = own(mesh.material);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  const materialOf = (object: THREE.Object3D): THREE.MeshStandardMaterial | null => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return null;
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    return material as THREE.MeshStandardMaterial;
  };
  const bodyMat = materialOf(head);
  const weakMat = materialOf(weakPoint);
  if (!bodyMat || !weakMat) {for(const m of materialClones.values())m.dispose();return null;}

  // Keep the existing procedural build as a fallback until the GLB has loaded
  // and passed all structural checks. The shadow and telegraph ring are siblings.
  for (const child of parent.children) child.visible = false;
  parent.add(model);
  model.visible = true;
  model.name='AuthoredCentipedeGLB';
  // Align the imported eye with the old authoritative weakpoint so load timing
  // cannot change scoring or headshot location.
  if(alignEye){
    parent.updateWorldMatrix(true,true);
    const desired=parent.worldToLocal(alignEye.getWorldPosition(new THREE.Vector3()));
    const actual=parent.worldToLocal(weakPoint.getWorldPosition(new THREE.Vector3()));
    model.position.add(desired.sub(actual));
    parent.updateWorldMatrix(true,true);
  }

  const mandibles:THREE.Object3D[]=[];
  for(const side of [-1,1]){
    const mandible=model.getObjectByName('Head_Mandible_'+side);
    const fang=model.getObjectByName('Head_Fang_'+side);
    if(!mandible?.parent||!fang)continue;
    const hinge=new THREE.Group();hinge.name='RuntimeMandibleHinge_'+side;
    hinge.position.set(side*.28,.38,-.38);
    mandible.parent.add(hinge);
    parent.updateWorldMatrix(true,true);
    hinge.attach(mandible);hinge.attach(fang);
    mandibles.push(hinge);
  }

  const worldPosition = new THREE.Vector3();
  const localPosition = new THREE.Vector3();
  const headPosition = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const gaitAxis = new THREE.Vector3(0, 0, 1);
  const worldRotation = new THREE.Quaternion();
  const parentRotation = new THREE.Quaternion();
  const localRotation = new THREE.Quaternion();
  const gaitRotation = new THREE.Quaternion();

  const update = (spine: Spine, age: number) => {
    parent.updateWorldMatrix(true, true);
    parent.getWorldPosition(headPosition);
    let previous: Point = {
      x: headPosition.x,
      y: headPosition.y,
      z: headPosition.z,
    };
    const mask=activeSpineMask(spine,previous);

    for (let i = 0; i < COUNT; i++) {
      const anchor = anchors[i]!;
      const point = spine[i];
      if (!point || !(mask&(1<<i))) {
        anchor.visible = false;
        continue;
      }

      anchor.visible = true;
      worldPosition.set(point.x, point.y + 0.44, point.z);
      const anchorParent = anchor.parent!;
      anchorParent.updateWorldMatrix(true, false);
      anchor.position.copy(anchorParent.worldToLocal(localPosition.copy(worldPosition)));

      const yaw = Math.atan2(previous.x - point.x, previous.z - point.z);
      worldRotation.setFromAxisAngle(up, yaw);
      anchorParent.getWorldQuaternion(parentRotation);
      const gait = Math.sin(age * 14 - 1.25 * i) * 0.075;
      gaitRotation.setFromAxisAngle(gaitAxis, gait);
      localRotation.copy(parentRotation).invert().multiply(worldRotation).multiply(gaitRotation);
      anchor.quaternion.copy(localRotation);

      previous = point;
    }
  };

  return { bodyMat, weakMat, weakPoint, update, mandibles };
}
