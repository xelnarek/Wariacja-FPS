import {test,expect} from '@playwright/test';

test('live challenge, precision hit volumes and eight non-glowing weapon displays',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:4263/challenge',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.goto('http://127.0.0.1:4263/challenge');
 const result=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts'),{defaultSaveData,loadMidRunSave}=await import('/src/game/storage.ts');
  const {buildWeaponDropModel}=await import('/src/game/models.ts'),{releaseTree}=await import('/src/game/sceneResources.ts');
  const {FOCUS_ORDER}=await import('/src/game/types.ts'),{HOSTILE_SHOT,SPECIAL_KILLS}=await import('/src/game/challengeBalance.ts');
  const THREE=await import('/node_modules/three/build/three.webgpu.js');
  const d=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  engine.startRun({...d.runConfig,mode:'daily',difficulty:'normal'});engine.clearEntities();
  const e=engine;const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  e.playerPos.set(0,0,7);e.yaw=0;e.pitch=0;
  e.spawnEnemy('cultist',v(0,0,0),true);const foe=e.enemies[0];foe.hp=100;foe.maxHp=100;const hp=foe.hp;
  const fire=(y)=>{e.spawnProjectile(v(-3,y,0),v(1,0,0),60,1,true,false,.12,0,1,0xf0be66,1,false,'daggers',0);e.updateProjectiles(.1)};
  fire(2.7);const aboveMiss=foe.hp===hp;fire(.85);const bodyHit=foe.hp<hp;
  e.clearEntities();e.playerPos.set(0,0,0);e.playerVel.set(10,0,0);e.wave=1;
  e.spawnEnemy('squid',v(0,2,-10),true);
  e.fireHostileVolley(e.enemies[0],'squid',v(0,1.6,-10),0x2e8f7b);
  const hostile=e.projectiles.at(-1),vx=hostile.vel.x,speed=hostile.vel.length(),geo=hostile.core.geometry;
  e.playerVel.set(-10,0,0);const dir=hostile.vel.clone();e.updateProjectiles(1/60);
  const fixed=hostile.vel.distanceTo(dir)<.00001;
  e.clearEntities();e.wave=2;
  const displays=[];
  for(const mode of FOCUS_ORDER){
   const spec={weapon:mode,rarity:'ancient',affix:'salt',dmgMult:1,rateMult:1,critAdd:0,dotBonus:0,lifesteal:0};
   const source=e.gauntlet.weaponForms[mode];const group=buildWeaponDropModel(spec,e.tex,source),model=group.userData.weaponMesh;
   let tris=0,glow=false,hands=false;model.traverse(o=>{if(o.name==='HeldGripGlove')hands=true;if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const m of Array.isArray(o.material)?o.material:[o.material])glow ||= (m.emissiveIntensity??0)>0;}});
   const box=new THREE.Box3().setFromObject(model);displays.push({mode,tris,glow,hands,minY:box.min.y,maxY:box.max.y});
   releaseTree(group);
  }
  e.playerPos.set(0,0,7);e.playerVel.set(0,0,0);
  e.spawnWeaponDrop(v(0,0,0),true);const drop=e.weaponDrops[0];
  e.updateWeaponDrops(1/60);e.camera.position.copy(e.eyePosition());e.camera.lookAt(drop.pos.clone().setY(1.40));e.camera.updateMatrixWorld(true);
  e.emitHud();const mark=hud.lootMarks[0];const distant=!!mark&&mark.distance>=5;
  e.saveMidRun();e.resumeMidRun(loadMidRunSave());
  const restored=e.weaponDrops[0];const restoredModel=restored.group.getObjectByName('LootWeaponDisplay');
  e.camera.position.copy(e.eyePosition());e.camera.lookAt(restored.pos.clone().setY(1.40));e.renderFrame();e.renderer.getContext?.()?.finish?.();
  // Render the shipped HUD with the live engine snapshot, including the
  // projected loot label. No mock label or screenshot overlay.
  const {mountHud}=await import('/tests/hudHarness.ts');
  const ui=mountHud();
  const showHud=()=>{e.emitHud();ui.render(hud);};
  showHud();window.challengeQA={e,showHud,ui};
  return {aboveMiss,bodyHit,vx,speed,fixed,geoTris:geo.attributes.position.count/3,displays,distant,restored:!!restoredModel,target:SPECIAL_KILLS,hudTarget:hud.killstreakTarget,backend:e.backendLabel};
 });
 console.log('CHALLENGE',result);
 expect(result.aboveMiss&&result.bodyHit&&result.fixed).toBe(true);
 expect(result.vx).toBeGreaterThan(2);expect(result.speed).toBeCloseTo(19,3);
 expect(result.displays.length).toBe(8);expect(result.displays.every(d=>d.tris>10000&&!d.glow&&!d.hands&&d.minY>1.2&&d.maxY<3.2)).toBe(true);
 expect(result.distant&&result.restored).toBe(true);expect(result.target).toBe(70);expect(result.hudTarget).toBe(70);
 expect(errors).toEqual([]);
 await expect(page.getByText(/◇/).first()).toBeVisible();
 await page.screenshot({path:'qa-loot-reliquary.png'});
 await page.evaluate(()=>{const {e,showHud}=window.challengeQA;const drop=e.weaponDrops[0];e.playerPos.copy(drop.pos).add(e.playerPos.clone().set(0,0,3.8));e.camera.position.copy(e.eyePosition());e.camera.lookAt(drop.pos.clone().setY(1.48));e.updateWeaponDrops(1/60);e.renderFrame();e.renderer.getContext?.()?.finish?.();showHud();});
 await page.screenshot({path:'qa-loot-reliquary-close.png'});
 await page.evaluate(()=>{window.challengeQA.ui.unmount();window.challengeQA.e.dispose()});
});
