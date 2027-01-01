import {test,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {buildGauntletRig} from './models';
import {FOCUS_ORDER} from './types';
const baseline:Record<string,number>={daggers:5292,lance:4612,scythe:4948,emberstar:9372,stormorb:8236,halberd:5310,mercurypistol:9424,plaguebell:6856};
test('each held weapon has detailed production geometry and a bounded active triangle budget',()=>{
 const rig=buildGauntletRig('bronze','daggers');
 const counts:Record<string,number>={};
 for(const mode of FOCUS_ORDER){
  let tris=0;rig.weaponForms[mode].traverse(obj=>{if(obj instanceof THREE.Mesh){const g=obj.geometry;tris+=(g.index?.count??g.getAttribute('position').count)/3;}});
  counts[mode]=tris;expect(tris).toBeLessThan(95000);
 }
 console.log('armory triangle counts',counts);
 for(const mode of FOCUS_ORDER) if(baseline[mode])expect(counts[mode]).toBeGreaterThan(baseline[mode]*1.8);
});
