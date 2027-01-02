import type {ArenaStyle,CircleNode,EnemyKind,GameMode} from './types';

export type DailyChallenge='precision'|'endurance'|'elite';
export type ObjectiveKind='travel'|'hunt'|'secret'|'guardian'|'defend'|DailyChallenge;
export type ObjectiveCounter='kills'|'guardians'|'seconds'|'hold'|'precision'|'elite';
export interface StageProgress {kills:number;guardians:number;seconds:number;hold:number;precision:number;elite:number}
export const emptyStageProgress=():StageProgress=>({kills:0,guardians:0,seconds:0,hold:0,precision:0,elite:0});
export interface StageObjective {kind:ObjectiveKind;primary:ObjectiveCounter;target:number;killTarget:number;secretAlternative:boolean}
export function dailyChallenge(seed:number):DailyChallenge{return (['precision','endurance','elite'] as const)[(seed>>>0)%3];}
export function stageObjective(mode:GameMode,location:ArenaStyle,stage:number,node:CircleNode['nodeType']|undefined,daily:DailyChallenge):StageObjective{
 const tier=Math.max(1,Math.min(5,stage));
 const def=(kind:ObjectiveKind,primary:ObjectiveCounter,target:number,killTarget=0,secretAlternative=false)=>({kind,primary,target,killTarget,secretAlternative});
 if(location==='hub')return def('travel','kills',0);
 if(location==='city'||node==='boss'||mode==='bossrush')return def('guardian','guardians',1);
 if(mode==='siege')return def('defend','hold',18+4*tier,14+3*tier);
 if(mode==='daily'){
  if(daily==='precision')return def('precision','precision',4+tier,10+2*tier);
  if(daily==='elite')return def('elite','elite',2+Math.min(3,tier),10+2*tier);
  return def('endurance','seconds',30+5*tier,10+2*tier);
 }
 if(node==='secret')return def('secret','kills',10+2*tier,0,true);
 return def('hunt','kills',(node==='combat'||!node?14:10)+2*tier);
}
export function objectiveProgress(obj:StageObjective,p:StageProgress,secretFound:boolean){
 const value=Math.min(obj.target,Math.max(0,p[obj.primary]||0)),kills=Math.min(obj.killTarget,Math.max(0,p.kills||0));
 const complete=(obj.secretAlternative&&secretFound)||(value>=obj.target&&kills>=obj.killTarget);
 return {kind:obj.kind,primary:obj.primary,value,target:obj.target,kills,killTarget:obj.killTarget,complete};
}
export function isEliteObjective(kind:EnemyKind){return ['ripper','brute','paladin','flagellant','rlyeh','mimic','centipede','gargoyle'].includes(kind);}
export const SEAL_RADIUS=6.8;
export function defenseStatus(player:{x:number;y:number;z:number},center:{x:number;z:number},foes:readonly {pos:{x:number;y:number;z:number};hp:number}[]){
 const inside=player.y<1.6&&Math.hypot(player.x-center.x,player.z-center.z)<=SEAL_RADIUS;
 const contested=foes.some(e=>e.hp>0&&e.pos.y<4&&Math.hypot(e.pos.x-center.x,e.pos.z-center.z)<4.2);
 return {inside,contested,charging:inside&&!contested};
}
export function canReachPortal(player:{x:number;y:number;z:number},gate:{x:number;z:number},blocked:boolean){
 return !blocked&&player.y<1.6&&player.y>-.6&&Math.hypot(player.x-gate.x,player.z-gate.z)<=3.8;
}
export function portalDirection(yaw:number,player:{x:number;z:number},gate:{x:number;z:number}){
 const dx=gate.x-player.x,dz=gate.z-player.z,dist=Math.hypot(dx,dz);
 const side=dx*Math.cos(yaw)-dz*Math.sin(yaw);
 const front=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
 return {distance:Math.round(dist),direction:(front<-.45*dist?'behind':Math.abs(side)<.40*dist?'ahead':side>0?'right':'left') as 'behind'|'ahead'|'right'|'left'};
}
export function frontalShield(yaw:number,shotX:number,shotZ:number){
 const n=Math.hypot(shotX,shotZ)||1;
 return -(Math.sin(yaw)*shotX+Math.cos(yaw)*shotZ)/n>.30;
}
export function roleApproach(kind:EnemyKind,id:number,dx:number,dz:number,dist:number,vx:number,vz:number){
 const forward=kind==='hound'?1.0:kind==='wraith'?.88:kind==='ripper'?.92:1;
 const lateral=kind==='hound'?.64:kind==='wraith'?.52:kind==='ripper'?.34:0;
 const sway=dist<3?0:Math.min(1,dist/10)*lateral*(id%2?1:-1);
 const lead=Math.min(.35,dist*.025);
 const mx=dx*forward-dz*sway+vx*lead*.055,mz=dz*forward+dx*sway+vz*lead*.055;
 const len=Math.max(1,Math.hypot(mx,mz));return {x:mx/len,z:mz/len};
}
export function objectiveLabel(kind:ObjectiveKind,lang:'pl'|'en'){
 const labels:Record<ObjectiveKind,readonly [string,string]>={
 travel:['Przejdź do bramy','Reach the gate'],hunt:['Oczyść krąg','Cleanse the circle'],secret:['Kapliczka lub łowy','Shrine or hunt'],
 guardian:['Pokonaj Strażnika','Defeat the guardian'],defend:['Utrzymaj Pieczęć','Hold the seal'],
 precision:['Próba precyzji','Precision trial'],elite:['Polowanie na elity','Elite hunt'],endurance:['Próba wytrwania','Endurance trial']
 };return labels[kind][lang==='pl'?0:1];
}
export function objectiveUnit(counter:ObjectiveCounter,lang:'pl'|'en'){
 const labels:Record<ObjectiveCounter,readonly [string,string]>={kills:['pokonani','kills'],guardians:['strażnik','guardian'],seconds:['s','s'],hold:['s rytuału','s of ritual'],precision:['słabe punkty','weak points'],elite:['elity','elites']};
 return labels[counter][lang==='pl'?0:1];
}
export function directionLabel(direction:ReturnType<typeof portalDirection>['direction'],lang:'pl'|'en'){
 const dir={ahead:['↑ przód','↑ ahead'],left:['← lewo','← left'],right:['→ prawo','→ right'],behind:['↓ tył','↓ behind']} as const;
 return dir[direction][lang==='pl'?0:1];
}
