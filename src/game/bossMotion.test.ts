import {describe,it,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {poseBoss,skinBossTentacle} from './bossMotion';
const state = {age:1,phaseCycle:.8,actionTimer:.25,shielded:false,enraged:false,staggerTimer:0};
describe('Boss presentation',()=>{
 it('binds a 4-joint decorative skin with normalized weights and keeps the original rest pose',()=>{
  const root=new THREE.Group(),tube=new THREE.Mesh(new THREE.CylinderGeometry(.13,.21,2.5,8,12),new THREE.MeshStandardMaterial());
  tube.geometry.translate(0,-1.25,0);
  root.position.set(1,2,-1);
  const sucker=new THREE.Mesh(new THREE.SphereGeometry(.1),tube.material);sucker.position.y=-1.4;
  root.add(tube,sucker);root.updateMatrixWorld(true);
  const before=sucker.getWorldPosition(new THREE.Vector3());
  const bones=skinBossTentacle(root,tube,2.5);
  const skin=root.children[0] as THREE.SkinnedMesh;
  expect(skin.isSkinnedMesh).toBe(true);
  expect(bones.length).toBe(4);
  expect(sucker.getWorldPosition(new THREE.Vector3()).distanceTo(before)).toBeLessThan(1e-6);
  const weights=skin.geometry.getAttribute('skinWeight');
  for(let i=0;i<weights.count;i++)expect(weights.getX(i)+weights.getY(i)).toBeCloseTo(1,6);
  poseBoss({bossJoints:[bones]},'veilboss',state);
  const wind=bones[2].rotation.z;
  poseBoss({bossJoints:[bones]},'veilboss',{...state,phaseCycle:1.1});
  expect(Math.abs(wind-bones[2].rotation.z)).toBeGreaterThan(.1);
  expect(root.position.toArray()).toEqual([1,2,-1]);
 });
 it('opens Oracle shield petals and telegraphs shots without modifying hit targets',()=>{
  const petals=Array.from({length:6},()=>new THREE.Group()), orbitEyes=[new THREE.Group()];
  orbitEyes[0].position.set(1,2,3);
  poseBoss({petals,orbitEyes},'oracleboss',{...state,shielded:true});
  expect(petals[0].rotation.x).toBeLessThan(-.4);
  poseBoss({petals,orbitEyes},'oracleboss',state);
  expect(petals[0].rotation.x).toBeGreaterThan(.45);
  expect(orbitEyes[0].position.toArray()).toEqual([1,2,3]);
  expect(orbitEyes[0].visible).toBe(true);
 });
});
