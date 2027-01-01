import {test,expect} from 'vitest';
import {backgroundDue,backgroundInterval,TopScores} from './menuBudget';

test('background only is rate limited; transitions and active play are immediate',()=>{
  expect(backgroundInterval('playing',true)).toBe(0);
  expect(backgroundInterval('deathsdoor',false)).toBe(0);
  expect(backgroundDue('title',false,16,false)).toBe(false);
  expect(backgroundDue('title',false,34,false)).toBe(true);
  expect(backgroundDue('title',true,34,false)).toBe(false);
  expect(backgroundDue('title',true,126,false)).toBe(true);
  expect(backgroundDue('paused',false,10,true)).toBe(true);
  expect(backgroundDue('playing',false,0,false)).toBe(true);
});

test('top three lights exactly match stable full sort, including ties and empty frames',()=>{
  const pool=new TopScores(3);
  for(const scores of [[],[1],[2,1],[1,1,1,1],[9,4,8,-2,7,9],Array.from({length:256},(_,i)=>Math.sin(i)*17)]){
    for(const k of [1,2,3]){
      pool.clear();
      scores.forEach((v,i)=>pool.add(i,v,k));
      const expected=scores.map((score,i)=>({score,i})).sort((a,b)=>b.score-a.score).slice(0,k).map(v=>v.i);
      expect(Array.from(pool.indices).filter(i=>i>=0)).toEqual(expected);
    }
  }
});
