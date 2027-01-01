import { test, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { activeSpineMask, followHead, hitsSpine, makeSpine, type Spine } from './centipede';
import { pressure, chooseThreat, balanceSpawn, isShooter } from './director';

test('compressed leading segment no longer hides a visible hittable tail', () => {
  const spine: Spine=[]; const head={x:0,y:0,z:0};
  for(let n=0;n<105;n++) {head.x=n<100?n*0.1:10-(n-100)*0.1;followHead(spine,head,46,'crypt');}
  const mask=activeSpineMask(spine,head);
  expect(mask & 1).toBe(0);
  expect(mask & (1<<8)).not.toBe(0);
  const group = new THREE.Group(); group.position.set(head.x,head.y,head.z);
  const mat = new THREE.MeshBasicMaterial(); const draw=makeSpine(group,mat,mat,mat); draw(spine,1);
  const count=group.children[0] as THREE.InstancedMesh;
  expect(count.count).toBe(8);
  expect((group.children[1] as THREE.InstancedMesh).count).toBe(count.count*4);
  const tail=spine[8]; expect(hitsSpine(spine,head,{...tail,y:tail.y+0.44,z:-1},{...tail,y:tail.y+0.44,z:1},0.1)).toBe(true);
  const collapsed: Spine=Array.from({length:9},()=>({...head})); draw(collapsed,1);
  expect(count.count).toBe(0);expect(hitsSpine(collapsed,head,{...head,y:0.44,z:-1},{...head,y:0.44,z:1},0.1)).toBe(false);
});
test('healthy Normal accelerates only after intro, keeps low-health relief, and diversifies roles',()=>{
  const intro=pressure(1,'survival',1,0,false,0);
  const active=pressure(1,'survival',1,0,false,16);
  expect(active.interval).toBeLessThan(intro.interval);
  expect(pressure(1,'survival',0.15,0,false,16).interval).toBeGreaterThan(intro.interval);
  expect(active.volleyGap).toBeGreaterThanOrEqual(0.36);
  expect(chooseThreat(['cultist','hound','arachnid'],[{kind:'cultist'},{kind:'hound'}],3,0)).toEqual('arachnid');
  const foes=[{kind:'squid'}] as const;
  expect(isShooter(balanceSpawn('arachnid',foes,1))).toBe(false);
});
