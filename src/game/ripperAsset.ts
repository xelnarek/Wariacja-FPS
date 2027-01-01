import * as THREE from 'three/webgpu';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let templatePromise: Promise<THREE.Group> | null = null;

function loadTemplate(): Promise<THREE.Group> {
  if (!templatePromise) {
    const draco = new DRACOLoader();
    const decoderBase = new URL(`${import.meta.env.BASE_URL}draco/`, window.location.href);
    draco.setDecoderPath(decoderBase.toString());
    draco.setDecoderConfig({ type: 'wasm' });
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    const modelUrl = new URL('../assets/models/ripper_bone_executioner.glb', import.meta.url);
    templatePromise = loader.loadAsync(modelUrl.href)
      .then((gltf) => gltf.scene as unknown as THREE.Group)
      .catch((error: unknown) => { templatePromise = null; throw error; })
      .finally(() => draco.dispose());
  }
  return templatePromise;
}

export async function loadRipperAsset(): Promise<THREE.Group> {
  return (await loadTemplate()).clone(true) as unknown as THREE.Group;
}

export interface RipperAssetRig {
  bodyMat: THREE.MeshStandardMaterial;
  weakMat: THREE.MeshStandardMaterial;
  weakPoint: THREE.Object3D;
  weaponArm: THREE.Object3D;
}

/** Keeps the existing Ripper collision, chest critical region and charge timing.
 * Only its visual body and hooked cleaver rig are replaced by the Blender GLB. */
export function attachRipperAsset(parent: THREE.Group, model: THREE.Group): RipperAssetRig | null {
  const find = (name: string) =>
    model.getObjectByName(name) ?? model.getObjectByName(`${name}.001`) ?? model.getObjectByName(`${name}001`);
  const body = find('RIPPER_BODY_RUNTIME');
  const weakPoint = find('WEAKPOINT_CHEST_CORE');
  const weaponArm = find('RUNTIME_RIPPER_WEAPON_ARM');
  if (!body || !weakPoint || !weaponArm) return null;

  model.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((material) => material.clone())
      : mesh.material.clone();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  const standardMaterial = (object: THREE.Object3D): THREE.MeshStandardMaterial | null => {
    let found: THREE.MeshStandardMaterial | null = null;
    object.traverse((child) => {
      if (found) return;
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      found = (materials.find((material) => material instanceof THREE.MeshStandardMaterial) as THREE.MeshStandardMaterial | undefined) ?? null;
    });
    return found;
  };
  const bodyMat = standardMaterial(body);
  const weakMat = standardMaterial(weakPoint);
  if (!bodyMat || !weakMat) return null;

  for (const child of parent.children) child.visible = false;
  parent.add(model);
  model.visible = true;
  return { bodyMat, weakMat, weakPoint, weaponArm };
}
