import type {ArenaStyle,EnemyKind,GameMode} from './types';
import type {ObjectiveKind} from './stageObjectives';

/** Biome openings are distinct and deterministic, independent of global wave
 * time. The first entity is the readable target, others use safe spawn rings. */
export function openingPack(style:ArenaStyle,mode:GameMode,first:boolean):EnemyKind[]{
 if(style==='hub'||style==='city')return [];
 if(mode==='bossrush')return style==='port'?['squid','cultist']:style==='crypt'?['paladin','cultist']:['cultist','hound'];
 const pack:Record<Exclude<ArenaStyle,'hub'|'city'>,EnemyKind[]>={
  cathedral:first?['cultist','cultist','squid']:['cultist','flagellant','prophet'],
  corridors:['cultist','hound','ripper'],
  port:['cultist','squid','gargoyle'],
  crypt:['cultist','paladin','arachnid'],
 };
 const list=[...pack[style]];
 if(mode==='siege')list.push(style==='port'?'rlyeh':style==='crypt'?'brute':'hound','cultist');
 return list;
}

/** Reinforcements follow the biome's signature role combination; a director
 * still owns spawn limits and the ranged token cap. */
export function partnerFor(style:ArenaStyle,leader:EnemyKind):EnemyKind|undefined {
 switch(style){
 case 'cathedral':return leader==='cultist'?'flagellant':leader==='prophet'?'cultist':undefined;
 case 'corridors':return leader==='hound'?'ripper':leader==='ripper'?'cultist':undefined;
 case 'port':return leader==='squid'?'rlyeh':leader==='gargoyle'?'cultist':undefined;
 case 'crypt':return leader==='paladin'?'arachnid':leader==='brute'?'flagellant':undefined;
 default:return undefined;
 }
}
export function completionReward(kind:ObjectiveKind,stage:number,foundSecret:boolean){
 const tier=Math.max(1,Math.min(5,stage));
 const reward={obols:0,hp:0,sanity:0,ward:0,tokens:0,weapon:false};
 switch(kind){
 case 'hunt':reward.obols=6+tier*2;break;
 case 'secret':reward.obols=foundSecret?14:6+tier*2;if(foundSecret)reward.ward=1;break;
 case 'precision':reward.tokens=1;reward.sanity=8;break;
 case 'elite':reward.weapon=true;reward.obols=8;break;
 case 'endurance':reward.hp=8+tier*2;reward.sanity=6;break;
 case 'defend':reward.ward=1;reward.obols=12;break;
 }
 return reward;
}
export type ThreatResponse='side'|'back'|'cover';
export function threatResponse(kind:EnemyKind,chargeState:number,actionTimer:number,shielded:boolean):ThreatResponse|undefined{
 if(chargeState===1){
  if(kind==='brute'||kind==='flagellant'||kind==='rlyeh'||kind==='paladin'||kind==='cultist'||kind==='mimic')return 'back';
  if(kind==='ripper'||kind==='centipede'||kind==='hound'||kind==='wraith'||kind==='veilboss')return 'side';
 }
 if(!shielded&&actionTimer>0&&actionTimer<.55&&['squid','arachnid','gargoyle','oracleboss'].includes(kind))return 'cover';
}
export function threatText(response:ThreatResponse,lang:'pl'|'en'){
 const labels={side:['UNIK W BOK','DODGE SIDEWAYS'],back:['ODSTĄP OD CELU','BACK AWAY'],cover:['ZEJDŹ Z LINII OSTRZAŁU','BREAK LINE OF FIRE']} as const;
 return labels[response][lang==='pl'?0:1];
}
