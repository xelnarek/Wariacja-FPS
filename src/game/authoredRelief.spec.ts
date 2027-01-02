import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { addAuthoredEnemyRelief, type AuthoredEnemy } from './authoredRelief';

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
    const beforeVertices = bodyMesh.geometry.getAttribute('position').count;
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

    // Every TubeGeometry ring must close smoothly across the UV seam. The first
    // Hound relief piece has 13 axial segments and 10 radial segments.
    const normals = bodyMesh.geometry.getAttribute('normal');
    for (let ring = 0; ring <= 13; ring++) {
      const first = beforeVertices + ring * 11;
      const last = first + 10;
      const seamError = Math.hypot(
        normals.getX(first) - normals.getX(last),
        normals.getY(first) - normals.getY(last),
        normals.getZ(first) - normals.getZ(last)
      );
      expect(seamError).toBeLessThan(1e-5);
    }
  });
});


const importedFixtures: Record<AuthoredEnemy, Array<[string, string[]]>> = {
  hound: [
    ['HOUND_BODY_RUNTIME', ['Blood_Stained_Ivory', 'Yellowed_Split_Bone']],
    ['HOUND_JAW_GEOMETRY', ['Blood_Stained_Ivory']],
    ...Array.from({ length: 4 }, (_, i) => [`HOUND_LEG_${i}_GEOMETRY`, ['Black_Iron_Keratin']] as [string, string[]]),
  ],
  arachnid: [
    ['ARACHNID_BODY_RUNTIME', ['Old_Ivory']],
    ['ARACHNID_MANDIBLE_0', ['Old_Ivory']],
    ['ARACHNID_MANDIBLE_1', ['Old_Ivory']],
    ...Array.from({ length: 8 }, (_, i) => [`ARACHNID_LEG_${i}`, ['Old_Ivory']] as [string, string[]]),
  ],
  rlyeh: [
    ['RLYEH_ARMOR_Rlyeh_Fossilised_Spines', ['Fossilised_Spines']],
    ['RLYEH_ARMOR_Rlyeh_Mottled_Tendons', ['Mottled_Tendons']],
    ...Array.from({ length: 4 }, (_, i) => [`RLYEH_APPENDAGE_${i}_Rlyeh_SaltScoured_Chitin`, ['SaltScoured_Chitin']] as [string, string[]]),
  ],
  ripper: [
    ['RIPPER_BODY_RUNTIME', ['Aged_Bone', 'Rusted_Blood_Bronze', 'Exposed_Burgundy_Muscle']],
    ['RIPPER_LEG_0_GEOMETRY', ['Aged_Bone']],
    ['RIPPER_LEG_1_GEOMETRY', ['Aged_Bone']],
    ['RIPPER_WEAPON_ARM_GEOMETRY', ['Aged_Bone']],
  ],
  brute: [
    ['HEAD_LowerJaw', ['Old_Bone']],
    ['Rib_Sinew_-1', ['Old_Bone']],
    ['Rib_Sinew_1', ['Old_Bone']],
    ['Shoulder_Spur_-1_1', ['Old_Bone']],
    ['Shoulder_Spur_1_1', ['Old_Bone']],
    ['CLUB_Spike_0', ['Old_Bone']],
  ],
  centipede: [
    ['Head_Mandible_-1', ['Old_Bone']],
    ['Head_Mandible_1', ['Old_Bone']],
    ['Head_Fang_-1', ['Old_Bone']],
    ['Head_Fang_1', ['Old_Bone']],
    ['Head_Forehead_BonePlate', ['Old_Bone']],
    ...Array.from({ length: 9 }, (_, i) => [`SEGMENT_${String(i).padStart(2, '0')}_RUNTIME_MESH`, ['Old_Bone']] as [string, string[]]),
  ],
};

const importedBudgets: Record<AuthoredEnemy, number> = {
  hound: 2700,
  arachnid: 2450,
  rlyeh: 2450,
  ripper: 2600,
  brute: 2900,
  centipede: 3200,
};

function buildImportedFixture(kind: AuthoredEnemy) {
  const root = new THREE.Group();
  const meshes: THREE.Mesh[] = [];
  for (const [nodeName, materials] of importedFixtures[kind]) {
    const node = new THREE.Group();
    node.name = nodeName;
    root.add(node);
    for (const materialName of materials) meshes.push(addMaterialMesh(node, materialName));
  }
  root.updateMatrixWorld(true);
  return { root, meshes };
}

describe('all imported bestiary relief recipes', () => {
  it.each(Object.keys(importedFixtures) as AuthoredEnemy[])(
    'applies the %s anatomy recipe within its triangle budget',
    kind => {
      const { root, meshes } = buildImportedFixture(kind);
      const triangleCount = (geometry: THREE.BufferGeometry) =>
        (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
      const before = meshes.reduce((sum, mesh) => sum + triangleCount(mesh.geometry), 0);

      addAuthoredEnemyRelief(root, kind);

      const metadata = root.userData.authoredRelief as {
        triangles: number;
        applied: number;
        expected: number;
      };
      const after = meshes.reduce((sum, mesh) => sum + triangleCount(mesh.geometry), 0);
      expect(metadata.expected).toBeGreaterThan(0);
      expect(metadata.applied).toBe(metadata.expected);
      expect(metadata.triangles).toBeGreaterThan(0);
      expect(metadata.triangles).toBeLessThanOrEqual(importedBudgets[kind]);
      expect(after).toBeGreaterThan(before);

      for (const mesh of meshes) {
        const position = mesh.geometry.getAttribute('position');
        const normal = mesh.geometry.getAttribute('normal');
        expect(position.count).toBeGreaterThan(0);
        expect(normal.count).toBe(position.count);
        expect(Array.from(position.array).every(Number.isFinite)).toBe(true);
        expect(Array.from(normal.array).every(Number.isFinite)).toBe(true);
      }

      const geometries = meshes.map(mesh => mesh.geometry);
      addAuthoredEnemyRelief(root, kind);
      expect(meshes.map(mesh => mesh.geometry)).toEqual(geometries);
      expect(root.userData.authoredRelief).toEqual(metadata);

      root.traverse(object => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach(material => material.dispose());
        else mesh.material.dispose();
      });
    }
  );
});
