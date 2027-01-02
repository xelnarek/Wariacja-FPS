import {describe,it,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {attachArachnidAsset,animateArachnidVisuals,arachnidHighBudget,selectArachnidDetail} from './arachnidAsset';
import type {EnemyAnimationFrame} from './enemyAnimation';
function mesh(name:string, material:string, x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.SphereGeometry(.1),new THREE.MeshStandardMaterial({name:material}));m.name=name;m.position.set(x,y,z);return m;}
function synthetic(){const group=new THREE.Group();group.add(mesh('ARACHNID_BODY_RUNTIME','Arachnid_Chitin_Obsidian',0,.6,.1),mesh('WEAKPOINT_ARACHNID_ABDOMEN','Arachnid_Venom_Membrane',0,.88,-.7));for(let i=0;i<8;i++){group.add(mesh('ARACHNID_LEG_'+i,'Arachnid_Chitin_Obsidian',i<4?-.34:.34,.66,.42-i%4*.25));}for(let i=0;i<2;i++)group.add(mesh('ARACHNID_MANDIBLE_'+i,'Arachnid_Old_Ivory',i===0?-.16:.16,.56,.63));return group;}
const frame:EnemyAnimationFrame={age:.46,bobSeed:0,moveFactor:1,hitFlash:0,staggerTimer:0,staggerDirX:0,staggerDirZ:0,chargeState:0,phaseCycle:0,enraged:false,preserveRoot:true};
describe('Arachnid visual rig',()=>{
  it('retains the original authoritative weakpoint and rejects missing pivots',()=>{
    const parent=new THREE.Group(),weak=mesh('old_weak','old',0,.88,-.7);parent.add(weak);
    const invalid=synthetic();invalid.remove(invalid.getObjectByName('ARACHNID_LEG_7')!);
    expect(attachArachnidAsset(parent,invalid,weak)).toBeNull();expect(weak.visible).toBe(true);
    const valid=synthetic(),rig=attachArachnidAsset(parent,valid,weak)!;
    parent.position.set(1,2,3);parent.rotation.y=1.27;parent.updateWorldMatrix(true,true);
    expect(rig.abdomen.getWorldPosition(new THREE.Vector3()).distanceTo(weak.getWorldPosition(new THREE.Vector3()))).toBeLessThan(1e-6);
    expect(rig.legs).toHaveLength(8);expect(weak.parent).toBe(parent);expect(weak.visible).toBe(false);
  });
  it('walks with opposite phases and winds up venom without moving root or critical marker',()=>{
    const parent=new THREE.Group(),weak=mesh('old_weak','old',0,.88,-.7);parent.add(weak);
    const rig=attachArachnidAsset(parent,synthetic(),weak)!;
    animateArachnidVisuals(rig,frame,2.4);const jaw=rig.mandibles[0].rotation.y;
    expect(rig.legs[0].rotation.y+rig.legs[1].rotation.y).toBeCloseTo(0,8);
    expect(rig.legs[0].rotation.y-rig.legs[4].rotation.y).toBeCloseTo(0,8);
    animateArachnidVisuals(rig,frame,.04);expect(Math.abs(rig.mandibles[0].rotation.y)).toBeGreaterThan(Math.abs(jaw)+.25);
    expect(Math.abs(parent.rotation.x)+Math.abs(parent.rotation.y)+Math.abs(parent.rotation.z)).toBe(0);
    expect(rig.abdomen.position.toArray()).toEqual([0,.88,-.7]);
  });
  it('bounds high detail and keeps geometry pairing stable',()=>{
    expect(arachnidHighBudget('low',false,false)).toBe(0);expect(arachnidHighBudget('ultra',false,true)).toBe(0);expect(arachnidHighBudget('ultra',true,false)).toBe(1);
    const candidates=Array.from({length:48},(_,i)=>({id:i,distanceSq:i+1,detailed:false}));expect([...selectArachnidDetail(candidates,3)]).toEqual([0,1,2]);
    const parent=new THREE.Group(),weak=mesh('old','old',0,.88,-.7);parent.add(weak);const rig=attachArachnidAsset(parent,synthetic(),weak)!;
    const high=synthetic(), bad=synthetic();bad.remove(bad.getObjectByName('ARACHNID_LEG_0')!);
    expect(rig.prepareDetail(bad)).toBe(false);expect(rig.prepareDetail(high)).toBe(true);rig.setDetail(true);expect(rig.detailed).toBe(true);rig.setDetail(false);expect(rig.detailed).toBe(false);
  });
});
