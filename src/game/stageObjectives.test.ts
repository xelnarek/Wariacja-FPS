import {test,expect} from 'vitest';
import {stageObjective,objectiveProgress,emptyStageProgress,defenseStatus,canReachPortal,portalDirection,frontalShield,roleApproach,dailyChallenge} from './stageObjectives';
test('four modes require distinct actions; final guardian never bypassed',()=>{
 const p={...emptyStageProgress(),kills:100};
 expect(objectiveProgress(stageObjective('survival','cathedral',1,'combat','elite'),p,false).complete).toBe(true);
 expect(objectiveProgress(stageObjective('bossrush','cathedral',1,'combat','elite'),p,false).complete).toBe(false);
 expect(objectiveProgress(stageObjective('siege','cathedral',1,'combat','elite'),p,false).complete).toBe(false);
 for(const variant of ['elite','precision','endurance'] as const){
  expect(objectiveProgress(stageObjective('daily','cathedral',1,'combat',variant),p,false).complete).toBe(false);
  expect(objectiveProgress(stageObjective('daily','city',5,'boss',variant),p,true).complete).toBe(false);
 }
 expect(objectiveProgress(stageObjective('survival','corridors',1,'secret','elite'),emptyStageProgress(),true).complete).toBe(true);
 expect(dailyChallenge(123)).toBe(dailyChallenge(123));
});
test('seal is charged only inside and uncontested; portal requires reachable floor',()=>{
 const center={x:0,z:0};
 expect(defenseStatus({...center,y:0},center,[]).charging).toBe(true);
 expect(defenseStatus({...center,y:0},center,[{pos:{...center,y:0},hp:4}]).charging).toBe(false);
 expect(defenseStatus({x:8,z:0,y:0},center,[]).charging).toBe(false);
 expect(canReachPortal({x:2,z:0,y:0},center,false)).toBe(true);
 expect(canReachPortal({x:8,z:0,y:0},center,false)).toBe(false);
 expect(canReachPortal({x:0,z:0,y:3},center,false)).toBe(false);
 expect(canReachPortal({...center,y:0},center,true)).toBe(false);
 expect(portalDirection(0,{x:0,z:0},{x:0,z:-10}).direction).toBe('ahead');
 expect(portalDirection(0,{x:0,z:0},{x:0,z:10}).direction).toBe('behind');
});
test('flank roles pick different sides and shield works from the front only',()=>{
 expect(roleApproach('hound',1,0,1,14,0,0).x).toBeLessThan(0);
 expect(roleApproach('hound',2,0,1,14,0,0).x).toBeGreaterThan(0);
 expect(frontalShield(0,0,-1)).toBe(true);
 expect(frontalShield(0,0,1)).toBe(false);
 expect(frontalShield(0,1,0)).toBe(false);
});
