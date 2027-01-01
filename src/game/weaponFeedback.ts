import type { FocusMode } from './types';
export interface WeaponFeedback {
 mark: 'needle'|'scatter'|'fletch'|'flame'|'eye'|'crescent'|'twin'|'pulse';
 muzzle: readonly [number,number,number];
 flash: number; decay: number; returnRate:number; kick:number; reload:number;
 minPixels:number; maxPixels:number; trail:number;
 sparks:number; wisps:number; smoke:number; ring:number; impact:number;
}
// Purely visual/audio presentation profiles. Damage, pierce, trajectory and
// attack cadence are intentionally unaffected. Each form owns its silhouette.
export const WEAPON_FEEDBACK: Readonly<Record<FocusMode,WeaponFeedback>>={
 daggers:{mark:'needle',muzzle:[0,.008,-.585],flash:.7,decay:21,returnRate:1.9,kick:.86,reload:.8,minPixels:12,maxPixels:28,trail:.76,sparks:9,wisps:0,smoke:1,ring:0,impact:3.2},
 lance:{mark:'scatter',muzzle:[0,.004,-.657],flash:1.12,decay:12,returnRate:1.32,kick:1.24,reload:1.2,minPixels:8,maxPixels:20,trail:.50,sparks:8,wisps:1,smoke:3,ring:0,impact:4.4},
 scythe:{mark:'fletch',muzzle:[0,.016,-.575],flash:.43,decay:23,returnRate:1.8,kick:.7,reload:1.05,minPixels:12,maxPixels:29,trail:.65,sparks:6,wisps:0,smoke:0,ring:0,impact:2.1},
 emberstar:{mark:'flame',muzzle:[0,.005,-.55],flash:1.0,decay:8,returnRate:2.0,kick:.45,reload:.8,minPixels:9,maxPixels:26,trail:.70,sparks:5,wisps:4,smoke:2,ring:0,impact:4.2},
 stormorb:{mark:'eye',muzzle:[.085,.019,-.535],flash:.76,decay:10,returnRate:1.9,kick:.55,reload:.72,minPixels:17,maxPixels:36,trail:1.12,sparks:7,wisps:2,smoke:1,ring:1.1,impact:4.7},
 halberd:{mark:'crescent',muzzle:[-.03,.018,-.72],flash:.4,decay:10,returnRate:1.25,kick:1.15,reload:1.15,minPixels:17,maxPixels:40,trail:1.25,sparks:11,wisps:1,smoke:0,ring:.85,impact:3.6},
 mercurypistol:{mark:'twin',muzzle:[.09,.01,-.558],flash:.52,decay:24,returnRate:2.2,kick:.76,reload:1.02,minPixels:11,maxPixels:26,trail:.82,sparks:8,wisps:0,smoke:1,ring:0,impact:3.0},
 plaguebell:{mark:'pulse',muzzle:[0,-.12,-.46],flash:.62,decay:9,returnRate:1.28,kick:.9,reload:.88,minPixels:17,maxPixels:38,trail:1.16,sparks:4,wisps:1,smoke:3,ring:1.5,impact:3.8},
};
export function visualMuzzle(mode:FocusMode,parity:number): readonly [number,number,number] {
 const p=WEAPON_FEEDBACK[mode].muzzle;
 return mode==='mercurypistol'?[parity%2===0?-.11:.09,p[1],p[2]]:p;
}
