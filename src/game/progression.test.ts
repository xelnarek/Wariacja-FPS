import { followHead, hitsSpine, type Spine } from './centipede';
import { test, expect, vi } from 'vitest';
import { defaultSaveData, loadMidRunSave, recordRun, SeededRandom } from './storage';
import { writeCheckpoint } from './checkpointStore';
import { restoreSlots } from './loadout';
import { segmentVsVerticalCapsuleDistSq } from './physics';
import { pressure } from './director';

test('legacy saves preserve the selected weapon and starter', () => {
  writeCheckpoint(JSON.stringify({schemaVersion:2, runConfig:{hero:'wanderer'},wave:2, hp:23,focusMode:'lance'}));
  const saved = loadMidRunSave()!;
  expect(saved.runConfig.hero).toBe('hunter');
  expect(restoreSlots(saved.focusMode,'daggers').map(s=>s.weapon)).toEqual(['daggers','lance']);
});

test('same run cannot pay out twice even with stale state', () => {
  const store = new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(key:string)=>store.get(key),setItem:(key:string,v:string)=>store.set(key,v)});
  try {
    const initial = defaultSaveData();
    const run = {time:10, score:200, wave:1, kills:1, hero:'hunter' as const,runId:'abc'};
    const first = recordRun(initial,'daily','normal',run);
    const second = recordRun(initial,'daily','normal',run);
    expect(second.essenceEarned).toBe(0);
    expect(second.updated.essence).toBe(first.updated.essence);
  } finally { vi.unstubAllGlobals(); }
});

test('swept hits include fast bolts crossing between frames', () => {
  expect(segmentVsVerticalCapsuleDistSq(-4,1,0,4,1,0,0,.5,1.4,0)).toBe(0);
  expect(segmentVsVerticalCapsuleDistSq(-4,4,0,4,4,0,0,.5,1.4,0)).toBeGreaterThan(1);
});

test('reloading the generator resumes the sequence', () => {
  const r = new SeededRandom(77);
  r.next();
  const copy = new SeededRandom(r.snapshot());
  expect(copy.next()).toBe(r.next());
});

test('pressure releases when surrounded', () => {
  expect(pressure(5,'siege',1,5,false).volleyGap).toBeGreaterThan(pressure(5,'siege',1,0,false).volleyGap);
});


test('spine follows turns, accepts swept hits and ignores shots above the tail', () => {
  const spine: Spine = [];
  for(let i=0;i<100;i++) followHead(spine, {x:Math.min(i,80)/10,y:0,z:Math.max(i-80,0)/10},46,'crypt');
  const tail = spine.at(-1)!;
  expect(tail.x).toBeLessThan(5);
  expect(hitsSpine(spine,{x:8,y:0,z:1.9},{...tail,y:0.45,z:-2},{...tail,y:0.45,z:2},0.1)).toBe(true);
  expect(hitsSpine(spine,{x:8,y:0,z:1.9},{...tail,y:3,z:-2},{...tail,y:3,z:2},0.1)).toBe(false);
});
