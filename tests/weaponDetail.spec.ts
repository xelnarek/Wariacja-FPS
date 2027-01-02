import {test,expect} from '@playwright/test';
const sourceOrigin=process.env.QA_SOURCE_ORIGIN??'http://127.0.0.1:4263';

test('all eight forged relics and their historical projectiles render in the real engine',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(sourceOrigin+'/weapon-detail-qa',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.setViewportSize({width:960,height:540});await page.goto(sourceOrigin+'/weapon-detail-qa');
 await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');
  const {defaultSaveData}=await import('/src/game/storage.ts');
  const {FOCUS_ORDER,FOCUS_META}=await import('/src/game/types.ts');
  const THREE=await import('/node_modules/three/build/three.webgpu.js');
  const d=defaultSaveData();d.armory.sigil='shard';let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  engine.startTraining(d.runConfig);engine.clearEntities();
  const triangles=(g)=> (g.index?.count??g.attributes.position.count)/3;
  window.weaponDetailQA={engine,THREE,FOCUS_ORDER,FOCUS_META,triangles};
 });
 const modes=['daggers','lance','scythe','emberstar','stormorb','halberd','mercurypistol','plaguebell'] as const;
 const results=[];
 for(const mode of modes){
  const r=await page.evaluate(mode=>{
   const {engine:e,THREE,triangles}=window.weaponDetailQA;
   e.clearEntities();e.playerPos.set(0,0,8);e.yaw=0;e.pitch=0;e.recoilPitch=0;
   e.camera.position.copy(e.eyePosition());e.camera.lookAt(0,e.camera.position.y,0);
   e.selectWeapon(mode);e.drawTime=0;e.recoil=0;e.reloadingTimer=0;e.fireCooldown=0;
   e.updateGauntlet(1/60,false);e.scene.updateMatrixWorld(true);
   const form=e.gauntlet.weaponForms[mode];let details=0,modelTriangles=0;
   form.traverse(o=>{if(o.isMesh){modelTriangles+=triangles(o.geometry);if(o.name.startsWith('ForgedRelief_'))details++;}});
   e.fireWeapon();
   const shots=e.projectiles.filter(p=>p.fromPlayer&&p.weaponKind===mode);
   if(!shots.length)throw Error('missing shot '+mode);
   const shot=shots[0],before=[shot.damage,shot.radius,shot.pierce,shot.splashRadius,shot.knockback,shot.vel.length()];
   for(let i=0;i<5;i++)e.updateProjectiles(1/60);
   // Render real simulation positions, not extrapolated paths.
   e.flight.update(e.projectiles,e.camera,540,false,false);
   e.updateGauntlet(.065,false);e.renderFrame();e.renderer.getContext?.()?.finish?.();
   const count=e.scene.getObjectByName('SpellTrailOuter').count;
   const relay=e.projectiles.find(p=>p===shot);
   const unchanged=!!relay&&before.every((x,i)=>Math.abs(x-[relay.damage,relay.radius,relay.pierce,relay.splashRadius,relay.knockback,relay.vel.length()][i])<.001);
   return {mode,details,modelTriangles,coreTriangles:triangles(shot.core.geometry),trail:count,unchanged,backend:e.backendLabel};
  },mode);
  results.push(r);
  await page.screenshot({path:'qa-weapon-'+mode+'.png'});
 }
 console.log(results);
 expect(results.every(r=>r.details>0&&r.modelTriangles>30000&&r.modelTriangles<95000&&r.coreTriangles>900&&r.coreTriangles<3500&&r.trail>0&&r.unchanged)).toBe(true);
 // Controlled side view renders all eight real pooled projectile types at once.
 const flight=await page.evaluate(()=>{
  const {engine:e,THREE,FOCUS_ORDER,FOCUS_META}=window.weaponDetailQA;
  e.clearEntities();e.gauntlet.root.visible=false;
  for(let i=0;i<FOCUS_ORDER.length;i++){
   const k=FOCUS_ORDER[i],row=i%4,col=Math.floor(i/4);
   const origin=new THREE.Vector3(-3.1+col*3.0,.8+row*.65,-1.7);
   const dir=new THREE.Vector3(1,0,0);
   e.spawnProjectile(origin,dir,12,1,true,false,.2,0,1,FOCUS_META[k].color,1,false,k,.8,false);
  }
  for(let i=0;i<13;i++)e.updateProjectiles(1/60);
  e.camera.position.set(0,2.1,5.4);e.camera.lookAt(0,1.8,-1.7);
  const immutable=e.projectiles.map(p=>[p.weaponKind,p.damage,p.radius,p.pierce]);
  e.selectWeapon('daggers');e.gauntlet.root.visible=false;
  e.flight.update(e.projectiles,e.camera,540,false,false);
  e.weaponImpacts.clear();
  for(const p of e.projectiles)e.weaponImpacts.emit(p.weaponKind,p.pos.clone().add(new THREE.Vector3(.26,0,0)),p.vel,p.color,e.elapsed-.09);
  e.weaponImpacts.update(e.elapsed,e.camera,false);
  e.renderFrame();e.renderer.getContext?.()?.finish?.();
  const accentTypes=e.scene.children.filter(o=>o.name.startsWith('SpellTrailAccent_')&&o.visible).map(o=>[o.name,o.count]);
  return {count:e.projectiles.length,unchanged:JSON.stringify(immutable)===JSON.stringify(e.projectiles.map(p=>[p.weaponKind,p.damage,p.radius,p.pierce])),accentTypes,allAccents:e.scene.children.filter(o=>o.name.startsWith('SpellTrailAccent_')).reduce((n,o)=>n+o.count,0)};
 });
 console.log('flight',flight);expect(flight.count).toBe(8);expect(flight.unchanged).toBe(true);
 expect(flight.accentTypes.length).toBeGreaterThanOrEqual(4);expect(flight.allAccents).toBeLessThanOrEqual(240);
 expect(errors).toEqual([]);
 await page.screenshot({path:'qa-weapon-vfx.png'});
 await page.evaluate(()=>window.weaponDetailQA.engine.dispose());
});
