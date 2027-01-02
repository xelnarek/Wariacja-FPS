import type { SynergyId } from './synergies';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'gift'
  | 'amulet'
  | 'circlemap'
  | 'shop'
  | 'cinematic'
  | 'deathsdoor'
  | 'curio'
  | 'camp'
  | 'gameover';

export type GameMode = 'survival' | 'bossrush' | 'daily' | 'siege';
export type Difficulty = 'normal' | 'dread' | 'nightmare';
export type ArenaStyle = 'hub' | 'cathedral' | 'corridors' | 'port' | 'crypt' | 'city';
export type ArenaSize = 'classic' | 'wide';
export type WeatherPreference = 'dynamic' | 'clear' | 'ashen' | 'blood';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type ControlMode = 'auto' | 'pc' | 'touch';
export type Lang = 'pl' | 'en';

import type { FocusModeId, WeaponAffix, WeaponRarity } from './worldRules';

// 8 FPP Horror Weapons:
// daggers -> Rewolwer z Kości i Srebra
// lance -> Garłacz na Sól i Krew
// scythe -> Kusza z Kołowrotkiem
// emberstar -> Kadzielnica Płomienia
// stormorb -> Księga / Różdżka Otchłani
// halberd -> Halabarda Katowska
// mercurypistol -> Dwa Pistolety na Rtęć
// plaguebell -> Dzwon Zarazy
export type FocusMode = FocusModeId;
export type RelicKind = 'veil' | 'haste' | 'gravity' | 'bloodfury' | 'chrono' | 'aegis';
export type WeatherKind = 'none' | 'ashen' | 'blood';
export type WeatherPhase = 'clear' | 'forecast' | 'active';
export type PactKind = 'none' | 'blood' | 'whisper' | 'shadow';
export type HeroId = 'hunter' | 'inquisitor' | 'surgeon' | 'maiden' | 'penitent';
export type MindState = 'neutral' | 'virtue' | 'affliction';
export type StyleRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export const STYLE_RANK_ORDER: StyleRank[] = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
export const STYLE_RANK_MULT: Record<StyleRank, number> = {
  D: 1.0,
  C: 1.12,
  B: 1.28,
  A: 1.46,
  S: 1.7,
  SS: 1.98,
  SSS: 2.3,
};

export type AmuletId =
  | 'blackPearl'
  | 'boneReliquary'
  | 'abyssalEye'
  | 'bleedingChalice'
  | 'ironLantern'
  | 'saltPouch'
  | 'elderSigil'
  | 'clockworkCog'
  | 'crowFeather'
  | 'voidHeart';

export const ALL_AMULETS: AmuletId[] = [
  'blackPearl',
  'boneReliquary',
  'abyssalEye',
  'bleedingChalice',
  'ironLantern',
  'saltPouch',
  'elderSigil',
  'clockworkCog',
  'crowFeather',
  'voidHeart',
];

export type HorrorEventId =
  | 'bloodMoon'
  | 'bloodAltar'
  | 'madnessWave'
  | 'mimicDescent'
  | 'blessedBell'
  | 'ashIchorRain';

export const ALL_HORROR_EVENTS: HorrorEventId[] = [
  'bloodMoon',
  'bloodAltar',
  'madnessWave',
  'mimicDescent',
  'blessedBell',
  'ashIchorRain',
];

export interface BellJourney {
  path: string[];
  vow: 'bind' | 'hush' | null;
  finished: boolean;
}

export interface CircleNode {
  id: string;
  stage: number; // 0..5
  row: number;
  location: ArenaStyle;
  nodeType: 'hub' | 'combat' | 'altar' | 'relic' | 'secret' | 'curio' | 'camp' | 'boss';
  cleared: boolean;
  available: boolean;
  nextIds: string[];
}

export type SupplyKind = 'holyWater' | 'salt' | 'key' | 'bandage';
export type SupplyPack = Record<SupplyKind, number>;

export type CurioId =
  | 'confessional'
  | 'ironMaiden'
  | 'sarcophagus'
  | 'reliquary'
  | 'grimoire'
  | 'bellAltar'
  | 'weaponRack'
  | 'ichorWell'
  | 'scoutPack'
  | 'brineChest'
  | 'facelessIdol'
  | 'boneCage';

export type CurioOutcomeTone = 'boon' | 'mixed' | 'curse' | 'secret';

export interface CurioLogEntry {
  curioId: CurioId;
  usedSupply: SupplyKind | 'bare' | 'skip';
  title: string;
  narrative: string;
  summary: string;
  tone: CurioOutcomeTone;
}

export interface CurioCorridorState {
  curios: CurioId[];
  currentIndex: number;
  resolved: CurioLogEntry[];
  lastResult: CurioLogEntry | null;
  supplies: SupplyPack;
  completed: boolean;
}

export type CampRitualId =
  | 'stitchWounds'
  | 'emberPrayer'
  | 'honeBlade'
  | 'nightWatch'
  | 'ashDivination'
  | 'meltObols'
  | 'shadowPact'
  | 'veteranHymn'
  | 'rummageAshes'
  | 'bloodBaptism'
  | 'resinCenser'
  | 'shortNap';

export interface CampLogEntry {
  ritualId: CampRitualId;
  title: string;
  narrative: string;
  summary: string;
  tone: CurioOutcomeTone;
}

export interface CampEndingResult {
  kind: 'dawn' | 'ambush' | 'pilgrim';
  title: string;
  narrative: string;
  detail: string;
}

