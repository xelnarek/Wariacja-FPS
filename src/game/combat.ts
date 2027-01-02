import { FOCUS_META, type WeaponModChoice, HERO_META, type AmuletId, type FocusMode, type HeroId, type MindState, type PerkKind, type SkillTreeLevels } from './types';
import type { WeaponDropSpec } from './worldRules';

export function shotEffects(weapon: FocusMode | undefined, hero: HeroId, drop: WeaponDropSpec | null,
  amulets: AmuletId[], perks: Partial<Record<PerkKind, number>>, skills: SkillTreeLevels,
  inLight: boolean, mind: MindState, fury: boolean, campCrit: number, critBonus: number, damage: number,
  cryoVolley: boolean) {
  const affix = drop?.weapon === weapon ? drop : null;
  const pearl = amulets.includes('blackPearl');
  const virtue = mind === 'virtue';
  const baseChance = virtue ? 0.2 : inLight || pearl || campCrit > 0 ? 0.1 : 0;
  const burn = weapon === 'plaguebell' ? 1.08 : weapon === 'emberstar' ? .92 : 0;
  const bleed = weapon === 'halberd' ? 1.12 : weapon === 'scythe' ? .98 : 0;
  const salt = amulets.includes('ironLantern') && amulets.includes('saltPouch') ? 1.3 : 1;
  return {
    critChance: Math.min(1, baseChance + (pearl ? 0.1 : 0) + campCrit + (affix?.critAdd ?? 0)),
    critScale: 1.65 * HERO_META[hero].critMult * critBonus * (fury ? 1.25 : 1) * (virtue ? 1.2 : 1)
      * (1 + (skills.cruelFocus ?? 0) * 0.12 + (pearl ? 0.18 : 0)),
    executeRank: skills.executioner ?? 0,
    burn: burn * damage * salt + (affix?.affix === 'ember' ? affix.dotBonus : 0),
    bleed: bleed * damage + (affix?.affix === 'bleeding' ? affix.dotBonus : 0),
    healOnHit: bleed > 0 && amulets.includes('bleedingChalice') ? 1 : 0,
    healOnKill: affix?.lifesteal ?? 0,
    slow: (perks.anchor ?? 0) > 0,
    chain: perks.bloodchain ?? 0,
    cryoVolley,
  };
}

export const EVOLUTION: Record<FocusMode, AmuletId> = {
  daggers: 'crowFeather', lance: 'abyssalEye', scythe: 'bleedingChalice',
  emberstar: 'ironLantern', stormorb: 'voidHeart', halberd: 'boneReliquary',
  mercurypistol: 'clockworkCog', plaguebell: 'saltPouch',
};

/** Relic effects deliberately trade raw damage for geometry, control and coverage.
 * The legacy focus+quickfire mastery still gives its existing damage bonus.
 * A relic's secondary attack is chosen at cast time, not on projectile hit. */
