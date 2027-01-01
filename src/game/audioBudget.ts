export function audioLevel(value: unknown, fallback=1): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(1,Math.max(0,value)) : fallback;
}
// Attack warnings retain a separate cadence from ordinary projectiles.
export class CueBudget {
  private until: Record<'bolt'|'charge',number> = {bolt:0,charge:0};
  private voices=0;
  tryStart(kind:'bolt'|'charge',time:number): boolean {
    if(this.voices >= (kind==='charge'?4:3) || time<this.until[kind]) return false;
    this.until[kind]=time+(kind==='charge'?0.28:0.12);
    this.voices++;
    return true;
  }
  finish() {this.voices=Math.max(0,this.voices-1);}
}
