import {retainTemplateGeometry} from './sceneResources';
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
    const modelUrl = new URL('../assets/models/centipede_ossuarium.glb', import.meta.url);

    templatePromise = loader.loadAsync(modelUrl.href)
      .then((gltf) => {const scene=gltf.scene as unknown as THREE.Group;scene.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh)retainTemplateGeometry(mesh.geometry);});return scene;})
      .catch((error: unknown) => {
        templatePromise = null;
        throw error;
      })
      .finally(() => draco.dispose());
  }
  return templatePromise;
}

/**
 * Loads the Draco-compressed, modular Blender centipede.
 * Geometry is shared between clones; the centipede adapter clones materials
 * per enemy so hit flashes and weak-point charge do not leak between enemies.
 */
export async function loadCentipedeAsset(): Promise<THREE.Group> {
  const template = await loadTemplate();
  return template.clone(true) as unknown as THREE.Group;
}
