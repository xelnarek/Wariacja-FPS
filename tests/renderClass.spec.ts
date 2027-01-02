import {test,expect} from '@playwright/test';

test('natural class progression survives checkpoint and actual high post graph compiles on WebGL2 software',async({page})=>{
 await page.route('http://127.0.0.1:4263/render-class',r=>r.fulfill({contentType:'text/html',body:'<div id="game" style="width:640px;height:360px"></div>'}));
 await page.goto('http://127.0.0.1:4263/render-class');
 const result=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');
  const {defaultSaveData,loadMidRunSave}=await import('/src/game/storage.ts');
  const {attachPostProcessing}=await import('/src/game/engineRenderer.ts');
  const {talentMastery}=await import('/src/game/heroTalents.ts');
  const data=defaultSaveData();
  const config={...data.runConfig,hero:'hunter',mode:'daily'};
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  let hud;
  const e=new Replay(document.querySelector('#game'),{...data.settings,quality:'low',muted:true,controlMode:'pc'},config,data.armory,data.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  e.startRun(config);e.clearEntities();
  const dodge=()=>{
    e.elapsed+=12;e.dashCooldown=0;e.invulnTimer=0;
    for(const enemy of e.enemies){
      enemy.pos.copy(e.playerPos).add(e.playerPos.clone().set(2.4,0,0));
      enemy.chargeState=0;enemy.actionTimer=0;enemy.staggerTimer=0;
    }
    for(let i=0;i<5;i++)e.updateEnemies(1/60);
    if(e.enemies[0].chargeState!==1||e.enemies[0].actionTimer>.32)throw Error('real threat missing');
    e.triggerDash();
  };
  e.spawnEnemy('hound',e.playerPos.clone().add(e.playerPos.clone().set(1,0,0)),true);
  dodge();dodge();
  e.activateTalent('hunter',true);
  if(e.talentActivations!==2)throw Error('relic incorrectly advanced rank');
  dodge();
  if(e.talentActivations!==3)throw Error('rank II failed');
  e.saveMidRun();const saved=loadMidRunSave();e.resumeMidRun(saved);
  if(e.talentActivations!==3)throw Error('lost mastery');
  for(let i=0;i<4;i++)dodge();
  e.ammoMap[e.focusMode]=5;e.reloadingTimer=0;e.fireCooldown=0;e.inLight=false;e.campCritBonus=0;e.bloodfuryRemaining=0;
  e.fireWeapon();
  const ours=e.projectiles.filter(p=>p.fromPlayer).at(-1);
  const mastery=talentMastery('hunter',e.talentActivations);
  const oldPose=e.gauntlet.root.position.clone();e.applyLook(100,50);e.updateGauntlet(1/60,false);
  const moved=e.gauntlet.root.position.distanceTo(oldPose)>0;
  const pp=attachPostProcessing(e.renderer,e.scene,e.camera,'high',false);
  if(!pp.postProcessing)throw Error('high graph unavailable');
  // Exercise the real compiled TSL post graph on the software adapter.
  pp.postProcessing.render();
  e.renderer.getContext?.()?.finish?.();
  const out={activations:e.talentActivations,rank:mastery.rank,crit:ours?.effects.critChance??0,moved,post:true,backend:e.backendLabel,software:e.isSoftwareGl};
  pp.postProcessing.dispose();
  e.dispose();return out;
 });
 console.log(result);
 expect(result.activations).toBe(7);expect(result.rank).toBe(2);expect(result.crit).toBeGreaterThanOrEqual(.45-.00001);
 expect(result.moved).toBe(true);expect(result.post).toBe(true);
});
