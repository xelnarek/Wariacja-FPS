import * as THREE from 'three/webgpu';

// Immutable imported template geometry belongs to the module cache, not a
// single enemy clone. releaseTree still owns per-enemy materials and fallback meshes.
const retainedGeometry=new WeakSet<THREE.BufferGeometry>();
export function retainTemplateGeometry(geometry:THREE.BufferGeometry){retainedGeometry.add(geometry);}

// Only use on roots that own their geometry and materials. Texture maps belong
// to the shared procedural texture set, and are released separately.
export function releaseTree(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  root.traverse(obj => {
    if (obj instanceof THREE.InstancedMesh) obj.dispose();
    if (obj instanceof THREE.SkinnedMesh) obj.skeleton.dispose();
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      geometries.add(obj.geometry);
    }
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(mat);
    }
  });
  geometries.forEach(geo => {if(!retainedGeometry.has(geo))geo.dispose();});
  materials.forEach(mat => mat.dispose());
}

// Bake static repeated primitives into batches. Animated descendants, custom
// vertices and transparent meshes retain their own transforms and draw order.
export function batchArchitecture(root: THREE.Group, animated: Set<THREE.Object3D>) {
  const groups = new Map<string, THREE.Mesh[]>();
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  function visit(obj: THREE.Object3D) {
    if (animated.has(obj) || !obj.visible) return;
    if (obj instanceof THREE.Mesh && !obj.children.length && !Array.isArray(obj.material) && !obj.material.transparent) {
      const g = obj.geometry;
      if (g instanceof THREE.BoxGeometry || g instanceof THREE.CylinderGeometry ||
          g instanceof THREE.ConeGeometry || g instanceof THREE.DodecahedronGeometry ||
          g instanceof THREE.TorusGeometry) {
        const key = [g.type, JSON.stringify(g.parameters), obj.material.uuid, obj.castShadow, obj.receiveShadow].join('/');
        const list = groups.get(key) ?? [];
        list.push(obj);
        groups.set(key, list);
      }
    }
    obj.children.forEach(visit);
  }
  visit(root);
  for (const meshes of groups.values()) {
    if (meshes.length < 4) continue;
    const first = meshes[0];
    const batch = new THREE.InstancedMesh(first.geometry, first.material, meshes.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    const matrix = new THREE.Matrix4();
    meshes.forEach((mesh, i) => {
      batch.setMatrixAt(i, matrix.multiplyMatrices(inverse, mesh.matrixWorld));
      mesh.removeFromParent();
      if (mesh.geometry !== first.geometry) mesh.geometry.dispose();
    });
    batch.computeBoundingSphere();
    root.add(batch);
  }
}
