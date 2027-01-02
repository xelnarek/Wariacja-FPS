import { test, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { groundHeightAt, type GroundBiomeStyle } from './worldRules';
import { makeArenaSurface, makeFloorInlays } from './arenaSurface';
const styles:GroundBiomeStyle[]=['cathedral','crypt','port','hub','corridors','city'];
test('all six arenas use a single physical surface and upward render winding',()=>{
 for(const style of styles){for(const r of [46,64]){
  const geo=makeArenaSurface(r,style);const positions=geo.getAttribute('position'), normals=geo.getAttribute('normal');
  for(let i=0;i<positions.count;i++){expect(positions.getY(i)).toBe(0);expect(normals.getY(i)).toBeGreaterThan(.999);expect(groundHeightAt(positions.getX(i),positions.getZ(i),r,style)).toBe(0);}
  const material=new THREE.MeshBasicMaterial();const surface=new THREE.Mesh(geo,material);surface.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(new THREE.Vector3(4,3,7),new THREE.Vector3(0,-1,0));expect(ray.intersectObject(surface).length).toBeGreaterThan(0);
  expect(positions.count).toBeGreaterThan(6000);expect(positions.count).toBeLessThan(7000);geo.dispose();material.dispose();
 }}
});
test('decorative inlays remain below 1cm above plane and inside arena',()=>{
 for(const style of styles){const g=makeFloorInlays(46,style);const pos=g.getAttribute('position');expect(pos.count).toBeGreaterThan(200);for(let i=0;i<pos.count;i++) {expect(pos.getY(i)).toBeLessThan(.01);expect(Math.hypot(pos.getX(i),pos.getZ(i))).toBeLessThan(46);}g.dispose();}
});