export interface CampState {
  respitePoints: number;
  maxRespitePoints: number;
  availableRituals: CampRitualId[];
  usedRituals: CampRitualId[];
  nightWatchActive: boolean;
  ambushRisk: number; // 0..100
  log: CampLogEntry[];
  endingResult: CampEndingResult | null;
}

export interface DeathsDoorCinematicState {
  quote: string;
  subQuote: string;
  resistChance: number; // integer percent 0..100
  timesEntered: number;
  remaining: number;
  duration: number;
}

export interface CampBuffSummary {
  dmgMult: number;
  critBonus: number;
  reloadMult: number;
  sanityResist: number;
  ambushPending: boolean;
}

export interface DebugTelemetry {
  postPass: 'idle'|'active'|'direct'|'fallback';
  renderRatio:number;
  renderCeiling:number;
  shadowResolution:number;
  gpuMiB: number;
  textureMiB: number;
  bloomScale: number;
  software: boolean;
  width: number;
  height: number;
  draws: number;
  textures: number;
  geometries: number;
  p95: number;
  p99: number;
  backend: 'WebGPU' | 'WebGL2' | 'WebGLRenderer';
  threeVersion: string;
  lights: number;
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
  bloomRadius: number;
  nearestEnemyDist: number;
  locationId: ArenaStyle;
  isTouch: boolean;
}

export interface NarratorCaption {
  id: number;
  text: string;
  priority: number;
  tone: 'gold' | 'violet' | 'crimson' | 'cyan';
}

export type CursedRelicId = 'bloodChalice' | 'madnessEye' | 'boneSeal';

export interface ShopState {
  holyRelic: RelicKind;
  holyBought: boolean;
  holyCost: number;
  minorRelic: RelicKind;
  minorBought: boolean;
  minorCost: number;
  cursedId: CursedRelicId;
  cursedBought: boolean;
  forgeCost: number;
  chaliceUsed: boolean;
  rerollCost: number;
  transmuteUsed: boolean;
}

export interface MidRunSave {
  schemaVersion: 2 | 3;
  runId?: string;
  checkpoint?: ReturnType<import('./EmberEngine').EmberEngine['captureCheckpoint']>;
  savedAtUtc: string;
  runConfig: RunConfig;
  arenaStyle: ArenaStyle;
  elapsed: number;
  wave: number;
  kills: number;
  score: number;
  hp: number;
  maxHp: number;
  ward: number;
  sanity: number;
  mindState: MindState;
  obols: number;
  level: number;
  gems: number;
  charges: number;
  focusMode: FocusMode;
  perks: Partial<Record<PerkKind, number>>;
  amulets?: AmuletId[];
  circleStage?: number;
  novaCharge: number;
  litBraziers: boolean[];
  bossesSpawned: number;
  seed: number;
  altCharge?: number;
  weaponForgeLevel?: number;
  cursedRelics?: number;
  transmutedCount?: number;
  bonusDmgMult?: number;
  bonusCritBonus?: number;
  altarTokens?: number;
}

export type SkillBranchId = 'wrath' | 'vitality' | 'arcana';
export type SkillNodeId =
  | 'emberEdge'
  | 'cruelFocus'
  | 'executioner'
  | 'ironVessel'
  | 'bloodTithe'
  | 'wardborn'
  | 'windstep'
  | 'soulMagnet'
  | 'relicEcho';

export type SkillTreeLevels = Record<SkillNodeId, number>;

export const DEFAULT_SKILL_TREE: SkillTreeLevels = {
  emberEdge: 0,
  cruelFocus: 0,
  executioner: 0,
  ironVessel: 0,
  bloodTithe: 0,
  wardborn: 0,
  windstep: 0,
  soulMagnet: 0,
  relicEcho: 0,
};

export interface SkillNodeMeta {
  id: SkillNodeId;
  branch: SkillBranchId;
  tier: 0 | 1 | 2;
  maxRank: number;
  baseCost: number;
  costStep: number;
  requires?: SkillNodeId;
  accentHex: string;
}

export const SKILL_BRANCH_ORDER: SkillBranchId[] = ['wrath', 'vitality', 'arcana'];

export const SKILL_NODES: Record<SkillNodeId, SkillNodeMeta> = {
  emberEdge: { id: 'emberEdge', branch: 'wrath', tier: 0, maxRank: 3, baseCost: 30, costStep: 25, accentHex: '#cc1b24' },
  cruelFocus: { id: 'cruelFocus', branch: 'wrath', tier: 1, maxRank: 3, baseCost: 45, costStep: 35, requires: 'emberEdge', accentHex: '#d47a28' },
  executioner: { id: 'executioner', branch: 'wrath', tier: 2, maxRank: 3, baseCost: 70, costStep: 50, requires: 'cruelFocus', accentHex: '#8a0f18' },
  ironVessel: { id: 'ironVessel', branch: 'vitality', tier: 0, maxRank: 3, baseCost: 30, costStep: 25, accentHex: '#cc1b24' },
  bloodTithe: { id: 'bloodTithe', branch: 'vitality', tier: 1, maxRank: 3, baseCost: 45, costStep: 35, requires: 'ironVessel', accentHex: '#8a0f18' },
  wardborn: { id: 'wardborn', branch: 'vitality', tier: 2, maxRank: 3, baseCost: 75, costStep: 55, requires: 'bloodTithe', accentHex: '#d47a28' },
  windstep: { id: 'windstep', branch: 'arcana', tier: 0, maxRank: 3, baseCost: 30, costStep: 25, accentHex: '#2e8f7b' },
  soulMagnet: { id: 'soulMagnet', branch: 'arcana', tier: 1, maxRank: 3, baseCost: 45, costStep: 35, requires: 'windstep', accentHex: '#5c2e82' },
  relicEcho: { id: 'relicEcho', branch: 'arcana', tier: 2, maxRank: 3, baseCost: 70, costStep: 50, requires: 'soulMagnet', accentHex: '#2e8f7b' },
};

