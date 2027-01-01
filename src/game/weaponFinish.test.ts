import { test,expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { attachOrnament,makeOrnamentMaterial,type OrnamentId } from './weaponFinish';
test('all Blender ornament meshes have indexed normals, bounded size and separate rig ownership',()=>{
 const ids:OrnamentId[]=['revolver','blunder','crossbow','censer','tome','halberd','mercuryLeft','mercuryRight','bell'];
 const material=makeOrnamentMaterial(),g=new THREE.Group(),g2=new THREE.Group();
 for(const id of ids){const m=attachOrnament(g,id,material);const p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal');expect(p.count).toBeGreaterThan(300);expect(p.count).toBeLessThan(1200);expect(n.count).toBe(p.count);expect(m.geometry.getAttribute('color').count).toBe(p.count);expect(m.geometry.index!.count%3).toBe(0);expect(m.geometry.boundingSphere!.radius).toBeLessThan(.5);expect(m.geometry).not.toBe(attachOrnament(g2,id,material).geometry);}
});
