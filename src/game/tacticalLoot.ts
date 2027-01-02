/** Shared geometry/rules for actual pickups and their contextual prompts. */
export const SHARD_LIFETIME = 30;
export const SHARD_RANGE = 2.35;
export const WEAPON_PICKUP_RANGE = 3.2;
type Position = {x:number;y:number;z:number};
export function canReachLoot(player:Position,loot:Position,range:number,blocked:boolean){
 return !blocked && player.y-loot.y>=-.6 && player.y-loot.y<1.6 &&
   Math.hypot(player.x-loot.x,player.z-loot.z)<=range;
}
export function shardSeconds(age:number){return Math.max(0,Math.ceil(SHARD_LIFETIME-age));}
