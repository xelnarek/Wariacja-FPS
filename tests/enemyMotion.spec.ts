import {test,expect} from '@playwright/test';

test('authored mandibles animate around hinges, death effects use distinct live pools',async({page})=>{
 const errors:string[]=[];page.on('pageerror',err=>errors.push(err.message));
 await page.route('http://127.0.0.1:4263/motion',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.setViewportSize({width:960,height:540});await page.goto('http://127.0.0.1:4263/motion');
 const r=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');const {defaultSaveData}=await import('/src/game/storage.ts');
  const data=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...data.settings,quality:'low',muted:true,controlMode:'pc'},data.runConfig,data.armory,data.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');engine.startRun(data.runConfig);engine.clearEntities();
  engine.playerPos.set(0,0,10);engine.spawnEnemy('centipede',engine.playerPos.clone().set(0,0,4),true);
  for(let i=0;i<200&&!engine.enemies[0].bundle.parts.mandibles;i++)await new Promise(r=>setTimeout(r,20));
  const e=engine.enemies[0],hinges=e.bundle.parts.mandibles;if(hinges?.length!==2)throw Error('authored mandibles unavailable');
  const old=hinges.map(h=>h.rotation.z);engine.updateEnemies(.05);
  const mandibleAngle=hinges.map(h=>h.rotation.z);
  const model=e.bundle.group.getObjectByName('AuthoredCentipedeGLB');
  const err=e.bundle.weakPoint.getWorldPosition(e.pos.clone()).distanceTo(model.getObjectByName('WEAKPOINT_EYE').getWorldPosition(e.pos.clone()));
  const calls=[];for(const name of ['spawnSparks','spawnFireWisps','spawnSmokeBurst','spawnShockwave']){
    const fn=engine[name].bind(engine);engine[name]=(...args)=>{calls.push({name,color:args[1],amount:args[2]});return fn(...args);};
  }
  engine.clearEntities();
  const outcomes={};
  for(const kind of ['wraith','arachnid','brute','paladin','hound']){
    engine.spawnEnemy(kind,engine.playerPos.clone().set(2,0,4),true);
    calls.length=0;engine.damageEnemy(0,9999,false,false);
    outcomes[kind]=calls.slice();
  }
  // Draw actual game world in a close test scene with new Hound material finish.
  engine.clearEntities();engine.spawnEnemy('hound',engine.playerPos.clone().set(0,0,4),true);
  for(let i=0;i<200&&!engine.houndRigs.has(engine.enemies[0].bundle.group);i++)await new Promise(r=>setTimeout(r,20));
  const h=engine.enemies[0];const rig=engine.houndRigs.get(h.bundle.group);if(!rig)throw Error('hound unavailable');
  engine.updateEnemies(.05);engine.camera.position.copy(h.pos).add(engine.playerPos.clone().set(2.6,1.3,2.4));engine.camera.lookAt(h.pos.clone().setY(.74));
  engine.gauntlet.root.visible=false;engine.renderFrame();engine.renderer.getContext?.()?.finish?.();
  window.motionEngine=engine;
  return {old,mandibleAngle,err,outcomes,roughness:rig.bodyMat.roughness,backend:engine.backendLabel};
 });
 console.log('ENEMY MOTION',r);
 expect(r.err).toBeLessThan(.0001);expect(r.mandibleAngle[0]).toBeGreaterThan(r.old[0]);expect(r.mandibleAngle[1]).toBeLessThan(r.old[1]);
 expect(r.outcomes.wraith.some(c=>c.name==='spawnFireWisps'&&c.color===0x56d8bd)).toBe(true);
 expect(r.outcomes.arachnid.some(c=>c.name==='spawnShockwave'&&c.color===0x55c98d)).toBe(true);
 expect(r.outcomes.brute.some(c=>c.name==='spawnSparks'&&c.color===0xd7b08d)).toBe(true);
 expect(r.outcomes.paladin.some(c=>c.name==='spawnSmokeBurst'&&c.color===0x4d4b50)).toBe(true);
 expect(r.outcomes.hound.some(c=>c.name==='spawnSmokeBurst'&&c.color===0x39211f)).toBe(true);
 expect(r.roughness).toBeGreaterThanOrEqual(.56);expect(errors).toEqual([]);
 await page.screenshot({path:'../wariacja-hound-matte.png'});
 await page.evaluate(()=>window.motionEngine.dispose());
});
