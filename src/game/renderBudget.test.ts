import {test,expect} from 'vitest';
import {renderBounds,governResolution,normalizeRenderScale,shadowMapSize} from './renderBudget';
test('resolution request respects software, phone and large display pixel budgets',()=>{
 expect(normalizeRenderScale(9)).toBe(1.5);expect(normalizeRenderScale(NaN)).toBe(1);
 const pc=renderBounds('ultra',false,false,1920,1080,1,1.5);
 expect(pc.max).toBeCloseTo(1.5);expect(pc.min).toBeLessThan(pc.max);
 const phone=renderBounds('ultra',true,false,1080,2340,3,1.5);
 expect(1080*2340*phone.max**2).toBeLessThanOrEqual(2_500_001);
 const low=renderBounds('ultra',false,true,1920,1080,1,1.5);
 expect(1920*1080*low.max**2).toBeLessThanOrEqual(480001);
 expect(shadowMapSize('ultra',false,false)).toBeGreaterThan(shadowMapSize('high',false,true));
});
test('adaptive resolution only changes after sustained bad/good frame time and respects cap',()=>{
 const b={min:.65,max:1.5},s={ratio:1.5,bad:0,good:0};
 let a=s;for(let i=0;i<3;i++)a=governResolution(a,b,24,28);expect(a.ratio).toBe(1.5);
 a=governResolution(a,b,24,28);expect(a.ratio).toBeLessThan(1.5);
 const before=a.ratio;for(let i=0;i<7;i++)a=governResolution(a,b,14,16);expect(a.ratio).toBe(before);
 a=governResolution(a,b,14,16);expect(a.ratio).toBeGreaterThan(before);
 for(let i=0;i<100;i++)a=governResolution(a,b,35,48);expect(a.ratio).toBeGreaterThanOrEqual(b.min);
});

test('Ultra starts at the selected ceiling and recovers after a sustained overload', async () => {
  const {defaultSaveData} = await import('./storage');
  const {settings} = defaultSaveData();
  expect(settings).toMatchObject({quality:'ultra',renderScale:1.5,autoDpr:true});
  const bounds = renderBounds('ultra',false,false,2560,1440,1,1.5);
  expect(bounds.max * 2560).toBe(3840);
  const phone = renderBounds('ultra',true,false,844,390,3,1.5);
  expect(phone).toEqual(renderBounds('ultra',true,false,390,844,3,1.5));
  let state = {ratio:phone.max,good:0,bad:0};
  state = governResolution(state,phone,35,45);
  expect(state.ratio).toBe(phone.max);
  state = governResolution(state,phone,35,44);
  expect(state.ratio).toBeLessThan(phone.max);
  for (let i=0;i<48;i++) state = governResolution(state,phone,16.7,17);
  expect(state.ratio).toBe(phone.max);
});