export const SKILL_BRANCH_NODES: Record<SkillBranchId, SkillNodeId[]> = {
  wrath: ['emberEdge', 'cruelFocus', 'executioner'],
  vitality: ['ironVessel', 'bloodTithe', 'wardborn'],
  arcana: ['windstep', 'soulMagnet', 'relicEcho'],
};

export type LoreChapterId =
  | 'fall'
  | 'firstSeal'
  | 'pacts'
  | 'veilGuardian'
  | 'oracleDeep'
  | 'sunkenCity'
  | 'whisperLibrary'
  | 'bloodRain';

export const LORE_ORDER: LoreChapterId[] = [
  'fall',
  'firstSeal',
  'pacts',
  'veilGuardian',
  'oracleDeep',
  'sunkenCity',
  'whisperLibrary',
  'bloodRain',
];

export type WeaponSkinId =
  | 'obsidian'
  | 'bronze'
  | 'bone'
  | 'emerald'
  | 'crimson'
  | 'amethyst'
  | 'celestial'
  | 'abyssgold';

export type WeaponChromaId = 'native' | 'ember' | 'void' | 'astral' | 'solar' | 'spectral';
export type ProjectileSigilId = 'shard' | 'spire' | 'orb' | 'crown';
export type WeaponModChoice = 'a' | 'b';

export type WeaponLoadout = Record<FocusMode, WeaponModChoice>;

export interface ArmoryConfig {
  skin: WeaponSkinId;
  chroma: WeaponChromaId;
  sigil: ProjectileSigilId;
  mods: WeaponLoadout;
}

export const DEFAULT_ARMORY_CONFIG: ArmoryConfig = {
  skin: 'bronze',
  chroma: 'native',
  sigil: 'shard',
  mods: {
    daggers: 'a',
    lance: 'a',
    scythe: 'a',
    emberstar: 'a',
    stormorb: 'a',
    halberd: 'a',
    mercurypistol: 'a',
    plaguebell: 'a',
  },
};

export type EnemyKind =
  | 'squid'
  | 'cultist'
  | 'rlyeh'
  | 'prophet'
  | 'hound'
  | 'ripper'
  | 'mimic'
  | 'wraith'
  | 'centipede'
  | 'brute'
  | 'arachnid'
  | 'paladin'
  | 'flagellant'
  | 'gargoyle'
  | 'veilboss'
  | 'oracleboss';

export type PerkKind =
  | 'strider'
  | 'resonance'
  | 'focus'
  | 'quickfire'
  | 'capacitor'
  | 'ward'
  | 'bloodchain'
  | 'echo'
  | 'harvest'
  | 'anchor'
  | 'vampirism'
  | 'novaforge'
  | 'tempest'
  | 'bastion';

export interface RunConfig {
  mode: GameMode;
  difficulty: Difficulty;
  hero: HeroId;
  pact: PactKind;
  arenaSize: ArenaSize;
  weatherPref: WeatherPreference;
  startWave: 1 | 3 | 5;
  frequentBosses: boolean;
  madnessRank: number; // 0..10
}

export const DEFAULT_RUN_CONFIG: RunConfig = {
  mode: 'survival',
  difficulty: 'normal',
  hero: 'hunter',
  pact: 'none',
  arenaSize: 'classic',
  weatherPref: 'dynamic',
  startWave: 1,
  frequentBosses: false,
  madnessRank: 0,
};

export interface HeroMeta {
  id: HeroId;
  startForm: FocusMode;
  essenceCost: number;
  bonusHp: number;
  speedMult: number;
  critMult: number;
  aoeMult: number;
  sanityResist: number;
  startsWithWard: boolean;
  doubleGems: boolean;
  dashResetKills: number;
  lifesteal: number;
  soulWaveKills: number;
  accentHex: string;
  secondaryHex: string;
}

export const HERO_ORDER: HeroId[] = ['hunter', 'inquisitor', 'surgeon', 'maiden', 'penitent'];

