import {test,expect} from 'vitest';
import {FOCUS_ORDER,FOCUS_META} from './types';
import {EVOLUTION, relicEvolution, secondaryRecipe} from './combat';
test('every relic transforms one secondary attack only from tier two, with a specific readable tradeoff',()=>{
 for(const mode of FOCUS_ORDER){
  expect(relicEvolution(mode,1,[EVOLUTION[mode]])).toBeNull();
  expect(relicEvolution(mode,2,[])).toBeNull();
  const recipe=relicEvolution(mode,2,[EVOLUTION[mode]])!;
  expect(recipe.mode).toBe(mode);
  expect(recipe.description.pl.length).toBeGreaterThan(30);
  expect(recipe.description.en.length).toBeGreaterThan(30);
  expect(recipe.damageScale).toBeLessThanOrEqual(1);
  expect(recipe.cooldownScale).toBeGreaterThanOrEqual(1);
 }
});
test('alternate attacks cannot spend ammo they do not have or consume nonexistent sanity',()=>{
 for(const mode of FOCUS_ORDER){
  const max=FOCUS_META[mode].magSize;
  const r=secondaryRecipe(mode,false,max,100);
  expect(r.ready).toBe(true);
  if(mode==='stormorb'){
   expect(secondaryRecipe(mode,true,max,11).ready).toBe(false);
  } else {
   expect(r.ammoCost).toBeGreaterThan(0);
   expect(secondaryRecipe(mode,true,0,100).ready).toBe(false);
   if(mode!=='daggers'&&mode!=='mercurypistol') expect(secondaryRecipe(mode,false,r.ammoCost-1,100).ready).toBe(false);
   else expect(secondaryRecipe(mode,false,1,100).ammoCost).toBe(1);
  }
  expect(secondaryRecipe(mode,true,max,100).ammoCost).toBeLessThanOrEqual(max);
 }
});
