import {test,expect} from 'vitest';
import {talentMastery,creditNaturalTalent} from './heroTalents';
import {HERO_ORDER} from './types';
test('only successful natural class triggers advance capped mastery; relic refresh cannot farm it',()=>{
 let n=0;for(let i=0;i<10;i++)n=creditNaturalTalent(n,false);expect(n).toBe(0);
 for(let i=0;i<12;i++)n=creditNaturalTalent(n,true);expect(n).toBe(7);
 for(const hero of HERO_ORDER){const base=talentMastery(hero,0),one=talentMastery(hero,3),max=talentMastery(hero,7);
  expect(base.rank).toBe(0);expect(one.rank).toBe(1);expect(max.rank).toBe(2);
  expect(max.duration).toBeGreaterThan(base.duration);expect(max.duration-base.duration).toBeLessThanOrEqual(1.5);
 }
 expect(talentMastery('hunter',7).crit).toBeCloseTo(.45);
 expect(talentMastery('maiden',7).sanity).toBe(5);
 expect(talentMastery('inquisitor',7).reload).toBeCloseTo(.62);
});
