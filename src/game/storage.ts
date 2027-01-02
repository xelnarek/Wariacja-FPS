import {normalizeRenderScale} from './renderBudget';
import { readCheckpoint, writeCheckpoint } from './checkpointStore';
import { audioLevel } from './audioBudget';
import { ALL_WEAPON_MODES } from './worldRules';
import {
  BESTIARY_ORDER,
  DEFAULT_ARMORY_CONFIG,
  DEFAULT_RUN_CONFIG,
  DEFAULT_SETTINGS,
  DEFAULT_SKILL_TREE,
  HERO_META,
  HERO_ORDER,
  PROJECTILE_SIGILS,
  SKILL_NODES,
  WEAPON_CHROMAS,
  WEAPON_SKINS,
  type AmuletId,
  type ArenaStyle,
  type Difficulty,
  type EnemyKind,
  type FocusMode,
  type GameMode,
  type HeroId,
  type LoreChapterId,
  type MidRunSave,
  type MindState,
  type ProjectileSigilId,
  type SaveData,
  type ScoreEntry,
  type SkillNodeId,
  type SkillTreeLevels,
  type WeaponChromaId,
  type WeaponSkinId,
} from './types';

const STORAGE_KEY = 'ember_abyss_web_v2';


function normalizeHeroId(raw: unknown): HeroId {
  if (typeof raw === 'string' && HERO_ORDER.includes(raw as HeroId)) return raw as HeroId;
  switch (raw) {
    case 'wanderer':
      return 'hunter';
    case 'pyro':
      return 'inquisitor';
    case 'alchemist':
      return 'surgeon';
    case 'necro':
      return 'maiden';
    case 'reaper':
      return 'penitent';
    default:
      return 'hunter';
  }
}

export function normalizeArenaStyle(raw: unknown): ArenaStyle {
  if (
    raw === 'hub' ||
    raw === 'cathedral' ||
    raw === 'corridors' ||
    raw === 'port' ||
    raw === 'crypt' ||
    raw === 'city'
  ) {
    return raw;
  }
  switch (raw) {
    case 'abyss':
      return 'city';
    case 'sunken':
      return 'port';
    case 'library':
      return 'corridors';
    default:
      return 'cathedral';
  }
}

function emptyBestiary(): Record<EnemyKind, number> {
  const out = {} as Record<EnemyKind, number>;
  for (const k of BESTIARY_ORDER) out[k] = 0;
  return out;
}

export function defaultSaveData(): SaveData {
  return {
    bestTime: 0,
    bestScore: 0,
    essence: 40,
    totalEssenceEarned: 40,
    unlockedHeroes: ['hunter'],
    skillTree: { ...DEFAULT_SKILL_TREE },
    hallOfFame: {},
    bestiaryKills: emptyBestiary(),
    palette: 0,
    settings: { ...DEFAULT_SETTINGS },
    runConfig: { ...DEFAULT_RUN_CONFIG },
    armory: {
      ...DEFAULT_ARMORY_CONFIG,
      mods: { ...DEFAULT_ARMORY_CONFIG.mods },
    },
  };
}

