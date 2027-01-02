import {test,expect} from '@playwright/test';
const src=process.env.QA_SOURCE_ORIGIN??'http://127.0.0.1:4263';

test('melee attacks use real warnings, locked direction, a single impact and recovery',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(src+'/combat-intent',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.goto(src+'/combat-intent');
 await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');
  const {defaultSaveData,loadMidRunSave}=await import('/src/game/storage.ts');
  const {meleeProfile}=await import('/src/game/meleeAttack.ts');
  const THREE=await import('/node_modules/three/build/three.webgpu.js');
  const d=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  engine.startRun({...d.runConfig,mode:'daily'});engine.clearEntities();
  const reset=(kind,distance)=>{
   engine.clearEntities();engine.playerPos.set(0,0,7);engine.hp=engine.maxHp;engine.ward=0;engine.veilActive=false;engine.invulnTimer=0;
   engine.spawnEnemy(kind,new THREE.Vector3(0,kind==='wraith'?1.5:0,7-distance),true);
   const foe=engine.enemies[0];foe.actionTimer=0;
   if(kind==='mimic')foe.mimicRevealed=true;
   if(kind==='paladin'){foe.shielded=false;foe.phaseCycle=3.5;}
   return foe;
  };
  window.qa={engine,THREE,reset,meleeProfile,loadMidRunSave};
 });
 const results=[];
 for(const kind of ['cultist','rlyeh','hound','mimic','wraith','paladin','flagellant']){
  const r=await page.evaluate(kind=>{
   const {engine:e,reset,meleeProfile}=window.qa,p=meleeProfile(kind);
   const startDist=kind==='hound'?3.65:kind==='rlyeh'?3.15:2.6;
   let foe=reset(kind,startDist),hp=e.hp;
   e.updateEnemies(1/60);
   if(foe.chargeState!==1)throw Error('warning missing '+kind);
   const ring=foe.bundle.telegraphRing.visible,dir=foe.chargeDir.clone();
   // During the warning no damage is allowed, and turning the player sideways
   // cannot steer a committed attack. Move completely out of its sector.
   for(let i=0;i<Math.floor(p.windup*60*.45);i++)e.updateEnemies(1/60);
   const noEarly=e.hp===hp;e.playerPos.set(6,0,7);
   for(let i=0;i<Math.ceil((p.windup+p.commit+.15)*60);i++)e.updateEnemies(1/60);
   const evaded=e.hp===hp,locked=foe.chargeDir.distanceTo(dir)<.00001;
   foe=reset(kind,startDist);hp=e.hp;e.updateEnemies(1/60);
   let warned=foe.bundle.telegraphRing.visible, hits=0, hpPrev=hp;
   // Normal contact distance is inside each configured damaging reach.
   // Preserve the locked facing and move into the actual attack arc.
   e.playerPos.set(0,0,foe.pos.z+foe.radius+1.24);
   for(let i=0;i<Math.ceil((p.windup+p.commit+.2)*60);i++){
    e.invulnTimer=0;e.updateEnemies(1/60);
    if(e.hp<hpPrev){hits++;hpPrev=e.hp;}
   }
   const recovered=foe.chargeState===0&&!foe.bundle.telegraphRing.visible&&foe.actionTimer>0;
   return {kind,ring,noEarly,evaded,locked,warned,hits,recovered,damage:hp-e.hp};
  },kind);results.push(r);
 }
 console.log('MELEE',results);
 expect(results.every(x=>x.ring&&x.noEarly&&x.evaded&&x.locked&&x.warned&&x.hits===1&&x.recovered&&x.damage>0)).toBe(true);
 const ripper=await page.evaluate(()=>{
  const {engine:e,reset,loadMidRunSave,THREE}=window.qa;let foe=reset('ripper',7);
  foe.phaseCycle=2.19;e.updateEnemies(.02);
  for(let i=0;i<20;i++)e.updateEnemies(1/60);
  const old=foe.chargeDir.clone(),warn=foe.bundle.telegraphRing.visible&&foe.bundle.parts.lane.visible;
  e.saveMidRun();e.resumeMidRun(loadMidRunSave());
  foe=e.enemies.find(x=>x.kind==='ripper');const saved=foe.chargeDir.distanceTo(old)<.00001;
  e.playerPos.set(6,0,7);e.invulnTimer=0;const hp=e.hp;
  for(let i=0;i<60&&foe.chargeState!==2;i++)e.updateEnemies(1/60);
  const charging=foe.chargeState===2;
  const hidden=!foe.bundle.telegraphRing.visible&&!foe.bundle.parts.lane.visible;
  const facing= Math.abs(Math.sin(foe.bundle.group.rotation.y)-old.x)<.001&&Math.abs(Math.cos(foe.bundle.group.rotation.y)-old.z)<.001;
  const locked=foe.chargeDir.distanceTo(old)<.00001;
  for(let i=0;i<Math.ceil(.8*60);i++)e.updateEnemies(1/60);
  return {warn,saved,charging,hidden,facing,locked,evaded:e.hp===hp};
 });
 console.log('RIPPER',ripper);expect(Object.values(ripper).every(Boolean)).toBe(true);
 const spawn=await page.evaluate(()=>{
  const {engine:e}=window.qa;e.clearEntities();e.playerPos.set(0,0,0);e.elapsed=12;e.wave=1;e.spawnTimer=0;
  e.updateSpawnDirector(1/60);
  return e.enemies.map(x=>Math.hypot(x.pos.x,x.pos.z));
 });
 expect(spawn.length).toBeGreaterThan(0);expect(spawn.every(d=>d>=12&&d<=22)).toBe(true);
 await page.evaluate(async()=>{
  const {engine:e,reset}=window.qa;const f=reset('ripper',6);
  for(let i=0;i<500&&!f.bundle.group.getObjectByName('AuthoredRipperGLB');i++)await new Promise(r=>setTimeout(r,20));
  if(!f.bundle.group.getObjectByName('AuthoredRipperGLB'))throw Error('authored model not attached');
  f.phaseCycle=2.4;e.updateEnemies(.02);
  e.camera.position.copy(e.eyePosition());e.camera.lookAt(f.pos.x,1.1,f.pos.z);e.renderFrame();e.renderer.getContext?.()?.finish?.();
 });
 await page.screenshot({path:'qa-ripper-warning.png'});
 expect(errors).toEqual([]);
 await page.evaluate(()=>window.qa.engine.dispose());
});
