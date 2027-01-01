import { test, expect } from '@playwright/test';

test('Draco centipede GLB exposes all runtime pivots and the weak point', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // The test server exposes Vite source on 4263 and the production PWA on 4262.
  await page.goto('http://127.0.0.1:4263/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { loadCentipedeAsset } = await import('/src/game/centipedeAsset.ts');
    const { attachCentipedeAsset } = await import('/src/game/centipede.ts');
    const model = await loadCentipedeAsset();
    const names: string[] = [];
    let meshCount = 0;
    let paintedMaterials = 0;
    let eyeWorldZ = 0;
    const eye = model.getObjectByName('WEAKPOINT_EYE');
    model.updateMatrixWorld(true);
    if (eye) eyeWorldZ = eye.matrixWorld.elements[14];
    const GroupConstructor = model.constructor as new () => typeof model;
    const parent = new GroupConstructor();
    const rig = attachCentipedeAsset(parent, model);
    if (!rig) throw new Error('Blender centipede pivots/materials were not accepted by the runtime adapter.');
    const spine = Array.from({ length: 9 }, (_, i) => ({ x: 0, y: 0, z: -0.68 * (i + 1) }));
    rig.update(spine, 0.5);
    model.traverse((object) => {
      names.push(object.name);
      if ((object as { isMesh?: boolean }).isMesh) {
        meshCount++;
        const mesh = object as unknown as { material: { map?: unknown } | Array<{ map?: unknown }> };
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (materials.some((material) => Boolean(material.map))) paintedMaterials++;
      }
    });
    return {
      anchors: names.filter((name) => name.startsWith('RUNTIME_SEGMENT_ANCHOR_')).length,
      visibleAnchors: names.filter((name) => name.startsWith('RUNTIME_SEGMENT_ANCHOR_') && objectVisible(model, name)).length,
      segmentMeshes: names.filter((name) => name.startsWith('SEGMENT_') && name.endsWith('_RUNTIME_MESH')).length,
      weakPoint: names.includes('WEAKPOINT_EYE'),
      head: names.includes('Head_Skull'),
      eyeWorldZ,
      meshCount,
      paintedMaterials,
      bodyMat: Boolean(rig.bodyMat),
      weakMat: Boolean(rig.weakMat),
    };

    function objectVisible(root: { getObjectByName: (name: string) => { visible: boolean } | undefined }, name: string) {
      return Boolean(root.getObjectByName(name)?.visible);
    }
  });

  expect(result.anchors).toBe(9);
  expect(result.segmentMeshes).toBe(9);
  expect(result.visibleAnchors).toBe(9);
  expect(result.eyeWorldZ).toBeGreaterThan(0.55);
  expect(result.bodyMat).toBe(true);
  expect(result.weakMat).toBe(true);
  expect(result.weakPoint).toBe(true);
  expect(result.head).toBe(true);
  expect(result.meshCount).toBeGreaterThan(20);
  expect(result.paintedMaterials).toBeGreaterThanOrEqual(6);
  expect(errors).toEqual([]);
});

test('authored spine skips compressed links, uses old weakpoint, retains shared geometry safely',async({page})=>{
 await page.goto('http://127.0.0.1:4263/',{waitUntil:'domcontentloaded'});
 const r=await page.evaluate(async()=>{
  const {loadCentipedeAsset}=await import('/src/game/centipedeAsset.ts');
  const {attachCentipedeAsset,activeSpineMask}=await import('/src/game/centipede.ts');
  const {releaseTree}=await import('/src/game/sceneResources.ts');
  const a=await loadCentipedeAsset(),b=await loadCentipedeAsset();
  const ctor=a.constructor as new()=>typeof a,parent=new ctor(),other=new ctor();
  const old=new ctor();old.position.set(0,.8,.55);parent.add(old);
  const x=attachCentipedeAsset(parent,a,old)!,y=attachCentipedeAsset(other,b)!;
  const spine=Array.from({length:9},(_,i)=>({x:0,y:0,z:i===0?-.1:-.68*i}));
  x.update(spine,.5);y.update(spine,.5);parent.updateMatrixWorld(true);
  const visible=spine.reduce((mask,_,i)=>mask|(a.getObjectByName('RUNTIME_SEGMENT_ANCHOR_'+String(i).padStart(2,'0'))?.visible?1<<i:0),0);
  const wp=old.position.clone();old.getWorldPosition(wp);const aligned=x.weakPoint.getWorldPosition(wp.clone()).distanceTo(wp);
  const mesh=a.getObjectByName('Head_Skull') as unknown as {geometry:any,material:any};
  const mesh2=b.getObjectByName('Head_Skull') as unknown as {geometry:any,material:any};
  let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);
  releaseTree(parent);
  const same=mesh.geometry===mesh2.geometry,materialsDistinct=mesh.material!==mesh2.material;
  releaseTree(other);
  return{visible,expected:activeSpineMask(spine,{x:0,y:0,z:0}),aligned,disposed,same,materialsDistinct};
 });
 expect(r.visible).toEqual(r.expected);expect(r.visible&1).toBe(0);expect(r.visible&(1<<8)).not.toBe(0);
 expect(r.aligned).toBeLessThan(.0001);expect(r.same).toBe(true);expect(r.materialsDistinct).toBe(true);expect(r.disposed).toBe(0);
});

test('authored Brute loads, retains the heart target and animates the actual club pivot',async({page})=>{
 await page.goto('http://127.0.0.1:4263/',{waitUntil:'domcontentloaded'});
 const r=await page.evaluate(async()=>{
  const {loadBruteAsset,attachBruteAsset}=await import('/src/game/bruteAsset.ts');
  const model=await loadBruteAsset(),Group=model.constructor as new()=>typeof model;
  const parent=new Group();parent.scale.setScalar(1.3);
  const old=new Group();old.position.set(.12,1.48,.96);parent.add(old);
  const club=new Group();club.rotation.x=-.5;parent.add(club);
  const rig=attachBruteAsset(parent,model,old,club);if(!rig)throw Error('invalid model');
  const before=rig.club.rotation.x;
  rig.club.rotation.x=-2.1;parent.updateMatrixWorld(true);
  const p=old.getWorldPosition(old.position.clone()),q=rig.heart.getWorldPosition(old.position.clone());
  let meshCount=0;model.traverse(o=>{if((o as {isMesh?:boolean}).isMesh)meshCount++;});
  return {before,after:rig.club.rotation.x,heartError:p.distanceTo(q),meshCount,rootScale:parent.scale.x};
 });
 expect(r.before).toBeCloseTo(-.5);expect(r.after).toBeCloseTo(-2.1);expect(r.heartError).toBeLessThan(.0001);expect(r.meshCount).toBeGreaterThan(30);expect(r.rootScale).toBe(1.3);
});
