import {test,expect} from 'vitest';
import {enemyDetailBudget,selectEnemyDetails,DETAIL_COST} from './enemyLodBudget';
const kinds=['hound','arachnid','rlyeh'] as const;
test('mixed horde shares a total high-detail budget, not three independent limits',()=>{
  const enemies=Array.from({length:48},(_,id)=>({id,kind:kinds[id%3],distanceSq:4+id*.25,detailed:false}));
  for(const quality of ['medium','high','ultra'] as const){
    const limit=enemyDetailBudget(quality,false,false);
    const selected=selectEnemyDetails(enemies,quality,false,false);
    expect(selected.size).toBeLessThanOrEqual(limit.slots);
    expect(enemies.filter(e=>selected.has(e.id)).reduce((sum,e)=>sum+DETAIL_COST[e.kind],0)).toBeLessThanOrEqual(limit.triangles);
    expect(selected.has(0)).toBe(true);
    expect(selected).toEqual(selectEnemyDetails([...enemies].reverse(),quality,false,false));
  }
  expect(selectEnemyDetails(enemies,'ultra',true,false).size).toBe(1);
  expect(selectEnemyDetails(enemies,'ultra',false,true).size).toBe(0);
  expect(selectEnemyDetails(enemies,'low',false,false).size).toBe(0);
});
test('retains existing detail inside exit distance and switches when distance grows',()=>{
  const items=[{id:1,kind:'hound' as const,distanceSq:144,detailed:true},{id:2,kind:'hound' as const,distanceSq:144,detailed:false},{id:3,kind:'arachnid' as const,distanceSq:1,detailed:false}];
  expect([...selectEnemyDetails(items,'high',false,false)]).toEqual([3,1]);
  expect(selectEnemyDetails([{...items[0],distanceSq:170}],'high',false,false).size).toBe(0);
});
test('Cultist GLB uses a single near slot on lower presets and a shared high budget',()=>{
 const horde=Array.from({length:48},(_,id)=>({id,kind:'cultist' as const,distanceSq:4+id,detailed:false}));
 expect([...selectEnemyDetails(horde,'low',true,true)]).toEqual([0]);
 expect(selectEnemyDetails(horde.map(e=>({...e,distanceSq:100})),'low',true,true).size).toBe(0);
 expect(selectEnemyDetails(horde,'high',false,false).size).toBeLessThanOrEqual(2);
 expect(selectEnemyDetails([...horde,{id:99,kind:'hound',distanceSq:1,detailed:false}],'high',false,false).size).toBeLessThanOrEqual(3);
});
