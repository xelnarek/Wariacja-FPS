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
    const modelUrl = new URL('../assets/models/hound_shadow_predator.glb', import.meta.url);
    templatePromise = loader.loadAsync(modelUrl.href)
      .then((gltf) => gltf.scene as unknown as THREE.Group)
      .catch((error: unknown) => {
        templatePromise = null;
        throw error;
      })
      .finally(() => draco.dispose());
  }
  return templatePromise;
}

export async function loadHoundAsset(): Promise<THREE.Group> {
  const template = await loadTemplate();
  return template.clone(true) as unknown as THREE.Group;
}

export interface HoundAssetRig {
  bodyMat: THREE.MeshStandardMaterial;
  weakMat: THREE.MeshStandardMaterial;
  weakPoint: THREE.Object3D;
  legs: THREE.Object3D[];
  jaw: THREE.Object3D;
}

/** Replaces the procedural Hound visuals while preserving the original four
 * leg animation slots, jaw animation, crit point and gameplay transform. */
export function attachHoundAsset(parent: THREE.Group, model: THREE.Group): HoundAssetRig | null {
  // Blender keeps the sculpt source and optimized export copy in one .blend,
  // so exported duplicate nodes carry a deterministic .001 suffix.
  const find = (name: string) => model.getObjectByName(name) ?? model.getObjectByName(`${name}.001`) ?? model.getObjectByName(`${name}001`);
  const body = find('HOUND_BODY_RUNTIME') ?? find('HOUND_BODY_HIGH_POLY');
  const weakPoint = find('WEAKPOINT_SPINE_CORE');
  const jaw = find('HOUND_JAW_PIVOT');
  const legs = Array.from({ length: 4 }, (_, index) => find(`RUNTIME_HOUND_LEG_${index}`));
  if (!body || !weakPoint || !jaw || legs.some((leg) => !leg)) return null;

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
  return { bodyMat, weakMat, weakPoint, legs: legs as THREE.Object3D[], jaw };
}
