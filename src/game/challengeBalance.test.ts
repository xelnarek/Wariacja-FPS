import {test,expect} from 'vitest';
import {SPECIAL_KILLS,recoverLegacySpecialKills,effectiveRunDamage,rangedLead,weakPointHitRadius,crowdControlScale,HOSTILE_SHOT} from './challengeBalance';
import {enemyHitCapsule,segmentVsVerticalCapsuleDistSq} from './physics';
import {ENEMY_INFO,FOCUS_META,DIFFICULTY_MODS} from './types';
test('special threshold preserves legacy earned kills without inflating percentages',()=>{
 expect(SPECIAL_KILLS).toBe(70);expect(recoverLegacySpecialKills(50)).toBe(6);expect(recoverLegacySpecialKills(100)).toBe(12);
});
test('weapon damage escalation stays meaningful but bounded; difficulties are ordered',()=>{
 expect(effectiveRunDamage(1)).toBe(1);expect(effectiveRunDamage(2)).toBe(1.52); expect(effectiveRunDamage(99)).toBe(2.25);
 expect(FOCUS_META.daggers.damage).toBeLessThan(ENEMY_INFO.cultist.hp);
 expect(DIFFICULTY_MODS.normal.enemySpeed).toBeLessThan(DIFFICULTY_MODS.dread.enemySpeed);
 expect(DIFFICULTY_MODS.normal.enemyDamage).toBeGreaterThan(1);
 expect(crowdControlScale('hound',true)).toBeLessThan(crowdControlScale('hound',false));
});
test('lead is lateral and bounded; distinct fast hostile projectiles do not home',()=>{
 const lead=rangedLead(20,HOSTILE_SHOT.squid.speed,10,0,.72);
 expect(lead.x).toBeGreaterThan(3);expect(lead.x).toBeLessThan(5);expect(lead.z).toBe(0);
 expect(rangedLead(50,20,999,0,1).x).toBeLessThan(8);
 expect(HOSTILE_SHOT.arachnid.speed).toBeGreaterThan(HOSTILE_SHOT.squid.speed);
});
test('capsules stay within visible vertical bounds and weak points are local',()=>{
 const cap=enemyHitCapsule('cultist',0,1.9,.78),pr=.12;
 expect(segmentVsVerticalCapsuleDistSq(-3,1,0,3,1,0,0,cap.bottom,cap.top,0)).toBeLessThan((cap.radius+pr)**2);
 expect(segmentVsVerticalCapsuleDistSq(-3,2.4,0,3,2.4,0,0,cap.bottom,cap.top,0)).toBeGreaterThan((cap.radius+pr)**2);
 expect(weakPointHitRadius('cultist',.26)).toBeLessThan(.35);
 expect(weakPointHitRadius('arachnid',.26)).toBeGreaterThan(weakPointHitRadius('cultist',.26));
});
