import {test,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {buildGauntletRig} from './models';
import {FOCUS_ORDER} from './types';
const baseline:Record<string,number>={daggers:32916,lance:26876,scythe:24076,emberstar:43984,stormorb:37912,halberd:27320,mercurypistol:56680,plaguebell:38380};
test('each held weapon has detailed production geometry and a bounded active triangle budget',()=>{
 const rig=buildGauntletRig('bronze','daggers');
 const counts:Record<string,number>={};
 for(const mode of FOCUS_ORDER){
  let tris=0;rig.weaponForms[mode].traverse(obj=>{if(obj instanceof THREE.Mesh){const g=obj.geometry;tris+=(g.index?.count??g.getAttribute('position').count)/3;}});
  counts[mode]=tris;expect(tris).toBeLessThan(95000);
 }
 console.log('armory triangle counts',counts);
 for(const mode of FOCUS_ORDER) if(baseline[mode])expect(counts[mode]).toBeGreaterThan(baseline[mode]*1.15);
});
