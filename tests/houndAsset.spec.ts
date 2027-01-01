import { test, expect } from '@playwright/test';

test('High-poly Shadow Hound loads with four live legs, jaw, weak point and hand-painted maps', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('http://127.0.0.1:4263/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { loadHoundAsset, attachHoundAsset } = await import('/src/game/houndAsset.ts');
    const model = await loadHoundAsset();
    const names: string[] = [];
    let meshCount = 0;
    let triangles = 0;
    let paintedMaterials = 0;
    model.traverse((object) => {
      names.push(object.name);
      const mesh = object as unknown as { isMesh?: boolean; geometry?: { index?: { count: number }; attributes: { position: { count: number } } }; material?: unknown };
      if (!mesh.isMesh || !mesh.geometry) return;
      meshCount++;
      triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (materials.some((material) => Boolean((material as { map?: unknown })?.map))) paintedMaterials++;
    });
    const groupConstructor = model.constructor as new () => typeof model;
    const parent = new groupConstructor();
    const placeholder = new groupConstructor();
    parent.add(placeholder);
    const rig = attachHoundAsset(parent, model);
    if (!rig) throw new Error('Hound runtime adapter rejected the model structure.');
    rig.legs.forEach((leg, index) => { leg.rotation.y = 0.1 * (index + 1); });
    rig.jaw.rotation.x = 0.2;
    model.updateMatrixWorld(true);
    const weakWorld = new groupConstructor().position;
    rig.weakPoint.getWorldPosition(weakWorld);
    return {
      meshCount, triangles, paintedMaterials,
      legs: rig.legs.length,
      legNames: rig.legs.map((leg) => leg.name),
      jaw: rig.jaw.name,
      weakPoint: rig.weakPoint.name,
      weakWorld: [weakWorld.x, weakWorld.y, weakWorld.z],
      bodyMat: Boolean(rig.bodyMat), weakMat: Boolean(rig.weakMat),
      placeholderHidden: !placeholder.visible,
    };
  });
  expect(result.meshCount).toBeGreaterThan(8);
  expect(result.meshCount).toBeLessThan(50);
  expect(result.triangles).toBeGreaterThan(150000);
  expect(result.triangles).toBeLessThan(200000);
  expect(result.paintedMaterials).toBeGreaterThanOrEqual(7);
  expect(result.legs).toBe(4);
  expect(result.legNames.map((name) => name.replace(/\.?001$/, ''))).toEqual(['RUNTIME_HOUND_LEG_0','RUNTIME_HOUND_LEG_1','RUNTIME_HOUND_LEG_2','RUNTIME_HOUND_LEG_3']);
  expect(result.jaw.replace(/\.?001$/, '')).toBe('HOUND_JAW_PIVOT');
  expect(result.weakPoint.replace(/\.?001$/, '')).toBe('WEAKPOINT_SPINE_CORE');
  expect(result.weakWorld[1]).toBeGreaterThan(0.9);
  expect(result.bodyMat).toBe(true); expect(result.weakMat).toBe(true);
  expect(result.placeholderHidden).toBe(true);
  expect(errors).toEqual([]);
});
