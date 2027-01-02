import {addAuthoredEnemyRelief} from './authoredRelief';
import * as THREE from 'three/webgpu';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {retainTemplateGeometry} from './sceneResources';
let template:Promise<THREE.Group>|null=null;
export async function loadBruteAsset(){
 if(!template){
  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const loader=new GLTFLoader().setDRACOLoader(draco);
  template=loader.loadAsync(new URL('../assets/models/brute_miesisty_kolos.glb',import.meta.url).href)
   .then(gltf=>{const group=gltf.scene as unknown as THREE.Group;addAuthoredEnemyRelief(group,'brute');group.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)retainTemplateGeometry(m.geometry);});return group;})
   .catch(err=>{template=null;throw err;}).finally(()=>draco.dispose());
 }
 return (await template).clone(true) as THREE.Group;
}
export function attachBruteAsset(parent:THREE.Group,model:THREE.Group,alignHeart:THREE.Object3D,previousClub?:THREE.Object3D){
 const body=model.getObjectByName('BODY_Main_AbdominalMass') as THREE.Mesh|undefined;
 const heart=model.getObjectByName('WEAKPOINT_HEART') as THREE.Mesh|undefined;
 const club=model.getObjectByName('CLUB_ARM_RIG');
 if(!body?.isMesh||!heart?.isMesh||!club)return null;
 const first=(mesh:THREE.Mesh)=>Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
 if(!(first(body) as THREE.MeshStandardMaterial).isMeshStandardMaterial||!(first(heart) as THREE.MeshStandardMaterial).isMeshStandardMaterial)return null;
 const copies=new Map<THREE.Material,THREE.Material>();
 const own=(m:THREE.Material)=>{let copy=copies.get(m);if(!copy){copy=m.clone();copies.set(m,copy);}return copy;};
 model.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;m.material=Array.isArray(m.material)?m.material.map(own):own(m.material);m.castShadow=true;m.receiveShadow=true;});
 // The existing group has scale 1.3 and the combat capsule is 3.8 m.
 // Fit the authored torso into that envelope, then align the eye analog to
 // the old authoritative heart. The asynchronous visual swap cannot alter combat.
 model.scale.setScalar(.82);
 for(const child of parent.children)child.visible=false;
 parent.add(model);model.name='AuthoredBruteGLB';model.visible=true;parent.updateWorldMatrix(true,true);
 const desired=parent.worldToLocal(alignHeart.getWorldPosition(new THREE.Vector3()));
 const actual=parent.worldToLocal(heart.getWorldPosition(new THREE.Vector3()));
 model.position.add(desired.sub(actual));
 if(previousClub)club.rotation.x=previousClub.rotation.x;
 parent.updateWorldMatrix(true,true);
 return{bodyMat:first(body) as THREE.MeshStandardMaterial,weakMat:first(heart) as THREE.MeshStandardMaterial,heart,club};
}
