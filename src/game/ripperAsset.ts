import {addAuthoredEnemyRelief} from './authoredRelief';
import * as THREE from 'three/webgpu';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { retainTemplateGeometry } from './sceneResources';
import type { ProceduralTextures } from './textures';

let template: Promise<THREE.Group> | null = null;
export async function loadRipperAsset() {
  if (!template) {
    const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
    template = new GLTFLoader().setDRACOLoader(draco)
      .loadAsync(new URL('../assets/models/ripper_bone_executioner.glb', import.meta.url).href)
      .then(gltf => {
        const group = gltf.scene as unknown as THREE.Group;
        addAuthoredEnemyRelief(group,'ripper');
        group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) retainTemplateGeometry(m.geometry); });
        return group;
      }).catch(err => { template = null; throw err; }).finally(() => draco.dispose());
  }
  return (await template).clone(true) as THREE.Group;
}
const find = (root: THREE.Group, name: string) =>
  root.getObjectByName(name) ?? root.getObjectByName(name + '.001') ?? root.getObjectByName(name + '001');

function standard(root: THREE.Object3D, preferred?: RegExp) {
  const materials: THREE.MeshStandardMaterial[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) materials.push(mat as THREE.MeshStandardMaterial);
    }
  });
  return (preferred && materials.find(m => preferred.test(m.name))) || materials[0];
}

/** Imported art is presentation only: retain the original collider, HP, weak point
 * and attack timing. Translate the mesh to the authoritative chest anchor. */
export function attachRipperAsset(parent: THREE.Group, model: THREE.Group,
  authoritative: THREE.Object3D, tex: ProceduralTextures) {
  const body = find(model, 'RIPPER_BODY_RUNTIME');
  const heart = find(model, 'WEAKPOINT_CHEST_CORE');
  const arm = find(model, 'RUNTIME_RIPPER_WEAPON_ARM');
  const legs = [0,1].map(i => find(model, 'RUNTIME_RIPPER_LEG_' + i));
  if (!body || !heart || !arm || legs.some(o => !o) || !standard(body) || !standard(heart)) return null;

  const copies = new Map<THREE.Material, THREE.Material>();
  const own = (mat: THREE.Material) => {
    let copy = copies.get(mat);
    if (!copy) {
      copy = mat.clone();
      const pbr = copy as THREE.MeshStandardMaterial;
      if (pbr.isMeshStandardMaterial) {
        if (/Flesh|Muscle|Leather/i.test(pbr.name)) {
          pbr.normalMap = tex.fleshNormal; pbr.normalScale.set(.27,.27);
          pbr.roughness = Math.max(.64,pbr.roughness);
          pbr.metalness = 0;
        } else if (/Iron|Bronze|Bone/i.test(pbr.name)) {
          pbr.normalMap = tex.stoneNormal; pbr.normalScale.set(.19,.19);
          pbr.roughness = Math.max(.43,pbr.roughness);
        }
      }
      copies.set(mat,copy);
    }
    return copy;
  };
  model.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    m.material = Array.isArray(m.material) ? m.material.map(own) : own(m.material);
    m.castShadow = true; m.receiveShadow = true;
  });
  const fallback = [...parent.children];
  model.name = 'AuthoredRipperGLB';
  parent.add(model);
  parent.updateWorldMatrix(true,true);
  // Blender's root carries a 90 degree axis conversion. Reparent the authored
  // pivots to clean Y-up hinges so the combat animation rotates about the proper axes.
  const hinge = (part: THREE.Object3D) => {
    const h = new THREE.Group();
    h.position.copy(model.worldToLocal(part.getWorldPosition(new THREE.Vector3())));
    model.add(h); h.updateWorldMatrix(true,false); h.attach(part);
    return h;
  };
  const cleanArm = hinge(arm);
  const cleanLegs = (legs as THREE.Object3D[]).map(hinge);
  parent.updateWorldMatrix(true,true);
  model.position.add(parent.worldToLocal(authoritative.getWorldPosition(new THREE.Vector3()))
    .sub(parent.worldToLocal(heart.getWorldPosition(new THREE.Vector3()))));
  fallback.forEach(o => { o.visible = false; });
  parent.updateWorldMatrix(true,true);
  return {bodyMat: standard(body,/Flesh|Muscle/i)!, weakMat: standard(heart)!, heart, arm: cleanArm, legs: cleanLegs};
}
