import {addAuthoredEnemyRelief} from './authoredRelief';
import * as THREE from 'three/webgpu';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { retainTemplateGeometry } from './sceneResources';

const templates=new Map<boolean,Promise<THREE.Group>>();
function loadTemplate(high:boolean):Promise<THREE.Group>{
  const cached=templates.get(high);if(cached)return cached;
  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const modelUrl=high?new URL('../assets/models/hound_shadow_predator.glb',import.meta.url):new URL('../assets/models/hound_shadow_predator_low.glb',import.meta.url);
  const pending=new GLTFLoader().setDRACOLoader(draco).loadAsync(modelUrl.href).then(gltf=>{
    const model=gltf.scene as unknown as THREE.Group;
    addAuthoredEnemyRelief(model,'hound');
    model.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh)retainTemplateGeometry(mesh.geometry);});
    return model;
  }).catch(err=>{templates.delete(high);throw err;}).finally(()=>draco.dispose());
  templates.set(high,pending);return pending;
}
export function warmHoundAsset(){return loadTemplate(false);}
export function loadHoundHighTemplate(){return loadTemplate(true);}
export async function loadHoundAsset(){return (await loadTemplate(false)).clone(true) as THREE.Group;}
export interface HoundVisualRig {
  bodyMat:THREE.MeshStandardMaterial;
  weakMat:THREE.MeshStandardMaterial;
  weakPoint:THREE.Object3D;
  legs:THREE.Object3D[];
  jaw:THREE.Object3D;
  detailed:boolean;
  prepareDetail:(template:THREE.Group)=>boolean;
  setDetail:(enabled:boolean)=>void;
}
const find=(model:THREE.Group,name:string)=>model.getObjectByName(name)??model.getObjectByName(name+'.001')??model.getObjectByName(name+'001');
const meshes=(root:THREE.Object3D)=>{const list:THREE.Mesh[]=[];root.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)list.push(m);});return list;};
const materialName=(mesh:THREE.Mesh)=>(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>m.name).join('|');
const standardMaterial=(root:THREE.Object3D)=>meshes(root).flatMap(m=>Array.isArray(m.material)?m.material:[m.material]).find(m=>(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) as THREE.MeshStandardMaterial|undefined;

export function attachHoundAsset(parent:THREE.Group,model:THREE.Group,authoritativeWeakPoint:THREE.Object3D):HoundVisualRig|null{
  const body=find(model,'HOUND_BODY_RUNTIME');const weakPoint=find(model,'WEAKPOINT_SPINE_CORE');
  const legs=Array.from({length:4},(_,i)=>find(model,'RUNTIME_HOUND_LEG_'+i));
  const jaw=find(model,'HOUND_JAW_PIVOT');
  if(!body||!weakPoint||!jaw||legs.some(x=>!x)||!standardMaterial(body)||!standardMaterial(weakPoint))return null;
  const all=meshes(model), lowGeometry=all.map(m=>m.geometry);
  const copies=new Map<THREE.Material,THREE.Material>();
  const own=(m:THREE.Material)=>{
    let c=copies.get(m);if(!c){
      c=m.clone();copies.set(m,c);
      const mat=c as THREE.MeshStandardMaterial;
      if(mat.isMeshStandardMaterial){
        // Worn organic surfaces, not shiny toy plastic. Keep Codex's painted maps.
        const rough=/Hide|Bone|Ivory/.test(mat.name) ? .68 : /Muscle/.test(mat.name) ? .48 : .56;
        if(!/WEAKPOINT/.test(mat.name)){mat.roughness=Math.max(mat.roughness,rough);mat.metalness=Math.min(mat.metalness,.20);}
      }
    }return c;
  };
  for(const m of all){m.material=Array.isArray(m.material)?m.material.map(own):own(m.material);m.castShadow=true;m.receiveShadow=true;}
  const bodyMat=standardMaterial(body)!,weakMat=standardMaterial(weakPoint)!;
  // Preserve authoritative hit point from the existing combat model.
  for(const c of parent.children)c.visible=false;
  model.name='AuthoredHoundGLB';parent.add(model);model.visible=true;parent.updateWorldMatrix(true,true);
  model.position.add(parent.worldToLocal(authoritativeWeakPoint.getWorldPosition(new THREE.Vector3())).sub(parent.worldToLocal(weakPoint.getWorldPosition(new THREE.Vector3()))));
  parent.updateWorldMatrix(true,true);
  let detailGeometry:THREE.BufferGeometry[]|null=null;
  const rig:HoundVisualRig={bodyMat,weakMat,weakPoint,legs:legs as THREE.Object3D[],jaw,detailed:false,
    prepareDetail(template){
      if(detailGeometry)return true;
      const high=meshes(template);
      // The offline simplifier preserves primitive order/names and materials.
      // Refuse ambiguous pairing rather than displaying mismatched geometry.
      if(high.length!==all.length||high.some((m,i)=>m.name!==all[i].name||materialName(m)!==materialName(all[i])))return false;
      detailGeometry=high.map(m=>m.geometry);return true;
    },
    setDetail(enabled){
      const detail=enabled&&!!detailGeometry;
      if(rig.detailed===detail)return;
      const geometries=detail?detailGeometry!:lowGeometry;
      all.forEach((m,i)=>{m.geometry=geometries[i];});rig.detailed=detail;
    }
  };
  return rig;
}
