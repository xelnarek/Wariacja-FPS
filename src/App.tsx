import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Compass,
  Flame,
  HelpCircle,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { EmberEngine } from './game/EmberEngine';
import {
  DEFAULT_SKILL_TREE,
  HERO_META,
  HERO_ORDER,
  LORE_ORDER,
  PROJECTILE_SIGIL_ORDER,
  SKILL_NODES,
  WEAPON_CHROMA_ORDER,
  WEAPON_SKIN_ORDER,
  type AmuletId,
  type ArenaSize,
  type ArenaStyle,
  type ArmoryConfig,
  type Difficulty,
  type EnemyKind,
  type FocusMode,
  type GameMode,
  type GameSettings,
  type HeroId,
  type HudSnapshot,
  type MidRunSave,
  type PactKind,
  type PerkKind,
  type RunConfig,
  type SaveData,
  type SkillNodeId,
  type WeaponModChoice,
  type WeatherPreference,
} from './game/types';
import { COPY } from './game/i18n';
import { AMULET_DEFS, SYNERGY_DEFS, SYNERGY_MAP } from './game/synergies';
import {
  defaultSaveData,
  isChromaUnlocked,
  isHeroUnlocked,
  isLoreUnlocked,
  isSigilUnlocked,
  isSkinUnlocked,
  loadMidRunSave,
  loadSaveData,
  persistSaveData,
  recordRun,
  skillNodeCost,
  totalSkillRanks,
  totalSkillSpent,
} from './game/storage';
import { formatTime, HudOverlay } from './components/HudOverlay';
import { PerkGlyph, PERK_ACCENT } from './components/PerkGlyph';
import { GameModal, type ModalTab } from './components/Modals';
import { ArmoryModal } from './components/ArmoryModal';
import { SkillTreeModal } from './components/SkillTreeModal';
import { LoreModal } from './components/LoreModal';
import { BlackAltarModal } from './components/BlackAltarModal';
import { MobileControls } from './components/MobileControls';
import { PWAInstallButton } from './components/PWAInstallButton';
import { CharacterCards } from './components/CharacterCards';
import { CircleMapModal } from './components/CircleMapModal';
import { DeathsDoorCinematic } from './components/DeathsDoorCinematic';
import { CurioCorridorModal } from './components/CurioCorridorModal';
import { CampfireModal } from './components/CampfireModal';

type MenuTab = 'play' | 'hero' | 'world';

