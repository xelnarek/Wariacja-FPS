import {addAuthoredEnemyRelief} from './authoredRelief';
import * as THREE from 'three/webgpu';
import {DRACOLoader,DRACO_GLTF_CONFIG} from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {EnemyAnimationFrame} from './enemyAnimation';
import type {GraphicsQuality} from './types';
import {retainTemplateGeometry} from './sceneResources';

const templates=new Map<boolean,Promise<THREE.Group>>();
const find=(root:THREE.Object3D,name:string)=>root.getObjectByName(name)??root.getObjectByName(name+'.001')??root.getObjectByName(name+'001');
const meshes=(root:THREE.Object3D)=>{const all:THREE.Mesh[]=[];root.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)all.push(m);});return all;};
const materialName=(m:THREE.Mesh)=>(Array.isArray(m.material)?m.material:[m.material]).map(x=>x.name).join('|');
function standard(root:THREE.Object3D,pattern:RegExp){return meshes(root).flatMap(m=>Array.isArray(m.material)?m.material:[m.material]).find(m=>(m as THREE.MeshStandardMaterial).isMeshStandardMaterial&&pattern.test(m.name)) as THREE.MeshStandardMaterial|undefined;}
function template(high:boolean){
  const cached=templates.get(high);if(cached)return cached;
  const draco=new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const url=high?new URL('../assets/models/arachnid_ossuary.glb',import.meta.url):new URL('../assets/models/arachnid_ossuary_low.glb',import.meta.url);
  const pending=new GLTFLoader().setDRACOLoader(draco).loadAsync(url.href).then(gltf=>{
    const group=gltf.scene as unknown as THREE.Group;
    addAuthoredEnemyRelief(group,'arachnid');
    for(const mesh of meshes(group))retainTemplateGeometry(mesh.geometry);
    return group;
  }).catch(err=>{templates.delete(high);throw err;}).finally(()=>draco.dispose());
  templates.set(high,pending);return pending;
}
export async function loadArachnidAsset(){return (await template(false)).clone(true) as THREE.Group;}
export function loadArachnidHighTemplate(){return template(true);}

export interface ArachnidVisualRig {
  bodyMat:THREE.MeshStandardMaterial;
  weakMat:THREE.MeshStandardMaterial;
  abdomen:THREE.Object3D;
  legs:THREE.Object3D[];
  mandibles:THREE.Object3D[];
  detailed:boolean;
  prepareDetail:(template:THREE.Group)=>boolean;
  setDetail:(enabled:boolean)=>void;
}

/** Art only. Keep the original damage/critical point object and root/collision.
 * Geometry and texture instances are shared; per-enemy materials are independent. */
export function attachArachnidAsset(parent:THREE.Group,model:THREE.Group,authoritative:THREE.Object3D):ArachnidVisualRig|null{
  const body=find(model,'ARACHNID_BODY_RUNTIME'),abdomen=find(model,'WEAKPOINT_ARACHNID_ABDOMEN');
  const legs=Array.from({length:8},(_,i)=>find(model,'ARACHNID_LEG_'+i));
  const mandibles=Array.from({length:2},(_,i)=>find(model,'ARACHNID_MANDIBLE_'+i));
  if(!body||!abdomen||legs.some(o=>!o)||mandibles.some(o=>!o)||!standard(body,/Chitin/)||!standard(abdomen,/Venom_Membrane/))return null;
  const all=meshes(model), lowGeometry=all.map(m=>m.geometry), copies=new Map<THREE.Material,THREE.Material>();
  const own=(m:THREE.Material)=>{
    let c=copies.get(m);if(!c){c=m.clone();copies.set(m,c);}
    return c;
  };
  for(const m of all){m.material=Array.isArray(m.material)?m.material.map(own):own(m.material);m.castShadow=true;m.receiveShadow=true;}
  const bodyMat=standard(body,/Chitin/)!, weakMat=standard(abdomen,/Venom_Membrane/)!;
  const fallback=[...parent.children];
  model.name='AuthoredArachnidGLB';parent.add(model);parent.updateWorldMatrix(true,true);
  model.position.add(parent.worldToLocal(authoritative.getWorldPosition(new THREE.Vector3())).sub(parent.worldToLocal(abdomen.getWorldPosition(new THREE.Vector3()))));
  fallback.forEach(o=>{o.visible=false;});parent.updateWorldMatrix(true,true);
  let detailGeometry:THREE.BufferGeometry[]|null=null;
  const rig:ArachnidVisualRig={bodyMat,weakMat,abdomen,legs:legs as THREE.Object3D[],mandibles:mandibles as THREE.Object3D[],detailed:false,
    prepareDetail(high){
      if(detailGeometry)return true;
      const detailed=meshes(high);
      if(detailed.length!==all.length||detailed.some((m,i)=>m.name!==all[i].name||materialName(m)!==materialName(all[i])))return false;
      detailGeometry=detailed.map(m=>m.geometry);return true;
    },
    setDetail(enabled){
      const state=enabled&&!!detailGeometry;
      if(state===rig.detailed)return;
      all.forEach((m,i)=>{m.geometry=(state?detailGeometry!:lowGeometry)[i];});rig.detailed=state;
    }
  };
  return rig;
}

