import type {FocusMode} from './types';
/** Visual-only signatures. metres/seconds, independent of collision and damage. */
export type TrailStyle={shape:'silver'|'shards'|'feather'|'embers'|'helix'|'blade'|'twin'|'rings';seconds:number;width:number;inner:number;tint:number;accent:number};
export const TRAIL_STYLE:Readonly<Record<FocusMode,TrailStyle>>={
 daggers:{shape:'silver',seconds:.17,width:.055,inner:.38,tint:0xe9dbc4,accent:0xb8c9dd},
 lance:{shape:'shards',seconds:.105,width:.04,inner:.24,tint:0xe9754f,accent:0xfabe7a},
 scythe:{shape:'feather',seconds:.24,width:.068,inner:.32,tint:0xe9b35f,accent:0xd9c8a9},
 emberstar:{shape:'embers',seconds:.29,width:.14,inner:.25,tint:0xff7c32,accent:0xffc971},
 stormorb:{shape:'helix',seconds:.31,width:.105,inner:.30,tint:0x79d4ce,accent:0xa2a0ed},
 halberd:{shape:'blade',seconds:.22,width:.18,inner:.20,tint:0xdf5c65,accent:0xf6c0b9},
 mercurypistol:{shape:'twin',seconds:.19,width:.064,inner:.26,tint:0x84cded,accent:0xc2e6e9},
 plaguebell:{shape:'rings',seconds:.33,width:.19,inner:.17,tint:0x70cda3,accent:0xd5e9a1},
};
export function trailSegmentStyle(s:TrailStyle,normalizedAge:number){
 const a=Math.max(0,Math.min(1,normalizedAge));
 return {width:s.width*(.12+.88*(1-a)**.85),brightness:(1-a)**1.65};
}
const CAP=24;
/** A tiny circular buffer; samples are recorded in simulation time, never
 * predicted positions. History is presentation state and not serialized. */
export class TrailHistory {
 private data=new Float32Array(CAP*4);
 private next=0;
 size=0;
 clear(){this.next=0;this.size=0;}
 push(t:number,x:number,y:number,z:number){
  const k=this.next*4;this.data[k]=t;this.data[k+1]=x;this.data[k+2]=y;this.data[k+3]=z;
  this.next=(this.next+1)%CAP;this.size=Math.min(CAP,this.size+1);
 }
 visit(now:number,seconds:number,fn:(x:number,y:number,z:number,age:number,index:number)=>void){
  for(let i=0;i<this.size;i++){
   const k=((this.next-1-i+CAP)%CAP)*4;
   const age=Math.max(0,now-this.data[k]);
   if(age>seconds+1e-6)break;
   fn(this.data[k+1],this.data[k+2],this.data[k+3],age/seconds,i);
  }
 }
}
/** Clamp the world-space diameter of a visual element to a screen footprint.
 * A ring close to the camera must not obscure the combat centre. */
export function cappedTrailDiameter(diameter:number,distance:number,pixelWorldAtOneMetre:number,maxPixels:number,absoluteMax:number){
 return Math.max(0,Math.min(diameter,distance*pixelWorldAtOneMetre*maxPixels,absoluteMax));
}
