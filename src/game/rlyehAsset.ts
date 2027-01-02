import {addAuthoredEnemyRelief} from './authoredRelief';
import * as THREE from 'three/webgpu';
import {DRACOLoader, DRACO_GLTF_CONFIG} from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {retainTemplateGeometry} from './sceneResources';

const templates = new Map<boolean,Promise<THREE.Group>>();
let highTemplate:THREE.Group|undefined;
let highPending=false;
let retryAt=0;
function loadTemplate(high:boolean) {
  const cached=templates.get(high);
  if(cached)return cached;
  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const url=high?new URL('../assets/models/rlyeh_abyssal_sentinel.glb', import.meta.url)
    :new URL('../assets/models/rlyeh_abyssal_sentinel_low.glb', import.meta.url);
  const pending=new GLTFLoader().setDRACOLoader(draco).loadAsync(url.href)
    .then(asset => {
      const root = asset.scene as unknown as THREE.Group;
      addAuthoredEnemyRelief(root,'rlyeh');
      root.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) retainTemplateGeometry(mesh.geometry);
      });
      return root;
    }).catch(error => {templates.delete(high);throw error;}).finally(() => draco.dispose());
  templates.set(high,pending);
  return pending;
}
/** Close detail is loaded lazily; low template supplies every spawn. */
export async function loadRlyehAsset() {
  return (await loadTemplate(false)).clone(true) as THREE.Group;
}
const meshes=(root:THREE.Object3D)=>{
  const result:THREE.Mesh[]=[];
  root.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)result.push(m);});
  return result;
};
const materialSignature=(mesh:THREE.Mesh)=>
  (Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>m.name).join('|');

type RlyehRig = {
  tentacles: THREE.Object3D[];
  legs: THREE.Object3D[];
  rest: Map<THREE.Object3D, THREE.Euler>;
  hipRest: Map<THREE.Object3D, number>;
  meshes: THREE.Mesh[];
  low: THREE.BufferGeometry[];
  high?: THREE.BufferGeometry[];
  detailed: boolean;
  canDetail: boolean;
};
const rigs = new WeakMap<THREE.Group, RlyehRig>();
export function rlyehDetailState(group:THREE.Group):boolean|undefined {
  const rig=rigs.get(group);
  return rig?.canDetail&&(highTemplate||highPending||performance.now()>=retryAt)?rig.detailed:undefined;
}

function getMaterial(root: THREE.Object3D, pattern: RegExp): THREE.MeshStandardMaterial | undefined {
  let result: THREE.MeshStandardMaterial | undefined;
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || result) return;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const pbr = mat as THREE.MeshStandardMaterial;
      if (pbr.isMeshStandardMaterial && pattern.test(mat.name)) result = pbr;
    }
  });
  return result;
}

/** Preserve existing enemy group, weakPoint object, collision, hit resolution and HP.
 * Failed imports leave the procedural fallback completely unchanged. */
export function attachRlyehAsset(parent: THREE.Group, model: THREE.Group, authoritative: THREE.Object3D) {
  const marker = model.getObjectByName('WEAKPOINT_CHEST');
  const tentacles = Array.from({length:6}, (_, i) => model.getObjectByName('RLYEH_TENTACLE_' + i));
  const legs = Array.from({length:2}, (_, i) => model.getObjectByName('RLYEH_LEG_' + i));
  if (rigs.has(parent) || !marker || tentacles.some(o => !o) || legs.some(o => !o)
    || !getMaterial(model, /SaltScoured_Chitin/) || !getMaterial(model, /Amber_Weakpoint/)) return null;
  const all=meshes(model);
  const copies = new Map<THREE.Material, THREE.Material>();
  function own(mat: THREE.Material) {
    let c = copies.get(mat);
    if (!c) {
      c = mat.clone();
      const pbr = c as THREE.MeshStandardMaterial;
      if (pbr.isMeshStandardMaterial && /SaltScoured_Chitin|Fossilised_Spines|Mottled_Tendons/.test(c.name)) {
        pbr.roughness = Math.max(.54, pbr.roughness);
      }
      copies.set(mat, c);
    }
    return c;
  }
  model.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
    mesh.castShadow = true; mesh.receiveShadow = true;
  });
  const fallback = [...parent.children];
  model.name = 'AuthoredRlyehGLB';
  parent.add(model);
  parent.updateWorldMatrix(true,true);
  // Positions include Three's actual instance transform, e.g. restored group yaw.
  model.position.add(parent.worldToLocal(authoritative.getWorldPosition(new THREE.Vector3()))
    .sub(parent.worldToLocal(marker.getWorldPosition(new THREE.Vector3()))));
  fallback.forEach(o => {o.visible = false;});
  parent.updateWorldMatrix(true,true);
  const a = tentacles as THREE.Object3D[], b = legs as THREE.Object3D[];
  const rig:RlyehRig = {
    tentacles: a, legs: b,
    rest: new Map([...a,...b].map(o=>[o,o.rotation.clone()])),
    hipRest: new Map(b.map(o=>[o,o.position.y])),
    meshes:all,low:all.map(m=>m.geometry),detailed:false,canDetail:true,
  };
  rigs.set(parent,rig);
  return {bodyMat:getMaterial(model,/SaltScoured_Chitin/)!, weakMat:getMaterial(model,/Amber_Weakpoint/)!, marker, tentacles:a, legs:b};
}

