import { test, expect } from '@playwright/test';

test('Draco centipede GLB exposes all runtime pivots and the weak point', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // The test server exposes Vite source on 4263 and the production PWA on 4262.
  await page.goto('http://127.0.0.1:4263/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { loadCentipedeAsset } = await import('/src/game/centipedeAsset.ts');
    const { attachCentipedeAsset } = await import('/src/game/centipede.ts');
    const model = await loadCentipedeAsset();
    const names: string[] = [];
    let meshCount = 0;
    let paintedMaterials = 0;
    let eyeWorldZ = 0;
    const eye = model.getObjectByName('WEAKPOINT_EYE');
    model.updateMatrixWorld(true);
    if (eye) eyeWorldZ = eye.matrixWorld.elements[14];
    const GroupConstructor = model.constructor as new () => typeof model;
    const parent = new GroupConstructor();
    const rig = attachCentipedeAsset(parent, model);
    if (!rig) throw new Error('Blender centipede pivots/materials were not accepted by the runtime adapter.');
    const spine = Array.from({ length: 9 }, (_, i) => ({ x: 0, y: 0, z: -0.68 * (i + 1) }));
    rig.update(spine, 0.5);
    model.traverse((object) => {
      names.push(object.name);
      if ((object as { isMesh?: boolean }).isMesh) {
        meshCount++;
        const mesh = object as unknown as { material: { map?: unknown } | Array<{ map?: unknown }> };
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (materials.some((material) => Boolean(material.map))) paintedMaterials++;
      }
    });
    return {
      anchors: names.filter((name) => name.startsWith('RUNTIME_SEGMENT_ANCHOR_')).length,
      visibleAnchors: names.filter((name) => name.startsWith('RUNTIME_SEGMENT_ANCHOR_') && objectVisible(model, name)).length,
      segmentMeshes: names.filter((name) => name.startsWith('SEGMENT_') && name.endsWith('_RUNTIME_MESH')).length,
      weakPoint: names.includes('WEAKPOINT_EYE'),
      head: names.includes('Head_Skull'),
      eyeWorldZ,
      meshCount,
      paintedMaterials,
      bodyMat: Boolean(rig.bodyMat),
      weakMat: Boolean(rig.weakMat),
    };

    function objectVisible(root: { getObjectByName: (name: string) => { visible: boolean } | undefined }, name: string) {
      return Boolean(root.getObjectByName(name)?.visible);
    }
  });

  expect(result.anchors).toBe(9);
  expect(result.segmentMeshes).toBe(9);
  expect(result.visibleAnchors).toBe(9);
  expect(result.eyeWorldZ).toBeGreaterThan(0.55);
  expect(result.bodyMat).toBe(true);
  expect(result.weakMat).toBe(true);
  expect(result.weakPoint).toBe(true);
  expect(result.head).toBe(true);
  expect(result.meshCount).toBeGreaterThan(20);
  expect(result.paintedMaterials).toBeGreaterThanOrEqual(6);
  expect(errors).toEqual([]);
});
