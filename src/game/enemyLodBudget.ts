import type { GraphicsQuality } from './types';
import { houndHighBudget } from './houndBudget';

export type DetailKind='hound'|'arachnid'|'rlyeh'|'cultist';
// Measured additional indexed triangles from the authored GLB manifests.
export const DETAIL_COST:Record<DetailKind,number>={hound:153768-15592,arachnid:22614-5966,rlyeh:20168-9378,cultist:28380};
const ENTER:Record<DetailKind,number>={hound:11,arachnid:9,rlyeh:10,cultist:9};
const HYSTERESIS:Record<DetailKind,number>={hound:4,arachnid:2,rlyeh:3,cultist:2};

export function enemyDetailBudget(quality:GraphicsQuality,touch:boolean,software:boolean){
  if(software||quality==='low'||touch&&quality!=='ultra')return {slots:0,triangles:0};
  if(touch)return {slots:1,triangles:140000};
  return quality==='medium'?{slots:2,triangles:155000}
    :quality==='high'?{slots:3,triangles:320000}:{slots:5,triangles:480000};
}
export function speciesDetailLimit(kind:DetailKind,quality:GraphicsQuality,touch:boolean,software:boolean){
  if(kind==='cultist')return houndHighBudget(quality,touch,software);
  if(kind!=='rlyeh')return houndHighBudget(quality,touch,software);
  return software?0:quality==='ultra'?(touch?1:2):quality==='high'&&!touch?1:0;
}
export interface EnemyDetailCandidate { id:number; kind:DetailKind; distanceSq:number; detailed:boolean }
export function selectEnemyDetails(items:readonly EnemyDetailCandidate[],quality:GraphicsQuality,touch:boolean,software:boolean){
  const budget=enemyDetailBudget(quality,touch,software);
  const selected=new Set<number>();
  if(!budget.slots){
    // One close Cultist on lower presets, with all distant/busy-horde enemies
    // using the existing procedural rig. No extra high LOD for other species.
    const closest=items.filter(e=>e.kind==='cultist'&&e.distanceSq<=(e.detailed?9:7)**2)
      .sort((a,b)=>(a.distanceSq-(a.detailed?2:0))-(b.distanceSq-(b.detailed?2:0))||a.id-b.id)[0];
    if(closest)selected.add(closest.id);
    return selected;
  }
  const counts:Record<DetailKind,number>={hound:0,arachnid:0,rlyeh:0,cultist:0};
  let used=0;
  const eligible=items.filter(e=>e.distanceSq<=(ENTER[e.kind]+(e.detailed?2:0))**2)
    .sort((a,b)=>(a.distanceSq-(a.detailed?HYSTERESIS[a.kind]:0))-(b.distanceSq-(b.detailed?HYSTERESIS[b.kind]:0))||a.id-b.id);
  for(const e of eligible){
    if(selected.size>=budget.slots)break;
    if(counts[e.kind]>=speciesDetailLimit(e.kind,quality,touch,software)||used+DETAIL_COST[e.kind]>budget.triangles)continue;
    selected.add(e.id);counts[e.kind]++;used+=DETAIL_COST[e.kind];
  }
  return selected;
}
