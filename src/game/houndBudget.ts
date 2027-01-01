import type { GraphicsQuality } from './types';
/** The original 154k-triangle model is reserved for very near Hounds. */
export function houndHighBudget(quality:GraphicsQuality,touch:boolean,software:boolean){
  if(software||quality==='low')return 0;
  if(touch)return quality==='ultra'?1:0;
  return quality==='medium'?1:quality==='high'?2:3;
}
export interface HoundCandidate {id:number;distanceSq:number;detailed:boolean}
export function selectHoundDetail(items:readonly HoundCandidate[],limit:number){
  return new Set(items.filter(h=>h.distanceSq<=(h.detailed?13:11)**2)
    .sort((a,b)=>(a.distanceSq-(a.detailed?4:0))-(b.distanceSq-(b.detailed?4:0))||a.id-b.id)
    .slice(0,Math.max(0,limit)).map(h=>h.id));
}
