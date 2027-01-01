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
    const model = await loadCentipedeAsset();
    const names: string[] = [];
    let meshCount = 0;
    model.traverse((object) => {
      names.push(object.name);
      if ((object as { isMesh?: boolean }).isMesh) meshCount++;
    });
    return {
      anchors: names.filter((name) => name.startsWith('RUNTIME_SEGMENT_ANCHOR_')).length,
      segmentMeshes: names.filter((name) => name.startsWith('SEGMENT_') && name.endsWith('_RUNTIME_MESH')).length,
      weakPoint: names.includes('WEAKPOINT_EYE'),
      head: names.includes('Head_Skull'),
      meshCount,
    };
  });

  expect(result.anchors).toBe(9);
  expect(result.segmentMeshes).toBe(9);
  expect(result.weakPoint).toBe(true);
  expect(result.head).toBe(true);
  expect(result.meshCount).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});
