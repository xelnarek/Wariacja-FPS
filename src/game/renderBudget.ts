import type {GraphicsQuality} from './types';
export function normalizeRenderScale(value:number|undefined){
 return typeof value==='number'&&Number.isFinite(value)?Math.round(Math.max(.65,Math.min(1.5,value))*20)/20:1;
}
const PC_PIXELS={low:2_100_000,medium:3_800_000,high:5_100_000,ultra:7_200_000};
const TOUCH_PIXELS={low:900_000,medium:1_450_000,high:2_000_000,ultra:2_500_000};
const QUALITY_CAP={low:1.15,medium:1.65,high:2.0,ultra:2.5};
export function renderBounds(q:GraphicsQuality,touch:boolean,software:boolean,width:number,height:number,dpr:number,scale:number){
 const area=Math.max(1,width*height);
 if(software){const max=Math.min(1,Math.sqrt(480_000/area));return{min:max,max};}
 const budget=(touch?TOUCH_PIXELS:PC_PIXELS)[q]??PC_PIXELS.medium;
 const cap=Math.min(touch?2:2.5,QUALITY_CAP[q]??1.65);
 const max=Math.min(cap,Math.max(.5,dpr||1)*normalizeRenderScale(scale),Math.sqrt(budget/area));
 const min=Math.min(max,Math.max(.48,max*.58));
 return {min,max};
}
export function shadowMapSize(q:GraphicsQuality,touch:boolean,software:boolean){
 if(software||q==='low')return 512;
 if(touch)return q==='medium'?768:1024;
 return q==='medium'?1024:q==='high'?2048:3072;
}
export interface GovernorState {ratio:number;bad:number;good:number}
export function governResolution(state:GovernorState,bounds:{min:number;max:number},avgMs:number,p95Ms:number):GovernorState{
 const ratio=Math.max(bounds.min,Math.min(bounds.max,state.ratio));
 if(!Number.isFinite(avgMs)||!Number.isFinite(p95Ms))return{ratio,bad:0,good:0};
 if(avgMs>21.5 || (avgMs>17.8&&p95Ms>30)){
  const bad=state.bad+1;
  if(bad>=4)return{ratio:Math.max(bounds.min,Math.min(bounds.max,Math.round((ratio-.12)*20)/20)),bad:0,good:0};
  return{ratio,bad,good:0};
 }
 if(avgMs<17.5&&p95Ms>0&&p95Ms<20.5){
  const good=state.good+1;
  if(good>=8)return{ratio:Math.min(bounds.max,Math.max(bounds.min,Math.round((ratio+.08)*20)/20)),bad:0,good:0};
  return{ratio,bad:0,good};
 }
 return{ratio,bad:Math.max(0,state.bad-1),good:Math.max(0,state.good-1)};
}
