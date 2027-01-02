import {test, expect} from '@playwright/test';

test('authored Rlyeh maintains chest weakpoint, contact stats and articulated gait after restore',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://127.0.0.1:4263/rlyeh-qa',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
  await page.setViewportSize({width:960,height:540});await page.goto('http://127.0.0.1:4263/rlyeh-qa');
  const results=await page.evaluate(async()=>{
    const {EmberEngine}=await import('/src/game/EmberEngine.ts');
    const {loadMidRunSave,defaultSaveData}=await import('/src/game/storage.ts');
    const {updateRlyehDetails}=await import('/src/game/rlyehAsset.ts');
    const THREE=await import('/node_modules/three/build/three.webgpu.js');
    const d=defaultSaveData();let hud;
    class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
    const e=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
    while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
    if(!hud.rendererReady)throw Error('renderer unavailable');
    e.startRun(d.runConfig);e.clearEntities();e.playerPos.set(0,0,10);
    e.spawnEnemy('rlyeh',e.playerPos.clone().set(0,0,4.7),true);
    e.spawnEnemy('rlyeh',e.playerPos.clone().set(-4.5,0,1.8),true);
    const authored=x=>x.bundle.group.getObjectByName('AuthoredRlyehGLB');
    const oldWeak=e.enemies.map(x=>x.bundle.weakPoint);
    const oldStats=e.enemies.map(x=>({hp:x.hp,radius:x.radius,speed:x.speed}));
    const wait=async()=>{for(let i=0;i<500&&!e.enemies.every(x=>authored(x));i++)await new Promise(r=>setTimeout(r,20));if(!e.enemies.every(x=>authored(x)))throw Error('Rlyeh not attached');};
    await wait();
    let a=e.enemies[0], b=e.enemies[1], root=authored(a);
    const rootsMatch=e.enemies.every((x,i)=>x.bundle.weakPoint===oldWeak[i]&&x.radius===oldStats[i].radius&&x.hp===oldStats[i].hp&&x.speed===oldStats[i].speed);
    const marker=root.getObjectByName('WEAKPOINT_CHEST');
    const distance=marker.getWorldPosition(a.pos.clone()).distanceTo(a.bundle.weakPoint.getWorldPosition(a.pos.clone()));
    const meshlist=root=>{const out=[];root.traverse(o=>{if(o.isMesh)out.push(o);});return out;};
    const triangles=meshlist(root).reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
    const materialNames=[...new Set(meshlist(root).map(m=>m.material.name))];
    const maps=meshlist(root).every(m=>m.material.map&&m.material.normalMap);
    const bounds=new THREE.Box3().setFromObject(root);
    const extent=new THREE.Vector3();bounds.getSize(extent);
    const pivots=Array.from({length:6},(_,i)=>root.getObjectByName('RLYEH_TENTACLE_'+i));
    const legs=Array.from({length:2},(_,i)=>root.getObjectByName('RLYEH_LEG_'+i));
    const poses=pivots.map(p=>p.rotation.clone());const legPoses=legs.map(p=>p.rotation.clone());
    e.updateEnemies(.05);
    const motion=pivots.every((p,i)=>Math.hypot(p.rotation.x-poses[i].x,p.rotation.y-poses[i].y,p.rotation.z-poses[i].z)>.001)
      &&legs.every((p,i)=>Math.hypot(p.rotation.x-legPoses[i].x,p.rotation.y-legPoses[i].y,p.rotation.z-legPoses[i].z)>.001);
    const phaseDifference=Math.abs(pivots[0].rotation.x-pivots[1].rotation.x)>.01;
    const updatedDistance=marker.getWorldPosition(a.pos.clone()).distanceTo(a.bundle.weakPoint.getWorldPosition(a.pos.clone()));
    const one=meshlist(root)[0],two=meshlist(authored(b))[0];let disposal=0;
    const count=x=>meshlist(authored(x)).reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
    const lowOne=one.geometry,lowMat=one.material;
    for(let i=0;i<500&&count(a)<=11500;i++){updateRlyehDetails(e.enemies,e.playerPos,1);await new Promise(r=>setTimeout(r,20));}
    const highTriangles=count(a),budget=count(b)<=11500,stableMaterial=one.material===lowMat;
    const detailMarker=marker.getWorldPosition(a.pos.clone()).distanceTo(a.bundle.weakPoint.getWorldPosition(a.pos.clone()));
    updateRlyehDetails(e.enemies,e.playerPos,0);
    const reversed=one.geometry===lowOne&&count(a)===triangles;

    one.geometry.addEventListener('dispose',()=>disposal++);
    const shared=one.geometry===two.geometry,privateMaterials=one.material!==two.material;
    e.saveMidRun();e.resumeMidRun(loadMidRunSave());await wait();
    a=e.enemies[0];root=authored(a);
    const restored=a.hp===oldStats[0].hp&&a.radius===oldStats[0].radius&&a.speed===oldStats[0].speed
      &&root.getObjectByName('RLYEH_TENTACLE_5')!==undefined;
    e.camera.position.set(1.65,1.70,8.5); e.camera.lookAt(a.pos.clone().setY(1.45));e.renderFrame();e.renderer.getContext?.()?.finish?.();
    window.rlyehQA=e;
    return {distance,updatedDistance,highTriangles,budget,stableMaterial,detailMarker,reversed,triangles,draws:meshlist(root).length,minY:bounds.min.y,maxY:bounds.max.y,extent:extent.toArray(),materialNames,maps,rootsMatch,motion,phaseDifference,shared,privateMaterials,disposal,restored,backend:e.backendLabel};
  });
  console.log('RLYEH',results);
  expect(results.distance).toBeLessThan(.0001);
  expect(results.updatedDistance).toBeLessThan(.0001);
  expect(results.triangles).toBeLessThan(11500);
  expect(results.highTriangles).toBeGreaterThan(17000);
  expect(results.highTriangles).toBeLessThan(25500);
  expect(results.budget&&results.stableMaterial&&results.reversed).toBe(true);
  expect(results.detailMarker).toBeLessThan(.0001);
  expect(results.draws).toBeLessThan(36);
  expect(results.minY).toBeGreaterThan(-.06);
  expect(results.minY).toBeLessThan(.09);
  expect(results.maxY).toBeLessThan(2.62);
  expect(results.materialNames).toHaveLength(5);
  expect(results.maps&&results.rootsMatch&&results.motion&&results.phaseDifference&&results.shared&&results.privateMaterials&&results.restored).toBe(true);
  expect(results.disposal).toBe(0);
  expect(errors).toEqual([]);
  await page.screenshot({path:'qa-rlyeh-ingame.png'});
  await page.evaluate(async()=>{
    const e=window.rlyehQA;
    const {updateRlyehDetails}=await import('/src/game/rlyehAsset.ts');
    updateRlyehDetails(e.enemies,e.playerPos,1);
    const a=e.enemies[0];
    e.camera.position.set(a.pos.x+2.7,a.pos.y+1.55,a.pos.z+1.9);
    e.camera.lookAt(a.pos.clone().setY(a.pos.y+1.27));e.renderFrame();e.renderer.getContext?.()?.finish?.();
  });
  await page.screenshot({path:'qa-rlyeh-detail.png'});
  await page.evaluate(()=>window.rlyehQA.dispose());
});