export const HERO_META: Record<HeroId, HeroMeta> = {
  hunter: {
    id: 'hunter',
    startForm: 'daggers',
    essenceCost: 0,
    bonusHp: 10,
    speedMult: 1.12,
    critMult: 1.15,
    aoeMult: 1.0,
    sanityResist: 1.0,
    startsWithWard: false,
    doubleGems: false,
    dashResetKills: 4,
    lifesteal: 0,
    soulWaveKills: 0,
    accentHex: '#d47a28',
    secondaryHex: '#2e8f7b',
  },
  inquisitor: {
    id: 'inquisitor',
    startForm: 'emberstar',
    essenceCost: 60,
    bonusHp: 20,
    speedMult: 1.02,
    critMult: 1.24,
    aoeMult: 1.25,
    sanityResist: 1.25,
    startsWithWard: true,
    doubleGems: false,
    dashResetKills: 0,
    lifesteal: 0,
    soulWaveKills: 0,
    accentHex: '#cc1b24',
    secondaryHex: '#d47a28',
  },
  surgeon: {
    id: 'surgeon',
    startForm: 'scythe',
    essenceCost: 90,
    bonusHp: 15,
    speedMult: 1.06,
    critMult: 1.18,
    aoeMult: 1.12,
    sanityResist: 1.1,
    startsWithWard: false,
    doubleGems: true,
    dashResetKills: 0,
    lifesteal: 2,
    soulWaveKills: 0,
    accentHex: '#2e8f7b',
    secondaryHex: '#8a0f18',
  },
  maiden: {
    id: 'maiden',
    startForm: 'stormorb',
    essenceCost: 130,
    bonusHp: 0,
    speedMult: 1.04,
    critMult: 1.12,
    aoeMult: 1.22,
    sanityResist: 0.85,
    startsWithWard: true,
    doubleGems: false,
    dashResetKills: 0,
    lifesteal: 0,
    soulWaveKills: 4,
    accentHex: '#7d3ca8',
    secondaryHex: '#2e8f7b',
  },
  penitent: {
    id: 'penitent',
    startForm: 'lance',
    essenceCost: 170,
    bonusHp: 55,
    speedMult: 0.96,
    critMult: 1.08,
    aoeMult: 1.3,
    sanityResist: 1.3,
    startsWithWard: true,
    doubleGems: false,
    dashResetKills: 0,
    lifesteal: 3,
    soulWaveKills: 0,
    accentHex: '#8a0f18',
    secondaryHex: '#d47a28',
  },
};

export interface WeaponSkinMeta {
  id: WeaponSkinId;
  metalHex: number;
  trimHex: number;
  swatch: string;
  trimSwatch: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  iridescence: number;
  anisotropy: number;
  unlockRequirement: {
    type: 'default' | 'enemyKills' | 'totalKills' | 'highScore' | 'bossKills' | 'timeOrKills';
    enemy?: EnemyKind;
    count?: number;
    score?: number;
    seconds?: number;
  };
}

export const WEAPON_SKIN_ORDER: WeaponSkinId[] = [
  'bronze',
  'obsidian',
  'bone',
  'emerald',
  'crimson',
  'amethyst',
  'celestial',
  'abyssgold',
];

export const WEAPON_SKINS: Record<WeaponSkinId, WeaponSkinMeta> = {
  bronze: {
    id: 'bronze',
    metalHex: 0x6f4a2a,
    trimHex: 0xb88649,
    swatch: '#7d522f',
    trimSwatch: '#c49052',
    roughness: 0.34,
    metalness: 0.88,
    clearcoat: 0.25,
    iridescence: 0,
    anisotropy: 0.5,
    unlockRequirement: { type: 'default' },
  },
  obsidian: {
    id: 'obsidian',
    metalHex: 0x16141b,
    trimHex: 0x5c4738,
    swatch: '#1f1c26',
    trimSwatch: '#8d6c4d',
    roughness: 0.32,
    metalness: 0.85,
    clearcoat: 0.35,
    iridescence: 0,
    anisotropy: 0.2,
    unlockRequirement: { type: 'enemyKills', enemy: 'cultist', count: 20, seconds: 30 },
  },
  bone: {
    id: 'bone',
    metalHex: 0xc2b59f,
    trimHex: 0x4b3830,
    swatch: '#c8bba4',
    trimSwatch: '#6b493c',
    roughness: 0.54,
    metalness: 0.16,
    clearcoat: 0.3,
    iridescence: 0,
    anisotropy: 0,
    unlockRequirement: { type: 'totalKills', count: 40, score: 3500 },
  },
  emerald: {
    id: 'emerald',
    metalHex: 0x19473d,
    trimHex: 0x2e8f7b,
    swatch: '#1d5c4e',
    trimSwatch: '#2e8f7b',
    roughness: 0.28,
    metalness: 0.8,
    clearcoat: 0.6,
    iridescence: 0.2,
    anisotropy: 0.4,
    unlockRequirement: { type: 'enemyKills', enemy: 'squid', count: 12, seconds: 60 },
  },
  crimson: {
    id: 'crimson',
    metalHex: 0x581116,
    trimHex: 0xcc1b24,
    swatch: '#751219',
    trimSwatch: '#cc1b24',
    roughness: 0.26,
    metalness: 0.86,
    clearcoat: 0.75,
    iridescence: 0.1,
    anisotropy: 0.5,
    unlockRequirement: { type: 'enemyKills', enemy: 'ripper', count: 10, score: 10000 },
  },
  amethyst: {
    id: 'amethyst',
    metalHex: 0x3b1d4e,
    trimHex: 0x9948c7,
    swatch: '#4c2666',
    trimSwatch: '#a85be0',
    roughness: 0.24,
    metalness: 0.84,
    clearcoat: 0.8,
    iridescence: 0.35,
    anisotropy: 0.3,
    unlockRequirement: { type: 'enemyKills', enemy: 'prophet', count: 10, seconds: 120 },
  },
  celestial: {
    id: 'celestial',
    metalHex: 0x1a2c38,
    trimHex: 0x2e8f7b,
    swatch: '#223b4a',
    trimSwatch: '#4ecbb0',
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.9,
    iridescence: 0.7,
    anisotropy: 0.7,
    unlockRequirement: { type: 'bossKills', count: 1 },
  },
  abyssgold: {
    id: 'abyssgold',
    metalHex: 0xa66a22,
    trimHex: 0xd47a28,
    swatch: '#b87628',
    trimSwatch: '#e39a4b',
    roughness: 0.2,
    metalness: 0.94,
    clearcoat: 0.9,
    iridescence: 0.35,
    anisotropy: 0.85,
    unlockRequirement: { type: 'highScore', score: 25000, count: 120 },
  },
};