export function isHeroUnlocked(hero: HeroId, save: SaveData): boolean {
  if (HERO_META[hero].essenceCost <= 0) return true;
  return save.unlockedHeroes.includes(hero);
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('ember_abyss_web_v1');
    if (!raw) return defaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSaveData();
    let maxScore = typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? parsed.bestScore : 0;
    const hall = parsed.hallOfFame && typeof parsed.hallOfFame === 'object' ? parsed.hallOfFame : {};
    for (const list of Object.values(hall)) {
      if (Array.isArray(list)) {
        for (const e of list) {
          if (e && typeof e.score === 'number' && e.score > maxScore) maxScore = e.score;
          if (e && e.hero) e.hero = normalizeHeroId(e.hero);
        }
      }
    }

    const loadedBestiary = emptyBestiary();
    if (parsed.bestiaryKills && typeof parsed.bestiaryKills === 'object') {
      const src = parsed.bestiaryKills as Record<string, number>;
      for (const k of BESTIARY_ORDER) {
        loadedBestiary[k] = typeof src[k] === 'number' ? Math.max(0, Math.floor(src[k])) : 0;
      }
      // Migrate legacy kills cleanly into closest Lovecraftian counterparts
      loadedBestiary.cultist += (src.skull1 ?? 0) + (src.skull2 ?? 0);
      loadedBestiary.rlyeh += (src.knight ?? 0) + (src.maw ?? 0);
      loadedBestiary.prophet += src.bellpriest ?? 0;
      loadedBestiary.hound += (src.spider ?? 0) + (src.echostalker ?? 0);
      loadedBestiary.ripper += (src.shatterling ?? 0) + (src.gargoyle ?? 0);
      loadedBestiary.mimic += src.plaguecenser ?? 0;
    }

    const loadedTree: SkillTreeLevels = { ...DEFAULT_SKILL_TREE };
    if (parsed.skillTree && typeof parsed.skillTree === 'object') {
      for (const id of Object.keys(DEFAULT_SKILL_TREE) as SkillNodeId[]) {
        const val = parsed.skillTree[id];
        if (typeof val === 'number' && Number.isFinite(val)) {
          loadedTree[id] = Math.max(0, Math.min(SKILL_NODES[id].maxRank, Math.floor(val)));
        }
      }
    }
    let retroKills = 0;
    for (const k of BESTIARY_ORDER) retroKills += loadedBestiary[k] ?? 0;
    const minEssence = 40 + retroKills * 2 + Math.floor(maxScore / 100);
    const savedEssence =
      typeof parsed.essence === 'number' && Number.isFinite(parsed.essence) ? Math.max(0, Math.floor(parsed.essence)) : minEssence;
    const savedTotal =
      typeof parsed.totalEssenceEarned === 'number' && Number.isFinite(parsed.totalEssenceEarned)
        ? Math.max(savedEssence, Math.floor(parsed.totalEssenceEarned))
        : minEssence;

    const unlockedHeroes: HeroId[] = ['hunter'];
    if (Array.isArray(parsed.unlockedHeroes)) {
      for (const h of parsed.unlockedHeroes) {
        const nh = normalizeHeroId(h);
        if (!unlockedHeroes.includes(nh)) unlockedHeroes.push(nh);
      }
    }

    return {
      bestTime: typeof parsed.bestTime === 'number' && Number.isFinite(parsed.bestTime) ? parsed.bestTime : 0,
      bestScore: maxScore,
      settledRuns: Array.isArray(parsed.settledRuns) ? parsed.settledRuns.filter(id => typeof id === 'string').slice(-128) : [],
      essence: savedEssence,
      totalEssenceEarned: savedTotal,
      unlockedHeroes,
      skillTree: loadedTree,
      hallOfFame: hall,
      bestiaryKills: loadedBestiary,
      palette: typeof parsed.palette === 'number' ? Math.max(0, Math.min(3, Math.floor(parsed.palette))) : 0,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        masterVolume: audioLevel(parsed.settings?.masterVolume, base.settings.masterVolume),
        volume: audioLevel(parsed.settings?.volume, base.settings.volume),
        sfxVolume: audioLevel(parsed.settings?.sfxVolume, base.settings.sfxVolume),
        arenaStyle: normalizeArenaStyle(parsed.settings?.arenaStyle),
        quality: (["low","medium","high","ultra"] as const).find(q => q === parsed.settings?.quality) ?? base.settings.quality,
        renderScale:normalizeRenderScale(parsed.settings?.renderScale ?? base.settings.renderScale),
        autoDpr:
          typeof parsed.settings?.autoDpr === 'boolean'
            ? parsed.settings.autoDpr
            : base.settings.autoDpr,
        controlMode:
          parsed.settings?.controlMode === 'pc' ||
          parsed.settings?.controlMode === 'touch' ||
          parsed.settings?.controlMode === 'auto'
            ? parsed.settings.controlMode
            : base.settings.controlMode,
        aimAssist:
          typeof parsed.settings?.aimAssist === 'boolean'
            ? parsed.settings.aimAssist
            : base.settings.aimAssist,
        screenShake:
          typeof parsed.settings?.screenShake === 'number' && Number.isFinite(parsed.settings.screenShake)
            ? Math.max(0, Math.min(2, parsed.settings.screenShake))
            : base.settings.screenShake,
        critShake:
          typeof parsed.settings?.critShake === 'number' && Number.isFinite(parsed.settings.critShake)
            ? Math.max(0, Math.min(2, parsed.settings.critShake))
            : base.settings.critShake,
      },
      runConfig: {
        ...base.runConfig,
        ...(parsed.runConfig ?? {}),
        hero: normalizeHeroId(parsed.runConfig?.hero),
        madnessRank:
          typeof parsed.runConfig?.madnessRank === 'number' && Number.isFinite(parsed.runConfig.madnessRank)
            ? Math.max(0, Math.min(10, Math.floor(parsed.runConfig.madnessRank)))
            : 0,
      },
      armory: {
        ...base.armory,
        ...(parsed.armory ?? {}),
        mods: { ...base.armory.mods, ...(parsed.armory?.mods ?? {}) },
      },
    };
  } catch {
    return defaultSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMidRunSave(): MidRunSave | null {
  try {
    const raw = readCheckpoint();
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<MidRunSave>;
    if (!p || (p.schemaVersion !== 2 && p.schemaVersion !== 3) || !p.runConfig) return null;
    if (typeof p.hp !== 'number' || p.hp <= 0 || !Number.isFinite(p.hp)) return null;
    if (typeof p.wave !== 'number' || p.wave < 1) return null;
    const runId = typeof p.runId === 'string' ? p.runId : `legacy-${p.seed}-${p.savedAtUtc}`;
    if (loadSaveData().settledRuns?.includes(runId)) return null;
    const c = p.checkpoint;
    const valid = p.schemaVersion === 3 && c && Number.isInteger(c.rng) &&
      c.state && c.state.ammoMap && Array.isArray(c.playerPos) && c.playerPos.every(Number.isFinite) &&
      [c.enemies, c.projectiles, c.gems, c.relics, c.drops, c.shards, c.holes, c.weapons].every(Array.isArray) &&
      c.enemies.length <= 256 && c.projectiles.length <= 2048 &&
      c.enemies.every(e => BESTIARY_ORDER.includes(e.kind) && Array.isArray(e.pos)) &&
      c.projectiles.every(p => Array.isArray(p.vel) && Array.isArray(p.pos) && Array.isArray(p.hitIds));
    const mind: MindState =
      p.mindState === 'virtue' || p.mindState === 'affliction' ? p.mindState : 'neutral';
    return {
      schemaVersion: valid ? 3 : 2,
      checkpoint: valid ? c : undefined,
      runId,
      savedAtUtc: typeof p.savedAtUtc === 'string' ? p.savedAtUtc : new Date().toISOString(),
      runConfig: {
        ...DEFAULT_RUN_CONFIG,
        ...p.runConfig,
        hero: normalizeHeroId(p.runConfig.hero),
      },
      arenaStyle: normalizeArenaStyle(p.arenaStyle),
      elapsed: Math.max(0, Number(p.elapsed) || 0),
      wave: Math.max(1, Math.floor(Number(p.wave) || 1)),
      kills: Math.max(0, Math.floor(Number(p.kills) || 0)),
      score: Math.max(0, Number(p.score) || 0),
      hp: Math.max(1, Math.min(Number(p.maxHp) || 100, Number(p.hp) || 100)),
      maxHp: Math.max(50, Math.floor(Number(p.maxHp) || 100)),
      ward: Math.max(0, Math.min(4, Math.floor(Number(p.ward) || 0))),
      sanity: Math.max(0, Math.min(100, Number.isFinite(p.sanity) ? Number(p.sanity) : 100)),
      mindState: mind,
      obols: Math.max(0, Math.floor(Number(p.obols) || 0)),
      level: Math.max(1, Math.min(4, Math.floor(Number(p.level) || 1))),
      gems: Math.max(0, Math.floor(Number(p.gems) || 0)),
      charges: Math.max(0, Math.floor(Number(p.charges) || 0)),
      focusMode:
        typeof p.focusMode === 'string' && ALL_WEAPON_MODES.includes(p.focusMode as FocusMode)
          ? (p.focusMode as FocusMode)
          : 'daggers',
      perks: p.perks && typeof p.perks === 'object' ? { ...p.perks } : {},
      amulets: Array.isArray(p.amulets) ? (p.amulets as AmuletId[]).slice(0, 10) : [],
      circleStage: Math.max(0, Math.min(5, Math.floor(Number(p.circleStage) || 0))),
      novaCharge: Math.max(0, Math.min(100, Number(p.novaCharge) || 0)),
      litBraziers: [],
      bossesSpawned: Math.max(0, Math.floor(Number(p.bossesSpawned) || 0)),
      seed: Number(p.seed) >>> 0,
      altCharge: Math.max(0, Math.min(100, Number(p.altCharge) || 0)),
      weaponForgeLevel: Math.max(0, Math.min(3, Math.floor(Number(p.weaponForgeLevel) || 0))),
      cursedRelics: Math.max(0, Math.floor(Number(p.cursedRelics) || 0)),
      transmutedCount: Math.max(0, Math.floor(Number(p.transmutedCount) || 0)),
      bonusDmgMult: Math.max(1, Math.min(5, Number(p.bonusDmgMult) || 1)),
      bonusCritBonus: Math.max(1, Math.min(4, Number(p.bonusCritBonus) || 1)),
      altarTokens: Math.max(0, Math.min(5, Math.floor(Number(p.altarTokens) || 0))),
    };
  } catch {
    return null;
  }
}

export function saveMidRunSave(data: MidRunSave): void {
  writeCheckpoint(JSON.stringify(data));
}

export function clearMidRunSave(): void {
  writeCheckpoint(null);
}

export function totalBestiaryKills(save: SaveData): number {
  let sum = 0;
  for (const k of BESTIARY_ORDER) sum += save.bestiaryKills[k] ?? 0;
  return sum;
}

export function totalBossKills(save: SaveData): number {
  return (save.bestiaryKills.veilboss ?? 0) + (save.bestiaryKills.oracleboss ?? 0);
}

export function isSkinUnlocked(skinId: WeaponSkinId, save: SaveData): boolean {
  const req = WEAPON_SKINS[skinId].unlockRequirement;
  if (req.type === 'default') return true;
  if (req.type === 'enemyKills') {
    const k = req.enemy ? save.bestiaryKills[req.enemy] ?? 0 : 0;
    const hitKills = k >= (req.count ?? 999);
    const hitTime = req.seconds !== undefined && save.bestTime >= req.seconds;
    const hitScore = req.score !== undefined && save.bestScore >= req.score;
    return hitKills || hitTime || hitScore;
  }
  if (req.type === 'totalKills') {
    return totalBestiaryKills(save) >= (req.count ?? 999) || (req.score !== undefined && save.bestScore >= req.score);
  }
  if (req.type === 'bossKills') {
    return totalBossKills(save) >= (req.count ?? 1);
  }
  if (req.type === 'highScore') {
    return save.bestScore >= (req.score ?? 25000) && totalBestiaryKills(save) >= (req.count ?? 120);
  }
  return false;
}

export function isChromaUnlocked(chromaId: WeaponChromaId, save: SaveData): boolean {
  const meta = WEAPON_CHROMAS[chromaId];
  if (meta.unlockKills === 0 && meta.unlockScore === 0) return true;
  const killsOk = meta.unlockKills > 0 && totalBestiaryKills(save) >= meta.unlockKills;
  const scoreOk = meta.unlockScore > 0 && save.bestScore >= meta.unlockScore;
  return killsOk || scoreOk;
}

export function isSigilUnlocked(sigilId: ProjectileSigilId, save: SaveData): boolean {
  const meta = PROJECTILE_SIGILS[sigilId];
  if (meta.unlockBoss) return totalBossKills(save) >= 1;
  if (meta.unlockKills === 0 && meta.unlockScore === 0) return true;
  const killsOk = meta.unlockKills > 0 && totalBestiaryKills(save) >= meta.unlockKills;
  const scoreOk = meta.unlockScore > 0 && save.bestScore >= meta.unlockScore;
  return killsOk || scoreOk;
}

export function todayUtcKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function variantKey(mode: GameMode, diff: Difficulty): string {
  if (mode === 'daily') return `daily:${todayUtcKey()}:${diff}`;
  return `${mode}:${diff}`;
}

export function skillNodeCost(nodeId: SkillNodeId, currentRank: number): number {
  const meta = SKILL_NODES[nodeId];
  return meta.baseCost + currentRank * meta.costStep;
}

export function totalSkillRanks(tree: SkillTreeLevels): number {
  let total = 0;
  for (const id of Object.keys(SKILL_NODES) as SkillNodeId[]) {
    total += tree[id] ?? 0;
  }
  return total;
}

export function totalSkillSpent(tree: SkillTreeLevels): number {
  let spent = 0;
  for (const id of Object.keys(SKILL_NODES) as SkillNodeId[]) {
    const rank = tree[id] ?? 0;
    for (let r = 0; r < rank; r++) spent += skillNodeCost(id, r);
  }
  return spent;
}

export function isLoreUnlocked(id: LoreChapterId, save: SaveData): boolean {
  const kills = totalBestiaryKills(save);
  const bosses = totalBossKills(save);
  switch (id) {
    case 'fall':
    case 'firstSeal':
      return true;
    case 'pacts':
      return kills >= 20 || save.bestTime >= 30;
    case 'veilGuardian':
      return (save.bestiaryKills.veilboss ?? 0) >= 1 || save.bestScore >= 6000;
    case 'oracleDeep':
      return (save.bestiaryKills.oracleboss ?? 0) >= 1 || bosses >= 1;
    case 'sunkenCity':
      return kills >= 60 || save.bestTime >= 90;
    case 'whisperLibrary':
      return kills >= 100 || save.bestScore >= 12000;
    case 'bloodRain':
      return kills >= 160 || bosses >= 2 || save.bestScore >= 20000;
  }
}

export function calculateRunEssence(entry: {
  time: number;
  kills: number;
  wave: number;
  score: number;
  madnessRank?: number;
}): number {
  const madnessMult = 1 + Math.max(0, Math.min(10, entry.madnessRank ?? 0)) * 0.12;
  return Math.max(
    14,
    Math.round(
      (entry.kills * 2.2 + entry.wave * 10 + Math.floor(entry.score / 220) + Math.floor(entry.time / 8)) *
        madnessMult
    )
  );
}

export function recordRun(
  data: SaveData,
  mode: GameMode,
  diff: Difficulty,
  entry: { runId?: string; time: number; kills: number; wave: number; score: number; hero: HeroId; madnessRank?: number }
): { updated: SaveData; isNewRecord: boolean; essenceEarned: number } {
  const settled = data.settledRuns ?? [];
  if (entry.runId && (settled.includes(entry.runId) || loadSaveData().settledRuns?.includes(entry.runId))) {
    return { updated: settled.includes(entry.runId) ? data : loadSaveData(), isNewRecord: false, essenceEarned: 0 };
  }
  const key = variantKey(mode, diff);
  const existing = [...(data.hallOfFame[key] ?? [])];
  const fullEntry: ScoreEntry = {
    time: entry.time,
    kills: entry.kills,
    wave: entry.wave,
    score: entry.score,
    hero: entry.hero,
    date: todayUtcKey(),
  };
  const prevBest = data.bestTime;
  const isNewRecord = entry.time > prevBest + 0.05;
  const essenceEarned = calculateRunEssence(entry);
  existing.push(fullEntry);
  existing.sort((a, b) => b.time - a.time || b.score - a.score);
  const updated: SaveData = {
    ...data,
    settledRuns: entry.runId ? [...settled, entry.runId].slice(-128) : settled,
    bestTime: Math.max(prevBest, entry.time),
    bestScore: Math.max(data.bestScore ?? 0, entry.score),
    essence: (data.essence ?? 0) + essenceEarned,
    totalEssenceEarned: (data.totalEssenceEarned ?? 0) + essenceEarned,
    hallOfFame: {
      ...data.hallOfFame,
      [key]: existing.slice(0, 5),
    },
  };
  persistSaveData(updated);
  return { updated, isNewRecord, essenceEarned };
}

export function dailySeed(): number {
  const key = todayUtcKey();
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  reseed(seed: number): void {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  snapshot(): number { return this.state; }

  next(): number {
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return (this.state & 0x0fffffff) / 0x10000000;
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  int(min: number, maxExclusive: number): number {
    return min + Math.floor(this.next() * (maxExclusive - min));
  }
}
