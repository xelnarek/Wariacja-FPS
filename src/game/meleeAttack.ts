import type { Difficulty, EnemyKind } from './types';

/** Attack distances are metres additional to the model's collision radius.
 * Warning arcs and damage both use these values. Timing is simulation time. */
export interface MeleeProfile {
  windup:number; commit:number; recovery:number; reach:number; initiation:number;
  arcCos:number; lunge:number; color:number;
}
const profiles:Partial<Record<EnemyKind,MeleeProfile>>={
  cultist:   {windup:.44,commit:.19,recovery:.75,reach:2.05,initiation:2.65,arcCos:.25,lunge:.92,color:0xe79543},
  rlyeh:     {windup:.62,commit:.23,recovery:1.03,reach:3.25,initiation:3.25,arcCos:.05,lunge:.32,color:0xad58d3},
  hound:     {windup:.34,commit:.31,recovery:.78,reach:2.1,initiation:5.1,arcCos:.48,lunge:2.15,color:0xe85a38},
  mimic:     {windup:.45,commit:.21,recovery:.90,reach:2.20,initiation:3.2,arcCos:.25,lunge:1.35,color:0xe6a13d},
  wraith:    {windup:.46,commit:.23,recovery:.88,reach:2.2,initiation:4.2,arcCos:.22,lunge:1.55,color:0x68c9ce},
  paladin:   {windup:.57,commit:.22,recovery:.98,reach:2.45,initiation:3.25,arcCos:.44,lunge:.90,color:0xd19c44},
  flagellant:{windup:.58,commit:.20,recovery:.94,reach:3.15,initiation:3.15,arcCos:-1,lunge:.25,color:0xff6935},
};
export function meleeProfile(kind:EnemyKind){return profiles[kind];}
export type MeleeState = {phase:number;remaining:number};
export function meleeConcurrency(difficulty:Difficulty,hpRatio:number){
  return hpRatio<.28?1:difficulty==='nightmare'?3:2;
}
/** State 0 = approach/cooldown; state 1 = locked warning; state 2 = committed swing.
 * Exactly one impact event on transition out of phase 2, never during warning. */
export function advanceMelee(state:MeleeState,profile:MeleeProfile,dt:number,canStart:boolean,interrupted:boolean){
  let phase=state.phase===1||state.phase===2?state.phase:0;
  let remaining=(Number.isFinite(state.remaining)?state.remaining:0)-Math.max(0,dt);
  let began=false,impact=false;
  if(interrupted){
    return {phase:0,remaining:Math.max(.32,profile.recovery,remaining),began,impact};
  }
  if(phase===0&&remaining<=0&&canStart){phase=1;remaining=profile.windup;began=true;}
  else if(phase===1&&remaining<=0){phase=2;remaining=profile.commit;}
  else if(phase===2&&remaining<=0){phase=0;remaining=profile.recovery;impact=true;}
  return {phase,remaining,began,impact};
}
export function inMeleeArc(profile:MeleeProfile,radius:number,dx:number,dz:number,dirX:number,dirZ:number){
  const d=Math.hypot(dx,dz);
  if(d>radius+profile.reach)return false;
  if(d<1e-5||profile.arcCos<=-1)return true;
  return (dx*dirX+dz*dirZ)/d>=profile.arcCos;
}

/** Deterministic near-player spawn candidates; every returned point is inside
 * boundary and at least minSafe away. The engine can reject cover/occupancy. */
export interface SpawnPoint{x:number;z:number}
export function nearSpawnCandidates(player:SpawnPoint,arenaRadius:number,enemyRadius:number,angle:number,distance:number,minSafe=12):SpawnPoint[]{
  const limit=Math.max(0,arenaRadius-enemyRadius-.75),points:SpawnPoint[]=[];
  for(let i=0;i<16;i++){
    const a=angle+i*2.3999632297,dist=distance+(i%3)*1.25;
    let x=player.x+Math.cos(a)*dist,z=player.z+Math.sin(a)*dist;
    const r=Math.hypot(x,z);
    if(r>limit){x*=limit/r;z*=limit/r;}
    if(Math.hypot(x-player.x,z-player.z)>=minSafe)points.push({x,z});
  }
  return points;
}