export interface WeaponChromaMeta {
  id: WeaponChromaId;
  color: number | null;
  emissive: number | null;
  swatch: string;
  unlockKills: number;
  unlockScore: number;
}

export const WEAPON_CHROMA_ORDER: WeaponChromaId[] = [
  'native',
  'ember',
  'void',
  'astral',
  'solar',
  'spectral',
];

export const WEAPON_CHROMAS: Record<WeaponChromaId, WeaponChromaMeta> = {
  native: { id: 'native', color: null, emissive: null, swatch: '#c9964e', unlockKills: 0, unlockScore: 0 },
  ember: { id: 'ember', color: 0xcc1b24, emissive: 0x8a0f18, swatch: '#cc1b24', unlockKills: 30, unlockScore: 0 },
  void: { id: 'void', color: 0x8d45bf, emissive: 0x4b1a73, swatch: '#8d45bf', unlockKills: 75, unlockScore: 0 },
  astral: { id: 'astral', color: 0x2e8f7b, emissive: 0x18574a, swatch: '#2e8f7b', unlockKills: 0, unlockScore: 6000 },
  solar: { id: 'solar', color: 0xd47a28, emissive: 0x994a10, swatch: '#d47a28', unlockKills: 0, unlockScore: 15000 },
  spectral: { id: 'spectral', color: 0x52ffa0, emissive: 0x10b868, swatch: '#52ffa0', unlockKills: 150, unlockScore: 0 },
};

export interface ProjectileSigilMeta {
  id: ProjectileSigilId;
  unlockKills: number;
  unlockScore: number;
  unlockBoss: boolean;
}

export const PROJECTILE_SIGIL_ORDER: ProjectileSigilId[] = ['shard', 'spire', 'orb', 'crown'];

export const PROJECTILE_SIGILS: Record<ProjectileSigilId, ProjectileSigilMeta> = {
  shard: { id: 'shard', unlockKills: 0, unlockScore: 0, unlockBoss: false },
  spire: { id: 'spire', unlockKills: 35, unlockScore: 0, unlockBoss: false },
  orb: { id: 'orb', unlockKills: 0, unlockScore: 5000, unlockBoss: false },
  crown: { id: 'crown', unlockKills: 0, unlockScore: 0, unlockBoss: true },
};

export interface BracerPalette {
  id: number;
  namePl: string;
  nameEn: string;
  unlockSeconds: number;
  metalHex: number;
  accentHex: number;
  swatch: string;
}

export const BRACER_PALETTES: BracerPalette[] = [
  { id: 0, namePl: 'PATYNOWANY BRĄZ', nameEn: 'PATINATED BRONZE', unlockSeconds: 0, metalHex: 0x6f4a2a, accentHex: 0xd47a28, swatch: '#7d522f' },
  { id: 1, namePl: 'OKSYDOWANE ŻELAZO', nameEn: 'OXIDIZED IRON', unlockSeconds: 30, metalHex: 0x202229, accentHex: 0xcc1b24, swatch: '#292c36' },
  { id: 2, namePl: 'SZMARAGD R’LYEH', nameEn: 'R’LYEH JADE', unlockSeconds: 60, metalHex: 0x183d35, accentHex: 0x2e8f7b, swatch: '#22594d' },
  { id: 3, namePl: 'ZGNIŁY FIOLET', nameEn: 'ROTTEN VIOLET', unlockSeconds: 120, metalHex: 0x2d163c, accentHex: 0xa45de0, swatch: '#3d1e52' },
];

export const ARENA_CONSTANTS = {
  radius: 46,
  wideRadius: 64,
  voidY: -6.5,
  eyeHeight: 1.72,
  groundFriction: 7.8,
  groundAccel: 11.5,
  airAccel: 14.2,
  groundSpeed: 11.6,
  airWishSpeed: 3.1,
  jumpSpeed: 9.5,
  gravity: 24,
  coyoteWindow: 0.095,
  jumpBuffer: 0.13,
  dashSpeed: 28,
  dashDuration: 0.16,
  dashCooldown: 1.9,
  relicInterval: 22,
  tier2Gems: 10,
  tier3Gems: 65,
  tier4Charges: 120,
} as const;

export const FOCUS_ORDER: FocusMode[] = [
  'daggers',
  'lance',
  'scythe',
  'emberstar',
  'stormorb',
  'halberd',
  'mercurypistol',
  'plaguebell',
];

export const FOCUS_META: Record<
  FocusMode,
  {
    unlockLevel: number;
    interval: number;
    mode2Cooldown: number;
    magSize: number;
    reloadTime: number;
    count: number;
    damage: number;
    speed: number;
    color: number;
    hex: string;
    emissive: number;
  }