const rest=new WeakMap<THREE.Object3D,THREE.Euler>();
function rotate(object:THREE.Object3D,x:number,y:number,z:number){let r=rest.get(object);if(!r){r=object.rotation.clone();rest.set(object,r);}object.rotation.set(r.x+x,r.y+y,r.z+z);}
const sat=(x:number)=>THREE.MathUtils.clamp(Number.isFinite(x)?x:0,0,1);
/** Alternating tetrapod gait and actual venom shot anticipation using the
 * existing actionTimer. No simulation writes or additional RNG. */
export function animateArachnidVisuals(rig:ArachnidVisualRig,frame:EnemyAnimationFrame,actionTimer:number){
  const t=Math.max(0,Number.isFinite(frame.age)?frame.age:0),seed=Number.isFinite(frame.bobSeed)?frame.bobSeed:0;
  const stagger=sat(frame.staggerTimer/.55),motion=THREE.MathUtils.clamp(frame.moveFactor||0,0,1.8)*(1-stagger*.8);
  for(let i=0;i<rig.legs.length;i++){
    const s=i<4?-1:1, index=i%4;
    // Alternate legs along each side; opposite sides are out of phase.
    const phase=t*12.7+seed+(index%2===(i<4?0:1)?0:Math.PI), swing=Math.sin(phase),lift=Math.max(0,Math.cos(phase));
    rotate(rig.legs[i],swing*.08*motion,s*swing*.24*motion,s*lift*.12*motion);
  }
  const wind=sat(1-actionTimer/.52),release=sat(1-(3.2-actionTimer)/.24),hit=sat(frame.hitFlash);
  const breathing=.05+.055*(.5+.5*Math.sin(t*5.2+seed)), openness=breathing+wind*.42+release*.23+hit*.06;
  for(let i=0;i<2;i++)rotate(rig.mandibles[i],-wind*.17-release*.09,(i===0?-1:1)*openness,(i===0?1:-1)*.025);
  // Pulsating poison sac communicates the ranged attack, keeping the anchor fixed.
  const pulse=1+Math.sin(t*3.8+seed)*.015+wind*.045;
  rig.abdomen.scale.set(pulse,1+wind*.035,pulse);
  rig.weakMat.emissiveIntensity=.65+wind*1.35+release*.8;
}

export function arachnidHighBudget(quality:GraphicsQuality,touch:boolean,software:boolean){
  if(software||quality==='low')return 0;
  if(touch)return quality==='ultra'?1:0;
  return quality==='medium'?1:quality==='high'?2:3;
}
export interface ArachnidCandidate {id:number;distanceSq:number;detailed:boolean}
export function selectArachnidDetail(items:readonly ArachnidCandidate[],limit:number){
  return new Set(items.filter(a=>a.distanceSq<=(a.detailed?11:9)**2)
    .sort((a,b)=>(a.distanceSq-(a.detailed?2:0))-(b.distanceSq-(b.detailed?2:0))||a.id-b.id)
    .slice(0,Math.max(0,limit)).map(a=>a.id));
}
