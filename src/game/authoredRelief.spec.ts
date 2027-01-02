import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { addAuthoredEnemyRelief } from './authoredRelief';

function addMaterialMesh(parent: THREE.Object3D, materialName: string) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.30, 0.30),
    new THREE.MeshStandardMaterial({ name: materialName })
  );
  parent.add(mesh);
  return mesh;
}

describe('authored enemy relief geometry', () => {
  it('adds budgeted high-detail anatomy to an imported Hound without duplicating passes', () => {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.name = 'HOUND_BODY_RUNTIME';
    root.add(body);
    const bodyMesh = addMaterialMesh(body, 'Blood_Stained_Ivory');
    addMaterialMesh(body, 'Yellowed_Split_Bone');

    const jaw = new THREE.Group();
    jaw.name = 'HOUND_JAW_GEOMETRY';
    root.add(jaw);
    addMaterialMesh(jaw, 'Blood_Stained_Ivory');

    const legMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Group();
      leg.name = `HOUND_LEG_${i}_GEOMETRY`;
      root.add(leg);
      legMeshes.push(addMaterialMesh(leg, 'Black_Iron_Keratin'));
    }
    root.updateMatrixWorld(true);

    const triangleCount = (geometry: THREE.BufferGeometry) => (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
    const before = triangleCount(bodyMesh.geometry);
    addAuthoredEnemyRelief(root, 'hound');
    const after = triangleCount(bodyMesh.geometry);
    const metadata = root.userData.authoredRelief as { triangles: number; applied: number; expected: number };

    expect(after).toBeGreaterThan(before);
    expect(metadata.applied).toBeGreaterThan(0);
    expect(metadata.triangles).toBeGreaterThan(0);
    expect(metadata.triangles).toBeLessThanOrEqual(2700);

    const geometryAfterFirstPass = bodyMesh.geometry;
    addAuthoredEnemyRelief(root, 'hound');
    expect(bodyMesh.geometry).toBe(geometryAfterFirstPass);
    expect(root.userData.authoredRelief).toEqual(metadata);
    expect(legMeshes.every(mesh => mesh.geometry.index !== null)).toBe(true);
  });
});
