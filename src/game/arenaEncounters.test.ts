import {test,expect} from 'vitest';
import {openingPack,partnerFor,completionReward,threatResponse} from './arenaEncounters';
test('each biome owns its signature pack with focused boss escorts and siege pressure',()=>{
 const packs=['cathedral','corridors','port','crypt'].map(loc=>openingPack(loc as 'cathedral','survival',false));
 expect(new Set(packs.map(p=>p.join(','))).size).toBe(4);
 expect(openingPack('port','bossrush',false)).toHaveLength(2);
 expect(openingPack('crypt','siege',false)).toContain('brute');
 expect(openingPack('hub','siege',false)).toEqual([]);
 expect(partnerFor('corridors','hound')).toBe('ripper');expect(partnerFor('port','squid')).toBe('rlyeh');
});
test('rewards match the completed objective rather than a universal multiplier',()=>{
 expect(completionReward('precision',3,false).tokens).toBe(1);
 expect(completionReward('elite',3,false).weapon).toBe(true);
 expect(completionReward('endurance',3,false).hp).toBe(14);
 expect(completionReward('secret',3,true).ward).toBe(1);
 expect(completionReward('secret',3,false).ward).toBe(0);
 expect(completionReward('defend',3,false).ward).toBe(1);
 expect(completionReward('guardian',3,false).obols).toBe(0);
});
test('attack hints arise from actual telegraphs rather than proximity alone',()=>{
 expect(threatResponse('ripper',1,5,false)).toBe('side');
 expect(threatResponse('flagellant',1,.4,false)).toBe('back');
 expect(threatResponse('cultist',0,1,false)).toBeUndefined();
 expect(threatResponse('squid',0,.3,false)).toBe('cover');
 expect(threatResponse('oracleboss',0,.3,true)).toBeUndefined();
});
