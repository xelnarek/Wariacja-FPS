import {describe,it,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {buildEnemyModel} from './models';
import type {EnemyKind} from './types';
import type {ProceduralTextures} from './textures';
import {releaseTree} from './sceneResources';

// Audited structural baseline from main ac46f90. These are actually rendered
// mesh primitives (core visual only; telegraph and contact shadow separate).
const original:Partial<Record<EnemyKind,{triangles:number;weak:number[]}>>={
 squid:{triangles:30356,weak:[.3417375709023643,.48102210053080247,.5778867592890438]},
 cultist:{triangles:4504,weak:[.085,1.78,.418]},prophet:{triangles:4308,weak:[0,1.05,.42]},
 mimic:{triangles:10316,weak:[0,.92,.268]},wraith:{triangles:3016,weak:[0,1.15,.25]},
 paladin:{triangles:1884,weak:[0,1.34,.55]},flagellant:{triangles:3040,weak:[0,1.32,.26]},
 gargoyle:{triangles:8552,weak:[.14,2.12,.491]},veilboss:{triangles:19172,weak:[0,1.55,.776]},oracleboss:{triangles:26180,weak:[0,0,.126]},
};
const fake={} as ProceduralTextures;
function count(root:THREE.Object3D){let triangles=0,draws=0;root.traverseVisible(o=>{const m=o as THREE.Mesh;if(m.isMesh){triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;draws++;}});return{triangles,draws};}
function lods(g:THREE.Group){const all:THREE.LOD[]=[];g.traverse(o=>{if((o as THREE.LOD).isLOD)all.push(o as THREE.LOD);});return all;}
describe('Procedural bestiary art and LODs',()=>{
  it('improves all remaining models with preserved weak points and distant simplification',()=>{
    const camera=new THREE.PerspectiveCamera();camera.position.set(0,0,45);camera.updateMatrixWorld(true);
    for(const [kind,before] of Object.entries(original)){
      const model=buildEnemyModel(kind as EnemyKind,fake);model.group.updateWorldMatrix(true,true);
      const near=count(model.group),details=lods(model.group);
      const micro=details.find(d=>d.name===`EnemySculpt_${kind}_microanatomy`);
      expect(micro,kind).toBeTruthy();
      expect(micro!.levels[0].object.children.length,kind).toBeLessThanOrEqual(8);
      expect(near.triangles,kind).toBeGreaterThan(before.triangles*1.25);
      expect(near.triangles,kind).toBeLessThanOrEqual(kind==='veilboss'||kind==='oracleboss'?60000:kind==='squid'?45000:27000);
      expect(details.length,kind).toBeGreaterThan(0);
      const checkWeak=()=>expect(model.weakPoint!.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3().fromArray(before.weak)),kind).toBeLessThan(1e-6);
      checkWeak();for(const d of details){d.update(camera);expect(d.getCurrentLevel(),kind).toBe(1);}
      const far=count(model.group);expect(far.triangles,kind).toBeLessThan(near.triangles);checkWeak();
      model.group.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;expect(m.geometry.attributes.position.count).toBeGreaterThan(0);expect(m.geometry.attributes.normal.count).toBe(m.geometry.attributes.position.count);});
      releaseTree(model.group);releaseTree(model.shadow);if(model.telegraphRing)releaseTree(model.telegraphRing);
    }
  });
  it('keeps animated anchors and author GLB-backed fallbacks valid',()=>{
    expect(buildEnemyModel('mimic',fake).parts.jaw!.getObjectByName('EnemySculpt_mimic_ornate_lid')).toBeTruthy();
    const oracle=buildEnemyModel('oracleboss',fake);expect(oracle.parts.petals).toHaveLength(6);expect(oracle.parts.orbitEyes).toHaveLength(6);expect(oracle.parts.petals?.every(p=>!!p.getObjectByName('EnemySculpt_oracle_petal_ridge'))).toBeTruthy();
    const veil=buildEnemyModel('veilboss',fake);expect(veil.parts.bossJoints).toHaveLength(8);expect(veil.parts.bossJoints?.every(j=>j.length===4)).toBeTruthy();
    for(const kind of ['arachnid','rlyeh','hound','ripper','brute','centipede'] as const)expect(lods(buildEnemyModel(kind,fake).group)).toHaveLength(0);
  });
  it('shares immutable relief geometry without sharing materials or disposing live templates',()=>{
    const a=buildEnemyModel('cultist',fake),b=buildEnemyModel('cultist',fake);
    const first=(root:THREE.Group)=>lods(root)[0].levels[0].object.children[0] as THREE.Mesh;
    const x=first(a.group),y=first(b.group);let disposals=0;x.geometry.addEventListener('dispose',()=>disposals++);
    expect(x.geometry).toBe(y.geometry);expect(x.material).not.toBe(y.material);
    releaseTree(a.group);expect(disposals).toBe(0);releaseTree(b.group);expect(disposals).toBe(0);
  });
});

it('every procedural bestiary LOD has finite renderable positions, normals and bounds',()=>{
 const bad:string[]=[];
 for(const kind of ['squid','cultist','rlyeh','prophet','hound','ripper','mimic','wraith','centipede','brute','arachnid','paladin','flagellant','gargoyle','veilboss','oracleboss'] as const){
  const m=buildEnemyModel(kind,fake);
  m.group.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const g=o.geometry;
   for(const attribute of ['position','normal']){
    const a=g.getAttribute(attribute);if(a&&!Array.from(a.array).every(Number.isFinite))bad.push(kind+'/'+o.name+'/'+attribute);
   }
   if(!g.boundingSphere)g.computeBoundingSphere();
   if(!Number.isFinite(g.boundingSphere?.radius))bad.push(kind+'/'+o.name+'/radius');
  });
  releaseTree(m.group);releaseTree(m.shadow);if(m.telegraphRing)releaseTree(m.telegraphRing);
 }
 expect(bad).toEqual([]);
});
