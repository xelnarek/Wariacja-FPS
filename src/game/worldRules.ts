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

export type GroundBiomeStyle = 'hub' | 'cathedral' | 'corridors' | 'port' | 'crypt' | 'city';

/**
 * Deterministic multi-octave biome terrain displacement: creates varied elevation
 * (stepped terraces, sunken basins, tidal mudflats, crypt tiers, and non-Euclidean ramps)
 * while keeping the spawn center calm and the outer parapet rim flush.
 */
export function groundHeightAt(
  x: number,
  z: number,
  arenaRadius: number,
  style: GroundBiomeStyle = 'cathedral'
): number {
  if (!Number.isFinite(arenaRadius) || arenaRadius <= 0) return 0;
  const r = Math.hypot(x, z);
  if (r < 1.8 || r >= arenaRadius - 0.65) return 0;

  const smoothstep = (edge0: number, edge1: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  const innerBlend = smoothstep(1.8, 4.6, r);
  const outerBlend = 1 - smoothstep(arenaRadius - 4.0, arenaRadius - 0.7, r);
  const envelope = innerBlend * outerBlend;
  const ang = Math.atan2(z, x);

  const micro =
    Math.sin(x * 0.48 - z * 0.41) * 0.055 +
    Math.cos(x * 0.37 + z * 0.57) * 0.045;

  if (style === 'hub') {
    // Raised circular stone courtyard terrace & calm hearth basin
    const terrace = smoothstep(11, 16, r) * (1 - smoothstep(28, 34, r)) * 0.52;
    const cobble = Math.sin(x * 0.31 + z * 0.22) * 0.06;
    return (terrace + cobble + micro * 0.7) * envelope;
  }

  if (style === 'corridors') {
    // Radial vaulted stone hallways: raised stone walkways and sunken trap troughs
    const outerZone = smoothstep(10.5, 16.5, r);
    const radialWing = Math.cos(ang * 4) * 0.65;
    const ringStep = smoothstep(20, 24, r) * 0.55;
    return (outerZone * (radialWing + ringStep) + micro) * envelope;
  }

  if (style === 'port') {
    // Elevated wooden causeway docks along cardinal axes over sunken tidal mudflats
    const dockCross = Math.max(
      1 - smoothstep(3.2, 6.2, Math.abs(x)),
      1 - smoothstep(3.2, 6.2, Math.abs(z))
    );
    const outerTide = smoothstep(9.5, 15.5, r);
    const dockHeight = dockCross * 0.58 * outerTide;
    const mudBasin = (1 - dockCross) * outerTide * (-0.58 + Math.sin(x * 0.26 + z * 0.31) * 0.14);
    return (dockHeight + mudBasin + micro * 0.5) * envelope;
  }

  if (style === 'crypt') {
    // Concentric stepped ossuary stone tiers rising toward the outer crypt walls
    const tier1 = smoothstep(12.5, 15.5, r) * 0.58;
    const tier2 = smoothstep(23.5, 27.5, r) * 0.72;
    const trench = smoothstep(18, 20, r) * (1 - smoothstep(21.5, 23.5, r)) * -0.22;
    return (tier1 + tier2 + trench + micro * 0.65) * envelope;
  }

  if (style === 'city') {
    // Non-Euclidean tilted basalt planes, sunken fracture, and spiraling ziggurat steps
    const outerRamp = smoothstep(10.0, 16.0, r);
    const tiltedPlane = Math.sin(x * 0.085 - z * 0.065) * 0.95;
    const spiral = Math.sin(ang * 3 + r * 0.19) * 0.52;
    const ridge = smoothstep(24, 29, r) * 0.65;
    return (outerRamp * (tiltedPlane + spiral + ridge) + micro) * envelope;
  }

  // 'cathedral' default: calm sunken nave at r<=11 (keeps <=0.4m at r=10), rising side-aisle terraces & north choir dais
  const naveBasin = -0.24 * smoothstep(5.5, 9.5, r) * (1 - smoothstep(12.5, 17.0, r));
  const aisleTerrace = smoothstep(14.5, 20.5, Math.abs(x)) * 0.95;
  const northChoir = smoothstep(13.5, 21.0, -z) * 0.85;
  const wave = Math.sin(x * 0.21 + z * 0.15) * 0.09 + Math.cos(z * 0.24 - x * 0.16) * 0.07;
  return (naveBasin + aisleTerrace + northChoir + wave + micro * 0.75) * envelope;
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
  excludeWeapon?: FocusModeId | FocusModeId[]
): WeaponDropSpec {
  const clamp01 = (v: number) => Math.max(0, Math.min(0.999999, v));
  let pool = ALL_WEAPON_MODES;
  if (excludeWeapon && ALL_WEAPON_MODES.length > 1) {
    const excluded = Array.isArray(excludeWeapon) ? excludeWeapon : [excludeWeapon];
    const filtered = ALL_WEAPON_MODES.filter(w => !excluded.includes(w));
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
