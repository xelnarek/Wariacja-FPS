import * as THREE from 'three/webgpu';
import { cardinalAttack } from './director';
import type { EnemyMeshBundle } from './models';

type BossParts = EnemyMeshBundle['parts'];
export interface BossPoseFrame {
  age: number;
  phaseCycle: number;
  actionTimer: number;
  shielded: boolean;
  enraged: boolean;
  staggerTimer: number;
  delta?: number;
}

// Only the Cardinal's decorative tentacles are skinned. No bones are used
// as collision targets. Suckers follow their nearest bone without detaching.
export function skinBossTentacle(root: THREE.Group, tube: THREE.Mesh, length: number): THREE.Bone[] {
  const geo = tube.geometry;
  const pos = geo.getAttribute('position');
  const indices = new Uint16Array(pos.count * 4);
  const weights = new Float32Array(pos.count * 4);
  const bones = Array.from({length: 4}, () => new THREE.Bone());
  bones.forEach((bone,i) => {
    bone.name = 'CardinalTentacleJoint' + i;
    if (i) {
      bone.position.y = -length / 3;
      bones[i-1].add(bone);
    }
  });
  for (let i=0;i<pos.count;i++) {
    const t = THREE.MathUtils.clamp(-pos.getY(i) / length * 3, 0, 3);
    const low = Math.floor(t), high = Math.min(3,low+1);
    indices[i*4] = low; indices[i*4+1] = high;
    weights[i*4] = 1-(t-low); weights[i*4+1] = t-low;
  }
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(indices,4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));
  const skin = new THREE.SkinnedMesh(geo,tube.material);
  skin.frustumCulled = false; // authored bounds change when the long tentacles curl
  root.remove(tube);
  root.add(skin); skin.add(bones[0]);
  root.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton(bones));
  for (const sucker of root.children.slice()) {
    if (sucker === skin) continue;
    const index = Math.round(THREE.MathUtils.clamp(-sucker.position.y/length,0,1)*3);
    bones[index].attach(sucker);
  }
  return bones;
}

// Visual state is a pure consequence of the combat clock. The Cardinal's
// windup coils and lunge unfurls; the Oracle's petals shield, charge and recoil.
// Nothing here moves the boss, its central hit point or shootable satellite eyes.
export function poseBoss(parts:BossParts,kind:'veilboss'|'oracleboss',f:BossPoseFrame):void {
  const time=f.age;
  const stagger=THREE.MathUtils.clamp(f.staggerTimer/.5,0,1);
  if(kind==='veilboss'){
    const attack=cardinalAttack(f.phaseCycle,f.enraged);
    const follow=f.enraged&&f.phaseCycle>=2.8;
    const local=follow?f.phaseCycle-2.8:f.phaseCycle;
    const tell=follow?.6:.85, duration=follow?.8:1.05;
    const release=THREE.MathUtils.smoothstep(local-tell,0,.18);
    const relax=THREE.MathUtils.smoothstep(local-tell-duration,0,.30);
    const coil=attack.state===1?THREE.MathUtils.smoothstep(attack.progress,0,1):1-release;
    const snap=local>=tell?release*(1-relax):0;
    for(const [index,bones] of (parts.bossJoints??[]).entries()){
      const a = Math.PI*2*index / Math.max(1,parts.bossJoints!.length);
      const phase=time*(f.enraged?4.7:3.1)+index*.72;
      for(let j=0;j<bones.length;j++){
        const wave=Math.sin(phase-j*.85)*.12*(1-stagger*.8);
        const bend=wave + (coil*.27-snap*.15)*(j===0?.45:1);
        bones[j].rotation.set(Math.sin(a)*bend, Math.sin(phase-j*.6)*.07, -Math.cos(a)*bend);
      }
    }
  }else{
    const charge=f.shielded?0:1-THREE.MathUtils.clamp(f.actionTimer/.7,0,1);
    const recovery=f.shielded?0:THREE.MathUtils.clamp((f.actionTimer-(f.enraged?1.12:1.82))/.28,0,1);
    const opening=f.shielded?-.60:.32+.32*charge+.18*recovery;
    parts.petals?.forEach((petal,i)=>{
      const wave=Math.sin(time*2.7+i*.95)*.11*(1-stagger*.75);
      const blend=f.delta===undefined?1:1-Math.exp(-18*Math.max(0,f.delta));
      petal.rotation.x=THREE.MathUtils.lerp(petal.rotation.x,opening+wave,blend);
      petal.rotation.y=THREE.MathUtils.lerp(petal.rotation.y,Math.sin(time*2.1+i)*.06*(1-charge),blend);
    });
  }
}
