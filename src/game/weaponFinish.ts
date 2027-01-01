import * as THREE from 'three/webgpu';
import packed from '../assets/models/weapon-ornaments.json?raw';
interface OrnamentData {p:number[];i:number[];c:number[]}
export type OrnamentId='revolver'|'blunder'|'crossbow'|'censer'|'tome'|'halberd'|'mercuryLeft'|'mercuryRight'|'bell';
const parts=JSON.parse(packed) as Record<OrnamentId,OrnamentData>;
const palette=[new THREE.Color(0x9b743f),new THREE.Color(0x343941),new THREE.Color(0x7d9c8b)];
export const makeOrnamentMaterial=()=>new THREE.MeshStandardMaterial({vertexColors:true,metalness:.62,roughness:.43});
// One additional static mesh per moving parent. Each rig owns its geometry and
// material, so preview disposal never invalidates another weapon.
export function attachOrnament(parent:THREE.Object3D,id:OrnamentId,material:THREE.MeshStandardMaterial) {
 const data=parts[id];const geo=new THREE.BufferGeometry();const colors:number[]=[];
 for(const c of data.c){const p=palette[c];colors.push(p.r,p.g,p.b);}
 geo.setAttribute('position',new THREE.Float32BufferAttribute(data.p.map(v=>v*.0001),3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(data.i);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new THREE.Mesh(geo,material);mesh.name=`BlenderOrnament_${id}`;parent.add(mesh);return mesh;
}
