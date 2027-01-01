import {test,expect} from '@playwright/test';

test('authored Hound pack shares geometry, preserves hit points, animates, and caps full detail',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:4263/hound-pack',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.setViewportSize({width:960,height:540});await page.goto('http://127.0.0.1:4263/hound-pack');
 const r=await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');
  const {defaultSaveData}=await import('/src/game/storage.ts');
  const {loadHoundHighTemplate,warmHoundAsset}=await import('/src/game/houndAsset.ts');
  const {releaseTree}=await import('/src/game/sceneResources.ts');
  const data=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...data.settings,quality:'low',muted:true,controlMode:'pc'},data.runConfig,data.armory,data.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  await warmHoundAsset();engine.startRun(data.runConfig);engine.clearEntities();engine.playerPos.set(0,0,10);
  const positions=[[-1.4,6],[1.4,5.4],[-3.8,3],[3.8,2],[-5,1],[5,1]];
  const start=performance.now();
  for(const [x,z] of positions)engine.spawnEnemy('hound',engine.playerPos.clone().set(x,0,z),true);
  for(let i=0;i<200&&!engine.enemies.every(e=>engine.houndRigs.has(e.bundle.group));i++)await new Promise(r=>setTimeout(r,10));
  if(!engine.enemies.every(e=>engine.houndRigs.has(e.bundle.group)))throw Error('not all Hounds attached');
  const attachMs=performance.now()-start;
  const count=model=>{let n=0;model.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;});return n;};
  const getModel=e=>e.bundle.group.getObjectByName('AuthoredHoundGLB');
  const lowCounts=engine.enemies.map(e=>count(getModel(e)));
  const high=await loadHoundHighTemplate();engine.houndHighTemplate=high;
  const highTriangles=count(high);
  // Exercise the real GPU-independent quality selection and rig switches on a
  // software adapter; this is not a hardware performance claim.
  engine.isSoftwareGl=false;engine.settings.quality='high';engine.updateHoundDetail(0,true);
  const highCounts=engine.enemies.map(e=>count(getModel(e)));
  const detailed=engine.enemies.filter(e=>engine.houndRigs.get(e.bundle.group).detailed);
  const maxError=Math.max(...engine.enemies.map(e=>{const rig=engine.houndRigs.get(e.bundle.group);const old=e.bundle.weakPoint.getWorldPosition(e.pos.clone());return rig.weakPoint.getWorldPosition(e.pos.clone()).distanceTo(old);}));
  const firstRig=engine.houndRigs.get(engine.enemies[0].bundle.group);const legBefore=firstRig.legs[0].rotation.y;engine.updateEnemies(.05);
  const animated=Math.abs(firstRig.legs[0].rotation.y-legBefore)>.001&&firstRig.jaw.rotation.x!==0;
  // Validate both shader-visible detail states via actual WebGL2 draws.
  engine.camera.position.copy(engine.eyePosition());engine.camera.lookAt(0,.8,4);
  const frame=()=>{const t=performance.now();engine.renderer.info.reset();engine.renderFrame();engine.renderer.getContext?.()?.finish?.();return performance.now()-t;};
  const coldHighMs=frame();await new Promise(r=>setTimeout(r,20));
  const highSamples=[];for(let i=0;i<5;i++){highSamples.push(frame());await new Promise(r=>setTimeout(r,20));}
  engine.settings.quality='low';engine.isSoftwareGl=true;engine.updateHoundDetail(0,true);
  frame();await new Promise(r=>setTimeout(r,20));
  const lowSamples=[];for(let i=0;i<5;i++){lowSamples.push(frame());await new Promise(r=>setTimeout(r,20));}
  const p95=s=>s.slice().sort((a,b)=>a-b)[Math.ceil(s.length*.95)-1];
  // Material and mesh ownership must not release another clone's geometry.
  const a=getModel(engine.enemies[0]),b=getModel(engine.enemies[1]);const list=root=>{const out=[];root.traverse(m=>{if(m.isMesh)out.push(m);});return out;};
  const one=list(a)[0],two=list(b)[0];let disposed=0;one.geometry.addEventListener('dispose',()=>disposed++);
  const shared=one.geometry===two.geometry,privateMaterials=one.material!==two.material;
  releaseTree(engine.enemies[0].bundle.group);
  const disposeCount=disposed;
  // Keep the live canvas for screenshot. Dispose only after observation.
  window.houndTestEngine=engine;
  return {attachMs,lowCounts,highCounts,highTriangles,highCount:detailed.length,maxError,animated,coldHighMs,highP95:p95(highSamples),lowP95:p95(lowSamples),shared,privateMaterials,disposeCount,backend:engine.backendLabel};
 });
 console.log('HOUND PACK',r);
 expect(r.lowCounts).toEqual(Array(6).fill(15592));expect(r.highTriangles).toBe(153768);
 expect(r.highCounts.filter(n=>n===153768)).toHaveLength(2);expect(r.highCount).toBe(2);
 expect(r.maxError).toBeLessThan(.0001);expect(r.animated).toBe(true);
 expect(r.shared).toBe(true);expect(r.privateMaterials).toBe(true);expect(r.disposeCount).toBe(0);
 expect(errors).toEqual([]);
 await page.screenshot({path:'../wariacja-hound-pack.png'});
 await page.evaluate(()=>{const e=window.houndTestEngine;const a=e.enemies[2];e.camera.position.copy(a.pos).add(e.playerPos.clone().set(2.4,1.3,2.7));e.camera.lookAt(a.pos.clone().setY(.75));e.renderFrame();e.renderer.getContext?.()?.finish?.();});
 await page.screenshot({path:'../wariacja-hound-close.png'});
 await page.evaluate(()=>window.houndTestEngine.dispose());
});
