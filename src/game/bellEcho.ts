import * as THREE from 'three/webgpu';
import { releaseTree } from './sceneResources';
import type { BellJourney } from './types';

type Step = [number, number];
type Vow = BellJourney['vow'];
const travel = 4;
const memory = 40;
const interval = 0.125;

export interface EchoMemory {
  history: Step[];
  sample: number;
  walk: null | {
    route: Step[];
    time: number;
    touched: number[];
    vow: Vow;
  };
}

export function forgetEcho(): EchoMemory {
  return { history: [], sample: 0, walk: null };
}

export function recordFootsteps(state: EchoMemory, dt: number, pos: THREE.Vector3) {
  state.sample -= dt;
  if (state.sample > 0) return;
  state.sample += interval;
  if (state.history.length === memory) state.history.shift();
  state.history.push([pos.x, pos.z]);
}

export function summonEcho(state: EchoMemory, pos: THREE.Vector3, vow: Vow) {
  state.walk = {route: [[pos.x, pos.z], ...state.history.slice().reverse()], time: -1.65, touched: [], vow};
}

type Walk = NonNullable<EchoMemory['walk']>;
const metal = 0xffc15a;
const mist = 0x7ceadf;

function mantle() {
  const geo = new THREE.LatheGeometry([
    [0.71,0.07],[0.44,0.82],[0.39,1.21],[0.55,1.49],[0.45,1.65],[0.24,1.76],
    [0.33,1.94],[0.28,2.14],[0.11,2.3],[0,2.33],
  ].map(([x,y])=>new THREE.Vector2(x,y)), 64);
  const pos = geo.getAttribute('position');
  for (let i=0; i<pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(x,z);
    const pleat = 1 + .07 * Math.cos(13*a + y*1.1);
    const rag = y < .2 ? .18 * (1 + Math.cos(a*11)) : 0;
    pos.setXYZ(i, x*pleat, y+rag, z*pleat*.76 - Math.max(0,1-y)*.34);
  }
  geo.computeVertexNormals();
  return geo;
}

// One reusable figure. Only the route, clock and enemy IDs enter the checkpoint.
export class BellEcho {
  readonly root = new THREE.Group();
  readonly position = new THREE.Vector3();
  private figure = new THREE.Group();
  private lantern = new THREE.Group();
  private pigment = new THREE.MeshBasicMaterial({color:mist, transparent:true, depthWrite:false, toneMapped:false});
  private cloth = new THREE.MeshStandardMaterial({color:0x162734, emissive:0x153539,
    transparent:true, depthWrite:false, roughness:0.83, side:THREE.DoubleSide});
  private steps = new THREE.InstancedMesh(new THREE.RingGeometry(.19,.22,20),this.pigment,memory+1);
  private scratch = new THREE.Object3D();
  private halo = new THREE.Group();
  private ring = new THREE.Mesh(new THREE.RingGeometry(.95,1,64),this.pigment);

  constructor(scene: THREE.Scene) {
    this.root.visible=false;
    this.steps.frustumCulled=false;
    this.steps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ring.rotation.x=-Math.PI/2;
    this.root.add(this.figure, this.steps, this.ring);
    this.figure.add(new THREE.Mesh(mantle(),this.cloth));
    const mask = new THREE.Mesh(new THREE.SphereGeometry(.21,16,12),this.pigment);
    mask.scale.set(.74,1.21,.38);
    mask.position.set(0,1.96,.205);
    this.figure.add(mask,this.halo);
    this.halo.position.set(0,1.96,-.24);
    this.halo.add(new THREE.Mesh(new THREE.TorusGeometry(.55,.012,5,48),this.pigment));
    const rays = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),this.pigment,13);
    for(let i=0;i<13;i++) {
      const a=i/13*2*Math.PI;
      this.scratch.position.set(-Math.sin(a)*.63,Math.cos(a)*.63,0);
      this.scratch.scale.set(.035,i===0?.31:.118,.02);
      this.scratch.rotation.set(0,0,a);
      this.scratch.updateMatrix();
      rays.setMatrixAt(i,this.scratch.matrix);
    }
    this.halo.add(rays);
    const bell = new THREE.LatheGeometry([[0,.35],[.12,.32],[.17,.23],[.19,.08],[.26,.015],[.26,-.027],[.12,.02]]
      .map(([x,y])=>new THREE.Vector2(x,y)),24);
    this.lantern.add(new THREE.Mesh(bell,this.pigment));
    const clapper=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),this.pigment);
    clapper.position.y=-.065;
    this.lantern.add(clapper);
    this.root.add(this.lantern);
    scene.add(this.root);
  }

  get color() {return this.pigment.color.getHex()}

  update(walk: Walk | null, player: THREE.Vector3, reduceMotion: boolean) {
    this.root.visible = !!walk && walk.time >= 0;
    if (!walk || !this.root.visible) return;
    const t=walk.time;
    const progress=Math.min(1,t/travel);
    const index=progress*(walk.route.length-1);
    const i=Math.floor(index), a=walk.route[i], b=walk.route[i+1] ?? a;
    this.position.set(a[0]+(b[0]-a[0])*(index-i),0,a[1]+(b[1]-a[1])*(index-i));
    const dx=player.x-this.position.x, dz=player.z-this.position.z;
    const dist=Math.hypot(dx,dz);
    const sway=reduceMotion ? 0 : Math.sin(t*5);
    this.pigment.color.setHex(walk.vow==='bind' ? metal : mist);
    this.pigment.opacity=Math.min(.87,.25+t*3);
    this.figure.visible=t<travel && dist>1.45;
    this.figure.position.copy(this.position);
    this.figure.position.y=.12+.08*sway;
    this.figure.rotation.y=Math.atan2(dx,dz);
    this.halo.rotation.z=reduceMotion?0:t*.45;
    this.cloth.opacity=Math.min(.84,Math.max(0,(dist-1.45)*.55),Math.max(0,(travel-t)*2));
    this.lantern.position.copy(this.position);
    this.lantern.position.y=.85+sway*.06;
    this.lantern.visible=t>=travel || dist>1.45;
    if(t<travel) this.lantern.position.addScaledVector(this.figure.getWorldDirection(this.scratch.position),.58);
    this.lantern.rotation.z=.24*sway;
    this.ring.position.copy(this.position).y=.052;
    this.ring.scale.setScalar(t>=travel?1.8:1.75+.17*sway);
    this.steps.count=0;
    this.scratch.rotation.set(-Math.PI/2,0,0);
    for (let k=i+1;k<walk.route.length;k++) {
      const [x,z]=walk.route[k], [px,pz]=walk.route[k-1];
      if (Math.hypot(x-px,z-pz)<.1) continue;
      const yaw=Math.atan2(x-px,z-pz);
      const side=k%2===0?.15:-.15;
      this.scratch.position.set(x+Math.cos(yaw)*side,.045,z-Math.sin(yaw)*side);
      this.scratch.rotation.set(-Math.PI/2,yaw,0,'YXZ');
      this.scratch.scale.set(.52,1,1);
      this.scratch.updateMatrix();
      this.steps.setMatrixAt(this.steps.count++,this.scratch.matrix);
    }
    this.steps.instanceMatrix.needsUpdate=true;
  }

  dispose() {
    this.root.removeFromParent();
    releaseTree(this.root);
  }
}

export function echoStage(walk: Walk) {
  return walk.time < 0 ? 'pending' : walk.time < travel ? 'walking'
    : walk.vow === 'hush' && walk.time < travel + 6 ? 'lantern' : 'ended';
}
