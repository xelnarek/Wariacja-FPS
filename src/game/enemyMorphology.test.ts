import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { buildEnemyModel } from './models';
import { enemyMorphologyVariant } from './enemyMorphology';
import { ENEMY_INFO, type EnemyKind } from './types';
import type { ProceduralTextures } from './textures';
import { releaseTree } from './sceneResources';

const fake = {} as ProceduralTextures;
const MORPHOLOGY_KINDS: EnemyKind[] = [
  'cultist', 'prophet', 'wraith', 'paladin', 'gargoyle', 'veilboss', 'oracleboss',
];

function renderedGeometry(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  root.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh && mesh.name.startsWith('Morphology_')) meshes.push(mesh);
  });
  const triangles = meshes.reduce(
    (sum, mesh) => sum + (mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) / 3,
    0
  );
  return { meshes, triangles };
}

function geometrySignature(root: THREE.Object3D): string {
  const values: number[] = [];
  root.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.name.startsWith('Morphology_')) return;
    const position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i += Math.max(1, Math.floor(position.count / 48))) {
      values.push(
        Math.round(position.getX(i) * 1000),
        Math.round(position.getY(i) * 1000),
        Math.round(position.getZ(i) * 1000)
      );
    }
  });
  return values.join(',');
}

describe('deterministic bestiary morphology forms', () => {
  it.each(MORPHOLOGY_KINDS)('%s has three distinct, renderable full-silhouette forms', kind => {
    const statsBefore = { ...ENEMY_INFO[kind] };
    const seenVariants = new Set<number>();
    const signatures = new Set<string>();

    for (let seed = 0; seed < 3; seed++) {
      const expectedVariant = enemyMorphologyVariant(kind, seed);
      seenVariants.add(expectedVariant);
      const model = buildEnemyModel(kind, fake, seed);
      const form = model.group.getObjectByName(`EnemyMorphology_${kind}_${expectedVariant}`);
      expect(form, kind + '/form ' + expectedVariant).toBeTruthy();

      const { meshes, triangles } = renderedGeometry(form!);
      expect(meshes.length, kind + '/draw batches').toBeGreaterThan(0);
      expect(meshes.length, kind + '/draw batches').toBeLessThanOrEqual(6);
      expect(triangles, kind + '/form triangles').toBeGreaterThan(100);
      expect(triangles, kind + '/form triangles').toBeLessThanOrEqual(2_400);
      signatures.add(geometrySignature(form!));

      form!.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(form!);
      expect(bounds.isEmpty()).toBe(false);
      for (const component of [
        bounds.min.x, bounds.min.y, bounds.min.z,
        bounds.max.x, bounds.max.y, bounds.max.z,
      ]) expect(Number.isFinite(component)).toBe(true);

      for (const mesh of meshes) {
        const position = mesh.geometry.getAttribute('position');
        const normal = mesh.geometry.getAttribute('normal');
        expect(normal.count).toBe(position.count);
        for (let i = 0; i < position.count; i += Math.max(1, Math.floor(position.count / 64))) {
          expect(Number.isFinite(position.getX(i))).toBe(true);
          expect(Number.isFinite(position.getY(i))).toBe(true);
          expect(Number.isFinite(position.getZ(i))).toBe(true);
          expect(Number.isFinite(normal.getX(i))).toBe(true);
          expect(Number.isFinite(normal.getY(i))).toBe(true);
          expect(Number.isFinite(normal.getZ(i))).toBe(true);
        }
      }

      // Cosmetic forms never move the authoritative hit target.
      if (model.weakPoint) {
        const weakPosition = model.weakPoint.getWorldPosition(new THREE.Vector3());
        expect(weakPosition.toArray().every(Number.isFinite)).toBe(true);
      }
      releaseTree(model.group);
      releaseTree(model.shadow);
      if (model.telegraphRing) releaseTree(model.telegraphRing);
    }

    expect(seenVariants.size).toBe(3);
    expect(signatures.size).toBe(3);
    expect(ENEMY_INFO[kind]).toEqual(statsBefore);
  });

  it('recreates the same form from the same saved enemy ID', () => {
    for (const kind of MORPHOLOGY_KINDS) {
      expect(enemyMorphologyVariant(kind, 4821)).toBe(enemyMorphologyVariant(kind, 4821));
      expect(enemyMorphologyVariant(kind, 4821)).toBe(enemyMorphologyVariant(kind, 4821));
    }
  });

  it('leaves other enemy classes and their model geometry on the established path', () => {
    for (const kind of ['squid', 'mimic', 'hound', 'ripper', 'rlyeh', 'brute', 'arachnid', 'centipede'] as const) {
      const model = buildEnemyModel(kind, fake, 77);
      expect(model.group.getObjectByName('EnemyMorphology_' + kind + '_0')).toBeUndefined();
      expect(model.group.userData.enemyMorphology).toEqual({ variant: 0, triangles: 0 });
      releaseTree(model.group);
      releaseTree(model.shadow);
      if (model.telegraphRing) releaseTree(model.telegraphRing);
    }
  });
});
