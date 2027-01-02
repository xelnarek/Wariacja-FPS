import {test,expect} from 'vitest';
import {canReachLoot,SHARD_LIFETIME,SHARD_RANGE,shardSeconds} from './tacticalLoot';
import {resolveKey} from './input';

test('world loot requires proximity, legal floor height and clear path',()=>{
 const loot={x:0,y:0,z:0};
 for(const [x,y,z,blocked,ok] of [[2,0,0,false,true],[SHARD_RANGE+.1,0,0,false,false],[0,2,0,false,false],[0,-.8,0,false,false],[0,0,0,true,false]] as const)
  expect(canReachLoot({x,y,z},loot,SHARD_RANGE,blocked)).toBe(ok);
});
test('shard lifetime cannot be rounded up beyond its actual limit',()=>{
 expect(shardSeconds(0)).toBe(SHARD_LIFETIME);
 expect(shardSeconds(29.6)).toBe(1);
 expect(shardSeconds(30)).toBe(0);
 expect(shardSeconds(35)).toBe(0);
});
test('deliberate shard activation is remappable, and default V is distinct',()=>{
 expect(resolveKey('KeyV')).toBe('KeyV');
 expect(resolveKey('KeyH',{KeyV:'KeyH'})).toBe('KeyV');
 expect(resolveKey('KeyV',{KeyV:'KeyH'})).toBe('');
 expect(resolveKey('KeyT')).toBe('KeyT');
});
