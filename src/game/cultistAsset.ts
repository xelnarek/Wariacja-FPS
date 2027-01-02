import * as THREE from 'three/webgpu';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { retainTemplateGeometry } from './sceneResources';
import type { EnemyMeshBundle } from './models';

let template: Promise<THREE.Group> | null = null;

async function loadTemplate(): Promise<THREE.Group> {
  if (!template) {
    const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
    template = new GLTFLoader().setDRACOLoader(draco)
      .loadAsync(new URL('../assets/models/cultist_ossuary_adept.glb', import.meta.url).href)
      .then(gltf => {
        const group = gltf.scene as unknown as THREE.Group;
        group.traverse(object => {
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) retainTemplateGeometry(mesh.geometry);
        });
        return group;
      })
      .catch(error => {
        template = null;
        throw error;
      })
      .finally(() => draco.dispose());
  }
  return template;
}

export async function loadCultistAsset(): Promise<THREE.Group> {
  return (await loadTemplate()).clone(true) as THREE.Group;
}

function meshes(root: THREE.Object3D): THREE.Mesh[] {
  const result: THREE.Mesh[] = [];
  root.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) result.push(mesh);
  });
  return result;
}

function findNode(root: THREE.Object3D, name: string): THREE.Object3D | undefined {
  return root.getObjectByName(name)
    ?? root.getObjectByName(name + '.001')
    ?? root.getObjectByName(name + '001');
}

function firstStandard(root: THREE.Object3D, preferred?: RegExp): THREE.MeshStandardMaterial | null {
  const materials: THREE.MeshStandardMaterial[] = [];
  for (const mesh of meshes(root)) {
    const candidates = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.push(...candidates.filter(material =>
      (material as THREE.MeshStandardMaterial).isMeshStandardMaterial
    ) as THREE.MeshStandardMaterial[]);
  }
  return (preferred && materials.find(material => preferred.test(material.name)))
    ?? materials[0]
    ?? null;
}

function makeCleanHinge(model: THREE.Group, pivot: THREE.Object3D): THREE.Group {
  const hinge = new THREE.Group();
  hinge.name = pivot.name + '_Y_UP_HINGE';
  hinge.position.copy(model.worldToLocal(pivot.getWorldPosition(new THREE.Vector3())));
  model.add(hinge);
  hinge.updateWorldMatrix(true, false);
  hinge.attach(pivot);
  return hinge;
}

export interface CultistVisualRig {
  bodyMat: THREE.MeshStandardMaterial;
  weakMat: THREE.MeshStandardMaterial;
  visualWeakPoint: THREE.Object3D;
  detailed: boolean;
  setDetail(bundle: EnemyMeshBundle, enabled: boolean): void;
  attackArms: THREE.Object3D[];
}

/**
 * Presentation-only GLB swap. The original Three.js weakpoint object remains
 * authoritative for combat; the imported visible eye is aligned to it.
 * Failed structural validation leaves the procedural model untouched.
 */
export function attachCultistAsset(
  parent: THREE.Group,
  model: THREE.Group,
  authoritativeWeakPoint: THREE.Object3D
): CultistVisualRig | null {
  if (parent.getObjectByName('AuthoredCultistGLB')) return null;

  const body = findNode(model, 'CULTIST_BODY_RUNTIME');
  const visualWeakPoint = findNode(model, 'WEAKPOINT_CULTIST_CORE');
  const pivots = [0, 1].map(index =>
    findNode(model, 'RUNTIME_CULTIST_ATTACK_ARM_' + index)
  );

  // GLTFLoader represents multi-primitive meshes as Groups, not Mesh.
  if (!body || !visualWeakPoint || pivots.some(pivot => !pivot)
    || !firstStandard(body) || !firstStandard(visualWeakPoint)) return null;

  const fallback = parent.children.map(object => ({object, visible: object.visible}));
  const materialCopies = new Map<THREE.Material, THREE.Material>();
  const ownMaterial = (material: THREE.Material): THREE.Material => {
    let copy = materialCopies.get(material);
    if (!copy) {
      copy = material.clone();
      materialCopies.set(material, copy);
    }
    return copy;
  };

  for (const mesh of meshes(model)) {
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(ownMaterial)
      : ownMaterial(mesh.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  const bodyMat = firstStandard(body, /Flesh/i);
  const weakMat = firstStandard(visualWeakPoint);
  if (!bodyMat || !weakMat) {
    for (const material of materialCopies.values()) material.dispose();
    return null;
  }

  model.name = 'AuthoredCultistGLB';
  parent.add(model);
  parent.updateWorldMatrix(true, true);

  const desired = parent.worldToLocal(authoritativeWeakPoint.getWorldPosition(new THREE.Vector3()));
  const actual = parent.worldToLocal(visualWeakPoint.getWorldPosition(new THREE.Vector3()));
  model.position.add(desired.sub(actual));

  // Imported Blender hierarchy carries an axis conversion. Put animation on
  // clean local Y-up hinges while preserving the original pivot world pose.
  const attackArms = (pivots as THREE.Object3D[]).map(pivot =>
    makeCleanHinge(model, pivot)
  );

  fallback.forEach(({object}) => { object.visible = false; });
  parent.updateWorldMatrix(true, true);

  // Save the original visual rig once. The combat weakpoint is never replaced.
  let original: Pick<EnemyMeshBundle,'bodyMat'|'weakMat'> & {attackArms: EnemyMeshBundle['parts']['attackArms']} | undefined;
  return { bodyMat, weakMat, visualWeakPoint, attackArms, detailed:true,
    setDetail(bundle, enabled) {
      original ??= {bodyMat:bundle.bodyMat,weakMat:bundle.weakMat,attackArms:bundle.parts.attackArms};
      if(this.detailed===enabled && bundle.bodyMat===(enabled?bodyMat:original.bodyMat))return;
      const nextBody=enabled?bodyMat:original.bodyMat, nextWeak=enabled?weakMat:original.weakMat;
      nextBody.emissive.copy(bundle.bodyMat.emissive);
      nextBody.emissiveIntensity=bundle.bodyMat.emissiveIntensity;
      if(nextWeak&&bundle.weakMat)nextWeak.emissiveIntensity=bundle.weakMat.emissiveIntensity;
      bundle.bodyMat=nextBody;bundle.weakMat=nextWeak;
      bundle.parts.attackArms=enabled?attackArms:original.attackArms;
      fallback.forEach(({object,visible})=>{object.visible=!enabled&&visible;});
      model.visible=enabled;this.detailed=enabled;
    }
  };
}
