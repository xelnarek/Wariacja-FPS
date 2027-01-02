import type { GamePhase } from './types';

/** Gameplay and timed cinematics always get the display's full cadence. */
export function backgroundInterval(phase:GamePhase,covered:boolean):number {
  if(phase==='cinematic'||phase==='playing'||phase==='deathsdoor')return 0;
  if(covered)return 1000/8;
  return phase==='title'?1000/30:1000/15;
}

/** Never throttle simulation/UI events; only scheduled background rendering. */
export function backgroundDue(phase:GamePhase,covered:boolean,elapsedMs:number,changed:boolean):boolean {
  return changed||elapsedMs+0.5>=backgroundInterval(phase,covered);
}

/** Small stable top-K selection: no per-projectile allocation or full array sort. */
export class TopScores {
  readonly indices:Int32Array;
  private readonly scores:Float64Array;
  private count=0;
  constructor(capacity:number) {
    this.indices=new Int32Array(capacity);
    this.scores=new Float64Array(capacity);
    this.clear();
  }
  clear(){this.count=0;this.indices.fill(-1);}
  add(index:number,score:number,limit=this.indices.length){
    const k=Math.min(limit,this.indices.length);
    if(k<=0)return;
    let at=Math.min(this.count,k);
    while(at>0&&score>this.scores[at-1])at--;
    if(at>=k)return;
    for(let i=Math.min(this.count,k-1);i>at;i--){this.indices[i]=this.indices[i-1];this.scores[i]=this.scores[i-1];}
    this.indices[at]=index;this.scores[at]=score;this.count=Math.min(k,this.count+1);
  }
}