const ALL_MODES: GameMode[] = ['survival', 'bossrush', 'daily', 'siege'];
const ALL_DIFFS: Difficulty[] = ['normal', 'dread', 'nightmare'];
const ALL_ARENAS: ArenaStyle[] = ['hub', 'cathedral', 'corridors', 'port', 'crypt', 'city'];
const ALL_PACTS: PactKind[] = ['none', 'blood', 'whisper', 'shadow'];
const ALL_WEATHERS: WeatherPreference[] = ['dynamic', 'clear', 'ashen', 'blood'];
const START_WAVES: Array<1 | 3 | 5> = [1, 3, 5];
const ROMAN_MADNESS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function findNewUnlocks(prev: SaveData, next: SaveData): string[] {
  const dict = COPY[next.settings.lang];
  const unlocked: string[] = [];
  for (const id of WEAPON_SKIN_ORDER) {
    if (!isSkinUnlocked(id, prev) && isSkinUnlocked(id, next)) {
      unlocked.push(dict.skins[id].name);
    }
  }
  for (const id of WEAPON_CHROMA_ORDER) {
    if (!isChromaUnlocked(id, prev) && isChromaUnlocked(id, next)) {
      unlocked.push(dict.chromas[id].name);
    }
  }
  for (const id of PROJECTILE_SIGIL_ORDER) {
    if (!isSigilUnlocked(id, prev) && isSigilUnlocked(id, next)) {
      unlocked.push(dict.sigils[id].name);
    }
  }
  return unlocked;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EmberEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef(save);
  saveRef.current = save;

  const [menuTab, setMenuTab] = useState<MenuTab>('play');
  const [modal, setModal] = useState<ModalTab>('none');
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [altarOpen, setAltarOpen] = useState(false);
  const [loreOpen, setLoreOpen] = useState(false);
  const [recentUnlocks, setRecentUnlocks] = useState<string[]>([]);
  const [midRunSave, setMidRunSave] = useState<MidRunSave | null>(() => loadMidRunSave());
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (armoryOpen) {
        setArmoryOpen(false);
        e.stopPropagation();
      } else if (altarOpen) {
        setAltarOpen(false);
        e.stopPropagation();
      } else if (loreOpen) {
        setLoreOpen(false);
        e.stopPropagation();
      } else if (modal !== 'none') {
        setModal('none');
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [armoryOpen, altarOpen, loreOpen, modal]);

  const runConfig = save.runConfig;
  const runConfigRef = useRef(runConfig);
  runConfigRef.current = runConfig;

  const handleKill = useCallback((kind: EnemyKind) => {
    setSave((prev) => {
      const updated: SaveData = {
        ...prev,
        bestiaryKills: {
          ...prev.bestiaryKills,
          [kind]: (prev.bestiaryKills[kind] ?? 0) + 1,
        },
      };
      persistSaveData(updated);
      const newly = findNewUnlocks(prev, updated);
      if (newly.length > 0) {
        engineRef.current?.showUnlockToast(newly[0]);
        setRecentUnlocks((curr) => [...new Set([...curr, ...newly])]);
      }
      return updated;
    });
  }, []);

  const handleRunComplete = useCallback(
    (summary: {
      time: number;
      kills: number;
      wave: number;
      score: number;
      hero: HeroId;
      reason: 'hp' | 'fall' | 'retire';
      madnessRank: number;
    }) => {
      const cfg = runConfigRef.current;
      const prev = saveRef.current;
      const { updated, isNewRecord, essenceEarned } = recordRun(prev, cfg.mode, cfg.difficulty, {
        time: summary.time,
        kills: summary.kills,
        wave: summary.wave,
        score: summary.score,
        hero: summary.hero,
        madnessRank: summary.madnessRank,
      });
      const newly = findNewUnlocks(prev, updated);
      if (newly.length > 0) {
        setRecentUnlocks((curr) => [...new Set([...curr, ...newly])]);
      }
      setSave(updated);
      setMidRunSave(null);
      return { isNewRecord, essenceEarned };
    },
    []
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const engine = new EmberEngine(
      container,
      saveRef.current.settings,
      saveRef.current.runConfig,
      saveRef.current.armory,
      saveRef.current.skillTree,
      saveRef.current.palette,
      saveRef.current.bestTime,
      {
        onHudUpdate: setHud,
        onKill: handleKill,
        onRunComplete: handleRunComplete,
      }
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleKill, handleRunComplete]);

  const playClick = useCallback(() => {
    engineRef.current?.playUiClick();
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSave((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      const updated = { ...prev, settings: nextSettings };
      persistSaveData(updated);
      engineRef.current?.updateSettings(nextSettings, updated.palette);
      if (patch.arenaStyle) {
        engineRef.current?.previewArena(patch.arenaStyle, updated.runConfig.arenaSize);
      }
      return updated;
    });
  }, []);

  const updateRunConfig = useCallback((patch: Partial<RunConfig>) => {
    setSave((prev) => {
      if (patch.hero && !isHeroUnlocked(patch.hero, prev)) return prev;
      const nextCfg = { ...prev.runConfig, ...patch };
      const updated = { ...prev, runConfig: nextCfg };
      persistSaveData(updated);
      if (patch.arenaSize) {
        engineRef.current?.previewArena(updated.settings.arenaStyle, patch.arenaSize);
      }
      if (patch.hero) {
        engineRef.current?.previewHero(patch.hero);
      }
      return updated;
    });
  }, []);

  const unlockHero = useCallback((heroId: HeroId) => {
    setSave((prev) => {
      if (isHeroUnlocked(heroId, prev)) return prev;
      const cost = HERO_META[heroId].essenceCost;
      if (prev.essence < cost) return prev;
      const unlockedHeroes = prev.unlockedHeroes.includes(heroId)
        ? prev.unlockedHeroes
        : [...prev.unlockedHeroes, heroId];
      const updated: SaveData = {
        ...prev,
        essence: prev.essence - cost,
        unlockedHeroes,
        runConfig: { ...prev.runConfig, hero: heroId },
      };
      persistSaveData(updated);
      engineRef.current?.previewHero(heroId);
      return updated;
    });
  }, []);

  const updateArmory = useCallback((patch: Partial<ArmoryConfig>) => {
    setSave((prev) => {
      const nextArmory = { ...prev.armory, ...patch };
      const updated = { ...prev, armory: nextArmory };
      persistSaveData(updated);
      engineRef.current?.updateArmory(nextArmory);
      return updated;
    });
  }, []);

  const updateWeaponMod = useCallback((mode: FocusMode, choice: WeaponModChoice) => {
    setSave((prev) => {
      const nextArmory: ArmoryConfig = {
        ...prev.armory,
        mods: { ...prev.armory.mods, [mode]: choice },
      };
      const updated = { ...prev, armory: nextArmory };
      persistSaveData(updated);
      engineRef.current?.updateArmory(nextArmory);
      return updated;
    });
  }, []);

  const selectPalette = useCallback((id: number) => {
    setSave((prev) => {
      const updated = { ...prev, palette: id };
      persistSaveData(updated);
      engineRef.current?.updateSettings(updated.settings, id);
      return updated;
    });
  }, []);

  const upgradeSkillNode = useCallback((nodeId: SkillNodeId) => {
    setSave((prev) => {
      const meta = SKILL_NODES[nodeId];
      const current = prev.skillTree[nodeId] ?? 0;
      if (current >= meta.maxRank) return prev;
      if (meta.requires && (prev.skillTree[meta.requires] ?? 0) < 1) return prev;
      const cost = skillNodeCost(nodeId, current);
      if (prev.essence < cost) return prev;
      const nextTree = { ...prev.skillTree, [nodeId]: current + 1 };
      const updated: SaveData = {
        ...prev,
        essence: prev.essence - cost,
        skillTree: nextTree,
      };
      persistSaveData(updated);
      engineRef.current?.updateSkillTree(nextTree);
      return updated;
    });
  }, []);

  const resetSkillTree = useCallback(() => {
    setSave((prev) => {
      const refund = totalSkillSpent(prev.skillTree);
      if (refund <= 0) return prev;
      const nextTree = { ...DEFAULT_SKILL_TREE };
      const updated: SaveData = {
        ...prev,
        essence: prev.essence + refund,
        skillTree: nextTree,
      };
      persistSaveData(updated);
      engineRef.current?.updateSkillTree(nextTree);
      return updated;
    });
  }, []);

  const resetData = useCallback(() => {
    const fresh = defaultSaveData();
    fresh.settings.lang = saveRef.current.settings.lang;
    persistSaveData(fresh);
    setSave(fresh);
    setRecentUnlocks([]);
    engineRef.current?.updateSettings(fresh.settings, fresh.palette);
    engineRef.current?.updateArmory(fresh.armory);
    engineRef.current?.updateSkillTree(fresh.skillTree);
    engineRef.current?.previewArena(fresh.settings.arenaStyle, fresh.runConfig.arenaSize);
    engineRef.current?.previewHero(fresh.runConfig.hero);
    engineRef.current?.setBestTime(0);
  }, []);

  const startTrial = useCallback(() => {
    setRecentUnlocks([]);
    setMidRunSave(null);
    engineRef.current?.playUiClick();
    engineRef.current?.startRun(runConfigRef.current);
  }, []);

  const startTraining = useCallback(() => {
    setRecentUnlocks([]);
    engineRef.current?.playUiClick();
    engineRef.current?.startTraining(runConfigRef.current);
  }, []);

  const resumeSavedTrial = useCallback(() => {
    const saved = loadMidRunSave();
    if (!saved) {
      setMidRunSave(null);
      return;
    }
    setRecentUnlocks([]);
    engineRef.current?.playUiClick();
    engineRef.current?.resumeMidRun(saved);
  }, []);

  const t = COPY[save.settings.lang];
  const phase = hud?.phase ?? 'title';
  const heroInfo = t.heroes[runConfig.hero];
  const activeHeroMeta = HERO_META[runConfig.hero];
  const skillRankCount = totalSkillRanks(save.skillTree);
  const unlockedLoreCount = LORE_ORDER.filter((id) => isLoreUnlocked(id, save)).length;

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('autostart') === 'true') {
      const checkInterval = setInterval(() => {
        if (engineRef.current) {
          clearInterval(checkInterval);
          startTrial();
        }
      }, 50);
      return () => clearInterval(checkInterval);
    }
  }, [startTrial]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' && e.key === 'Enter') {
        if (modal === 'none' && !armoryOpen && !altarOpen && !loreOpen) {
          e.preventDefault();
          startTrial();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, modal, armoryOpen, altarOpen, loreOpen, startTrial]);

  return (
    <div className="relative h-[100dvh] min-h-[100svh] w-full overflow-hidden bg-[#08070a]">
      {/* Dedicated WebGL/WebGPU container isolated from React HUD re-renders */}
      <div ref={mountRef} className="absolute inset-0" style={{ touchAction: 'none' }} />

      {/* Minimal Asset & Renderer Loading Screen */}
      {(!hud || !hud.rendererReady) && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#08070a] px-6 text-center">
          <div className="font-display text-2xl font-bold tracking-[0.22em] text-[#f5ebd8] sm:text-3xl">
            EMBER ABYSS
          </div>
          <div className="h-1 w-48 overflow-hidden bg-[#1e1824]">
            <div className="h-full w-2/3 animate-pulse bg-gradient-to-r from-[#9e141c] via-[#e07c2e] to-[#ffbe66]" />
          </div>
          <div className="text-xs tracking-[0.18em] text-[#b9ab99]">
            {save.settings.lang === 'pl'
              ? 'Ładowanie katedry i tekstur PBR…'
              : 'Loading cathedral & PBR textures…'}
          </div>
        </div>
      )}

      {/* Portrait Phone Rotate Hint (never blocks desktop/landscape) */}
      <div className="pointer-events-none fixed inset-x-0 top-2 z-50 hidden justify-center px-3 max-sm:portrait:flex">
        <div className="border border-[#e07c2e]/65 bg-[#1a110b]/94 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#ffdfaa]">
          {save.settings.lang === 'pl'
            ? 'Obróć telefon do poziomu dla najlepszego pola widzenia'
            : 'Rotate phone to landscape for best field of view'}
        </div>
      </div>

      {/* Active gameplay HUD */}
      {hud && phase === 'playing' && (
        <>
          <HudOverlay
            hud={hud}
            lang={save.settings.lang}
            muted={save.settings.muted}
            showRadar={save.settings.showRadar}
            showDamageNumbers={save.settings.showDamageNumbers}
            onPause={() => engineRef.current?.pauseGame()}
            onToggleMute={() => updateSettings({ muted: !save.settings.muted })}
            onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
            onCycleWeapon={() => engineRef.current?.cycleWeapon()}
            onTriggerNova={() => engineRef.current?.triggerKillstreakSpecial()}
            onTriggerMode2={() => engineRef.current?.triggerWeaponMode2()}
            onReload={() => engineRef.current?.reloadWeapon()}
            onOpenAltar={() => engineRef.current?.openBlackAltar(true)}
            onTriggerExecute={() => engineRef.current?.triggerExecute()}
            onEnterPortal={() => engineRef.current?.enterPortal()}
            onToggleLantern={() => engineRef.current?.toggleFlashlight()}
            onPickupWeaponDrop={() => engineRef.current?.pickupWeaponDrop()}
          />
          <MobileControls
            engineRef={engineRef}
            visible={true}
            hud={hud}
            lang={save.settings.lang}
          />
        </>
      )}

      {/* Title Screen — Gothic Darkest Dungeon altar deck leaving the live 3D arena unobstructed */}
      {phase === 'title' && (
        <div
          className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 safe-top safe-bottom safe-x sm:p-6"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 32%, rgba(8,4,8,0.62) 100%)',
          }}
        >
          {/* Top bar */}
          <div className="flex items-start justify-between gap-3">
            <div className="relative pl-4 sm:pl-5">
              {/* Tarnished brass & dried-blood crest spine */}
              <div
                className="pointer-events-none absolute bottom-1 left-0 top-0.5 w-[2px]"
                style={{
                  background: `linear-gradient(180deg, #b52424 0%, #d49d4f 52%, transparent 100%)`,
                }}
              />
              <div className="text-[10px] font-semibold tracking-[0.34em] text-[#d6a35c] sm:text-[11px]">
                {t.subtitle}
              </div>
              <h1
                className="font-display mt-0.5 text-4xl font-extrabold tracking-[0.16em] text-[#f5e7ce] sm:text-6xl"
                style={{
                  textShadow:
                    '0 6px 32px rgba(0,0,0,0.96), 0 0 38px rgba(178,42,32,0.34)',
                }}
              >
                EMBER ABYSS
              </h1>
              {/* Sculpted hairline brass rule under title */}
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-[1px] w-32 bg-gradient-to-r from-[#d8a256] via-[#8c2320] to-transparent sm:w-52" />
                <span className="inline-block h-1.5 w-1.5 rotate-45 border border-[#e3a858] bg-[#2a0f12]" />
                <div className="h-[1px] w-14 bg-gradient-to-r from-[#d8a256]/65 to-transparent" />
              </div>
              {/* Clean unboxed metadata strip (no pill boxes!) */}
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium tracking-[0.1em] text-[#d8c7b0] [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                <span className="text-[#f2dfc0]">{heroInfo.name}</span>
                <span className="text-[#8a7560]" aria-hidden="true">·</span>
                <span className="text-[#d99d50]">{t.modes[runConfig.mode].label}</span>
                <span className="text-[#8a7560]" aria-hidden="true">·</span>
                <span>{t.skins[save.armory.skin].name}</span>
                <span className="text-[#8a7560]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#f3ca75] tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-[#d96926]" />
                  {save.essence.toLocaleString()} {t.essence}
                </span>
                <span className="text-[#8a7560]" aria-hidden="true">·</span>
                <span className="tabular-nums text-[#ccb8a0]">
                  {skillRankCount}/27 · {unlockedLoreCount}/{LORE_ORDER.length}
                </span>
                {save.bestTime > 0 && (
                  <>
                    <span className="text-[#8a7560]" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#e8c68e] tabular-nums">
                      <Trophy className="h-3.5 w-3.5 text-[#e3a858]" />
                      {formatTime(save.bestTime)} / {save.bestScore.toLocaleString()}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  const nextMode =
                    save.settings.controlMode === 'auto'
                      ? 'pc'
                      : save.settings.controlMode === 'pc'
                        ? 'touch'
                        : 'auto';
                  updateSettings({ controlMode: nextMode });
                  engineRef.current?.setControlMode(nextMode);
                }}
                className="pointer-events-auto cursor-pointer border border-[#b58746]/50 bg-[#0d080c]/90 px-2.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#e6d5bc] transition-colors hover:border-[#e6b364] hover:text-white"
              >
                {save.settings.controlMode === 'pc'
                  ? 'PC'
                  : save.settings.controlMode === 'touch'
                    ? save.settings.lang === 'pl'
                      ? 'TELEFON'
                      : 'TOUCH'
                    : 'AUTO'}
              </button>
              <PWAInstallButton lang={save.settings.lang} />
              <button
                type="button"
                onClick={() => {
                  playClick();
                  updateSettings({ lang: save.settings.lang === 'pl' ? 'en' : 'pl' });
                }}
                className="pointer-events-auto cursor-pointer border border-[#b58746]/50 bg-[#0d080c]/90 px-3 py-1.5 text-xs font-semibold tracking-[0.18em] text-[#e6d5bc] transition-colors hover:border-[#e6b364] hover:text-white"
              >
                {save.settings.lang.toUpperCase()}
              </button>
            </div>
          </div>

          {/* Bottom Gothic Altar Dock — obsidian & antique brass framing */}
          <div className="ember-scroll pointer-events-auto relative mx-auto flex max-h-[58dvh] w-[min(1000px,100%)] flex-col gap-3 overflow-y-auto border border-[#b58746]/55 bg-[#0c070b]/93 p-3.5 shadow-[0_-12px_48px_rgba(0,0,0,0.85)] sm:max-h-none sm:p-4">
            {/* Brass corner filigree */}
            <span className="pointer-events-none absolute left-1 top-1 h-2.5 w-2.5 border-l border-t border-[#e8bc74]/75" />
            <span className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 border-r border-t border-[#e8bc74]/75" />
            <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b border-l border-[#e8bc74]/75" />
            <span className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 border-b border-r border-[#e8bc74]/75" />

            {/* Tab strip + persistent CTA */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b58746]/30 pb-2.5">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'play' as MenuTab, label: t.tabs.play, Icon: Swords },
                    { id: 'hero' as MenuTab, label: t.tabs.hero, Icon: Shield },
                    { id: 'world' as MenuTab, label: t.tabs.world, Icon: Compass },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      playClick();
                      setMenuTab(id);
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 border px-3.5 py-1.5 text-[11px] font-bold tracking-[0.15em] transition-colors ${
                      menuTab === id
                        ? 'border-[#e3a858] bg-[#2a1513] text-[#faeede] shadow-[inset_0_-2px_0_#d98b32]'
                        : 'border-[#b58746]/25 bg-[#150e13] text-[#bba892] hover:border-[#b58746]/55 hover:text-[#f5e7ce]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#d99d50]" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {midRunSave && (
                  <button
                    type="button"
                    onClick={resumeSavedTrial}
                    className="font-display flex cursor-pointer items-center justify-center gap-2 border border-[#c9964e]/75 bg-[#241612] px-4 py-2 text-xs font-bold tracking-[0.14em] text-[#f4d8a6] transition-colors hover:bg-[#38211a]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current text-[#e89d42]" />
                    {t.resumeRun} · {t.wave} {midRunSave.wave} ({midRunSave.hp} HP)
                  </button>
                )}
                <button
                  type="button"
                  onClick={startTraining}
                  className="font-display flex cursor-pointer items-center justify-center gap-1.5 border border-[#a37d4a]/55 bg-[#1a1114] px-3.5 py-2 text-xs font-bold tracking-[0.14em] text-[#e0ccb0] transition-colors hover:border-[#e3a858] hover:bg-[#2a1a16] hover:text-white"
                >
                  <Swords className="h-3.5 w-3.5 text-[#d48b3b]" />
                  {t.trainingBtn}
                </button>
                <button
                  type="button"
                  data-start="true"
                  onClick={startTrial}
                  className="font-display flex cursor-pointer items-center justify-center gap-2 border border-[#f0b464] bg-gradient-to-b from-[#9e261b] to-[#631312] px-7 py-2 text-sm font-bold tracking-[0.2em] text-[#fff2de] shadow-[0_0_24px_rgba(180,44,28,0.45)] transition-colors hover:from-[#ba2f22] hover:to-[#7a1917]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {t.start}
                </button>
              </div>
            </div>

            {/* Tab content */}
            {menuTab === 'play' && (
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <div>
                  <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#c9964e]">
                    {t.mode}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {ALL_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          playClick();
                          updateRunConfig({ mode: m });
                        }}
                        className={`flex cursor-pointer flex-col items-start border p-2 text-left transition-colors ${
                          runConfig.mode === m
                            ? 'border-[#e3a858] bg-[#261812] text-[#f5e7ce]'
                            : 'border-[#c9964e]/22 bg-[#140f19] text-[#b4a593] hover:border-[#c9964e]/45 hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-bold tracking-wide">{t.modes[m].label}</span>
                        <span className="mt-0.5 text-[10px] leading-snug text-[#a59684]">
                          {t.modes[m].desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:w-56">
                  <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#c9964e]">
                    {t.difficulty}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {ALL_DIFFS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          playClick();
                          updateRunConfig({ difficulty: d });
                        }}
                        className={`cursor-pointer border px-3 py-1.5 text-left text-xs font-semibold tracking-wider transition-colors ${
                          runConfig.difficulty === d
                            ? 'border-[#e36c48] bg-[#2d1310] text-[#ffd4c4]'
                            : 'border-[#c9964e]/22 bg-[#140f19] text-[#b4a593] hover:text-white'
                        }`}
                      >
                        {t.difficulties[d]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {menuTab === 'hero' && (
              <div className="space-y-3">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.2em] text-[#c9964e]">
                    <span>{t.heroLabel}</span>
                    <span className="text-[#ffd4a6] tabular-nums">
                      {save.essence.toLocaleString()} {t.essence}
                    </span>
                  </div>
                  <CharacterCards
                    save={save}
                    selectedHero={runConfig.hero}
                    onSelectHero={(id) => updateRunConfig({ hero: id })}
                    onUnlockHero={unlockHero}
                    onUiClick={playClick}
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
                  <div>
                    <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#c9964e]">
                      {t.pactLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {ALL_PACTS.map((p) => {
                        const active = runConfig.pact === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              playClick();
                              updateRunConfig({ pact: p });
                            }}
                            className={`flex cursor-pointer flex-col items-start border p-2 text-left transition-colors ${
                              active
                                ? 'border-[#e36c48] bg-[#2a1312] text-[#ffdcd0]'
                                : 'border-[#c9964e]/20 bg-[#140f19] text-[#b4a593] hover:text-white'
                            }`}
                          >
                            <span className="text-[11px] font-bold">{t.pacts[p].name}</span>
                            <span className="mt-0.5 text-[9.5px] leading-snug text-[#aa9b8b]">
                              {t.pacts[p].desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {/* Madness Pact I-X Escalation */}
                  <div className="border border-[#e04232]/35 bg-[#170c12] p-2">
                    <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.16em]">
                      <span className="text-[#ff9c94]">
                        {t.madnessLabel} {runConfig.madnessRank > 0 ? ROMAN_MADNESS[runConfig.madnessRank] : '—'}
                      </span>
                      <span className="tabular-nums text-[#ffd479]">
                        +{runConfig.madnessRank * 12}% {t.essence} · +{runConfig.madnessRank * 10}% {t.obols}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1">
                      <button
                        type="button"
                        disabled={runConfig.madnessRank <= 0}
                        onClick={() => {
                          playClick();
                          updateRunConfig({ madnessRank: Math.max(0, runConfig.madnessRank - 1) });
                        }}
                        className="h-6 w-7 cursor-pointer border border-[#c9964e]/35 bg-[#120d16] text-xs font-bold text-[#e6d6bc] hover:border-[#e36c48] disabled:opacity-35"
                      >
                        −
                      </button>
                      <div className="grid flex-1 grid-cols-10 gap-0.5">
                        {Array.from({ length: 10 }, (_, idx) => {
                          const lvl = idx + 1;
                          const active = runConfig.madnessRank >= lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => {
                                playClick();
                                updateRunConfig({
                                  madnessRank: runConfig.madnessRank === lvl ? lvl - 1 : lvl,
                                });
                              }}
                              title={`${t.madnessLabel} ${ROMAN_MADNESS[lvl]}`}
                              className="h-4 cursor-pointer border text-[8px] font-bold transition-colors"
                              style={{
                                borderColor: active ? '#ff6448' : 'rgba(201,150,78,0.22)',
                                backgroundColor: active ? '#6e1e1a' : '#120d16',
                                color: active ? '#ffd8d0' : '#7b6e65',
                              }}
                            >
                              {ROMAN_MADNESS[lvl]}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={runConfig.madnessRank >= 10}
                        onClick={() => {
                          playClick();
                          updateRunConfig({ madnessRank: Math.min(10, runConfig.madnessRank + 1) });
                        }}
                        className="h-6 w-7 cursor-pointer border border-[#c9964e]/35 bg-[#120d16] text-xs font-bold text-[#e6d6bc] hover:border-[#e36c48] disabled:opacity-35"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {menuTab === 'world' && (
              <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
                <div>
                  <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#c9964e]">
                    {t.arena}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {ALL_ARENAS.map((style) => {
                      const active = save.settings.arenaStyle === style;
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() => {
                            playClick();
                            updateSettings({ arenaStyle: style });
                          }}
                          className={`flex cursor-pointer flex-col items-start border p-2 text-left transition-colors ${
                            active
                              ? 'border-[#e3a858] bg-[#261812] text-[#f5e7ce]'
                              : 'border-[#c9964e]/22 bg-[#140f19] text-[#b4a593] hover:text-white'
                          }`}
                        >
                          <span className="text-[11px] font-bold">{t.arenas[style].label}</span>
                          <span className="mt-0.5 text-[9.5px] leading-snug text-[#a59684]">
                            {t.arenas[style].desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {/* Arena scale + Start wave */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-[#c9964e]">
                        {t.arenaSizeLabel}
                      </div>
                      <div className="flex gap-1">
                        {(['classic', 'wide'] as ArenaSize[]).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => {
                              playClick();
                              updateRunConfig({ arenaSize: sz });
                            }}
                            className={`flex-1 cursor-pointer border px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                              runConfig.arenaSize === sz
                                ? 'border-[#e3a858] bg-[#261812] text-[#f5e7ce]'
                                : 'border-[#c9964e]/22 bg-[#140f19] text-[#b4a593] hover:text-white'
                            }`}
                          >
                            {sz === 'classic' ? '24m' : '32m'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-[#c9964e]">
                        {t.startWaveLabel}
                      </div>
                      <div className="flex gap-1">
                        {START_WAVES.map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => {
                              playClick();
                              updateRunConfig({ startWave: w });
                            }}
                            className={`flex-1 cursor-pointer border py-1 text-[10px] font-semibold transition-colors ${
                              runConfig.startWave === w
                                ? 'border-[#e3a858] bg-[#261812] text-[#f5e7ce]'
                                : 'border-[#c9964e]/22 bg-[#140f19] text-[#b4a593] hover:text-white'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Weather + Frequent bosses */}
                  <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                    <div>
                      <div className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-[#c9964e]">
                        {t.weatherLabel}
                      </div>
                      <select
                        value={runConfig.weatherPref}
                        onChange={(e) => {
                          playClick();
                          updateRunConfig({ weatherPref: e.target.value as WeatherPreference });
                        }}
                        className="w-full cursor-pointer border border-[#c9964e]/35 bg-[#140f19] px-2 py-1 text-[11px] font-semibold text-[#efe7db] outline-none"
                      >
                        {ALL_WEATHERS.map((wp) => (
                          <option key={wp} value={wp} className="bg-[#120d16]">
                            {t.weatherPrefs[wp]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        updateRunConfig({ frequentBosses: !runConfig.frequentBosses });
                      }}
                      className={`cursor-pointer border px-2.5 py-1 text-[10px] font-semibold tracking-wider transition-colors ${
                        runConfig.frequentBosses
                          ? 'border-[#e36c48] bg-[#2d1310] text-[#ffd4c4]'
                          : 'border-[#c9964e]/25 bg-[#140f19] text-[#a99a8a] hover:text-white'
                      }`}
                    >
                      {t.frequentBosses}: {runConfig.frequentBosses ? t.on : t.off}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Secondary navigation bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c9964e]/20 pt-2.5">
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setAltarOpen(true);
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#ff8b4a]/55 bg-[#27150e] px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] text-[#ffd4a6] transition-colors hover:border-[#ffd268] hover:text-white sm:px-3"
                >
                  <Flame className="h-3.5 w-3.5 text-[#ff8b4a]" /> {t.altar}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setArmoryOpen(true);
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#e3a858]/55 bg-[#231710] px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] text-[#ffe1a8] transition-colors hover:border-[#ffd268] hover:text-white sm:px-3"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#ffd268]" /> {t.armory}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setLoreOpen(true);
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/35 bg-[#16101c] px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-[#e6d6bc] transition-colors hover:border-[#e3a858] hover:text-white sm:px-3"
                >
                  <BookMarked className="h-3.5 w-3.5 text-[#e3a858]" /> {t.lore}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('bestiary');
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/25 px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-[#d6c8b6] transition-colors hover:border-[#e3a858] hover:text-white sm:px-3"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#e3a858]" /> {t.bestiary}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('hall');
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/25 px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-[#d6c8b6] transition-colors hover:border-[#e3a858] hover:text-white sm:px-3"
                >
                  <Trophy className="h-3.5 w-3.5 text-[#e3a858]" /> {t.hall}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('options');
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/25 px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-[#d6c8b6] transition-colors hover:border-[#e3a858] hover:text-white sm:px-3"
                >
                  <Settings className="h-3.5 w-3.5 text-[#e3a858]" /> {t.options}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('guide');
                  }}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/25 px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-[#d6c8b6] transition-colors hover:border-[#e3a858] hover:text-white sm:px-3"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[#e3a858]" /> {t.guide}
                </button>
              </div>
              <span className="text-[11px] text-[#9e9080]">
                {t.pacts[runConfig.pact].name} · {t.arenaSizes[runConfig.arenaSize]}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Gift / Upgrade selection screen */}
      {phase === 'gift' && hud && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4">
          <div className="relative w-[min(860px,96vw)] border border-[#e3a858]/60 bg-[#0d0912] p-6 shadow-2xl">
            <div className="pointer-events-none absolute inset-1 border border-[#e3a858]/18" />
            <div className="text-center">
              <div className="text-[10px] font-semibold tracking-[0.3em] text-[#e3a858]">
                {hud.giftReason === 'tier' ? t.giftTierSub : t.giftWaveSub}
              </div>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-[0.18em] text-[#f5ebd8]">
                {t.chooseGift}
              </h2>
              <div className="mx-auto mt-2 flex w-48 items-center gap-2">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#e3a858]/70" />
                <span className="inline-block h-1.5 w-1.5 rotate-45 border border-[#e3a858]" />
                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#e3a858]/70" />
              </div>
            </div>

            <div className="ember-scroll mt-4 grid max-h-[68dvh] gap-2.5 overflow-y-auto pr-0.5 sm:mt-5 sm:grid-cols-3 sm:gap-3">
              {hud.giftChoices.map((perk: PerkKind, idx) => {
                const info = t.perks[perk];
                const rank = hud.perks[perk] ?? 0;
                const accent = PERK_ACCENT[perk];
                // Compute synergies that picking this perk unlocks immediately or advances
                const matchingSyns = SYNERGY_DEFS.filter(
                  (syn) => syn.requires.includes(perk) && !hud.activeSynergies.includes(syn.id)
                );
                const readySyns = matchingSyns.filter((syn) =>
                  syn.requires.every((req) => req === perk || (hud.perks[req] ?? 0) > 0)
                );
                const nearSyns =
                  readySyns.length === 0 && rank === 0
                    ? matchingSyns
                        .filter(
                          (syn) =>
                            syn.requires.filter(
                              (req) => req === perk || (hud.perks[req] ?? 0) > 0
                            ).length >=
                            syn.requires.length - 1
                        )
                        .slice(0, 1)
                    : [];

                return (
                  <button
                    key={perk}
                    type="button"
                    onClick={() => {
                      playClick();
                      engineRef.current?.selectGift(perk);
                    }}
                    className="group relative flex cursor-pointer flex-col items-start border bg-[#150f1c] p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#1e1528]"
                    style={{
                      borderColor: readySyns.length > 0 ? `${readySyns[0].accentHex}bb` : `${accent}55`,
                      boxShadow:
                        readySyns.length > 0
                          ? `0 0 22px ${readySyns[0].accentHex}2a, inset 0 0 18px ${accent}12`
                          : `inset 0 0 14px ${accent}0d`,
                    }}
                  >
                    {/* Top accent hairline */}
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80 transition-opacity group-hover:opacity-100"
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
                      }}
                    />

                    <div className="flex w-full items-center justify-between text-[10px] font-semibold tracking-[0.18em]">
                      <span style={{ color: accent }}>[{idx + 1}]</span>
                      {rank > 0 ? (
                        <span
                          className="border px-1.5 py-0.5 text-[10px] tabular-nums"
                          style={{ borderColor: `${accent}70`, color: '#f7eedc' }}
                        >
                          {save.settings.lang === 'pl' ? `RANGA ${rank + 1}` : `RANK ${rank + 1}`}
                        </span>
                      ) : (
                        <span className="text-[9px] tracking-[0.16em] text-[#9b8d7e]">
                          {save.settings.lang === 'pl' ? 'NOWY DAR' : 'NEW GIFT'}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex w-full items-center gap-3">
                      <PerkGlyph perk={perk} size={56} className="transition-transform duration-150 group-hover:scale-105" />
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-base font-bold leading-tight tracking-wider text-[#f7ebd4]">
                          {info.name}
                        </div>
                        <div
                          className="mt-1 h-[1px] w-10 opacity-70"
                          style={{ backgroundColor: accent }}
                        />
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#cfc3b2]">{info.desc}</p>

                    {(readySyns.length > 0 || nearSyns.length > 0) && (
                      <div className="mt-3 flex w-full flex-col gap-1 border-t border-white/10 pt-2">
                        {readySyns.slice(0, 2).map((syn) => (
                          <div
                            key={syn.id}
                            className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em]"
                            style={{ color: syn.accentHex }}
                          >
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {save.settings.lang === 'pl' ? 'ODBLOKUJE' : 'UNLOCKS'}: {syn.name[save.settings.lang]}
                            </span>
                          </div>
                        ))}
                        {nearSyns.map((syn) => (
                          <div
                            key={syn.id}
                            className="flex items-center gap-1.5 text-[10px] tracking-[0.08em] text-[#b4a694]"
                          >
                            <span
                              className="inline-block h-1.5 w-1.5 shrink-0 rotate-45"
                              style={{ backgroundColor: syn.accentHex }}
                            />
                            <span className="truncate">
                              {save.settings.lang === 'pl' ? 'Synergia' : 'Synergy'}: {syn.name[save.settings.lang]}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Ancient Amulet 1-of-3 Picker */}
      {phase === 'amulet' && hud && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-4">
          <div className="relative w-[min(860px,96vw)] border border-[#2e8f7b]/70 bg-[#0c0911] p-5 shadow-2xl sm:p-6">
            <div className="text-center">
              <div className="text-[10px] font-semibold tracking-[0.3em] text-[#2e8f7b]">
                {t.amuletsLabel} ({hud.amulets.length}/10)
              </div>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-[0.16em] text-[#f5ebd8]">
                {t.chooseAmulet}
              </h2>
              <p className="mt-1 text-xs text-[#b8a998]">{t.amuletSub}</p>
            </div>
            <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
              {hud.amuletChoices.map((amId: AmuletId, idx) => {
                const def = AMULET_DEFS[amId];
                const hasPair = Boolean(def.synergyPair && hud.amulets.includes(def.synergyPair));
                return (
                  <button
                    key={amId}
                    type="button"
                    onClick={() => {
                      playClick();
                      engineRef.current?.selectAmulet(amId);
                    }}
                    className="group flex cursor-pointer flex-col items-start border bg-[#140e1a] p-4 text-left transition-all hover:-translate-y-0.5 hover:bg-[#1c1324]"
                    style={{
                      borderColor: hasPair ? '#ffd166' : `${def.accentHex}75`,
                      boxShadow: hasPair ? `0 0 22px ${def.accentHex}38` : 'none',
                    }}
                  >
                    <div className="flex w-full items-center justify-between text-[10px] font-bold tracking-[0.16em]">
                      <span style={{ color: def.accentHex }}>[{idx + 1}]</span>
                      {hasPair && (
                        <span className="border border-[#ffd166]/65 bg-[#2a1d0a] px-1.5 py-0.5 text-[9px] text-[#ffe196]">
                          SYNERGIA!
                        </span>
                      )}
                    </div>
                    <div className="font-display mt-2 text-base font-bold text-[#f7ebd4]">
                      {def.name[save.settings.lang]}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#cfc3b2]">
                      {def.desc[save.settings.lang]}
                    </p>
                    <div className="mt-3 w-full border-t border-white/10 pt-2 text-[10.5px] text-[#8ef7de]">
                      {def.synergyDesc[save.settings.lang]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Portal Branching Circle Map */}
      {phase === 'circlemap' && hud && (
        <CircleMapModal
          hud={hud}
          lang={save.settings.lang}
          onSelectNode={(nodeId) => {
            playClick();
            engineRef.current?.selectCircleNode(nodeId);
          }}
          onClose={() => {
            playClick();
            engineRef.current?.closeCircleMap();
          }}
        />
      )}

      {/* Black Altar / Blind Sacristan in-run shop */}
      {phase === 'shop' && hud && hud.shopState && (
        <BlackAltarModal
          hud={hud}
          lang={save.settings.lang}
          onBuyHoly={() => engineRef.current?.buyShopHolyRelic()}
          onBuyMinor={() => engineRef.current?.buyShopMinorRelic()}
          onBuyCursed={() => engineRef.current?.buyShopCursedRelic()}
          onBuyForge={() => engineRef.current?.buyShopForge()}
          onChalice={(choice) => engineRef.current?.buyShopChalice(choice)}
          onReroll={() => engineRef.current?.rerollShop()}
          onTransmute={() => engineRef.current?.buyShopTransmute()}
          onClose={() => engineRef.current?.closeBlackAltar()}
        />
      )}

      {/* Death's Door Skippable Cinematic */}
      {phase === 'deathsdoor' && hud && hud.deathsDoorCinematic && (
        <DeathsDoorCinematic
          state={hud.deathsDoorCinematic}
          lang={save.settings.lang}
          reduceMotion={save.settings.reduceMotion}
          onSkip={() => {
            playClick();
            engineRef.current?.skipDeathsDoorCinematic();
          }}
        />
      )}

      {/* Curio Corridor Interlude */}
      {phase === 'curio' && hud && hud.curioState && (
        <CurioCorridorModal
          state={hud.curioState}
          lang={save.settings.lang}
          reduceMotion={save.settings.reduceMotion}
          onInteract={(supply) => {
            playClick();
            engineRef.current?.interactCurio(supply);
          }}
          onLeaveCurio={() => {
            playClick();
            engineRef.current?.leaveCurio();
          }}
          onNext={() => {
            playClick();
            engineRef.current?.nextCurio();
          }}
          onSkip={() => {
            playClick();
            engineRef.current?.skipCurioCorridor();
          }}
        />
      )}

      {/* Campfire Respite Interlude */}
      {phase === 'camp' && hud && hud.campState && (
        <CampfireModal
          state={hud.campState}
          hp={hud.hp}
          maxHp={hud.maxHp}
          sanity={hud.sanity}
          obols={hud.obols}
          lang={save.settings.lang}
          reduceMotion={save.settings.reduceMotion}
          onUseRitual={(id) => {
            playClick();
            engineRef.current?.useCampRitual(id);
          }}
          onFinishCamp={() => {
            playClick();
            engineRef.current?.finishCampfire();
          }}
          onSkip={() => {
            playClick();
            engineRef.current?.skipCampfire();
          }}
        />
      )}

      {/* Pause menu */}
      {phase === 'paused' && hud && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="w-[min(420px,92vw)] border border-[#c9964e]/55 bg-[#0e0a12] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold tracking-[0.22em] text-[#f5ebd8]">
              {t.paused}
            </h2>
            <div className="mt-2 text-xs text-[#cbbca7] tabular-nums">
              {formatTime(hud.elapsed)} · {t.wave} {hud.wave} · {t.kills}: {hud.kills}
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="font-display cursor-pointer border border-[#f0b464] bg-[#8f3018] py-2.5 text-sm font-bold tracking-[0.18em] text-[#fff4e4] hover:bg-[#b53e1e]"
              >
                {t.resume}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setAltarOpen(true);
                  }}
                  className="cursor-pointer border border-[#ff8b4a]/45 bg-[#25140e] py-2 text-xs font-semibold tracking-[0.14em] text-[#ffd4a6] hover:border-[#ffd268]"
                >
                  {t.altar}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setArmoryOpen(true);
                  }}
                  className="cursor-pointer border border-[#e3a858]/45 bg-[#201510] py-2 text-xs font-semibold tracking-[0.14em] text-[#ffe1a8] hover:border-[#ffd268]"
                >
                  {t.armory}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setLoreOpen(true);
                  }}
                  className="cursor-pointer border border-[#c9964e]/35 bg-[#15101b] py-2 text-xs font-semibold tracking-[0.14em] text-[#e6d6bc] hover:border-[#e3a858]"
                >
                  {t.lore}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('options');
                  }}
                  className="cursor-pointer border border-[#c9964e]/35 bg-[#15101b] py-2 text-xs font-semibold tracking-[0.14em] text-[#e6d6bc] hover:border-[#e3a858]"
                >
                  {t.options}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setModal('guide');
                }}
                className="cursor-pointer border border-[#c9964e]/35 bg-[#15101b] py-2 text-xs font-semibold tracking-[0.16em] text-[#e6d6bc] hover:border-[#e3a858]"
              >
                {t.guide}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.retireRun()}
                className="cursor-pointer border border-[#c94a38]/45 bg-[#1f0f0e] py-2 text-xs font-semibold tracking-[0.16em] text-[#ff9d8a] hover:bg-[#2d1512]"
              >
                {t.retire}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Zero-Scrollbar Compact 4x2 Post-Mortem Report */}
      {phase === 'gameover' && hud && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-2 safe-top safe-bottom safe-x sm:p-4">
          <div className="flex max-h-[94dvh] w-[min(680px,96vw)] flex-col justify-between gap-1.5 overflow-hidden border border-[#c9964e]/60 bg-[#0d0911] p-2.5 text-center shadow-2xl sm:gap-2.5 sm:p-4">
            {/* Compact Header + Killer + Essence */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#c9964e]/25 pb-1.5">
                <div className="text-left">
                  <div className="text-[9px] font-semibold tracking-[0.24em] text-[#c9964e] sm:text-[10px]">
                    {t.postMortemTitle}
                  </div>
                  <h2 className="font-display text-base font-bold tracking-[0.14em] text-[#f5ebd8] sm:text-xl">
                    {t.fallen}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hud.isNewRecord && (
                    <span className="border border-[#f0b464]/70 bg-[#2a1d10] px-2 py-0.5 text-[9px] font-bold tracking-[0.18em] text-[#ffd479]">
                      {t.newRecord}
                    </span>
                  )}
                  {hud.lastEssenceEarned > 0 && (
                    <span className="inline-flex items-center gap-1 border border-[#ff8b4a]/65 bg-[#26140d] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.12em] text-[#ffd4a6] tabular-nums">
                      <Flame className="h-3 w-3 text-[#ff8b4a]" />
                      +{hud.lastEssenceEarned} {t.essence}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10.5px] text-[#b8a998] sm:text-xs">
                <span className="truncate">
                  {hud.deathReason === 'fall'
                    ? t.deathFall
                    : hud.deathReason === 'retire'
                      ? t.deathRetire
                      : t.deathHp}
                  {hud.postMortem?.lastHitSource && (
                    <span className="ml-1.5 text-[#ff9c94]">· {hud.postMortem.lastHitSource}</span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#e6d6bc]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: HERO_META[hud.hero].accentHex }}
                  />
                  {t.heroes[hud.hero].name}
                  {hud.amulets.length > 0 && (
                    <span className="text-[#8ef7de]">· {t.amuletsLabel} {hud.amulets.length}/10</span>
                  )}
                </span>
              </div>
            </div>

            {/* Compact 4x2 Stats Grid (8 core metrics always visible without scrollbars) */}
            <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums sm:gap-2">
              {[
                { label: t.time, val: formatTime(hud.elapsed), accent: true },
                { label: t.wave, val: String(hud.wave), accent: true },
                { label: t.kills, val: String(hud.kills), accent: true },
                { label: t.score, val: hud.score.toLocaleString(), accent: true },
                { label: t.pmPeakDps, val: String(hud.postMortem?.peakDps ?? 0), accent: false },
                {
                  label: t.pmTotalDmg,
                  val: (hud.postMortem?.totalDamageDealt ?? 0).toLocaleString(),
                  accent: false,
                },
                { label: t.pmMaxCombo, val: `${hud.postMortem?.maxCombo ?? 0}x`, accent: false },
                {
                  label: t.pmBestStyle,
                  val: hud.postMortem?.bestStyleRank ?? hud.styleRank,
                  accent: false,
                },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="border border-[#c9964e]/28 bg-[#140f1a] px-1.5 py-1.5 sm:px-2 sm:py-2"
                >
                  <div className="truncate text-[8px] font-semibold tracking-[0.12em] text-[#9c8d7f] sm:text-[9px]">
                    {cell.label}
                  </div>
                  <div
                    className={`font-display mt-0.5 truncate font-bold ${
                      cell.accent ? 'text-sm text-[#f5ebd8] sm:text-base' : 'text-xs text-[#e6d6bc] sm:text-sm'
                    }`}
                  >
                    {cell.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Optional 1-line compact unlock/synergy note */}
            {(recentUnlocks.length > 0 || (hud.postMortem?.activeSynergies.length ?? 0) > 0) && (
              <div className="truncate border border-[#c9964e]/25 bg-[#120d17] px-2.5 py-1 text-[10px] text-[#ffe39c]">
                {recentUnlocks.length > 0
                  ? `${t.unlockBanner}: ${recentUnlocks.join(' · ')}`
                  : `${t.synergiesLabel}: ${hud.postMortem!.activeSynergies
                      .map((id) => SYNERGY_MAP[id].name[save.settings.lang])
                      .join(' · ')}`}
              </div>
            )}

            {/* Always-visible Footer Action Buttons (360-412px safe) */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={startTrial}
                className="font-display flex cursor-pointer items-center justify-center gap-1.5 border border-[#f0b464] bg-[#8f3018] py-2 text-[11px] font-bold tracking-[0.12em] text-[#fff4e4] hover:bg-[#b53e1e] sm:py-2.5 sm:text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.restart}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setArmoryOpen(true);
                }}
                className="font-display flex cursor-pointer items-center justify-center gap-1.5 border border-[#e3a858]/55 bg-[#231710] py-2 text-[11px] font-bold tracking-[0.12em] text-[#ffe1a8] hover:border-[#ffd268] sm:py-2.5 sm:text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffd268]" />
                <span className="truncate">{t.armory}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  engineRef.current?.returnToTitle();
                  setMidRunSave(loadMidRunSave());
                }}
                className="font-display flex cursor-pointer items-center justify-center border border-[#c9964e]/40 bg-[#15101b] py-2 text-[11px] font-bold tracking-[0.12em] text-[#e6d6bc] hover:border-[#e3a858] sm:py-2.5 sm:text-xs"
              >
                <span className="truncate">{t.menuBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Armory & Weapon Customization Modal */}
      <ArmoryModal
        open={armoryOpen}
        save={save}
        onClose={() => setArmoryOpen(false)}
        onUpdateArmory={updateArmory}
        onUpdateWeaponMod={updateWeaponMod}
        onUiClick={playClick}
      />

      {/* Persistent Altar Skill Tree Modal */}
      <SkillTreeModal
        open={altarOpen}
        save={save}
        onClose={() => setAltarOpen(false)}
        onUpgradeNode={upgradeSkillNode}
        onResetTree={resetSkillTree}
        onUiClick={playClick}
      />

      {/* Abyssal Chronicles Lore Codex Modal */}
      <LoreModal
        open={loreOpen}
        save={save}
        onClose={() => setLoreOpen(false)}
        onUiClick={playClick}
      />

      {/* Secondary modals */}
      <GameModal
        tab={modal}
        save={save}
        mode={runConfig.mode}
        difficulty={runConfig.difficulty}
        onClose={() => setModal('none')}
        onUpdateSettings={updateSettings}
        onSelectPalette={selectPalette}
        onResetData={resetData}
        onUiClick={playClick}
      />
    </div>
  );
}
