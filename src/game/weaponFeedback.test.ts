import { test,expect } from 'vitest';
import { WEAPON_FEEDBACK,visualMuzzle } from './weaponFeedback';
import { FOCUS_ORDER } from './types';
test('all 8 forms have unique visual markers, bounded flash and distinct muzzle positions',()=>{
 expect(new Set(FOCUS_ORDER.map(k=>WEAPON_FEEDBACK[k].mark)).size).toBe(8);
 for(const k of FOCUS_ORDER){const p=WEAPON_FEEDBACK[k];expect(p.flash).toBeGreaterThan(0);expect(p.flash).toBeLessThan(1.3);expect(p.decay).toBeGreaterThanOrEqual(8);expect(p.maxPixels).toBeGreaterThan(p.minPixels);expect(p.sparks+p.wisps+p.smoke).toBeLessThanOrEqual(14);expect(visualMuzzle(k,0)[2]).toBeLessThan(-.4);}
 expect(visualMuzzle('mercurypistol',0)[0]).toBeLessThan(0);expect(visualMuzzle('mercurypistol',1)[0]).toBeGreaterThan(0);
});
