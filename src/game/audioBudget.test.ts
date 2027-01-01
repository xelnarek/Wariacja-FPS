import { test, expect } from 'vitest';
import { audioLevel,CueBudget } from './audioBudget';
test('audio volume clamps and reserves one warning voice for charge',()=>{
 expect(audioLevel(NaN,.35)).toBe(.35);expect(audioLevel(-1)).toBe(0);expect(audioLevel(3)).toBe(1);
 const b=new CueBudget();expect(b.tryStart('bolt',0)).toBe(true);expect(b.tryStart('bolt',.01)).toBe(false);expect(b.tryStart('bolt',.13)).toBe(true);expect(b.tryStart('bolt',.26)).toBe(true);expect(b.tryStart('bolt',.4)).toBe(false);expect(b.tryStart('charge',.4)).toBe(true);expect(b.tryStart('charge',.8)).toBe(false);b.finish();expect(b.tryStart('charge',.8)).toBe(true);
});