type RlyehPose = { age:number; bobSeed:number; moveFactor:number; hitFlash:number; staggerTimer:number; chargeState?:number };
/** Contact attacker: independently phased reaching/gripping arms, heavier gait.
 * The chest marker and enemy root are deliberately never animated here. */
export function animateRlyehAsset(parent: THREE.Group, frame: RlyehPose) {
  const rig = rigs.get(parent);
  if (!rig) return;
  const val=(v:number)=>Number.isFinite(v)?v:0;
  const time=Math.max(0,val(frame.age));
  const seed=val(frame.bobSeed);
  const hit=THREE.MathUtils.clamp(val(frame.hitFlash),0,1);
  const stagger=THREE.MathUtils.clamp(val(frame.staggerTimer)/.55,0,1);
  const wind=frame.chargeState===1?1:0,swing=frame.chargeState===2?1:0;
  const stride=THREE.MathUtils.clamp(val(frame.moveFactor),0,1.35)*(1-.84*stagger)*(wind?.15:1);
  for (let i=0;i<rig.tentacles.length;i++) {
    const t=rig.tentacles[i], rest=rig.rest.get(t)!;
    const phase=time*(i>=4?4.1:2.55)+seed+i*1.1;
    const strength=(1-.7*stagger)*(i>=4?.74:1);
    // Opposite shoulders and shorter throat appendages follow deliberately
    // different phase/sway; the strike response is visually contained.
    const side=i%2===0?-1:1, reach=i>=4?.55:1;
    t.rotation.set(rest.x+Math.sin(phase)*.24*strength-hit*.08+reach*(swing*.52-wind*.32),
      rest.y+Math.cos(phase*.75+i)*.15*strength+side*reach*(wind*.38-swing*.24),
      rest.z+Math.cos(phase*.82)*.15*strength+side*reach*wind*.18);
  }
  for (let i=0;i<rig.legs.length;i++) {
    const leg=rig.legs[i], rest=rig.rest.get(leg)!;
    const phase=time*6.4+seed+i*Math.PI;
    const step=Math.sin(phase);
    leg.rotation.set(rest.x+step*.16*stride,rest.y,rest.z+Math.cos(phase)*.024*stride);
    // Limit downward displacement of the forward claw as the leg swings.
    leg.position.y=rig.hipRest.get(leg)!+Math.max(0,step)*.087*stride+Math.abs(step)*.034*stride;
  }
}


type RlyehLodCandidate={kind:string;id:number;bundle:{group:THREE.Group};pos:THREE.Vector3};
/** Limit the dense version to the nearest 1–2 eligible enemies. Hysteresis
 * makes distance transitions stable; no RNG, HP or gameplay state is touched. */
export function updateRlyehDetails(enemies:readonly RlyehLodCandidate[], player:THREE.Vector3, limit:number, selection?:ReadonlySet<number>) {
  let first:RlyehRig|undefined, second:RlyehRig|undefined;
  let score1=Infinity,score2=Infinity,id1=Infinity,id2=Infinity;
  if(limit>0)for(const e of enemies) {
    if(e.kind!=='rlyeh'||selection&&!selection.has(e.id))continue;
    const rig=rigs.get(e.bundle.group);
    if(!rig||!rig.canDetail)continue;
    const d=(e.pos.x-player.x)**2+(e.pos.z-player.z)**2;
    if(d>(rig.detailed?12:10)**2)continue;
    const score=d-(rig.detailed?3:0);
    if(score<score1||(score===score1&&e.id<id1)){
      second=first; score2=score1; id2=id1;
      first=rig; score1=score; id1=e.id;
    }else if(score<score2||(score===score2&&e.id<id2)){
      second=rig;score2=score;id2=e.id;
    }
  }
  if(first&&!highTemplate&&!highPending&&performance.now()>=retryAt){
    highPending=true;
    void loadTemplate(true).then(root=>{highTemplate=root;}).catch(err=>{
      retryAt=performance.now()+15000;console.warn('[Wariacja FPS] Rlyeh detail unavailable; retaining low model.',err);
    }).finally(()=>{highPending=false;});
  }
  if(limit<2)second=undefined;
  for(const e of enemies){
    if(e.kind!=='rlyeh')continue;
    const rig=rigs.get(e.bundle.group);
    if(!rig)continue;
    const desired=!!highTemplate&&(rig===first||rig===second);
    if(rig.detailed===desired)continue;
    if(desired&&!rig.high){
      const high=meshes(highTemplate!);
      // The offline build validates node positions and primitive ordering.
      // Refuse ambiguous meshes rather than applying a wrong geometry.
      if(high.length!==rig.meshes.length||high.some((m,i)=>m.name!==rig.meshes[i].name||materialSignature(m)!==materialSignature(rig.meshes[i]))){
        rig.canDetail=false;
        continue;
      }
      rig.high=high.map(m=>m.geometry);
    }
    const selected=desired?rig.high!:rig.low;
    rig.meshes.forEach((m,i)=>{m.geometry=selected[i];});
    rig.detailed=desired;
  }
}
