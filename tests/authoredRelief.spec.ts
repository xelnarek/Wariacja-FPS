import {test,expect} from '@playwright/test';

test('six imported monsters have visible merged sculpture without extra material draws or combat changes',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://127.0.0.1:4263/authored-sculpt-qa',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#08070a"><div id="game" style="width:960px;height:540px"></div></body>'}));
 await page.setViewportSize({width:960,height:540});await page.goto('http://127.0.0.1:4263/authored-sculpt-qa');
 await page.evaluate(async()=>{
  const {EmberEngine}=await import('/src/game/EmberEngine.ts');
  const {defaultSaveData}=await import('/src/game/storage.ts');
  const THREE=await import('/node_modules/three/build/three.webgpu.js');
  const d=defaultSaveData();let hud;
  class Replay extends EmberEngine{scheduleNextFrame(){} requestPointerLock(){}}
  const engine=new Replay(document.querySelector('#game'),{...d.settings,quality:'low',muted:true,controlMode:'pc'},d.runConfig,d.armory,d.skillTree,0,0,{onHudUpdate:h=>hud=h,onKill(){},onRunComplete:()=>({})});
  while(!hud.rendererReady&&!hud.rendererFailed)await new Promise(r=>setTimeout(r,20));
  if(!hud.rendererReady)throw Error('renderer unavailable');
  engine.startRun(d.runConfig);engine.clearEntities();
  const names={hound:'AuthoredHoundGLB',arachnid:'AuthoredArachnidGLB',rlyeh:'AuthoredRlyehGLB',ripper:'AuthoredRipperGLB',brute:'AuthoredBruteGLB',centipede:'AuthoredCentipedeGLB'};
  const list=root=>{const out=[];root.traverse(o=>{if(o.isMesh)out.push(o);});return out;};
  const count=root=>list(root).reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
  window.authoredSculptQA={engine,names,list,count,THREE};
 });
 const order=['hound','arachnid','rlyeh','ripper','brute','centipede'] as const;
 let results=[];
 for(const kind of order){
  const r=await page.evaluate(async kind=>{
   const {engine:e,names,list,count,THREE}=window.authoredSculptQA;
   e.clearEntities();e.playerPos.set(0,0,10);
   e.spawnEnemy(kind,e.playerPos.clone().set(0,0,5),true);
   const enemy=e.enemies[0],originalPoint=enemy.bundle.weakPoint;
   const before=[enemy.hp,enemy.radius,enemy.speed,enemy.maxHp];
   for(let i=0;i<500&&!enemy.bundle.group.getObjectByName(names[kind]);i++)await new Promise(r=>setTimeout(r,20));
   const root=enemy.bundle.group.getObjectByName(names[kind]);if(!root)throw Error('missing '+kind);
   const meta=root.userData.authoredRelief;
   const originalBounds=new THREE.Box3().setFromObject(root);
   const nodes=list(root),details=nodes.filter(m=>m.geometry.userData.authoredReliefTriangles>0);
   const revised=details.reduce((n,m)=>n+m.geometry.userData.authoredReliefTriangles,0);
   const retained=nodes.every(m=>m.geometry.index?.count>0&&m.geometry.attributes.position&&m.geometry.attributes.normal&&m.geometry.attributes.uv);
   const state=[enemy.hp,enemy.radius,enemy.speed,enemy.maxHp];const samePoint=enemy.bundle.weakPoint===originalPoint;
   e.updateEnemies(1/60);
   if(kind==='centipede'){
    // A deterministic extended spine in the genuine runtime adapter, rather
    // than a newly spawned compressed tail whose segments are not yet visible.
    enemy.spine=Array.from({length:9},(_,i)=>({x:enemy.pos.x+.22*Math.sin(i*.65),y:enemy.pos.y,z:enemy.pos.z-.68*(i+1)}));
    enemy.bundle.parts.spine(enemy.spine,enemy.age);
   }
   e.camera.position.set(kind==='centipede'?6.8:1.55,kind==='brute'?2.35:kind==='centipede'?2.4:1.6,kind==='centipede'?5.0:8.5);
   e.camera.lookAt(enemy.pos.clone().setY(kind==='brute'?1.72:kind==='hound'||kind==='arachnid'||kind==='centipede'?.82:1.42).add(new THREE.Vector3(0,0,kind==='centipede'?-2.6:0)));
   e.renderFrame();e.renderer.getContext?.()?.finish?.();
   return {kind,meta,triangles:count(root),draws:nodes.length,revised,details:details.length,retained,samePoint,stats:JSON.stringify(before)===JSON.stringify(state),minY:originalBounds.min.y,maxY:originalBounds.max.y,backend:e.backendLabel};
  },kind);
  results.push(r);console.log('AUTHORED',r);
  await page.screenshot({path:'qa-authored-'+kind+'.png'});
 }
 // Near/far variants must use exactly the same geometry delta and keep the
 // original geometry-only high LOD texture policy and primitive ordering.
 const lod=await page.evaluate(async()=>{
  const {loadHoundAsset,loadHoundHighTemplate}=await import('/src/game/houndAsset.ts');
  const {loadArachnidAsset,loadArachnidHighTemplate}=await import('/src/game/arachnidAsset.ts');
  const {loadRlyehAsset,updateRlyehDetails}=await import('/src/game/rlyehAsset.ts');
  const {engine:e,list,count}=window.authoredSculptQA;
  const h=await loadHoundAsset(),hh=await loadHoundHighTemplate(),a=await loadArachnidAsset(),ah=await loadArachnidHighTemplate(),r=await loadRlyehAsset();
  const pair=(lo,hi)=>({sameDelta:lo.userData.authoredRelief.triangles===hi.userData.authoredRelief.triangles,draws:list(lo).length===list(hi).length,low:count(lo),high:count(hi),textureFree:list(hi).every(m=>!m.material.map&&!m.material.normalMap)});
  e.clearEntities();e.playerPos.set(0,0,10);e.spawnEnemy('rlyeh',e.playerPos.clone().set(0,0,5),true);
  const x=e.enemies[0];for(let i=0;i<500&&!x.bundle.group.getObjectByName('AuthoredRlyehGLB');i++)await new Promise(r=>setTimeout(r,20));
  const live=x.bundle.group.getObjectByName('AuthoredRlyehGLB');const before=count(live),mat=list(live)[0].material;
  for(let i=0;i<500&&count(live)===before;i++){updateRlyehDetails(e.enemies,e.playerPos,1);await new Promise(r=>setTimeout(r,20));}
  const high=count(live),stable=mat===list(live)[0].material;updateRlyehDetails(e.enemies,e.playerPos,0);
  return {hound:pair(h,hh),arachnid:pair(a,ah),rlyeh:{low:before,high,deltaStable:high-before===20168-9378,stable,restored:count(live)===before}};
 });
 console.log('AUTHORED LOD',lod);
 expect(results.every(r=>r.meta&&r.meta.applied===r.meta.expected&&r.meta.triangles===r.revised&&r.revised>=600&&r.revised<=2200&&r.retained&&r.samePoint&&r.stats)).toBe(true);
 expect(results.map(r=>[r.triangles,r.draws,r.revised])).toEqual([[17364,33,1772],[7434,29,1468],[10938,31,1560],[20820,30,1672],[17154,73,1882],[56748,55,2064]]);
 expect(lod.hound.sameDelta&&lod.hound.draws&&lod.hound.textureFree&&lod.arachnid.sameDelta&&lod.arachnid.draws&&lod.arachnid.textureFree).toBe(true);
 expect(lod.hound.high-lod.hound.low).toBe(153768-15592);expect(lod.arachnid.high-lod.arachnid.low).toBe(22614-5966);
 expect(lod.rlyeh.deltaStable&&lod.rlyeh.stable&&lod.rlyeh.restored).toBe(true);
 expect(errors).toEqual([]);
 await page.evaluate(()=>window.authoredSculptQA.engine.dispose());
});
