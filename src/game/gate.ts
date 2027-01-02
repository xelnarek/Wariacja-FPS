import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import gate from '../assets/models/gate.glb?url';
import simpleGate from '../assets/models/gate-low.glb?url';
import { releaseTree } from './sceneResources';
import type { ProceduralTextures } from './textures';

export class PortalGate {
  private disposed = false;
  private mixer?: THREE.AnimationMixer;
  private lod = new THREE.LOD();
  private lights=new Map<THREE.MeshStandardMaterial,number>();
  private active=false;

  constructor(parent: THREE.Group, tex: ProceduralTextures, low: boolean) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const original = parent.children[0];
    original.visible = true;
    const load = async (url: string, distance: number) => {
      const {scene,animations} = await loader.loadAsync(url);
      if (this.disposed) { releaseTree(scene); return; }
      scene.traverse(obj => {
        if (!(obj instanceof THREE.Mesh)) return;
        const m = obj.material as THREE.MeshStandardMaterial;
        if (m.name === 'Slate') { m.map = tex.stoneMap; m.normalMap = tex.stoneNormal; }
        if (m.name === 'Patina') { m.map = tex.bronzeMap; m.normalMap = tex.bronzeNormal; }
        if(!this.lights.has(m))this.lights.set(m,m.emissiveIntensity);m.emissiveIntensity=this.active?(this.lights.get(m)??0):0;
      });
      if (!distance) {
        this.mixer = new THREE.AnimationMixer(scene);
        for (const clip of animations) this.mixer.clipAction(clip).play();
      }
      this.lod.addLevel(scene, distance, 0.1);
      original.visible = false;
    };
    parent.add(this.lod);
    void load(low ? simpleGate : gate, 0)
      .then(() => !low && !this.disposed ? load(simpleGate, 26) : undefined)
      .catch(error => console.warn('Portal mesh unavailable', error));
  }

  update(dt: number,active:boolean) {
    if(this.active!==active){this.active=active;for(const [m,intensity] of this.lights)m.emissiveIntensity=active?intensity:0;}
    if(active)this.mixer?.update(dt);
  }
  dispose() {
    this.disposed = true;
    this.mixer?.stopAllAction();
    this.lod.removeFromParent();
    releaseTree(this.lod);this.lights.clear();
  }
}
