import {test,expect} from 'vitest';
import {FOCUS_ORDER} from './types';
import {TRAIL_STYLE,TrailHistory,trailSegmentStyle,cappedTrailDiameter} from './spectralTrail';
test('each weapon has a distinct bounded trail signature',()=>{
 expect(new Set(FOCUS_ORDER.map(k=>TRAIL_STYLE[k].shape)).size).toBe(8);
 for(const k of FOCUS_ORDER){
  const s=TRAIL_STYLE[k];expect(s.seconds).toBeGreaterThan(.07);expect(s.seconds).toBeLessThanOrEqual(.35);
  expect(s.width).toBeGreaterThan(0);expect(s.width).toBeLessThan(.25);
  const recent=trailSegmentStyle(s,0),old=trailSegmentStyle(s,1);
  expect(recent.brightness).toBeGreaterThan(old.brightness);
  expect(recent.width).toBeGreaterThan(old.width);
 }
});
test('bending trails use actual recorded positions and age rather than extrapolating across corners',()=>{
 const h=new TrailHistory();
 h.push(0,0,0,0);h.push(.05,1,0,0);h.push(.10,1,0,1);h.push(.15,1,1,1);
 const result:number[][]=[];h.visit(.16,.3,(x,y,z,age)=>result.push([x,y,z,age]));
 expect(result.map(p=>p.slice(0,3))).toEqual([[1,1,1],[1,0,1],[1,0,0],[0,0,0]]);
 const cropped:number[][]=[];h.visit(.16,.07,(x,y,z)=>cropped.push([x,y,z]));
 expect(cropped).toEqual([[1,1,1],[1,0,1]]);
 for(let i=0;i<100;i++)h.push(.2+i*.02,i,0,0);
 expect(h.size).toBeLessThanOrEqual(24);
 h.clear();expect(h.size).toBe(0);
});

test('near-lens pulse never exceeds a bounded projected footprint',()=>{expect(cappedTrailDiameter(1,.5,.002,34,.42)).toBeCloseTo(.034);expect(cappedTrailDiameter(1,100,.002,34,.42)).toBe(.42);});