> = {
  // 1. Rewolwer z Kości i Srebra — ciężki, precyzyjny strzał z wysokim krytem
  daggers: {
    unlockLevel: 1,
    interval: 0.44,
    mode2Cooldown: 3.6,
    magSize: 6,
    reloadTime: 1.25,
    count: 1,
    damage: 3.8,
    speed: 42,
    color: 0xf0be66,
    hex: '#f0be66',
    emissive: 0x995314,
  },
  // 2. Garłacz na Sól i Krew — ciężka strzelba z silnym odrzutem
  lance: {
    unlockLevel: 1,
    interval: 0.92,
    mode2Cooldown: 4.5,
    magSize: 4,
    reloadTime: 1.55,
    count: 7,
    damage: 1.38,
    speed: 32,
    color: 0xcc1b24,
    hex: '#cc1b24',
    emissive: 0x8a0f18,
  },
  // 3. Kusza z Kołowrotkiem — potężny bełt snajperski z głębokim przebiciem i krwawieniem
  scythe: {
    unlockLevel: 2,
    interval: 0.82,
    mode2Cooldown: 4.2,
    magSize: 5,
    reloadTime: 1.45,
    count: 1,
    damage: 5.2,
    speed: 39,
    color: 0xe6a14a,
    hex: '#e6a14a',
    emissive: 0x8c4d14,
  },
  // 4. Kadzielnica Płomienia — jedyna szybkostrzelna broń ciągłego ognia
  emberstar: {
    unlockLevel: 2,
    interval: 0.14,
    mode2Cooldown: 3.6,
    magSize: 28,
    reloadTime: 1.4,
    count: 2,
    damage: 0.79,
    speed: 22,
    color: 0xff7d30,
    hex: '#ff7d30',
    emissive: 0xb83610,
  },
  // 5. Księga / Różdżka Otchłani — samonaprowadzające sfery + przeskakujący łuk energii
  stormorb: {
    unlockLevel: 3,
    interval: 0.58,
    mode2Cooldown: 6.0,
    magSize: 8,
    reloadTime: 1.5,
    count: 2,
    damage: 2.45,
    speed: 21,
    color: 0x35c9a8,
    hex: '#35c9a8',
    emissive: 0x166654,
  },
  // 6. Halabarda Katowska — potężne latające półksiężyce krwi (przebicie + ogłuszenie)
  halberd: {
    unlockLevel: 1,
    interval: 0.76,
    mode2Cooldown: 4.4,
    magSize: 6,
    reloadTime: 1.35,
    count: 1,
    damage: 5.0,
    speed: 24,
    color: 0xe0323a,
    hex: '#e0323a',
    emissive: 0x850f18,
  },
  // 7. Dwa Pistolety na Rtęć — rytmiczne podwójne strzały spowalniające mrozem
  mercurypistol: {
    unlockLevel: 2,
    interval: 0.36,
    mode2Cooldown: 3.8,
    magSize: 12,
    reloadTime: 1.2,
    count: 2,
    damage: 1.8,
    speed: 36,
    color: 0x88dcf2,
    hex: '#88dcf2',
    emissive: 0x266a85,
  },
  // 8. Dzwon Zarazy — rozszerzające się fale rezonansu i jadu AoE
  plaguebell: {
    unlockLevel: 3,
    interval: 0.70,
    mode2Cooldown: 5.2,
    magSize: 5,
    reloadTime: 1.45,
    count: 1,
    damage: 3.65,
    speed: 19,
    color: 0x56d184,
    hex: '#56d184',
    emissive: 0x1d6b3c,
  },
};

export interface DifficultyMod {
  enemyDamage: number;
  enemySpeed: number;
  enemyHp: number;
  scoreMult: number;
}

export const DIFFICULTY_MODS: Record<Difficulty, DifficultyMod> = {
  normal: { enemyDamage: 1.18, enemySpeed: 1.12, enemyHp: 1.0, scoreMult: 1.0 },
  dread: { enemyDamage: 1.43, enemySpeed: 1.23, enemyHp: 1.16, scoreMult: 1.35 },
  nightmare: { enemyDamage: 1.7, enemySpeed: 1.34, enemyHp: 1.34, scoreMult: 1.8 },
};

export interface ScoreEntry {
  time: number;
  kills: number;
  wave: number;
  score: number;
  hero: HeroId;
  date: string;
}

export interface SaveData {
  settledRuns?: string[];
  bestTime: number;
  bestScore: number;
  essence: number;
  totalEssenceEarned: number;
  unlockedHeroes: HeroId[];
  skillTree: SkillTreeLevels;
  hallOfFame: Record<string, ScoreEntry[]>;
  bestiaryKills: Record<EnemyKind, number>;
  palette: number;
  settings: GameSettings;
  runConfig: RunConfig;
  armory: ArmoryConfig;
}

export interface GameSettings {
  bindings?: Record<string, string>;
  volume: number;
  masterVolume: number;
  sfxVolume: number;
  sensitivity: number;
  fov: number;
  screenShake: number;
  critShake: number;
  invertY: boolean;
  reduceMotion: boolean;
  autoFire: boolean;
  aimAssist: boolean;
  controlMode: ControlMode;
  showRadar: boolean;
  showEnemyHealth: boolean;
  showDamageNumbers: boolean;
  quality: GraphicsQuality;
  autoDpr: boolean;
  renderScale:number;
  arenaStyle: ArenaStyle;
  lang: Lang;
  muted: boolean;
  narratorMuted: boolean;
  voiceVolume: number;
}

export const DEFAULT_SETTINGS: GameSettings = {
  volume: 0.35,
  masterVolume: 1,
  sfxVolume: 0.78,
  sensitivity: 1.0,
  fov: 84,
  screenShake: 1.0,
  critShake: 1.0,
  invertY: false,
  reduceMotion: false,
  autoFire: false,
  aimAssist: true,
  controlMode: 'auto',
  showRadar: true,
  showEnemyHealth: true,
  showDamageNumbers: true,
  quality: 'ultra',
  autoDpr: true,
  renderScale:1.5,
  arenaStyle: 'cathedral',
  lang: 'pl',
  muted: false,
  narratorMuted: false,
  voiceVolume: 0.88,
};

