import {test,expect} from 'vitest';
import {houndHighBudget,selectHoundDetail} from './houndBudget';
test('high mesh limit never grows with the pack and respects phones/software',()=>{
 expect(houndHighBudget('ultra',false,true)).toBe(0);
 expect(houndHighBudget('high',true,false)).toBe(0);
 expect(houndHighBudget('ultra',true,false)).toBe(1);
 expect(houndHighBudget('high',false,false)).toBe(2);
 const pack=Array.from({length:48},(_,id)=>({id,distanceSq:(id+1)**2,detailed:false}));
 expect([...selectHoundDetail(pack,2)]).toEqual([0,1]);
 expect(selectHoundDetail(pack,0).size).toBe(0);
 expect([...selectHoundDetail([{id:1,distanceSq:144,detailed:true},{id:2,distanceSq:144,detailed:false}],3)]).toEqual([1]);
});
