import {test,expect} from '@playwright/test';

test('mixed horde uses one detail budget and unchanged textured rigs',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://127.0.0.1:4263/mixed-lod',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
  await page.goto('http://127.0.0.1:4263/mixed-lod');
  const result=await page.evaluate(async()=>{
    const {EmberEngine}=await import('/src/game/EmberEngine.ts');
    const {defaultSaveData}=await import('/src/game/storage.ts');
    const {loadHoundHighTemplate}=await import('/src/game/houndAsset.ts');
    const {loadArachnidHighTemplate}=await import('/src/game/arachnidAsset.ts');
    const {updateRlyehDetails}=await import('/src/game/rlyehAsset.ts');
    const d=defaultSaveData();let hud;
    class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
    const e=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
    while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
    if(!hud.rendererReady)throw Error('renderer unavailable');
    e.startRun(d.runConfig);e.clearEntities();e.playerPos.set(0,0,0);
    const order=['hound','arachnid','rlyeh','hound','arachnid','rlyeh','hound','arachnid','rlyeh'];
    const label={hound:'AuthoredHoundGLB',arachnid:'AuthoredArachnidGLB',rlyeh:'AuthoredRlyehGLB'};
    const root=x=>x.bundle.group.getObjectByName(label[x.kind]);
    for(let i=0;i<order.length;i++){
      const a=i/9*Math.PI*2;
      e.spawnEnemy(order[i],e.playerPos.clone().set(Math.sin(a)*(3+i*.55),0,-Math.cos(a)*(3+i*.55)),true);
    }
    for(let i=0;i<500&&!e.enemies.every(x=>root(x));i++)await new Promise(r=>setTimeout(r,20));
    if(!e.enemies.every(x=>root(x)))throw Error('missing authored mesh');
    const meshlist=r=>{const out=[];r.traverse(o=>{if(o.isMesh)out.push(o)});return out};
    const count=x=>meshlist(root(x)).reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
    const original=e.enemies.map(x=>({triangles:count(x),hp:x.hp,radius:x.radius,material:meshlist(root(x)).map(m=>m.material),maps:meshlist(root(x)).map(m=>[m.material.map,m.material.normalMap])}));
    e.houndHighTemplate=await loadHoundHighTemplate();e.arachnidHighTemplate=await loadArachnidHighTemplate();
    for(let i=0;i<500&&count(e.enemies[2])===original[2].triangles;i++){
      updateRlyehDetails(e.enemies,e.playerPos,2);await new Promise(r=>setTimeout(r,20));
    }
    if(count(e.enemies[2])===original[2].triangles)throw Error('Rlyeh high LOD not loaded');
    const withoutTextures=[e.houndHighTemplate,e.arachnidHighTemplate].every(r=>meshlist(r).every(m=>!m.material.map&&!m.material.normalMap));
    e.settings.quality='high';e.isSoftwareGl=false;e.mobileGpu=false;e.updateEnemyDetail(0,true);
    const high=e.enemies.map(count);
    const materialStable=e.enemies.every((x,i)=>meshlist(root(x)).every((m,j)=>m.material===original[i].material[j]&&m.material.map===original[i].maps[j][0]&&m.material.normalMap===original[i].maps[j][1]));
    const combatStable=e.enemies.every((x,i)=>x.hp===original[i].hp&&x.radius===original[i].radius);
    e.camera.position.set(0,1.8,1);e.camera.lookAt(0,1,-4);e.renderFrame();e.renderer.getContext?.()?.finish?.();
    e.settings.quality='ultra';e.mobileGpu=true;e.updateEnemyDetail(0,true);
    const mobile=e.enemies.map(count);
    e.settings.quality='low';e.updateEnemyDetail(0,true);
    const low=e.enemies.map(count),initial=original.map(x=>x.triangles);
    window.mixedLod=e;
    return {initial,high,mobile,low,materialStable,combatStable,withoutTextures,backend:e.backendLabel};
  });
  console.log('MIXED LOD',result);
  expect(result.high.filter((n,i)=>n>result.initial[i])).toHaveLength(3);
  expect(result.high.reduce((s,n,i)=>s+n-result.initial[i],0)).toBeLessThanOrEqual(320000);
  expect(result.mobile.filter((n,i)=>n>result.initial[i])).toHaveLength(1);
  expect(result.low).toEqual(result.initial);
  expect(result.materialStable&&result.combatStable&&result.withoutTextures).toBe(true);
  expect(errors).toEqual([]);
  await page.screenshot({path:'qa-mixed-lod.png'});
  await page.evaluate(()=>window.mixedLod.dispose());
});
