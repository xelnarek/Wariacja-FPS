import {test,expect} from '@playwright/test';

test('mode objectives, physical gates, stage transitions and checkpoints',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:4263/mode-flow',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.goto('http://127.0.0.1:4263/mode-flow');
 const result=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts'),{defaultSaveData,loadMidRunSave}=await import('/src/game/storage.ts');
  const {resolveCircleVsArenaCollider}=await import('/src/game/physics.ts');
  const {mountHud}=await import('/tests/hudHarness.ts');
  const THREE=await import('/node_modules/three/build/three.webgpu.js');
  const d=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const e=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  const config={...d.runConfig,difficulty:'normal'};
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const start=(mode,style='cathedral')=>{e.settings={...e.settings,arenaStyle:style};e.startRun({...config,mode});e.clearEntities();e.playerPos.set(0,0,7);};
  const kill=(kind,precision=false)=>{
   e.spawnEnemy(kind,v(0,0,9),true);e.damageEnemy(e.enemies.length-1,9999,precision,false,false,undefined,undefined,0,precision);
   e.updateStageObjective(0);
  };
  const walkGate=()=>{const p=e.arena.portalGroup.position;e.playerPos.set(p.x,0,p.z);e.enterPortal();};
  start('survival');
  const hunt=e.goalDefinition();
  e.saveMidRun();const legacy=loadMidRunSave();
  for(const key of ['stageGuardians','stageSeconds','stageHold','stagePrecision','stageElite'])delete legacy.checkpoint.state[key];
  legacy.checkpoint.state.stageKills=3;
  e.resumeMidRun(legacy);
  const legacyKeepsKills=e.stageKills===3&&e.stageHold===0&&!e.portalActive;
  e.stageKills=0;
  for(let i=0;i<hunt.target-1;i++)kill('cultist');
  const blockedBefore=!e.portalActive;
  kill('cultist');const huntOpen=e.portalActive;
  e.enterPortal();const distantBlocked=e.phase==='playing';
  walkGate();const nearAccepted=e.phase==='circlemap';
  e.chooseVow('hush');const next=e.circleNodes.find(n=>n.available&&n.nodeType==='relic');
  const currentWeapon=e.focusMode;
  e.selectCircleNode(next.id);const transitioned=e.settings.arenaStyle==='port'&&e.stageKills===0&&!e.portalActive&&e.focusMode===currentWeapon&&e.journey.path.at(-1)===next.id;
  e.saveMidRun();e.resumeMidRun(loadMidRunSave());
  const routeSaved=e.journey.path.at(-1)===next.id&&e.settings.arenaStyle==='port';
  start('bossrush');
  for(let i=0;i<20;i++)kill('cultist');
  const notFromOrdinaryKills=!e.portalActive;
  for(let i=0;i<190;i++)e.updateStageObjective(1/60);
  e.updateSpawnDirector(1/60);
  const guardian=e.enemies.find(x=>x.kind==='veilboss'||x.kind==='oracleboss');
  const guardianSpawned=!!guardian;
  e.damageEnemy(e.enemies.indexOf(guardian),9999,false,false);
  const guardianOpen=e.portalActive&&e.stageGuardians===1;
  start('siege');const siege=e.goalDefinition(),center={...e.sealCenter};
  e.playerPos.set(center.x+10,0,center.z);
  for(let i=0;i<60;i++)e.updateStageObjective(1/60);
  const outside=e.stageHold===0;
  e.playerPos.set(center.x,0,center.z);e.spawnEnemy('cultist',v(center.x,0,center.z),true);
  for(let i=0;i<60;i++)e.updateStageObjective(1/60);
  const contested=e.stageHold===0;
  e.damageEnemy(0,9999,false,false);
  for(let i=0;i<240;i++)e.updateStageObjective(1/60);
  const partial=e.stageHold;e.saveMidRun();e.resumeMidRun(loadMidRunSave());
  const holdSaved=Math.abs(partial-e.stageHold)<1e-4&&!e.portalActive;
  for(let i=e.stageKills;i<siege.killTarget;i++)kill('cultist');
  const killsAlone=!e.portalActive;
  for(let i=0;i<Math.ceil((siege.target+1)*60);i++)e.updateStageObjective(1/60);
  const sealOpen=e.portalActive&&e.stageHold>=siege.target;
  const reward=e.ward;e.updateStageObjective(1);const rewardOnce=e.ward===reward;
  const daily=[];
  for(const seed of [0,1,2]){
   start('daily');e.currentSeed=seed;
   const obj=e.goalDefinition();
   for(let i=0;i<obj.killTarget;i++)kill('cultist');
   const needsMore=!e.portalActive;
   if(obj.kind==='precision')for(let i=0;i<obj.target;i++)kill('cultist',true);
   if(obj.kind==='elite')for(let i=0;i<obj.target;i++)kill('flagellant');
   if(obj.kind==='endurance')for(let i=0;i<Math.ceil((obj.target+1)*60);i++)e.updateStageObjective(1/60);
   const completed=e.portalActive;
   const reward=obj.kind==='precision'?e.altarTokens>0:obj.kind==='elite'?e.weaponDrops.length>0:true;
   const lootBefore=e.weaponDrops.length,obolsBefore=e.obols,tokensBefore=e.altarTokens;
   e.updateStageObjective(2);
   const oneTime=lootBefore===e.weaponDrops.length&&obolsBefore===e.obols&&tokensBefore===e.altarTokens;
   e.saveMidRun();e.resumeMidRun(loadMidRunSave());daily.push({kind:obj.kind,needsMore,completed,reward,oneTime,restore:e.goalDefinition().kind===obj.kind&&e.portalActive});
  }
  start('survival','city');e.spawnEnemy('oracleboss',v(0,4.9,0),true);
  e.damageEnemy(0,9999,false,false);
  const final=e.journey.finished&&e.portalActive;
  e.simulate(1/60);
  const finalNotRemote=e.phase==='playing';
  walkGate();const finalAccept=e.phase==='circlemap';
  const gates=[];
  for(const loc of ['hub','cathedral','corridors','port','crypt','city']){
   start('survival',loc);const p=e.arena.portalGroup.position;
   const safe=Math.hypot(p.x,p.z)<e.arenaRadius-4&&!e.arena.colliders.some(c=>resolveCircleVsArenaCollider(p.x,p.z,0,2.4,.85,c));
   gates.push({loc,safe,visible:e.arena.portalGroup.visible});
  }
  const openings=[];
  for(const loc of ['cathedral','corridors','port','crypt']){
   e.settings={...e.settings,arenaStyle:loc};e.startRun({...config,mode:'survival'});
   openings.push(e.enemies.map(x=>x.kind).join(','));
  }
  const differentOpenings=new Set(openings).size===4;
  start('survival');e.spawnEnemy('ripper',v(0,0,1),true);
  const charger=e.enemies[0];charger.phaseCycle=2.4;e.updateEnemies(.02);e.emitHud();
  const actualHint=hud.attackWarning?.kind==='ripper'&&hud.attackWarning?.response==='side';
  // Real siege HUD + visible ritual seal, no rendered mock-ups.
  start('siege');e.playerPos.set(e.sealCenter.x+4,0,e.sealCenter.z+9);
  e.updateStageObjective(0);e.camera.position.copy(e.eyePosition());e.camera.lookAt(v(e.sealCenter.x,0,e.sealCenter.z));
  e.renderFrame();e.renderer.getContext?.()?.finish?.();e.emitHud();const ui=mountHud();ui.render(hud);window.modeQA={e,ui,THREE,config};
  return {differentOpenings,actualHint,legacyKeepsKills,blockedBefore,huntOpen,distantBlocked,nearAccepted,transitioned,routeSaved,notFromOrdinaryKills,guardianSpawned,guardianOpen,outside,contested,holdSaved,killsAlone,sealOpen,rewardOnce,daily,final,finalNotRemote,finalAccept,gates,backend:e.backendLabel};
 });
 console.log('MODE FLOW',JSON.stringify(result));
 for(const [key,value] of Object.entries(result))if(typeof value==='boolean')expect(value,key).toBe(true);
 expect(result.daily.every(x=>x.needsMore&&x.completed&&x.reward&&x.oneTime&&x.restore)).toBe(true);
 expect(result.gates.every(x=>x.safe&&x.visible)).toBe(true);
 expect(errors).toEqual([]);
 await expect(page.getByText('Utrzymaj Pieczęć',{exact:true})).toBeVisible();
 await page.screenshot({path:'qa-siege-objective.png'});
 await page.evaluate(async()=>{
  const {e,ui,THREE,config}=window.modeQA;e.settings={...e.settings,arenaStyle:'cathedral'};e.startRun({...config,mode:'survival'});
  e.clearEntities();e.playerPos.set(0,0,7);e.yaw=0;e.pitch=0;
  e.spawnEnemy('ripper',new THREE.Vector3(0,0,1),true);
  const foe=e.enemies[0];for(let i=0;i<500&&!foe.bundle.group.getObjectByName('AuthoredRipperGLB');i++)await new Promise(r=>setTimeout(r,20));
  if(!foe.bundle.group.getObjectByName('AuthoredRipperGLB'))throw Error('authored model not loaded');
  foe.phaseCycle=2.4;e.updateEnemies(.02);
  e.camera.position.copy(e.eyePosition());e.camera.lookAt(foe.pos.clone().setY(1.2));
  e.renderFrame();e.renderer.getContext?.()?.finish?.();
  e.locationIntroBanner=null;e.banner=null;e.narratorCaption=null;
  let snapshot;const old=e.callbacks.onHudUpdate;e.callbacks.onHudUpdate=h=>{snapshot=h;old(h)};e.emitHud();e.callbacks.onHudUpdate=old;ui.render(snapshot);
 });
 await expect(page.getByText('UNIK W BOK',{exact:true})).toBeVisible();
 await page.screenshot({path:'qa-threat-warning.png'});
 await page.evaluate(()=>{window.modeQA.ui.unmount();window.modeQA.e.dispose()});
});
