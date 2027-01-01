export type FocusModeId =
  | 'daggers'
  | 'lance'
  | 'scythe'
  | 'emberstar'
  | 'stormorb'
  | 'halberd'
  | 'mercurypistol'
  | 'plaguebell';

export type WeaponRarity = 'common' | 'cursed' | 'ancient';
export type WeaponAffix = 'vampiric' | 'bleeding' | 'salt' | 'shadow' | 'ember';

export interface WeaponDropSpec {
  weapon: FocusModeId;
  rarity: WeaponRarity;
  affix: WeaponAffix;
  dmgMult: number;
  rateMult: number;
  critAdd: number;
  lifesteal: number;
  dotBonus: number;
}

export const ALL_WEAPON_MODES: FocusModeId[] = [
  'daggers',
  'lance',
  'scythe',
  'emberstar',
  'stormorb',
  'halberd',
  'mercurypistol',
  'plaguebell',
];

export const ALL_WEAPON_AFFIXES: WeaponAffix[] = [
  'vampiric',
  'bleeding',
  'salt',
  'shadow',
  'ember',
];

export const RARITY_COLORS: Record<WeaponRarity, number> = {
  common: 0xb9aa96,
  cursed: 0x9942d4,
  ancient: 0xd47a28,
};

export const RARITY_HEX: Record<WeaponRarity, string> = {
  common: '#b9aa96',
  cursed: '#b868f0',
  ancient: '#f09a42',
};

/**
 * Deterministic multi-octave terrain displacement for uneven ancient mud,
 * broken cobblestones, and sunken earth across the arena disk.
 */
export function groundHeightAt(x: number, z: number, arenaRadius: number): number {
  if (!Number.isFinite(arenaRadius) || arenaRadius <= 0) return 0;
  const r = Math.hypot(x, z);
  if (r >= arenaRadius - 0.65) return 0;

  // Keep spawn center calm (smoothstep fade-in from 1.8m to 4.5m) & edge rim flush
  const innerT = Math.max(0, Math.min(1, (r - 1.8) / 2.7));
  const innerBlend = innerT * innerT * (3 - 2 * innerT);
  const outerT = Math.max(0, Math.min(1, (arenaRadius - 0.8 - r) / 2.8));
  const outerBlend = outerT * outerT * (3 - 2 * outerT);

  const macro =
    Math.sin(x * 0.23 + z * 0.14) * 0.14 +
    Math.cos(z * 0.27 - x * 0.17) * 0.12;
  const mid =
    Math.sin(x * 0.62 - z * 0.49) * 0.065 +
    Math.cos(x * 0.44 + z * 0.71) * 0.055;
  const cobbleRipple = Math.sin(x * 1.45 + Math.cos(z * 0.9)) * 0.025;

  return (macro + mid + cobbleRipple) * innerBlend * outerBlend;
}

/**
 * Rolls a randomized world weapon drop with Rarity & Affix bonuses.
 */
export function rollWeaponDrop(
  wave: number,
  isEliteOrBoss: boolean,
  r1 = Math.random(),
  r2 = Math.random(),
  r3 = Math.random(),
  excludeWeapon?: FocusModeId
): WeaponDropSpec {
  const clamp01 = (v: number) => Math.max(0, Math.min(0.999999, v));
  let pool = ALL_WEAPON_MODES;
  if (excludeWeapon && ALL_WEAPON_MODES.length > 1) {
    const filtered = ALL_WEAPON_MODES.filter((w) => w !== excludeWeapon);
    if (filtered.length > 0) pool = filtered;
  }
  const weapon = pool[Math.floor(clamp01(r1) * pool.length)];

  const waveBoost = Math.min(0.28, Math.max(0, wave - 1) * 0.035);
  const ancientChance = (isEliteOrBoss ? 0.28 : 0.11) + waveBoost * 0.5;
  const cursedChance = (isEliteOrBoss ? 0.42 : 0.34) + waveBoost * 0.5;
  const roll = clamp01(r2);
  let rarity: WeaponRarity = 'common';
  if (roll < ancientChance) rarity = 'ancient';
  else if (roll < ancientChance + cursedChance) rarity = 'cursed';

  const affix = ALL_WEAPON_AFFIXES[Math.floor(clamp01(r3) * ALL_WEAPON_AFFIXES.length)];

  const rarityDmg = rarity === 'ancient' ? 1.28 : rarity === 'cursed' ? 1.16 : 1.07;
  const rarityRate = rarity === 'ancient' ? 0.85 : rarity === 'cursed' ? 0.91 : 0.96;

  let dmgMult = rarityDmg;
  let rateMult = rarityRate;
  let critAdd = rarity === 'ancient' ? 0.12 : rarity === 'cursed' ? 0.06 : 0.03;
  let lifesteal = 0;
  let dotBonus = 0;

  if (affix === 'vampiric') {
    lifesteal = rarity === 'ancient' ? 3 : rarity === 'cursed' ? 2 : 1;
  } else if (affix === 'bleeding') {
    dotBonus = rarity === 'ancient' ? 1.6 : rarity === 'cursed' ? 1.15 : 0.75;
    dmgMult *= 1.05;
  } else if (affix === 'salt') {
    dmgMult *= 1.1;
  } else if (affix === 'shadow') {
    critAdd += rarity === 'ancient' ? 0.14 : 0.08;
    rateMult *= 0.94;
  } else if (affix === 'ember') {
    dotBonus = rarity === 'ancient' ? 1.5 : 0.9;
    dmgMult *= 1.06;
  }

  return {
    weapon,
    rarity,
    affix,
    dmgMult: Number(dmgMult.toFixed(3)),
    rateMult: Number(rateMult.toFixed(3)),
    critAdd: Number(critAdd.toFixed(3)),
    lifesteal,
    dotBonus: Number(dotBonus.toFixed(2)),
  };
}
