import {test,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {attachGripGlove} from './weaponHands';
test('anchored glove uses two material batches and follows the assigned form',()=>{
 const p=new THREE.Group(),a=new THREE.MeshBasicMaterial(),b=new THREE.MeshBasicMaterial();const glove=attachGripGlove(p,[.09,-.07,-.01],a,b,true);expect(glove.parent).toBe(p);expect(glove.position.toArray()).toEqual([.09,-.07,-.01]);expect(glove.children.length).toBe(2);for(const mesh of glove.children as THREE.Mesh[]){expect(mesh.geometry.getAttribute('normal').count).toBe(mesh.geometry.getAttribute('position').count);mesh.geometry.dispose();}a.dispose();b.dispose();
});
