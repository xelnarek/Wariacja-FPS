import { test, expect } from '@playwright/test';

test('Grimdark Ripper GLB loads with chest weak point, articulated cleaver and hand-painted maps', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('http://127.0.0.1:4263/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { loadRipperAsset, attachRipperAsset } = await import('/src/game/ripperAsset.ts');
    const model = await loadRipperAsset();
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
    const rig = attachRipperAsset(parent, model);
    if (!rig) throw new Error('Ripper runtime adapter rejected the model structure.');
    rig.weaponArm.rotation.x = -1.08;
    model.updateMatrixWorld(true);
    const weakWorld = new groupConstructor().position;
    rig.weakPoint.getWorldPosition(weakWorld);
    return {
      meshCount, triangles, paintedMaterials,
      bodyName: rig.bodyMat.name,
      weakName: rig.weakPoint.name,
      weakWorld: [weakWorld.x, weakWorld.y, weakWorld.z],
      weaponPivot: rig.weaponArm.name,
      weaponRotation: rig.weaponArm.rotation.x,
      bodyMat: Boolean(rig.bodyMat), weakMat: Boolean(rig.weakMat),
      placeholderHidden: !placeholder.visible,
      hasWeakCore: names.some((name) => name.startsWith('WEAKPOINT_CHEST_CORE')),
      hasCleaver: names.some((name) => name.startsWith('RIPPER_WEAPON_ARM_GEOMETRY')),
    };
  });
  expect(result.meshCount).toBeGreaterThan(5);
  expect(result.meshCount).toBeLessThan(20);
  expect(result.triangles).toBeGreaterThan(100000);
  expect(result.triangles).toBeLessThan(140000);
  expect(result.paintedMaterials).toBeGreaterThanOrEqual(7);
  expect(result.weakName.endsWith('001') ? result.weakName.slice(0, -3) : result.weakName).toBe('WEAKPOINT_CHEST_CORE');
  expect(result.weakWorld[1]).toBeGreaterThan(1.0);
  expect(result.weaponPivot.endsWith('001') ? result.weaponPivot.slice(0, -3) : result.weaponPivot).toBe('RUNTIME_RIPPER_WEAPON_ARM');
  expect(result.weaponRotation).toBeCloseTo(-1.08, 3);
  expect(result.bodyMat).toBe(true); expect(result.weakMat).toBe(true);
  expect(result.placeholderHidden).toBe(true);
  expect(result.hasWeakCore).toBe(true); expect(result.hasCleaver).toBe(true);
  expect(errors).toEqual([]);
});
