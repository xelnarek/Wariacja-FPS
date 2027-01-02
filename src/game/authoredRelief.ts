import * as THREE from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export type AuthoredEnemy='hound'|'arachnid'|'rlyeh'|'ripper'|'brute'|'centipede';
type V=readonly[number,number,number];
type Piece={node:string;mat:RegExp;points:V[];radius:number;tip:number;steps:number;sides:number;oval:number};
const sides=[-1,1] as const;
// The additions remain merged into existing GLB primitives/materials, so this
// extra close-up density does not create new draw calls or runtime objects.
const BUDGET:Record<AuthoredEnemy,number>={hound:2700,arachnid:2450,rlyeh:2450,ripper:2600,brute:2900,centipede:3200};
function recipe(kind:AuthoredEnemy) {
 const out:Piece[]=[];
 const add=(node:string,mat:RegExp,points:V[],radius:number,tip=.002,steps=8,section=7,oval=1)=>out.push({node,mat,points,radius,tip,steps,sides:section,oval});
 switch(kind){
  case 'hound':
   for(const s of sides){
    // Hooked upper cheek teeth on the skull, and upward-facing secondary
    // tusks on the real moving mandible. Leave the dorsal weakpoint untouched.
    add('HOUND_BODY_RUNTIME',/Blood_Stained_Ivory/,[[s*.21,.80,1.35],[s*.27,.73,1.40],[s*.22,.68,1.51]],.042,.002,10,8,.8);
    add('HOUND_JAW_GEOMETRY',/Blood_Stained_Ivory/,[[s*.19,.68,1.31],[s*.23,.73,1.36],[s*.17,.80,1.43]],.039,.002,10,8,.8);
    add('HOUND_JAW_GEOMETRY',/Blood_Stained_Ivory/,[[s*.13,.68,1.47],[s*.14,.72,1.51],[s*.10,.78,1.57]],.027,.0015,8,7);
    // Split lateral shoulder blades and a raised pale line of scar tissue.
    add('HOUND_BODY_RUNTIME',/Yellowed_Split_Bone/,[[s*.31,1.02,.58],[s*.49,1.11,.48],[s*.54,1.13,.34]],.082,.004,10,8,.63);
    add('HOUND_BODY_RUNTIME',/Blood_Stained_Ivory/,[[s*.41,.75,.44],[s*.475,.69,.36],[s*.45,.59,.22]],.017,.009,9,7);
   }
   for(let i=0;i<4;i++){
    const s=i%2===0?-1:1, z=i<2?.83:-.29;
    add('HOUND_LEG_'+i+'_GEOMETRY',/Black_Iron_Keratin/,[[s*.32,.065,z],[s*.37,.07,z+.075],[s*.36,.035,z+.13]],.035,.0015,7,6);
   }
   break;
  case 'arachnid':
   for(const s of sides){
    add('ARACHNID_BODY_RUNTIME',/Old_Ivory/,[[s*.24,.96,.58],[s*.34,1.06,.64],[s*.32,1.13,.75]],.057,.002,10,8,.72);
    add('ARACHNID_MANDIBLE_'+(s<0?0:1),/Old_Ivory/,[[s*.20,.49,.79],[s*.26,.44,.92],[s*.17,.36,1.03]],.035,.0015,9,7,.7);
    for(let i=0;i<4;i++){
     const k=(s<0?0:4)+i, x=s*(.70+.08*Math.sin(Math.PI*i/3)), y=1.02+.1*(1-i/3),z=.64-i*.39;
     // Distinct side-hook/serration follows the authored leg articulation.
     add('ARACHNID_LEG_'+k,/Old_Ivory/,[[x,y-.025,z],[x+s*.10,y+.05,z+.036],[x+s*.145,y+.11,z-.015]],.043,.002,8,7,.62);
    }
   }
   break;
  case 'rlyeh':
   for(const s of sides){
    // Uneven orbital cheek fangs and fluted shoulder bones don't cover the eye.
    add('RLYEH_ARMOR_Rlyeh_Fossilised_Spines',/Fossilised_Spines/,[[s*.20,2.13,.47],[s*.27,2.01,.57],[s*.21,1.92,.60]],.040,.002,10,8,.73);
    add('RLYEH_ARMOR_Rlyeh_Fossilised_Spines',/Fossilised_Spines/,[[s*.49,1.82,.20],[s*.71,1.97,.30],[s*.76,2.10,.19]],.065,.003,10,8,.62);
    add('RLYEH_ARMOR_Rlyeh_Mottled_Tendons',/Mottled_Tendons/,[[s*.38,1.67,.43],[s*.47,1.53,.48],[s*.52,1.39,.42]],.025,.010,9,7);
    const i=s<0?0:1;
    // Chitin barbs curve around rather than in front of the tentacle suckers.
    add('RLYEH_APPENDAGE_'+i+'_Rlyeh_SaltScoured_Chitin',/SaltScoured_Chitin/,[[s*.95,1.34,.32],[s*1.10,1.39,.40],[s*1.12,1.48,.35]],.059,.003,9,7,.6);
    add('RLYEH_APPENDAGE_'+i+'_Rlyeh_SaltScoured_Chitin',/SaltScoured_Chitin/,[[s*.98,1.12,.54],[s*1.12,1.13,.65],[s*1.10,1.23,.67]],.047,.002,8,7,.6);
    const j=s<0?2:3;
    add('RLYEH_APPENDAGE_'+j+'_Rlyeh_SaltScoured_Chitin',/SaltScoured_Chitin/,[[s*.71,.72,.44],[s*.82,.79,.51],[s*.88,.87,.51]],.045,.002,8,6,.7);
   }
   break;
  case 'ripper':
   for(const s of sides){
    // Split helmet teeth and the broken ivory rim of the executioner's jaw.
    add('RIPPER_BODY_RUNTIME',/Aged_Bone/,[[s*.18,2.10,.48],[s*.22,1.99,.57],[s*.16,1.91,.60]],.044,.002,10,8,.74);
    add('RIPPER_BODY_RUNTIME',/Aged_Bone/,[[s*.09,2.07,.51],[s*.10,2.00,.58],[s*.055,1.94,.59]],.027,.0016,8,7);
    add('RIPPER_BODY_RUNTIME',/Rusted_Blood_Bronze/,[[s*.18,2.33,.46],[s*.27,2.40,.43],[s*.30,2.43,.34]],.028,.004,9,7,.64);
    // Scarred stretched tendons beside (not over) the exact heart core.
    add('RIPPER_BODY_RUNTIME',/Exposed_Burgundy_Muscle/,[[s*.42,1.78,.44],[s*.57,1.64,.53],[s*.48,1.47,.56]],.034,.012,10,8);
    const i=s<0?0:1;
    add('RIPPER_LEG_'+i+'_GEOMETRY',/Aged_Bone/,[[s*.30,.22,.15],[s*.38,.16,.24],[s*.35,.055,.35]],.037,.002,8,7);
   }
   // Arm-mounted exposed bony ridge moves with the real weapon swing.
   add('RIPPER_WEAPON_ARM_GEOMETRY',/Aged_Bone/,[[.98,1.53,.27],[1.20,1.42,.34],[1.25,1.22,.47]],.060,.003,12,8,.65);
   add('RIPPER_WEAPON_ARM_GEOMETRY',/Aged_Bone/,[[1.10,1.26,.39],[1.28,1.18,.44],[1.25,1.04,.56]],.048,.002,10,7,.66);
   break;
  case 'brute':
   for(const s of sides){
    add('HEAD_LowerJaw',/Old_Bone/,[[s*.23,2.57,.67],[s*.26,2.64,.75],[s*.19,2.84,.77]],.065,.003,10,8,.82);
    add('HEAD_LowerJaw',/Old_Bone/,[[s*.10,2.57,.75],[s*.13,2.64,.81],[s*.10,2.73,.80]],.036,.002,8,7);
    add('Rib_Sinew_'+s,/Old_Bone/,[[s*.49,2.37,.46],[s*.70,2.22,.57],[s*.87,2.01,.47]],.057,.003,10,8,.62);
    add('Rib_Sinew_'+s,/Old_Bone/,[[s*.48,1.94,.52],[s*.66,1.79,.66],[s*.82,1.65,.43]],.055,.003,10,8,.62);
    add('Shoulder_Spur_'+s+'_1',/Old_Bone/,[[s*1.12,2.63,.19],[s*1.37,2.77,.25],[s*1.48,2.91,.20]],.072,.004,10,8,.74);
   }
   // Three extra pointed teeth in the mace head only, not a second hitbox.
   for(let i=0;i<3;i++){
    const a=2*Math.PI*i/3;
    add('CLUB_Spike_0',/Old_Bone/,[[1.38+.35*Math.cos(a),.78+.35*Math.sin(a),.55],[1.39+.40*Math.cos(a),.83+.40*Math.sin(a),.79],[1.39+.39*Math.cos(a),.86+.39*Math.sin(a),.91]],.053,.0025,9,7,.8);
   }
   break;
  case 'centipede':
   for(const s of sides){
    add('Head_Mandible_'+s,/Old_Bone/,[[s*.42,.23,.69],[s*.56,.23,.79],[s*.54,.36,.91]],.051,.002,8,7,.76);
    add('Head_Fang_'+s,/Old_Bone/,[[s*.29,.16,1.01],[s*.38,.19,1.15],[s*.34,.29,1.20]],.044,.002,8,7,.7);
    add('Head_Forehead_BonePlate',/Old_Bone/,[[s*.36,1.13,-.04],[s*.49,1.29,.10],[s*.52,1.41,.03]],.073,.003,10,8,.68);
   }
   for(let i=0;i<9;i++){
    const t=i/8,z=-.78-i*.68,x=.12*Math.sin(i*.46)*(.45+t),y=.44-.03*Math.sin(i*.55),taper=1-.30*t;
    for(const s of sides)add('SEGMENT_'+String(i).padStart(2,'0')+'_RUNTIME_MESH',/Old_Bone/,
     [[x+s*.34*taper,y+.39*taper,z-.075],[x+s*.45*taper,y+.52*taper,z-.13],[x+s*.49*taper,y+.60*taper,z-.24]],.044*taper,.0018,6,6,.62);
   }
   break;
 }
 return out;
}

