import { HERO_META, type AmuletId, type FocusMode, type HeroId, type MindState, type PerkKind, type SkillTreeLevels } from './types';
import type { WeaponDropSpec } from './worldRules';

export function shotEffects(weapon: FocusMode | undefined, hero: HeroId, drop: WeaponDropSpec | null,
  amulets: AmuletId[], perks: Partial<Record<PerkKind, number>>, skills: SkillTreeLevels,
  inLight: boolean, mind: MindState, fury: boolean, campCrit: number, critBonus: number, damage: number,
  cryoVolley: boolean) {
  const affix = drop?.weapon === weapon ? drop : null;
  const pearl = amulets.includes('blackPearl');
  const virtue = mind === 'virtue';
  const baseChance = virtue ? 0.2 : inLight || pearl || campCrit > 0 ? 0.1 : 0;
  const burn = weapon === 'plaguebell' ? 2.1 : weapon === 'emberstar' ? 1.9 : 0;
  const bleed = weapon === 'halberd' ? 2.1 : weapon === 'scythe' ? 1.85 : 0;
  const salt = amulets.includes('ironLantern') && amulets.includes('saltPouch') ? 1.3 : 1;
  return {
    critChance: Math.min(1, baseChance + (pearl ? 0.1 : 0) + campCrit + (affix?.critAdd ?? 0)),
    critScale: 1.65 * HERO_META[hero].critMult * critBonus * (fury ? 1.25 : 1) * (virtue ? 1.2 : 1)
      * (1 + (skills.cruelFocus ?? 0) * 0.12 + (pearl ? 0.18 : 0)),
    executeRank: skills.executioner ?? 0,
    burn: burn * damage * salt + (affix?.affix === 'ember' ? affix.dotBonus : 0),
    bleed: bleed * damage + (affix?.affix === 'bleeding' ? affix.dotBonus : 0),
    healOnHit: bleed > 0 && amulets.includes('bleedingChalice') ? 2 : 0,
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
