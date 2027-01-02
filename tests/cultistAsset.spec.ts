import {test,expect} from '@playwright/test';

test('real Cultist GLB loads, preserves weakpoint and respects horde budget',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:4263/cultist-qa',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.setViewportSize({width:960,height:540});await page.goto('http://127.0.0.1:4263/cultist-qa');
 const r=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts'),{defaultSaveData}=await import('/src/game/storage.ts');
  const {loadCultistAsset}=await import('/src/game/cultistAsset.ts');
  const d=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const e=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  const model=await loadCultistAsset();
  const actualMultiPrimitive=model.getObjectByName('CULTIST_BODY_RUNTIME')?.isGroup===true;
  e.startRun(d.runConfig);e.clearEntities();e.playerPos.set(0,0,10);
  for(let i=0;i<8;i++)e.spawnEnemy('cultist',e.playerPos.clone().set(i===0?0:((i%2)?-1:1)*(1+i/3),0,i===0?6:5-i*.45),true);
  for(let i=0;i<100;i++){e.updateEnemyDetail(0,true);if(e.enemies.some(x=>x.bundle.group.getObjectByName('AuthoredCultistGLB')))break;await new Promise(r=>setTimeout(r,20));}
  const visible=e.enemies.filter(x=>x.bundle.group.getObjectByName('AuthoredCultistGLB')?.visible);
  const a=visible[0],root=a?.bundle.group.getObjectByName('AuthoredCultistGLB');
  const wp=root?.getObjectByName('WEAKPOINT_CULTIST_CORE');
  const maxError=wp?wp.getWorldPosition(a.pos.clone()).distanceTo(a.bundle.weakPoint.getWorldPosition(a.pos.clone())):Infinity;
  e.camera.position.copy(e.eyePosition());e.camera.lookAt(0,1.4,6);
  e.renderFrame();e.renderer.getContext?.()?.finish?.();
  window.cultistQA=e;
  return {actualMultiPrimitive,visible:visible.length,maxError,backend:e.backendLabel};
 });
 console.log('CULTIST REAL',r);
 expect(r.actualMultiPrimitive).toBe(true);
 expect(r.visible).toBeGreaterThan(0);expect(r.visible).toBeLessThanOrEqual(1);
 expect(r.maxError).toBeLessThan(.0001);
 expect(errors).toEqual([]);
 await page.screenshot({path:'qa-cultist.png'});
 const restored=await page.evaluate(async()=>{
  const e=window.cultistQA;
  const {loadMidRunSave}=await import('/src/game/storage.ts');
  const front=e.enemies.find(x=>x.bundle.group.getObjectByName('AuthoredCultistGLB')?.visible);
  const oldId=front.id,oldHP=front.hp;
  const rig=e.cultistRigs.get(front.bundle.group);
  const arms=rig.attackArms.map(a=>a.rotation.clone());
  front.chargeState=1;e.updateEnemies(.02);
  const animating=rig.attackArms.some((a,i)=>Math.abs(a.rotation.x-arms[i].x)>.001);
  e.playerPos.set(0,0,-18);e.updateEnemyDetail(0,true);
  const demoted=!rig.detailed&&!front.bundle.group.getObjectByName('AuthoredCultistGLB').visible&&front.bundle.bodyMat!==rig.bodyMat;
  e.playerPos.copy(front.pos).add(front.pos.clone().set(0,0,3));e.updateEnemyDetail(0,true);
  e.saveMidRun();const saved=loadMidRunSave();
  e.resumeMidRun(saved);
  for(let i=0;i<100;i++){e.updateEnemyDetail(0,true);if(e.enemies.some(x=>x.id===oldId&&x.bundle.group.getObjectByName('AuthoredCultistGLB')?.visible))break;await new Promise(r=>setTimeout(r,20));}
  const reloaded=e.enemies.find(x=>x.id===oldId);
  const resumed=!!reloaded?.bundle.group.getObjectByName('AuthoredCultistGLB')?.visible&&reloaded.hp===oldHP;
  e.dispose();return {animating,demoted,resumed};
 });
 console.log('CULTIST LOD/SAVE',restored);
 expect(restored).toEqual({animating:true,demoted:true,resumed:true});
});