function findMesh(root:THREE.Object3D,node:string,material:RegExp){
 const branch=root.getObjectByName(node)??root.getObjectByName(node+'.001')??root.getObjectByName(node+'001');
 if(!branch)return;
 let matched:THREE.Mesh|undefined;
 branch.traverse(o=>{
  const m=o as THREE.Mesh;if(!matched&&m.isMesh&&!Array.isArray(m.material)&&material.test(m.material.name))matched=m;
 });
 return matched;
}
function makeHorn(p:Piece) {
 const path=new THREE.CatmullRomCurve3(p.points.map(q=>new THREE.Vector3(...q)));
 // Increase axial and radial tessellation for smoother organic ridges, while
 // the species triangle budget still hard-limits total supplemental geometry.
 const axial=Math.min(32,Math.ceil(p.steps*1.25));
 const radial=Math.min(20,Math.ceil(p.sides*1.25));
 const g=new THREE.TubeGeometry(path,axial,p.radius,radial,false);
 const pos=g.getAttribute('position'),center=new THREE.Vector3(),v=new THREE.Vector3();
 for(let i=0;i<=axial;i++){
  const t=i/axial;path.getPointAt(t,center);
  const taper=(p.radius*(1-t)**.74+p.tip*t)/p.radius;
  for(let j=0;j<=radial;j++){
   const k=i*(radial+1)+j;
   v.fromBufferAttribute(pos,k).sub(center).multiplyScalar(taper);
   // Asymmetrical cross-section and shallower serrations look carved rather
   // than a perfectly smooth cone, preserving the original PBR UVs.
   const angle=j/p.sides*Math.PI*2;
   v.multiplyScalar(1+.075*Math.cos(angle*3+t*4));
   v.z*=p.oval;v.add(center);pos.setXYZ(k,v.x,v.y,v.z);
  }
 }
 g.computeVertexNormals();
 const n=g.getAttribute('normal'),a=new THREE.Vector3(),b=new THREE.Vector3();
 for(let i=0;i<=p.steps;i++){
  const j=i*(p.sides+1),k=j+p.sides;
  a.fromBufferAttribute(n,j).add(b.fromBufferAttribute(n,k)).normalize();n.setXYZ(j,a.x,a.y,a.z);n.setXYZ(k,a.x,a.y,a.z);
 }
 return g;
}

