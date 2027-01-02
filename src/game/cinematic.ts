import {poseBoss} from './bossMotion';
import * as THREE from 'three/webgpu';
import { buildEnemyModel } from './models';
import { releaseTree } from './sceneResources';
import type { ProceduralTextures } from './textures';

export type Film = 'veilboss' | 'oracleboss' | 'bind' | 'hush';
export const filmVoice = {veilboss:'bossVeil', oracleboss:'bossOracle', bind:'home', hush:'rest'} as const;
export const filmBit = {veilboss:1, oracleboss:2, bind:4, hush:8};
const smooth = (t: number) => THREE.MathUtils.smoothstep(t,0,1);
const tau = 2*Math.PI;

// An isolated stage keeps the combat camera, colliders and boss pose intact.
export class Cinematic {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(42,1,.08,120);
  readonly ending: boolean;
  readonly duration: number;
  elapsed = 0;
  private readonly animate: (p:number, t:number) => void;

  constructor(readonly kind: Film, tex: ProceduralTextures, env: THREE.Texture | null, reduced: boolean) {
    const scene = this.scene, camera = this.camera;
    const warm = kind === 'veilboss' || kind === 'bind';
    const ending = this.ending = kind === 'bind' || kind === 'hush';
    this.duration = ending ? 8 : 5.2;
    const accent = warm ? 0xffaa51 : 0x5fffe3;
    scene.environment = env;
    scene.environmentIntensity = .48;
    scene.background = new THREE.Color(warm ? 0x170e13 : 0x07121b);
    scene.fog = new THREE.FogExp2(warm ? 0x503030 : 0x16353f,.027);
    const key = new THREE.DirectionalLight(0xffebce,2.4);
    key.position.set(-5,7,5);
    const rim = new THREE.DirectionalLight(accent,4);
    rim.position.set(1,3,-4);
    const fire = new THREE.PointLight(accent,20,15);
    fire.position.set(2,1,3);
    scene.add(key,rim,fire,new THREE.HemisphereLight(0xacc7ee,0x56353a,1.3));
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(110,55),new THREE.MeshBasicMaterial({
      map:tex.skyline, color: warm ? 0xffd2ac : 0x90d6f1, fog:false,
    }));
    // Cover the frustum through the entire camera sweep, including ultrawide.
    sky.position.z = -66;
    camera.add(sky);
    scene.add(camera);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(105,90), new THREE.MeshStandardMaterial({
      color:0x263344, roughness:.25, metalness:.62, normalMap:tex.crystalNormal, normalScale:new THREE.Vector2(.35,.35),
    }));
    water.rotation.x=-Math.PI/2;
    water.position.y=-3.65;
    scene.add(water);
    const stone = new THREE.MeshStandardMaterial({map:tex.stoneMap,normalMap:tex.stoneNormal,color:0x847785});
    const gold = new THREE.MeshStandardMaterial({map:tex.bronzeMap,normalMap:tex.bronzeNormal,metalness:.63,roughness:.36,color:0xffdba6});
    const arch = new THREE.TorusGeometry(5.3,.24,10,64,Math.PI);
    const column = new THREE.CylinderGeometry(.42,.59,12,12);
    const band = new THREE.TorusGeometry(.5,.08,6,24);
    for(let i=0;i<4;i++){
      const z=-2-i*5;
      const span=new THREE.Mesh(arch,stone);
      span.position.set(0,2,z);
      scene.add(span);
      for(const side of [-1,1]){
        const shaft = new THREE.Mesh(column,stone);
        shaft.position.set(side*5.3,-4,z);
        scene.add(shaft);
        for(const y of [1.4,1.85,-2.8]){
          const cuff = new THREE.Mesh(band,gold);
          cuff.position.set(side*5.3,y,z);
          cuff.rotation.x=Math.PI/2;
          scene.add(cuff);
        }
      }
    }
    const motes = new Float32Array(360*3);
    for(let i=0;i<360;i++) {
      motes[3*i]=Math.sin(i*31.12)*10;
      motes[3*i+1]=Math.cos(i*13.8)*7;
      motes[3*i+2]=Math.sin(i*7.9)*8-3;
    }
    const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(motes,3)),
      new THREE.PointsMaterial({color:accent,size:.052,transparent:true,opacity:.67,depthWrite:false,blending:THREE.AdditiveBlending}));
    scene.add(dust);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({
      map:tex.runeDisc,color:accent,transparent:true,opacity:.48,depthWrite:false,blending:THREE.AdditiveBlending,
    }));
    halo.position.z=-2;
    scene.add(halo);
    const subject=new THREE.Group();
    scene.add(subject);
    let pose:(p:number,t:number)=>void;
    if(kind==='veilboss'||kind==='oracleboss'){
      const boss=buildEnemyModel(kind,tex);
      releaseTree(boss.shadow);
      if(boss.telegraphRing) releaseTree(boss.telegraphRing);
      subject.add(boss.group);
      boss.group.position.y=warm ? -1.32 : 0;
      pose=(p,t)=>{
        const reveal=smooth(p*3);
        subject.position.y=-1.85*(1-reveal)+Math.sin(t*1.7)*.14;
        subject.rotation.y=(warm ? -.53 : .42)*(1-reveal)+Math.sin(t)*.08;
        if(boss.parts.ring) boss.parts.ring.rotation.z=t*.53;
        poseBoss(boss.parts,kind,{age:t,phaseCycle:reveal*.85,actionTimer:.7*(1-reveal),shielded:reveal<.4,enraged:false,staggerTimer:0});
        boss.parts.tentacles?.forEach((part,i)=>{part.rotation.x=.23*Math.sin(t*2+i);});
        if(boss.weakMat) boss.weakMat.emissiveIntensity=.75+1.6*reveal+.38*Math.sin(t*4);
        const sweep=smooth(p);
        camera.position.set((warm?-1:1)*(3.4-4.1*sweep),-2+2.9*sweep,14.4-7*sweep);
        camera.lookAt(0,-.55+.75*reveal,0);
      };
    } else {
      // Twelve lights on the tide. The knot brings them all home. Cutting the
      // rope stills the clapper and only one light crosses the water.
      const bell=new THREE.Group();
      subject.add(bell);
      const profile=[[.04,1.9],[.7,1.82],[1,1.54],[1.08,.44],[1.32,-.57],[1.7,-1.06],[1.84,-1.14],[1.85,-1.31],[1.68,-1.36],[1.5,-1.13],[1.08,-.51],[.86,1.23],[.05,1.55]];
      bell.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),64),gold));
      for(const [r,y] of [[1.82,-1.24],[1.48,-.77],[1.13,.37],[1.09,.62],[1.04,1.35]]){
        const trim = new THREE.Mesh(new THREE.TorusGeometry(r,.052,8,56),gold);
        trim.position.y=y; trim.rotation.x=Math.PI/2;
        bell.add(trim);
      }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(.067,.07,6,12),stone);
      rope.position.y=4.75;
      bell.add(rope);
      const clapper=new THREE.Mesh(new THREE.SphereGeometry(.31,16,12),gold);
      clapper.position.y=-1.43;
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.8,8),gold);
      stem.position.y=1.4;
      clapper.add(stem);bell.add(clapper);
      const lights:THREE.Sprite[]=[];
      for(let i=0;i<12;i++){
        const light=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.emberSprite,color:accent,blending:THREE.AdditiveBlending,depthWrite:false}));
        lights.push(light);scene.add(light);
      }
      const waves = Array.from({length:3},()=>{
        const ripple=new THREE.Mesh(new THREE.RingGeometry(.98,1,64),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,color:accent}));
        ripple.position.y=-3.61;ripple.rotation.x=-Math.PI/2;scene.add(ripple);return ripple;
      });
      pose=(p,t)=>{
        const beat=Math.sin(t*2.7), release=smooth((p-.22)/.56);
        bell.rotation.z=beat*.21*(warm ? 1 : 1-release);
        clapper.rotation.z=-bell.rotation.z*1.7;
        bell.position.y=warm ? .5+release*2 : .5-6.2*release;
        rope.position.y=4.75+(warm ? 0 : release*9);
        halo.material.opacity=.6*(1-release);
        lights.forEach((light,i)=>{
          const home=warm||i===0;
          const path=home?smooth((p-i*.017)/.78):0;
          const a=i*tau/12+t*.28;
          light.position.set(Math.cos(a)*(3.8-path*1.6),-3.1+path*3.1+Math.sin(t+i)*.3,-4+Math.sin(a)*2+path*7);
          light.scale.setScalar((.9+path*.75)*(home?1:1-release));
        });
        waves.forEach((wave,i)=>{
          const f=(t*.42+i/3)%1;
          wave.scale.setScalar(.1+f*7);wave.material.opacity=(1-f)*.45;
        });
        camera.position.set(-2+4*p,-1.5+2*p,7+7*smooth(p));
        camera.lookAt(0,-.32-release*.58,0);
        sky.material.color.set(warm ? 0xffd2ac : 0x90d6f1).multiplyScalar(.45+release*(warm?1.35:.5));
      };
    }
    this.animate=(p,t)=>{
      if(reduced){p=.55;t=this.duration*p;}
      dust.rotation.y=t*.06; dust.position.y=Math.sin(t*.6)*.6;
      halo.rotation.z=t*.085;
      fire.intensity=18+7*Math.sin(t*3);
      pose(p,t);
      const scale = Math.max(1.35, camera.aspect * .67);
      sky.scale.setScalar(scale);
      sky.position.set(-16 * scale, 7 * scale, -66);
      if(camera.aspect<1.4) camera.position.multiplyScalar(1.4/camera.aspect);
    };
  }

  draw(renderer: THREE.WebGPURenderer, aspect:number) {
    if(this.camera.aspect!==aspect){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
    this.animate(this.elapsed/this.duration,this.elapsed);
    renderer.render(this.scene,this.camera);
  }
  dispose(){releaseTree(this.scene);}
}
