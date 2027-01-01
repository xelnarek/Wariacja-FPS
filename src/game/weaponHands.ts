import {sculptStock,carvedShaft} from './relicCraft';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// A compact leather glove shell and articulated knuckle arc anchored to a
// fantasy prop's existing grip. Render-only; no collision or input state.
export function attachGripGlove(parent:THREE.Object3D,center:readonly [number,number,number],leather:THREE.Material,metal:THREE.Material,dual=false) {
 const [x,y,z]=center,g=new THREE.Group();g.name='HeldGripGlove';g.position.set(x,y,z);
 const palm=new THREE.Mesh(sculptStock([[-.048,.001,.001,0],[-.04,.025,.022,0],[-.015,.037,.034,.003],[.02,.034,.031,-.003],[.045,.025,.023,0],[.048,.001,.001,0]],40,26,.045),leather);palm.position.set(.009,-.018,.024);palm.rotation.x=.22;g.add(palm);
 const wrist=new THREE.Mesh(carvedShaft(dual?.29:.17,.054,.036,.045),leather);wrist.rotation.x=Math.PI/2-.16;wrist.position.set(.004,-.024,dual?.175:.109);g.add(wrist);
 const cuff=new THREE.Mesh(new THREE.TorusGeometry(.045,.006,8,18),metal);cuff.position.set(.004,-.024,dual?.25:.164);g.add(cuff);
 for(let i=0;i<4;i++){
  const h=-.046+i*.021;
  const bend=new THREE.CatmullRomCurve3([new THREE.Vector3(.042,h,.035),new THREE.Vector3(.048,h,-.007),new THREE.Vector3(.027,h,-.038),new THREE.Vector3(-.013,h,-.041)]);
  const finger=new THREE.Mesh(new THREE.TubeGeometry(bend,24,.009,12,false),leather);g.add(finger);
  const knuckle=new THREE.Mesh(new RoundedBoxGeometry(.024,.017,.021,4,.004),metal);knuckle.position.set(.048,h,.002);g.add(knuckle);
 }
 const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.013,.039,8,16),leather);thumb.position.set(-.03,.026,.016);thumb.rotation.z=-.66;g.add(thumb);
 // All segments move as one glove. Bake per material to two instead of
 // twelve individual draw calls, keeping dual weapons within the same budget.
 for(const mat of [leather,metal]){
  const meshes=g.children.filter(o=>o instanceof THREE.Mesh && o.material===mat) as THREE.Mesh[];
  const geometries=meshes.map(m=>{m.updateMatrix();const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);return geo;});
  const merged=mergeGeometries(geometries);
  geometries.forEach(geo=>geo.dispose());
  if(merged){for(const m of meshes){m.geometry.dispose();g.remove(m);}g.add(new THREE.Mesh(merged,mat));}
 }
 parent.add(g);return g;
}
