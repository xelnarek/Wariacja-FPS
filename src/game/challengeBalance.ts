import type { EnemyKind } from './types';

/** Count real enemy kills, not percentages of the previous threshold. */
export const SPECIAL_KILLS = 70;
export const LEGACY_SPECIAL_KILLS = 12;
export const recoverLegacySpecialKills=(percent:number)=>
 Math.max(0,Math.min(LEGACY_SPECIAL_KILLS,Math.round((Number.isFinite(percent)?percent:0)*LEGACY_SPECIAL_KILLS/100)));

/** Compress compounded run damage above 1x without completely erasing rewards. */
export function effectiveRunDamage(mult:number) {
 const x=Number.isFinite(mult)?Math.max(0,mult):1;
 return x<=1?x:1+Math.min(1.25,(x-1)*.52);
}

/** Modest bounded player-motion prediction. Never homing after launch.
 * A sudden sidestep or cover can still evade a shot. */
export function rangedLead(distance:number,speed:number,x:number,z:number,weight:number) {
 const seconds=Math.min(.58,Math.max(0,distance)/Math.max(1,speed))*weight;
 const len=Math.hypot(x,z);
 const cap=len>13?13/len:1;
 return {x:x*seconds*cap,z:z*seconds*cap};
}

/** Weak points correspond to the visible eye/core, not the entire torso. */
const weakPointRadii:Record<EnemyKind,number>={
 squid:.26,cultist:.18,rlyeh:.38,prophet:.30,hound:.28,ripper:.31,
 mimic:.34,wraith:.28,centipede:.31,brute:.43,arachnid:.58,
 paladin:.31,flagellant:.27,gargoyle:.21,veilboss:.66,oracleboss:1.04,
};
export function weakPointHitRadius(kind:EnemyKind,projectileRadius:number){
 return weakPointRadii[kind]+Math.min(.18,projectileRadius*.45);
}

export function crowdControlScale(kind:EnemyKind,committed:boolean) {
 if(kind==='brute'||kind==='paladin'||kind==='veilboss'||kind==='oracleboss')return committed?.12:.30;
 return committed?.34:.53;
}

export const HOSTILE_SHOT={
 squid:{speed:19,damage:18,interval:3.0,lead:.72,radius:.28},
 arachnid:{speed:22,damage:17,interval:2.6,lead:.78,radius:.26},
 gargoyle:{speed:24,damage:19,interval:2.8,lead:.82,radius:.28},
} as const;