export interface RadarBlip {
  x: number;
  y: number;
  type: 'enemy' | 'boss' | 'relic' | 'gem' | 'priest' | 'portal' | 'secret' | 'weaponDrop' | 'seal' | 'shard';
}

export interface WeaponDropHudInfo {
  weapon: FocusMode;
  rarity: WeaponRarity;
  affix: WeaponAffix;
}

export interface DamagePopup {
  id: number;
  x: number;
  y: number;
  val: string;
  crit: boolean;
  life: number;
  color: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  film: {kind: import('./cinematic').Film; duration:number} | null;
  lootMarks?: {weapon:FocusMode;x:number;y:number;distance:number}[];
  healthMarks: {id:number; x:number; y:number; fraction:number; shield:boolean; focus:boolean}[];
  counterFlash: number;
  elapsed: number;
  wave: number;
  kills: number;
  score: number;
  combo: number;
  comboTimer: number;
  overdrive: boolean;
  hp: number;
  maxHp: number;
  ward: number;
  veilActive: boolean;
  hasteRemaining: number;
  gravityRemaining: number;
  bloodfuryRemaining: number;
  chronoRemaining: number;
  novaCharge: number; // 0..1
  novaReady: boolean;
  killstreak: number;
  killstreakTarget: number;
  killstreakReady: boolean;
  level: number;
  gems: number;
  nextTierTarget: number;
  nextTierProgress: number;
  charges: number;
  homingEnabled: boolean;
  focusMode: FocusMode;
  evolved: boolean;
  weaponMod: WeaponModChoice;
  weaponAmmo: number;
  weaponMagSize: number;
  reloading: boolean;
  reloadProgress: number;
  mode2Ready: number; // 0..1
  dashReady: number; // 0..1
  perfectDodgeTimer: number;
  edgeWarning: boolean;
  damageFlash: number;
  hitFlash: number;
  critFlash: number;
  headshotFlash: number;
  pickupFlash: number;
  enemyCount: number;
  centipedeWarning?: boolean;
  attackWarning?: {kind:EnemyKind;response:import('./arenaEncounters').ThreatResponse;direction:ReturnType<typeof import('./stageObjectives').portalDirection>['direction'];distance:number}|null;
  activeBoss: {
    kind: EnemyKind;
    hp: number;
    maxHp: number;
    enraged: boolean;
    phaseLabel: string;
    windingUp: boolean;
    windupProgress: number;
    eyes: number;
  } | null;
  weather: {
    kind: WeatherKind;
    phase: WeatherPhase;
    remaining: number;
  };
  perks: Partial<Record<PerkKind, number>>;
  giftChoices: PerkKind[];
  giftReason: 'tier' | 'wave';
  amulets: AmuletId[];
  amuletChoices: AmuletId[];
  locationId: ArenaStyle;
  locationIntroBanner: {
    locationId: ArenaStyle;
    life: number;
  } | null;
  circleStage: number;
  circleNodes: CircleNode[];
  journey: BellJourney;
  gateRemaining: number;
  runMode?:GameMode;
  dailyTrial?:import('./stageObjectives').DailyChallenge;
  stageObjective?:ReturnType<typeof import('./stageObjectives').objectiveProgress>&Partial<ReturnType<typeof import('./stageObjectives').defenseStatus>>;
  portalGuide?:ReturnType<typeof import('./stageObjectives').portalDirection>;
  sealGuide?:ReturnType<typeof import('./stageObjectives').portalDirection>;
  bellTrace: {lantern:boolean; seconds:number; hits:number; bearing:number; range:number} | null;
  portalActive: boolean;
  nearPortal: boolean;
  secretFound: boolean;
  nearSecret: boolean;
  activeEvent: {
    id: HorrorEventId;
    remaining: number;
  } | null;
  pointerLocked: boolean;
  isTouchDevice: boolean;
  controlMode: ControlMode;
  effectiveTouch: boolean;
  rendererReady: boolean;
  rendererFailed: boolean;
  showDebug: boolean;
  debugInfo: DebugTelemetry;
  banner: {
    text: string;
    subtext?: string;
    tone: 'gold' | 'crimson' | 'cyan' | 'emerald';
  } | null;
  threatDirs: number[];
  radarBlips: RadarBlip[];
  popups: DamagePopup[];
  deathReason: 'hp' | 'fall' | 'retire';
  bestTime: number;
  isNewRecord: boolean;
  autoFire: boolean;
  arenaRadius: number;
  hero: HeroId;
  pact: PactKind;
  fps: number;
  lastEssenceEarned: number;
  sanity: number;
  mindState: MindState;
  inLight: boolean;
  litBraziersCount: number;
  obols: number;
  styleRank: StyleRank;
  styleProgress: number;
  canExecute: boolean;
  executeTargetName: string | null;
  narrator: NarratorCaption | null;
  altCharge: number;
  altReady: boolean;
  weaponForgeLevel: number;
  cursedRelics: number;
  transmutedCount: number;
  altarTokens: number;
  shopState: ShopState | null;
  markedCount: number;
  activeSynergies: SynergyId[];
  trainingMode: boolean;
  specialization: import('./heroTalents').Specialization | null;
  talentRank:number;
  talentProgress:number;
  talentNext:number;
  talentSeconds: number;
  talentCooldown: number;
  reserveAmmo: number[];
  pickedWeapons: FocusMode[];
  dropSeconds: number;
  dropKills: number;
  trainingDps: number;
  madnessRank: number;
  postMortem: PostMortemSummary | null;
  flashlightOn: boolean;
  activeWeaponDrop: WeaponDropHudInfo | null;
  nearWeaponDrop: WeaponDropHudInfo | null;
  eclipseShard?: {distance:number;direction:'behind'|'ahead'|'left'|'right';seconds:number;ready:boolean;key:string}|null;
  deathsDoor: boolean;
  deathblowResist: number;
  deathsDoorHits: number;
  deathsDoorCinematic: DeathsDoorCinematicState | null;
  supplies: SupplyPack;
  curioState: CurioCorridorState | null;
  campState: CampState | null;
  campBuffs: CampBuffSummary;
}