type EvolutionProfile = {
  damageScale:number; cooldownScale:number; description:{pl:string;en:string};
  label:{pl:string;en:string};
};
const EVOLVED_SECONDARY: Record<FocusMode,EvolutionProfile> = {
 daggers:{damageScale:.86,cooldownScale:1.12,label:{pl:'Kruczy klin',en:'Raven wedge'},description:{pl:'PPM: wąski klin, przebicie 4 celów zamiast 2; −14% obrażeń, +12% odnowienia.',en:'RMB: narrow wedge, pierces 4 targets instead of 2; −14% damage, +12% cooldown.'}},
 lance:{damageScale:1,cooldownScale:1.18,label:{pl:'Igły Otchłani',en:'Abyss needles'},description:{pl:'PPM: 7 skupionych igieł zamiast 12, większa prędkość, przebicie 5 celów; +18% odnowienia.',en:'RMB: 7 focused needles instead of 12, higher velocity, pierces 5 targets; +18% cooldown.'}},
 scythe:{damageScale:.78,cooldownScale:1.14,label:{pl:'Krwawy rozbłysk',en:'Crimson bloom'},description:{pl:'PPM: wybuch o promieniu 6,4 m zamiast 4,4 m, przebicie 1; −22% obrażeń, +14% odnowienia.',en:'RMB: 6.4 m blast instead of 4.4 m, pierce 1; −22% damage, +14% cooldown.'}},
 emberstar:{damageScale:.82,cooldownScale:1.2,label:{pl:'Trójca żaru',en:'Ember trinity'},description:{pl:'PPM: trzy rozchodzące się kule, każda 1/3 obrażeń salwy; mniejsze eksplozje, +20% odnowienia.',en:'RMB: three spreading orbs, each 1/3 salvo damage; smaller explosions, +20% cooldown.'}},
 stormorb:{damageScale:.72,cooldownScale:1.15,label:{pl:'Studnia nicości',en:'Well of nothing'},description:{pl:'PPM: wir o zasięgu 12,5 m przez 4,2 s; −28% obrażeń, koszt 18 poczytalności, +15% odnowienia.',en:'RMB: 12.5 m vortex lasting 4.2 s; −28% damage, costs 18 sanity, +15% cooldown.'}},
 halberd:{damageScale:.83,cooldownScale:1.12,label:{pl:'Kościany wir',en:'Bone whirlwind'},description:{pl:'PPM: cięcie 10 m i silniejsze odpychanie; −17% obrażeń, +12% odnowienia.',en:'RMB: 10 m cleave and stronger knockback; −17% damage, +12% cooldown.'}},
 mercurypistol:{damageScale:.87,cooldownScale:1.14,label:{pl:'Krzyż rtęci',en:'Mercury cross'},description:{pl:'PPM: naprzemienne krzyżujące się smugi przebijają 3 cele; −13% obrażeń, +14% odnowienia.',en:'RMB: alternating crossing trails pierce 3 targets; −13% damage, +14% cooldown.'}},
 plaguebell:{damageScale:.76,cooldownScale:1.2,label:{pl:'Krąg oczyszczenia',en:'Purging circle'},description:{pl:'PPM: niszczy pociski w promieniu 17 m; obszar obrażeń pozostaje 13,5 m, −24% obrażeń, +20% odnowienia.',en:'RMB: clears bolts within 17 m; damage radius remains 13.5 m, −24% damage, +20% cooldown.'}},
};
export function relicEvolution(mode:FocusMode,level:number,amulets:readonly AmuletId[]){
 return level>=2&&amulets.includes(EVOLUTION[mode])?{mode,...EVOLVED_SECONDARY[mode]}:null;
}
export function secondaryRecipe(mode:FocusMode,evolved:boolean,ammo:number,sanity:number){
 const ammoCost=mode==='stormorb'?0:mode==='daggers'?Math.max(1,ammo):mode==='mercurypistol'?Math.max(1,Math.min(8,ammo)):mode==='emberstar'?6:mode==='scythe'?1:2;
 const sanityCost=mode==='stormorb'?(evolved?18:12):0;
 return {ammoCost,sanityCost,ready:ammo>=ammoCost&&sanity>=sanityCost,cooldownScale:evolved?EVOLVED_SECONDARY[mode].cooldownScale:1};
}

// Shared by the turntable and the simulation, before hero, pact and run bonuses.
export function weaponStats(mode: FocusMode, mod: WeaponModChoice) {
  const base = FOCUS_META[mode];
  const a = mod === 'a';
  return {
    ...base,
    count: base.count + (mode === 'lance' && !a ? 2 : (mode === 'scythe' || mode === 'emberstar') && a ? 1 : 0),
    interval: base.interval * (mode === 'stormorb' && !a ? .86 : 1),
    speed: base.speed * (mode === 'scythe' && a ? 1.15 : mode === 'stormorb' && !a ? 1.18 : 1),
    reloadTime: base.reloadTime * (mode === 'mercurypistol' && !a ? .78 : 1),
    pierce: mode === 'scythe' ? 5 : mode === 'halberd' ? 4 :
      mode === 'lance' || (mode === 'mercurypistol' && a) || (mode === 'daggers' && !a) ? 2 : 1,
    radius: mode === 'halberd' ? (a ? .775 : .62) : mode === 'plaguebell' ? .48 :
      mode === 'stormorb' ? .36 : mode === 'scythe' ? .32 : mode === 'emberstar' ? .28 : .26,
    splash: mode === 'plaguebell' ? (a ? 4.2 : 3.4) : mode === 'emberstar' && !a ? 2.2 : 0,
    critBonus: mode === 'daggers' ? (a ? 1.58 : 1.4) : mode === 'scythe' ? 1.25 : 1,
    knockback: mode === 'lance' ? (a ? 3.8 : 2.8) : mode === 'halberd' ? (a ? 3.2 : 4.8) :
      mode === 'scythe' ? 2.2 : mode === 'daggers' ? 1.6 : mode === 'plaguebell' ? 1.8 : .6,
  };
}
