import { expect, test } from 'vitest';
import { buildWeaponPreviewRig } from './models';
import { FOCUS_ORDER } from './types';

test('armory framing stays independent of the previous weapon and viewport', () => {
  const rig = buildWeaponPreviewRig('daggers', 'bronze', 'native');
  try {
    rig.fit(2.5);
    const original = rig.group.scale.x;
    for (const mode of FOCUS_ORDER) {
      rig.select(mode, 'bronze', 'native');
      rig.fit(1.3);
      expect(rig.group.scale.x).toBeGreaterThan(0);
      expect(Number.isFinite(rig.group.scale.x)).toBe(true);
    }
    rig.select('daggers', 'bronze', 'native');
    rig.fit(2.5);
    expect(rig.group.scale.x).toBeCloseTo(original, 5);
  } finally {
    rig.dispose();
  }
});
