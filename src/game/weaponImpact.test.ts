import {test,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {WeaponImpactVisuals,IMPACT_STYLE} from './weaponImpact';
import {FOCUS_ORDER} from './types';
test('weapon contact effects are bounded, follow per-shot identity and disappear after a run reset',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),fx=new WeaponImpactVisuals(scene);camera.position.z=5;
 for(let i=0;i<80;i++)fx.emit(FOCUS_ORDER[i%8],new THREE.Vector3(i/20,0,-1),new THREE.Vector3(0,0,-1),0xff8f53,1);
 fx.update(1.09,camera,false);
 const batches=scene.children as THREE.InstancedMesh[];
 expect(batches.length).toBe(4);
 expect(batches.every(b=>b.count<=b.instanceMatrix.count)).toBe(true);
 expect(batches.every(b=>b.count>0)).toBe(true);
 expect(new Set(FOCUS_ORDER.map(k=>JSON.stringify(IMPACT_STYLE[k]))).size).toBe(8);
 fx.update(2,camera,false);expect(batches.every(b=>!b.visible)).toBe(true);
 fx.emit('plaguebell',new THREE.Vector3(),new THREE.Vector3(0,0,1),0xffeeee,2);
 fx.update(2.1,camera,true);expect(batches.reduce((n,b)=>n+b.count,0)).toBe(1);
 fx.clear();expect(batches.every(b=>b.count===0&&!b.visible)).toBe(true);
 for(const b of batches){b.geometry.dispose();(b.material as THREE.Material).dispose();}
});
