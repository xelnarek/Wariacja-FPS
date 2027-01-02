import {test,expect} from '@playwright/test';
const sourceOrigin=process.env.QA_SOURCE_ORIGIN??'http://127.0.0.1:4263';

test('world art retains flat traversal and renders all six biome surfaces with atmospheric sky',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route(sourceOrigin+'/world-qa',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
  await page.setViewportSize({width:960,height:540});await page.goto(sourceOrigin+'/world-qa');
  const metrics=await page.evaluate(async()=>{
    const {EmberEngine}=await import('/src/game/EmberEngine.ts');
    const {defaultSaveData}=await import('/src/game/storage.ts');
    const {makeArenaSurface,makeFloorInlays}=await import('/src/game/arenaSurface.ts');
    const {makeArchMasonry,makeFlutedColumn}=await import('/src/game/arenaArchitecture.ts');
    const {createProceduralTextures}=await import('/src/game/textures.ts');
    const {groundHeightAt}=await import('/src/game/worldRules.ts');
    const THREE=await import('/node_modules/three/build/three.webgpu.js');
    const d=defaultSaveData();let hud;
    class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
    const e=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
    while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
    if(!hud.rendererReady)throw Error('renderer unavailable');
    e.startRun(d.runConfig);e.clearEntities();
    e.playerPos.set(0,0,0);
    const count=g=>(g.index?.count??g.attributes.position.count)/3;
    const floor=makeArenaSurface(46,'cathedral'),inlay=makeFloorInlays(46,'cathedral'),arch=makeArchMasonry(),column=makeFlutedColumn(5);
    const triangles=[floor,inlay,arch,column].map(count);
    [floor,inlay,arch,column].forEach(g=>g.dispose());
    const sizes=[e.tex.basaltMap.image.width,e.tex.woodMap.image.width,e.tex.woodNormal.image.width,e.tex.skyCloud.image.width,e.tex.cobbleMap.image.width,e.tex.marbleMap.image.width,e.tex.crystalMap.image.width];
    const full=createProceduralTextures(true);const desktop=full.basaltMap.image.width;full.dispose();
    const maps=e.tex.basaltMap.image.getContext('2d').getImageData(0,0,sizes[0],sizes[0]).data;
    const distinct=new Set();for(let i=0;i<maps.length;i+=160){distinct.add(maps[i]+','+maps[i+1]+','+maps[i+2]);}
    window.worldQA={e,THREE};
    return {triangles,sizes,desktop,distinct:distinct.size,flat:groundHeightAt(1,2,46,'cathedral')===0,backend:e.backendLabel};
  });
  const result=[];
  for(const style of ['cathedral','port','crypt','city','hub','corridors']){
    const x=await page.evaluate(async style=>{
      const {e,THREE}=window.worldQA;
      const collidersBefore=e.arena.colliders?.length;
      e.arena.rebuildLayout(style,e.runConfig.arenaSize);
      e.arena.applyTheme(style,e.scene,e.keyLight,e.hemiLight,e.rimLight);
      e.camera.position.set(1,1.8,6);e.camera.lookAt(0,1.3,-10);
      e.renderFrame();e.renderer.getContext?.()?.finish?.();
      await new Promise(r=>setTimeout(r,50));
      return {style,colliders:e.arena.colliders.length,draws:e.renderer.info.render.drawCalls??e.renderer.info.render.calls};
    },style);
    result.push(x);
    if(style==='cathedral'||style==='port'||style==='crypt'||style==='city')await page.screenshot({path:'qa-world-'+style+'.png'});
  }
  console.log('WORLD',metrics,result);
  expect(metrics.triangles[0]).toBeGreaterThan(12000);
  expect(metrics.sizes).toEqual([1024,1024,1024,512,1024,1024,1024]);
  expect(metrics.desktop).toBe(1536);
  expect(metrics.distinct).toBeGreaterThan(1000);
  expect(metrics.flat).toBe(true);
  expect(result.every(r=>r.colliders>0)).toBe(true);
  expect(errors).toEqual([]);
  await page.evaluate(()=>window.worldQA.e.dispose());
});