/** Add true, UV-mapped sculptured surfaces to the original GLB primitives,
 * consuming their existing material and draw. The same recipe/pivots are used
 * for each low/high template. Gameplay colliders and weakpoint objects never
 * participate. On invalid asset shape, generated relief is simply skipped. */
export function addAuthoredEnemyRelief(root:THREE.Group,kind:AuthoredEnemy) {
 if(root.userData.authoredRelief)return;
 root.updateMatrixWorld(true);
 const pieces=recipe(kind),groups=new Map<THREE.Mesh,THREE.BufferGeometry[]>();
 let applied=0,triangles=0;
 const transform=new THREE.Matrix4();
 for(const p of pieces){
  const mesh=findMesh(root,p.node,p.mat);
  if(!mesh||!mesh.geometry.index||mesh.geometry.morphAttributes.position?.length)continue;
  const g=makeHorn(p);
  transform.copy(mesh.matrixWorld).invert().multiply(root.matrixWorld);g.applyMatrix4(transform);
  // Ripper's authored primitives use an extra UV layer. Populate it on the
  // new triangles, retaining all original UVs, positions and authored normals.
  for(const name of Object.keys(mesh.geometry.attributes)){
   if(g.hasAttribute(name))continue;
   if(name==='uv1'||name==='uv2'){g.setAttribute(name,g.getAttribute('uv').clone());continue;}
  }
  for(const name of Object.keys(g.attributes))if(!mesh.geometry.hasAttribute(name))g.deleteAttribute(name);
  if(Object.keys(mesh.geometry.attributes).some(name=>!g.hasAttribute(name))){g.dispose();continue;}
  const added=g.index!.count/3;
  if(triangles+added>BUDGET[kind]){g.dispose();continue;}
  const bin=groups.get(mesh)??[];bin.push(g);groups.set(mesh,bin);
  triangles+=added;applied++;
 }
 let mergedTriangles=0;
 for(const [mesh,details] of groups){
  const merged=mergeGeometries([mesh.geometry,...details]);
  if(merged){
   const extra=details.reduce((n,g)=>n+g.index!.count/3,0);
   merged.computeBoundingBox();merged.computeBoundingSphere();
   merged.userData={...mesh.geometry.userData,authoredReliefTriangles:extra};
   mesh.geometry=merged;mergedTriangles+=extra;
  }
  details.forEach(g=>g.dispose());
 }
 root.userData.authoredRelief={kind,applied,expected:pieces.length,triangles:mergedTriangles};
}
