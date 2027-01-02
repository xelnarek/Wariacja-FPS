import {test,expect} from 'vitest';
import {advanceMelee,inMeleeArc,meleeConcurrency,meleeProfile,nearSpawnCandidates} from './meleeAttack';
test('every melee species warns, commits, hits once and recovers independently',()=>{
 for(const kind of ['cultist','rlyeh','hound','mimic','wraith','paladin','flagellant'] as const){
  const p=meleeProfile(kind)!;
  let state={phase:0,remaining:0};
  const first=advanceMelee(state,p,1/60,true,false);
  expect(first.phase).toBe(1);expect(first.began).toBe(true);expect(first.impact).toBe(false);
  state=first;
  let strikes=0,warnings=0;
  for(let i=0;i<Math.ceil((p.windup+p.commit+p.recovery*.7)*60)+2;i++){
   const next=advanceMelee(state,p,1/60,false,false);
   if(next.impact)strikes++;
   if(next.phase===1)warnings++;
   state=next;
  }
  expect(warnings).toBeGreaterThan(10);expect(strikes).toBe(1);
  const cancel=advanceMelee(first,p,1/60,true,true);
  expect(cancel.phase).toBe(0);expect(cancel.impact).toBe(false);expect(cancel.remaining).toBeGreaterThan(0);
 }
});
test('attack arc respects distance and locked facing; flail is explicitly circular',()=>{
 const bite=meleeProfile('hound')!,flail=meleeProfile('flagellant')!;
 expect(inMeleeArc(bite,.9,0,2,0,1)).toBe(true);
 expect(inMeleeArc(bite,.9,2,0,0,1)).toBe(false);
 expect(inMeleeArc(bite,.9,0,-2,0,1)).toBe(false);
 expect(inMeleeArc(bite,.9,0,5,0,1)).toBe(false);
 expect(inMeleeArc(flail,.9,2,0,0,1)).toBe(true);
 expect(meleeConcurrency('normal',1)).toBe(2);expect(meleeConcurrency('nightmare',1)).toBe(3);
 expect(meleeConcurrency('nightmare',.2)).toBe(1);
});
test('near spawns are bounded and never materialize on the player, even near rim',()=>{
 for(const radius of [28,46,64])for(const player of [{x:0,z:0},{x:radius-1,z:0},{x:radius*.65,z:radius*.65}]){
  const pts=nearSpawnCandidates(player,radius,1.3,1.3,17);
  expect(pts.length).toBeGreaterThan(2);
  expect(pts.every(p=>Math.hypot(p.x,p.z)<=radius-1.3-.75+1e-6&&Math.hypot(p.x-player.x,p.z-player.z)>=12)).toBe(true);
 }
});
