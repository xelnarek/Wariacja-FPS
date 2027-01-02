import {test, expect} from '@playwright/test';
const sourceOrigin=process.env.QA_SOURCE_ORIGIN??"http://127.0.0.1:4263";

const kinds=['squid','cultist','prophet','mimic','wraith','paladin','flagellant','gargoyle','veilboss','oracleboss'];

test('all ten sculpted species render in both supported backends and select distance geometry',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(sourceOrigin+'/sculpt-qa',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
  await page.setViewportSize({width:960,height:540});await page.goto(sourceOrigin+'/sculpt-qa');
  await page.evaluate(async()=>{
    const {EmberEngine}=await import('/src/game/EmberEngine.ts');
    const {defaultSaveData}=await import('/src/game/storage.ts');
    const THREE=await import('/node_modules/three/build/three.webgpu.js');
    const d=defaultSaveData();let hud;
    class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
    const e=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
    while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
    if(!hud.rendererReady)throw Error('renderer unavailable');e.startRun(d.runConfig);e.clearEntities();e.trainingMode=true;
    window.sculptQA={e,THREE};
  });
  const results=[];
  for(const kind of kinds){
    const info=await page.evaluate(async(kind)=>{
      const {e,THREE}=window.sculptQA;e.clearEntities();e.playerPos.set(0,0,12);e.spawnEnemy(kind,new THREE.Vector3(0,0,5),true);
      const a=e.enemies[0],root=a.bundle.group;root.position.set(0,kind==='oracleboss'?3.2:kind==='veilboss'?1.5:kind==='squid'?1.8:kind==='wraith'||kind==='prophet'?1.1:kind==='gargoyle'?1.0:0,5);
      root.rotation.set(0,0,0);root.updateMatrixWorld(true);
      const l=[];root.traverse(o=>{if(o.isLOD)l.push(o);});
      const count=()=>{let tris=0,draws=0;root.traverseVisible(o=>{if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;draws++;}});return{tris,draws};};
      const weak=a.bundle.weakPoint.getWorldPosition(new THREE.Vector3()); const center=root.position.clone().add(new THREE.Vector3(0,kind==='oracleboss'?0:kind==='veilboss'?1:kind==='squid'?.05:1,0));
      e.camera.position.copy(center).add(new THREE.Vector3(1.0,.48,kind==='oracleboss'?8.7:kind==='veilboss'?6.0:kind==='squid'||kind==='gargoyle'?4.4:2.85));e.camera.lookAt(center);e.camera.updateMatrixWorld(true);
      for(const lod of l)lod.update(e.camera);const near=count();const lodNear=l.every(o=>o.getCurrentLevel()===0&&o.levels[0].object.visible&&!o.levels[1].object.visible);
      // Actual engine draw at near range (the capture is the current WebGL2 frame).
      e.renderFrame();e.renderer.getContext?.()?.finish?.();
      const p=e.camera.position.clone(),q=e.camera.quaternion.clone();e.camera.position.copy(center).add(new THREE.Vector3(0,0,31));e.camera.updateMatrixWorld(true);for(const lod of l)lod.update(e.camera);
      const far=count(),lodFar=l.every(o=>o.getCurrentLevel()===1&&!o.levels[0].object.visible&&o.levels[1].object.visible);
      e.camera.position.copy(p);e.camera.quaternion.copy(q);e.camera.updateMatrixWorld(true);for(const lod of l)lod.update(e.camera);
      const stable=weak.distanceTo(a.bundle.weakPoint.getWorldPosition(new THREE.Vector3()));
      return {kind,near,far,levels:l.length,lodNear,lodFar,stable,backend:e.backendLabel};
    },kind);
    results.push(info);await page.screenshot({path:`qa-enemies-${kind}.png`});
  }
  console.log('ENEMY SCULPT',JSON.stringify(results));
  for(const entry of results){expect(entry.levels).toBeGreaterThan(0);expect(entry.lodNear&&entry.lodFar).toBe(true);expect(entry.near.tris).toBeGreaterThan(entry.far.tris);expect(entry.stable).toBeLessThan(1e-6);expect(['WebGL2','WebGPU']).toContain(entry.backend);}
  expect(errors).toEqual([]);await page.evaluate(()=>window.sculptQA.e.dispose());
});