export interface PostMortemSummary {
  peakDps: number;
  maxCombo: number;
  totalDamageDealt: number;
  critsLanded: number;
  executesPerformed: number;
  altCasts: number;
  synergyProcs: number;
  obolsEarned: number;
  bestStyleRank: StyleRank;
  madnessRank: number;
  activeSynergies: SynergyId[];
  lastHitSource: string | null;
}

export interface EnemyInfo {
  kind: EnemyKind;
  hp: number;
  speed: number;
  radius: number;
  height: number;
  drops: number;
  score: number;
  damage: number;
  isBoss: boolean;
  flying: boolean;
}

export const ENEMY_INFO: Record<EnemyKind, EnemyInfo> = {
  squid: { kind: 'squid', hp: 10, speed: 3.1, radius: 1.15, height: 2.3, drops: 4, score: 220, damage: 20, isBoss: false, flying: true },
  cultist: { kind: 'cultist', hp: 4.5, speed: 5.4, radius: 0.78, height: 1.9, drops: 1, score: 75, damage: 15, isBoss: false, flying: false },
  rlyeh: { kind: 'rlyeh', hp: 15, speed: 3.6, radius: 1.1, height: 2.5, drops: 5, score: 310, damage: 24, isBoss: false, flying: false },
  prophet: { kind: 'prophet', hp: 12, speed: 2.9, radius: 1.0, height: 2.6, drops: 4, score: 300, damage: 18, isBoss: false, flying: true },
  hound: { kind: 'hound', hp: 6, speed: 7.4, radius: 0.9, height: 1.25, drops: 2, score: 155, damage: 20, isBoss: false, flying: false },
  ripper: { kind: 'ripper', hp: 20, speed: 4.4, radius: 1.15, height: 2.6, drops: 6, score: 410, damage: 28, isBoss: false, flying: false },
  mimic: { kind: 'mimic', hp: 16, speed: 5.2, radius: 1.05, height: 1.8, drops: 6, score: 380, damage: 26, isBoss: false, flying: false },
  wraith: { kind: 'wraith', hp: 8.5, speed: 6.2, radius: 0.85, height: 2.3, drops: 3, score: 245, damage: 19, isBoss: false, flying: true },
  centipede: { kind: 'centipede', hp: 15, speed: 4.7, radius: 0.74, height: 1.15, drops: 4, score: 310, damage: 22, isBoss: false, flying: false },
  brute: { kind: 'brute', hp: 26, speed: 2.8, radius: 1.72, height: 3.8, drops: 7, score: 460, damage: 34, isBoss: false, flying: false },
  arachnid: { kind: 'arachnid', hp: 7.5, speed: 6.8, radius: 0.95, height: 1.4, drops: 3, score: 210, damage: 17, isBoss: false, flying: false },
  paladin: { kind: 'paladin', hp: 22, speed: 3.4, radius: 1.12, height: 2.45, drops: 6, score: 430, damage: 25, isBoss: false, flying: false },
  flagellant: { kind: 'flagellant', hp: 9.5, speed: 6.4, radius: 0.9, height: 2.05, drops: 3, score: 260, damage: 22, isBoss: false, flying: false },
  gargoyle: { kind: 'gargoyle', hp: 14, speed: 5.5, radius: 1.1, height: 2.4, drops: 4, score: 340, damage: 23, isBoss: false, flying: true },
  veilboss: { kind: 'veilboss', hp: 108, speed: 4.8, radius: 2.2, height: 4.4, drops: 16, score: 1800, damage: 30, isBoss: true, flying: true },
  oracleboss: { kind: 'oracleboss', hp: 145, speed: 3.4, radius: 2.6, height: 5.2, drops: 20, score: 2600, damage: 28, isBoss: true, flying: true },
};

export const BESTIARY_ORDER: EnemyKind[] = [
  'squid',
  'cultist',
  'rlyeh',
  'prophet',
  'hound',
  'ripper',
  'mimic',
  'wraith',
  'centipede',
  'brute',
  'arachnid',
  'paladin',
  'flagellant',
  'gargoyle',
  'veilboss',
  'oracleboss',
];

export function bestiaryRank(kind: EnemyKind, kills: number): number {
  const isBoss = ENEMY_INFO[kind].isBoss;
  const t1 = isBoss ? 1 : 5;
  const t2 = isBoss ? 3 : 25;
  const t3 = isBoss ? 10 : 100;
  return kills >= t3 ? 3 : kills >= t2 ? 2 : kills >= t1 ? 1 : 0;
}

export function bestiaryNext(kind: EnemyKind, kills: number): number {
  const isBoss = ENEMY_INFO[kind].isBoss;
  const rank = bestiaryRank(kind, kills);
  if (isBoss) return rank === 0 ? 1 : rank === 1 ? 3 : 10;
  return rank === 0 ? 5 : rank === 1 ? 25 : 100;
}
