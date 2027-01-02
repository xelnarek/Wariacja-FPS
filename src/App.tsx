import { FilmOverlay } from './components/FilmOverlay';
import { TALENTS, SPECIALIZATIONS } from './game/heroTalents';
import { TitleScreen } from './components/TitleScreen';
import { EVOLUTION, relicEvolution } from './game/combat';
import { recoverCheckpoint } from './game/checkpointStore';
import { giftPreview, GIFT_CAPS } from './game/gifts';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  Crown,
  Eclipse,
  Hourglass,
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
  DIFFICULTY_MODS,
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
  clearMidRunSave,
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

  const [preparing, setPreparing] = useState(false);
  const [menuTab, setMenuTab] = useState<MenuTab>('play');
  const [modal, setModal] = useState<ModalTab>('none');
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [altarOpen, setAltarOpen] = useState(false);
  const [loreOpen, setLoreOpen] = useState(false);
  const [recentUnlocks, setRecentUnlocks] = useState<string[]>([]);
  const [midRunSave, setMidRunSave] = useState<MidRunSave | null>(() => loadMidRunSave());
  const sessionStarted = useRef(false);
  useEffect(() => {
    let cancelled=false;
    void recoverCheckpoint().then(() => {
      if (!cancelled && !sessionStarted.current) setMidRunSave(loadMidRunSave());
    });
    return () => { cancelled=true; };
  }, []);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const menuContentRef=useRef<HTMLDivElement>(null);
  const menuOpener=useRef<HTMLElement|null>(null);
  const menuCovered=armoryOpen||altarOpen||loreOpen||modal!=='none';
  useEffect(()=>{engineRef.current?.setMenuCovered(menuCovered);},[menuCovered]);
  useEffect(()=>{if(menuContentRef.current)menuContentRef.current.scrollTop=0;},[menuTab]);
  // Trap keyboard focus within the visible dialog.
  useEffect(()=>{
    if(!menuCovered)return;
    const dialog=document.querySelector<HTMLElement>('[data-menu-dialog]');
    if(!dialog)return;
    dialog.querySelector<HTMLElement>('[data-menu-close]')?.focus({preventScroll:true});
    const trap=(event:KeyboardEvent)=>{
      if(event.key!=='Tab')return;
      const nodes=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
      if(!nodes.length)return;
      const first=nodes[0],last=nodes[nodes.length-1];
      if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',trap,true);
    return()=>{document.removeEventListener('keydown',trap,true);requestAnimationFrame(()=>{if(menuOpener.current?.isConnected)menuOpener.current.focus({preventScroll:true});});};
  },[menuCovered]);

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
      } else if (preparing) {
        setPreparing(false);
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [armoryOpen, altarOpen, loreOpen, modal, preparing]);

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
      runId: string;
      config: RunConfig;
      time: number;
      kills: number;
      wave: number;
      score: number;
      hero: HeroId;
      reason: 'hp' | 'fall' | 'retire';
      madnessRank: number;
    }) => {
      const cfg = summary.config;
      const prev = saveRef.current;
      const { updated, isNewRecord, essenceEarned } = recordRun(prev, cfg.mode, cfg.difficulty, {
        runId: summary.runId,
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
      saveRef.current = updated;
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
        onHudUpdate: next => { if (next.phase !== 'title') sessionStarted.current=true; setHud(next); },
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
    sessionStarted.current=true;
    const fresh = defaultSaveData();
    fresh.settings.lang = saveRef.current.settings.lang;
    clearMidRunSave();
    setMidRunSave(null);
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
    sessionStarted.current=true;
    setRecentUnlocks([]);
    setMidRunSave(null);
    engineRef.current?.playUiClick();
    engineRef.current?.previewArena(saveRef.current.settings.arenaStyle, runConfigRef.current.arenaSize);
    engineRef.current?.startRun(runConfigRef.current);
  }, []);

  const startTraining = useCallback(() => {
    sessionStarted.current=true;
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
    sessionStarted.current=true;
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
    if (engineRef.current) engineRef.current.titleCovered = !preparing;
    if (phase !== 'title') setPreparing(false);
  }, [phase, preparing]);

  useEffect(() => {
    document.body.dataset.state = phase;
    if(phase==='title'){
      const current=saveRef.current;
      engineRef.current?.updateSettings(current.settings,current.palette);
      engineRef.current?.previewArena(current.settings.arenaStyle,current.runConfig.arenaSize);
    }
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
      if (phase === 'title' && e.key === 'Enter' && !e.repeat && !e.defaultPrevented && hud?.rendererReady && !(e.target instanceof HTMLElement && e.target.closest('button,input,select,textarea,a,[role=button],[contenteditable=true]'))) {
        if (modal === 'none' && !armoryOpen && !altarOpen && !loreOpen) {
          e.preventDefault();
          if (midRunSave) resumeSavedTrial();
          else startTrial();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, modal, armoryOpen, altarOpen, loreOpen, startTrial, midRunSave, resumeSavedTrial, hud?.rendererReady]);

  return (
    <div onFocusCapture={e=>{if(!menuCovered&&e.target instanceof HTMLElement)menuOpener.current=e.target;}} className="relative h-[100dvh] min-h-[100svh] w-full overflow-hidden bg-[#08070a]">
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
            {hud?.rendererFailed ? (
              <button className="border p-3" onClick={() => window.location.reload()}>
                {save.settings.lang === 'pl' ? 'Brak WebGL 2. Sprawdź akcelerację sprzętową i spróbuj ponownie.' : 'WebGL 2 unavailable. Check hardware acceleration and retry.'}
              </button>
            ) : save.settings.lang === 'pl'
              ? 'Ładowanie katedry i tekstur PBR…'
              : 'Loading cathedral & PBR textures…'}
          </div>
        </div>
      )}

      {/* Portrait Phone Rotate Hint (never blocks desktop/landscape) */}
      <div className={phase==='playing'?'pointer-events-none fixed inset-x-0 top-2 z-50 hidden justify-center px-3 max-sm:portrait:flex':'hidden'}>
        <div className="border border-[#e07c2e]/65 bg-[#1a110b]/94 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#ffdfaa]">
          {save.settings.lang === 'pl'
            ? 'Obróć telefon do poziomu dla najlepszego pola widzenia'
            : 'Rotate phone to landscape for best field of view'}
        </div>
      </div>

      {hud?.film && <FilmOverlay film={hud.film} lang={save.settings.lang} touch={hud.effectiveTouch}
        reduced={save.settings.reduceMotion} skip={() => engineRef.current?.skipFilm()}/>}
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
            onTriggerMode2={() => engineRef.current?.triggerWeaponMode2()}
            onReload={() => engineRef.current?.reloadWeapon()}
            onOpenAltar={() => engineRef.current?.openBlackAltar(true)}
            onEnterPortal={() => engineRef.current?.enterPortal()}
            onToggleLantern={() => engineRef.current?.toggleFlashlight()}
            onPickupWeaponDrop={() => engineRef.current?.pickupWeaponDrop()}
            onActivateShard={() => engineRef.current?.activateEclipseShard()}
          />
          <MobileControls
            engineRef={engineRef}
            visible={true}
            hud={hud}
            lang={save.settings.lang}
          />
        </>
      )}

      {phase === 'title' && !preparing && (
        <TitleScreen save={save} resume={midRunSave} start={startTrial} continueRun={resumeSavedTrial}
          train={startTraining}
          language={() => updateSettings({lang: save.settings.lang === 'pl' ? 'en' : 'pl'})}
          configure={tab => { playClick(); setMenuTab(tab); setPreparing(true); }}
          open={page => {
            playClick();
            if (page === 'altar') setAltarOpen(true);
            else if (page === 'armory') setArmoryOpen(true);
            else if (page === 'lore') setLoreOpen(true);
            else setModal(page);
          }}
        />
      )}
      {phase === 'title' && preparing && (
        <div
          inert={menuCovered}
          className="title-layout pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 safe-top safe-bottom safe-x sm:p-6"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 32%, rgba(8,4,8,0.62) 100%)',
          }}
        >
          {/* Top bar */}
          <div className="title-header flex shrink-0 items-start justify-between gap-3">
            <div className="relative pl-4 sm:pl-5">
              {/* Tarnished brass & dried-blood crest spine */}
              <div
                className="pointer-events-none absolute bottom-1 left-0 top-0.5 w-[3px]"
                style={{
                  background: `linear-gradient(180deg, #c92b28 0%, #e4ab58 55%, transparent 100%)`,
                }}
              />
              <div className="text-xs font-bold tracking-[0.26em] text-[#e6b368] sm:text-sm [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                {t.subtitle}
              </div>
              <h1
                className="font-display mt-0.5 text-4xl font-extrabold tracking-[0.14em] text-[#faf0de] sm:text-6xl"
                style={{
                  textShadow:
                    '0 6px 32px rgba(0,0,0,0.98), 0 0 42px rgba(178,42,32,0.38)',
                }}
              >
                EMBER ABYSS
              </h1>
              {/* Sculpted hairline brass rule under title */}
              <div className="mt-2 flex items-center gap-2">
                <div className="h-[1px] w-36 bg-gradient-to-r from-[#e3ab5c] via-[#9e2620] to-transparent sm:w-56" />
                <span className="inline-block h-2 w-2 rotate-45 border border-[#f0bc6e] bg-[#2a0f12]" />
                <div className="h-[1px] w-16 bg-gradient-to-r from-[#e3ab5c]/70 to-transparent" />
              </div>
              {/* Clean unboxed metadata strip (no pill boxes!) */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold tracking-[0.06em] text-[#e8dac5] sm:text-sm [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]">
                <span className="text-[#faf0de]">{heroInfo.name}</span>
                <span className="text-[#9e8870]" aria-hidden="true">·</span>
                <span className="text-[#f0b45c]">{t.modes[runConfig.mode].label}</span>
                <span className="text-[#9e8870]" aria-hidden="true">·</span>
                <span>{t.skins[save.armory.skin].name}</span>
                <span className="text-[#9e8870]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#ffd57e] tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-[#ea7228]" />
                  {save.essence.toLocaleString()} {t.essence}
                </span>
                <span className="text-[#9e8870]" aria-hidden="true">·</span>
                <span className="tabular-nums text-[#d8c6b0]">
                  {save.settings.lang === 'pl' ? 'Talenty' : 'Talents'} {skillRankCount}/27 · {t.lore} {unlockedLoreCount}/{LORE_ORDER.length}
                </span>
                {save.bestTime > 0 && (
                  <>
                    <span className="text-[#9e8870]" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#f0cf92] tabular-nums">
                      <Trophy className="h-3.5 w-3.5 text-[#e8b464]" />
                      {formatTime(save.bestTime)} / {save.bestScore.toLocaleString()}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button className="gothic-btn pointer-events-auto px-4 py-2 text-xs font-bold tracking-widest" onClick={() => {playClick(); setPreparing(false);}}>← MENU</button>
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
                }}
                className="gothic-btn pointer-events-auto min-h-[40px] cursor-pointer px-3.5 py-2 text-xs font-bold tracking-[0.12em] text-[#efe0c8] transition-colors hover:text-white sm:text-sm"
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
                className="gothic-btn pointer-events-auto min-h-[40px] cursor-pointer px-3.5 py-2 text-xs font-bold tracking-[0.16em] text-[#efe0c8] transition-colors hover:text-white sm:text-sm"
              >
                {save.settings.lang.toUpperCase()}
              </button>
            </div>
          </div>

          {/* Bottom Gothic Altar Dock — sculpted obsidian & tarnished brass framing */}
          <div className="main-menu-dock gothic-panel pointer-events-auto relative mx-auto flex min-h-0 max-h-[72dvh] w-[min(1120px,100%)] flex-col gap-2.5 overflow-hidden p-3 sm:max-h-[70dvh] sm:p-5">
            {/* Brass corner filigree */}
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

            {/* Tab strip + persistent CTA */}
            <div className="menu-primary-nav flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#c9964e]/35 pb-2">
              <div className="menu-tabs flex flex-wrap gap-1.5" role="group" aria-label={save.settings.lang==='pl'?'Zakładki menu':'Menu sections'}>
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
                    aria-pressed={menuTab===id}
                    onClick={() => {
                      playClick();
                      setMenuTab(id);
                    }}
                    className={`flex min-h-[42px] cursor-pointer items-center gap-2 border px-4 py-2 text-xs font-bold tracking-[0.14em] transition-colors sm:text-sm ${
                      menuTab === id
                        ? 'gothic-card-active text-[#fff3df] shadow-[inset_0_-2px_0_#e69b3a]'
                        : 'gothic-btn text-[#cbb8a0] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[#e5a856]" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {midRunSave && (
                  <button
                    type="button"
                    onClick={resumeSavedTrial}
                    className="gothic-btn font-display flex min-h-[44px] cursor-pointer items-center justify-center gap-2 border-[#d99d4e]/80 px-4 py-2 text-xs font-bold tracking-[0.12em] text-[#f7dca8] transition-colors hover:text-white sm:text-sm"
                  >
                    <Play className="h-4 w-4 fill-current text-[#f0a548]" />
                    {t.resumeRun} · {t.wave} {midRunSave.wave} ({Math.ceil(midRunSave.hp)} HP)
                  </button>
                )}
                <button
                  type="button"
                  onClick={startTraining}
                  className="gothic-btn font-display flex min-h-[44px] cursor-pointer items-center justify-center gap-2 px-4 py-2 text-xs font-bold tracking-[0.12em] text-[#ebdac0] transition-colors hover:text-white sm:text-sm"
                >
                  <Swords className="h-4 w-4 text-[#e29542]" />
                  {t.trainingBtn}
                </button>
                <button
                  type="button"
                  data-start="true"
                  disabled={!hud?.rendererReady}
                  onClick={startTrial}
                  className="gothic-btn-primary font-display flex min-h-[44px] cursor-pointer items-center justify-center gap-2.5 px-7 py-2.5 text-sm font-bold tracking-[0.18em] text-[#fff5e4] transition-all sm:text-base"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {t.start}
                </button>
              </div>
            </div>

            {/* Tab content is the only vertical scrolling region. */}
            <div ref={menuContentRef} className="menu-content ember-scroll min-h-0 flex-1 overflow-y-auto pr-1" data-menu-content>
            {menuTab === 'play' && (
              <div className="grid gap-3.5 md:grid-cols-[1fr_auto]">
                <div>
                  <div className="mb-2 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                    {t.mode}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {ALL_MODES.map((m) => {
                      const Icon = {survival: Compass, bossrush: Crown, daily: Hourglass, siege: Eclipse}[m];
                      return (
                      <button
                        key={m}
                        aria-pressed={runConfig.mode === m}
                        data-expedition={m}
                        type="button"
                        onClick={() => {
                          playClick();
                          updateRunConfig({ mode: m });
                        }}
                        className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors ${
                          runConfig.mode === m
                            ? 'gothic-card-active text-[#fff3df]'
                            : 'gothic-card text-[#cbbba8] hover:border-[#e3a858]/60 hover:text-white'
                        }`}
                      >
                        <Icon size={22} strokeWidth={1.5} className="mb-2 text-[#e7b671]" />
                        <span className="text-sm font-bold tracking-wide text-[#f8eedb]">
                          {t.modes[m].label}
                        </span>
                        <span className="mt-1 text-xs leading-snug text-[#d4c6b4]">
                          {t.modes[m].desc}
                        </span>
                      </button>
                    );})}
                  </div>
                </div>

                <div className="md:w-64">
                  <div className="mb-2 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                    {t.difficulty}
                  </div>
                  <div className="flex flex-col gap-2">
                    {ALL_DIFFS.map((d) => (
                      <button
                        key={d}
                        aria-pressed={runConfig.difficulty === d}
                        type="button"
                        onClick={() => {
                          playClick();
                          updateRunConfig({ difficulty: d });
                        }}
                        className={`min-h-[40px] cursor-pointer border px-3.5 py-2 text-left text-xs font-bold tracking-wider transition-colors sm:text-sm ${
                          runConfig.difficulty === d
                            ? 'gothic-card-active border-[#e8724e] text-[#ffe1d2]'
                            : 'gothic-card text-[#cbbba8] hover:border-[#e3a858]/60 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          {t.difficulties[d]}
                          <span className="text-xs tracking-normal text-[#f3c779]">×{DIFFICULTY_MODS[d].scoreMult.toLocaleString(save.settings.lang)} {save.settings.lang === 'pl' ? 'pkt' : 'score'}</span>
                        </span>
                        <span className="block text-[11px] font-normal tracking-normal text-[#d9c9b5]">
                          {save.settings.lang === 'pl' ? 'Obrażenia wrogów' : 'Enemy damage'} {Math.round(DIFFICULTY_MODS[d].enemyDamage * 100)}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {menuTab === 'hero' && (
              <div className="space-y-3.5">
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                    <span>{t.heroLabel}</span>
                    <span className="text-[#ffdda8] tabular-nums">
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

                <div className="grid gap-3.5 lg:grid-cols-[1.25fr_1fr]">
                  <div>
                    <div className="mb-2 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                      {t.pactLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                            className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors ${
                              active
                                ? 'gothic-card-active border-[#e8724e] text-[#ffe6da]'
                                : 'gothic-card text-[#cbbba8] hover:border-[#e3a858]/60 hover:text-white'
                            }`}
                          >
                            <span className="text-xs sm:text-sm font-bold text-[#f8eedb]">
                              {t.pacts[p].name}
                            </span>
                            <span className="mt-1 text-xs leading-snug text-[#cfc1af]">
                              {t.pacts[p].desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {/* Madness Pact I-X Escalation */}
                  <div className="gothic-card border-[#e04232]/45 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold tracking-[0.14em]">
                      <span className="text-[#ffa49c]">
                        {t.madnessLabel} {runConfig.madnessRank > 0 ? ROMAN_MADNESS[runConfig.madnessRank] : '—'}
                      </span>
                      <span className="tabular-nums text-[#ffdc85]">
                        +{runConfig.madnessRank * 12}% {t.essence} · +{runConfig.madnessRank * 10}% {t.obols}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={runConfig.madnessRank <= 0}
                        onClick={() => {
                          playClick();
                          updateRunConfig({ madnessRank: Math.max(0, runConfig.madnessRank - 1) });
                        }}
                        className="gothic-btn h-9 w-9 cursor-pointer text-sm font-bold text-[#f0e0ca] disabled:opacity-35"
                      >
                        −
                      </button>
                      <div className="grid flex-1 grid-cols-5 gap-1 sm:grid-cols-10">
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
                              className="h-9 cursor-pointer border text-xs font-bold transition-colors"
                              style={{
                                borderColor: active ? '#ff6b4e' : 'rgba(201,150,78,0.28)',
                                backgroundColor: active ? '#73201b' : '#120d16',
                                color: active ? '#ffe2da' : '#a8998d',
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
                        className="gothic-btn h-9 w-9 cursor-pointer text-sm font-bold text-[#f0e0ca] disabled:opacity-35"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {menuTab === 'world' && (
              <div className="grid gap-3.5 lg:grid-cols-[1.45fr_1fr]">
                <div>
                  <div className="mb-2 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                    {t.arena}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ALL_ARENAS.map((style) => {
                      const active = save.settings.arenaStyle === style;
                      return (
                        <button
                          key={style}
                          aria-pressed={active}
                          type="button"
                          onClick={() => {
                            playClick();
                            updateSettings({ arenaStyle: style });
                          }}
                          className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors ${
                            active
                              ? 'gothic-card-active text-[#fff3df]'
                              : 'gothic-card text-[#cbbba8] hover:border-[#e3a858]/60 hover:text-white'
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-bold text-[#f8eedb]">
                            {t.arenas[style].label}
                          </span>
                          <span className="mt-1 text-xs leading-snug text-[#cfc1af]">
                            {t.arenas[style].desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {/* Arena scale + Start wave */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="mb-1.5 text-xs font-bold tracking-[0.16em] text-[#e6b162]">
                        {t.arenaSizeLabel}
                      </div>
                      <div className="flex gap-1.5">
                        {(['classic', 'wide'] as ArenaSize[]).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => {
                              playClick();
                              updateRunConfig({ arenaSize: sz });
                            }}
                            className={`min-h-[40px] flex-1 cursor-pointer border px-2 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                              runConfig.arenaSize === sz
                                ? 'gothic-card-active text-[#fff3df]'
                                : 'gothic-card text-[#cbbba8] hover:text-white'
                            }`}
                          >
                            {sz === 'classic' ? '46 m' : '64 m'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-xs font-bold tracking-[0.16em] text-[#e6b162]">
                        {t.startWaveLabel}
                      </div>
                      <div className="flex gap-1.5">
                        {START_WAVES.map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => {
                              playClick();
                              updateRunConfig({ startWave: w });
                            }}
                            className={`min-h-[40px] flex-1 cursor-pointer border py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                              runConfig.startWave === w
                                ? 'gothic-card-active text-[#fff3df]'
                                : 'gothic-card text-[#cbbba8] hover:text-white'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Weather + Frequent bosses */}
                  <div className="grid grid-cols-[1fr_auto] items-end gap-2.5">
                    <div>
                      <div className="mb-1.5 text-xs font-bold tracking-[0.16em] text-[#e6b162]">
                        {t.weatherLabel}
                      </div>
                      <select
                        value={runConfig.weatherPref}
                        onChange={(e) => {
                          playClick();
                          updateRunConfig({ weatherPref: e.target.value as WeatherPreference });
                        }}
                        className="gothic-inset min-h-[40px] w-full cursor-pointer px-3 py-2 text-xs sm:text-sm font-semibold text-[#f5ebd8] outline-none"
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
                      className={`min-h-[40px] cursor-pointer border px-3.5 py-2 text-xs font-bold tracking-wider transition-colors sm:text-sm ${
                        runConfig.frequentBosses
                          ? 'gothic-card-active border-[#e8724e] text-[#ffdcd0]'
                          : 'gothic-card text-[#bfb09e] hover:text-white'
                      }`}
                    >
                      {t.frequentBosses}: {runConfig.frequentBosses ? t.on : t.off}
                    </button>
                  </div>
                </div>
              </div>
            )}

            </div>
            {/* Keep utility navigation accessible even on short landscape screens. */}
            <div className="menu-utilities flex shrink-0 items-center gap-2 border-t border-[#c9964e]/30 pt-2">
              <div className="menu-utility-scroll ember-scroll flex min-w-0 flex-1 gap-1.5 overflow-x-auto" role="group" aria-label={save.settings.lang==='pl'?'Dodatkowe menu':'More menus'}>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('options');
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.1em] text-[#dfd0bc] transition-colors hover:text-white sm:text-[13px]"
                >
                  <Settings className="h-4 w-4 text-[#e8b464]" /> {t.options}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setAltarOpen(true);
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 border-[#ff8b4a]/60 px-3.5 py-2 text-xs font-bold tracking-[0.1em] text-[#ffd9ae] transition-colors hover:border-[#ffd268] hover:text-white sm:text-[13px]"
                >
                  <Flame className="h-4 w-4 text-[#ff8b4a]" /> {t.altar}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setArmoryOpen(true);
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 border-[#e3a858]/60 px-3.5 py-2 text-xs font-bold tracking-[0.1em] text-[#ffe4b2] transition-colors hover:border-[#ffd268] hover:text-white sm:text-[13px]"
                >
                  <Sparkles className="h-4 w-4 text-[#ffd268]" /> {t.armory}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setLoreOpen(true);
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.1em] text-[#ebdac0] transition-colors hover:text-white sm:text-[13px]"
                >
                  <BookMarked className="h-4 w-4 text-[#e8b464]" /> {t.lore}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('bestiary');
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.1em] text-[#dfd0bc] transition-colors hover:text-white sm:text-[13px]"
                >
                  <BookOpen className="h-4 w-4 text-[#e8b464]" /> {t.bestiary}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('hall');
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.1em] text-[#dfd0bc] transition-colors hover:text-white sm:text-[13px]"
                >
                  <Trophy className="h-4 w-4 text-[#e8b464]" /> {t.hall}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('guide');
                  }}
                  className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-[0.1em] text-[#dfd0bc] transition-colors hover:text-white sm:text-[13px]"
                >
                  <HelpCircle className="h-4 w-4 text-[#e8b464]" /> {t.guide}
                </button>
              </div>
              <span className="hidden shrink-0 text-xs font-medium text-[#bfa992] xl:inline">
                {t.pacts[runConfig.pact].name} · {t.arenaSizes[runConfig.arenaSize]}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Gift / Upgrade selection screen */}
      {phase === 'gift' && hud && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-3 safe-top safe-bottom safe-x sm:p-5">
          <div className="gothic-panel ember-scroll relative max-h-[90dvh] w-[min(980px,96vw)] overflow-y-auto p-4 sm:p-7">
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-3.5 w-3.5 border-l border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-3.5 w-3.5 border-r border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3.5 w-3.5 border-b border-l border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3.5 w-3.5 border-b border-r border-[#f0c478]/85" />

            <div className="text-center">
              <div className="text-xs font-bold tracking-[0.26em] text-[#e8b464] sm:text-sm">
                {hud.giftReason === 'tier' ? t.giftTierSub : t.giftWaveSub}
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold tracking-[0.16em] text-[#faf0de] sm:text-4xl">
                {t.chooseGift}
              </h2>
              <div className="mx-auto mt-2.5 flex w-56 items-center gap-2">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#e8b464]/80" />
                <span className="inline-block h-2 w-2 rotate-45 border border-[#e8b464]" />
                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#e8b464]/80" />
              </div>
            </div>

            <div className="ember-scroll mt-5 grid max-h-[68dvh] grid-cols-1 gap-3.5 overflow-y-auto pr-0.5 md:grid-cols-3 md:gap-4">
              {hud.giftChoices.map((perk: PerkKind, idx) => {
                const info = t.perks[perk];
                const spec = hud.level >= 2 && !hud.specialization ? SPECIALIZATIONS[idx] : null;
                const rank = hud.perks[perk] ?? 0;
                const accent = PERK_ACCENT[perk];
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
                    className="gothic-card group relative flex cursor-pointer flex-col items-start p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:brightness-110"
                    style={{
                      borderColor: readySyns.length > 0 ? `${readySyns[0].accentHex}cc` : `${accent}66`,
                      boxShadow:
                        readySyns.length > 0
                          ? `0 12px 28px rgba(0,0,0,0.75), 0 0 24px ${readySyns[0].accentHex}30, inset 0 1px 0 rgba(255,220,155,0.22)`
                          : `0 12px 28px rgba(0,0,0,0.7), inset 0 1px 0 rgba(244,198,122,0.18)`,
                    }}
                  >
                    {/* Top accent hairline */}
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85 transition-opacity group-hover:opacity-100"
                      style={{
                        background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
                      }}
                    />

                    <div className="flex w-full items-center justify-between text-xs font-bold tracking-[0.14em]">
                      <span style={{ color: accent }}>[{idx + 1}]</span>
                      {rank > 0 ? (
                        <span
                          className="border px-2 py-0.5 text-xs tabular-nums"
                          style={{ borderColor: `${accent}80`, color: '#faf0de' }}
                        >
                          {rank >= GIFT_CAPS[perk] ? 'MAX' : (save.settings.lang === 'pl' ? `RANGA ${rank + 1}/${GIFT_CAPS[perk]}` : `RANK ${rank + 1}/${GIFT_CAPS[perk]}`)}
                        </span>
                      ) : (
                        <span className="text-xs tracking-[0.14em] text-[#b9aa96]">
                          {save.settings.lang === 'pl' ? 'NOWY DAR' : 'NEW GIFT'}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 flex w-full items-center gap-3.5">
                      <PerkGlyph perk={perk} size={62} className="shrink-0 transition-transform duration-150 group-hover:scale-105" />
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-lg font-bold leading-tight tracking-wide text-[#faf0de] sm:text-xl">
                          {info.name}
                        </div>
                        <div
                          className="mt-1.5 h-[2px] w-12 opacity-80"
                          style={{ backgroundColor: accent }}
                        />
                      </div>
                    </div>

                    <p className="mt-3.5 text-sm leading-relaxed text-[#e6dac8] sm:text-[15px]">
                      {info.desc}
                    </p>
                    {spec && <div className="mt-3 w-full border-l-2 border-amber-500 bg-[#352518] px-3 py-2 text-sm text-[#ffe0ac]">
                      <strong>{TALENTS[hud.hero].name[save.settings.lang]}</strong>
                      <div>{spec[save.settings.lang]}</div>
                    </div>}
                    <div className="mt-3 w-full rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-sm font-semibold tabular-nums" style={{ color: accent }}>
                      {giftPreview(perk, rank, save.settings.lang)}
                    </div>

                    {(readySyns.length > 0 || nearSyns.length > 0) && (
                      <div className="mt-3.5 flex w-full flex-col gap-1.5 border-t border-white/12 pt-2.5">
                        {readySyns.slice(0, 2).map((syn) => (
                          <div
                            key={syn.id}
                            className="flex items-center gap-1.5 text-xs font-bold tracking-[0.06em]"
                            style={{ color: syn.accentHex }}
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {save.settings.lang === 'pl' ? 'ODBLOKUJE' : 'UNLOCKS'}: {syn.name[save.settings.lang]}
                            </span>
                          </div>
                        ))}
                        {nearSyns.map((syn) => (
                          <div
                            key={syn.id}
                            className="flex items-center gap-1.5 text-xs tracking-[0.05em] text-[#c7b8a4]"
                          >
                            <span
                              className="inline-block h-2 w-2 shrink-0 rotate-45"
                              style={{ backgroundColor: syn.accentHex }}
                            />
                            <span>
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
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-3 safe-top safe-bottom safe-x sm:p-5">
          <div className="gothic-panel relative w-[min(980px,96vw)] max-h-[92dvh] overflow-y-auto border-[#2e8f7b]/75 p-5 sm:p-7">
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-3.5 w-3.5 border-l border-t border-[#7cf6e0]/75" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-3.5 w-3.5 border-r border-t border-[#7cf6e0]/75" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3.5 w-3.5 border-b border-l border-[#7cf6e0]/75" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3.5 w-3.5 border-b border-r border-[#7cf6e0]/75" />

            <div className="text-center">
              <div className="text-xs font-bold tracking-[0.24em] text-[#5ce3c7] sm:text-sm">
                {t.amuletsLabel} ({hud.amulets.length}/10)
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold tracking-[0.16em] text-[#faf0de] sm:text-4xl">
                {t.chooseAmulet}
              </h2>
              <p className="mt-1.5 text-sm text-[#cbbca8]">{t.amuletSub}</p>
            </div>
            <div className="ember-scroll mt-5 grid max-h-[68dvh] grid-cols-1 gap-3.5 overflow-y-auto md:grid-cols-3 md:gap-4">
              {hud.amuletChoices.map((amId: AmuletId, idx) => {
                const def = AMULET_DEFS[amId];
                const hasPair = Boolean(def.synergyPair && hud.amulets.includes(def.synergyPair));
                const mode = (Object.keys(EVOLUTION) as FocusMode[]).find(m=>EVOLUTION[m]===amId);
                const upgrade = mode ? relicEvolution(mode,2,[amId]) : null;
                const equipped = mode && hud.pickedWeapons.includes(mode);
                return (
                  <button
                    key={amId}
                    type="button"
                    onClick={() => {
                      playClick();
                      engineRef.current?.selectAmulet(amId);
                    }}
                    className="gothic-card group flex cursor-pointer flex-col items-start p-5 text-left transition-all hover:-translate-y-0.5 hover:brightness-110"
                    style={{
                      borderColor: hasPair ? '#ffd166' : `${def.accentHex}85`,
                      boxShadow: hasPair ? `0 0 24px ${def.accentHex}44` : undefined,
                    }}
                  >
                    <div className="flex w-full items-center justify-between text-xs font-bold tracking-[0.14em]">
                      <span style={{ color: def.accentHex }}>[{idx + 1}]</span>
                      {hasPair && (
                        <span className="border border-[#ffd166]/75 bg-[#2a1d0a] px-2 py-0.5 text-xs text-[#ffe39a]">
                          {save.settings.lang === 'pl' ? 'SYNERGIA' : 'SYNERGY'}
                        </span>
                      )}
                    </div>
                    <div className="font-display mt-2.5 text-lg font-bold text-[#faf0de] sm:text-xl">
                      {def.name[save.settings.lang]}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#e6dac8] sm:text-[15px]">
                      {def.desc[save.settings.lang]}
                    </p>
                    {upgrade && mode && <div className="mt-2 w-full border border-[#957044]/70 bg-[#201710] p-2 text-xs leading-relaxed text-[#e6c694]"><strong>{t.focusNames[mode]} · {upgrade.label[save.settings.lang]}</strong><div>{equipped && hud.level>=2 ? (save.settings.lang==='pl'?'AKTYWNE PO WYBORZE':'ACTIVE AFTER CHOICE') : (save.settings.lang==='pl'?'WYMAGA BRONI / POZ. 2':'REQUIRES WEAPON / TIER 2')}</div><div>{upgrade.description[save.settings.lang]}</div></div>}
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
          onVow={vow => engineRef.current?.chooseVow(vow)}
          onFinish={() => engineRef.current?.finishJourney()}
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
          onFinishCamp={(rest) => {
            playClick();
            engineRef.current?.finishCampfire(rest);
          }}
          onSkip={() => {
            playClick();
            engineRef.current?.skipCampfire();
          }}
        />
      )}

      {/* Pause menu */}
      {phase === 'paused' && hud && (
        <div inert={menuCovered} className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 safe-top safe-bottom safe-x">
          <div className="gothic-panel ember-scroll relative max-h-[calc(100dvh-24px)] w-[min(480px,94vw)] overflow-y-auto p-4 text-center sm:p-6">
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

            <h2 className="font-display text-2xl font-bold tracking-[0.2em] text-[#faf0de] sm:text-3xl">
              {t.paused}
            </h2>
            <div className="mt-2 text-sm text-[#d6c6b2] tabular-nums">
              {formatTime(hud.elapsed)} · {t.wave} {hud.wave} · {t.kills}: {hud.kills}
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="gothic-btn-primary font-display min-h-[46px] cursor-pointer py-2.5 text-sm font-bold tracking-[0.16em] text-[#fff6e8] sm:text-base"
              >
                {t.resume}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setAltarOpen(true);
                  }}
                  className="gothic-btn min-h-[44px] cursor-pointer border-[#ff8b4a]/50 py-2 text-xs font-bold tracking-[0.12em] text-[#ffd9b0] sm:text-sm"
                >
                  {t.altar}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setArmoryOpen(true);
                  }}
                  className="gothic-btn min-h-[44px] cursor-pointer border-[#e3a858]/50 py-2 text-xs font-bold tracking-[0.12em] text-[#ffe4b2] sm:text-sm"
                >
                  {t.armory}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setLoreOpen(true);
                  }}
                  className="gothic-btn min-h-[44px] cursor-pointer py-2 text-xs font-semibold tracking-[0.12em] text-[#efe0c8] sm:text-sm"
                >
                  {t.lore}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setModal('options');
                  }}
                  className="gothic-btn min-h-[44px] cursor-pointer py-2 text-xs font-semibold tracking-[0.12em] text-[#efe0c8] sm:text-sm"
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
                className="gothic-btn min-h-[44px] cursor-pointer py-2 text-xs font-semibold tracking-[0.14em] text-[#efe0c8] sm:text-sm"
              >
                {t.guide}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.retireRun()}
                className="min-h-[44px] cursor-pointer border border-[#c94a38]/55 bg-[#24100e] py-2 text-xs font-bold tracking-[0.14em] text-[#ffa594] transition-colors hover:bg-[#361614] sm:text-sm"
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
          <div className="gothic-panel relative flex max-h-[94dvh] w-[min(760px,96vw)] flex-col justify-between gap-2.5 overflow-hidden p-4 text-center sm:gap-3 sm:p-6">
            <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

            {/* Compact Header + Killer + Essence */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9964e]/30 pb-2">
                <div className="text-left">
                  <div className="text-xs font-bold tracking-[0.2em] text-[#e6b162]">
                    {hud.journey.finished ? t.subtitle : t.postMortemTitle}
                  </div>
                  <h2 className="font-display text-xl font-bold tracking-[0.14em] text-[#faf0de] sm:text-2xl">
                    {hud.journey.finished ? (save.settings.lang === 'pl' ? 'ŚWIT NAD PORTEM' : 'DAWN OVER THE HARBOUR') : t.fallen}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {hud.isNewRecord && (
                    <span className="border border-[#f0b464]/75 bg-[#2d1e10] px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-[#ffda82]">
                      {t.newRecord}
                    </span>
                  )}
                  {hud.lastEssenceEarned > 0 && (
                    <span className="inline-flex items-center gap-1.5 border border-[#ff8b4a]/70 bg-[#2a150d] px-3 py-1 text-xs font-bold tracking-[0.1em] text-[#ffdcad] tabular-nums">
                      <Flame className="h-3.5 w-3.5 text-[#ff8b4a]" />
                      +{hud.lastEssenceEarned} {t.essence}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-xs text-[#cbbca8] sm:text-sm">
                <span className="truncate">
                  {hud.journey.finished ? t.narratorLines[hud.journey.vow === 'bind' ? 'home' : 'rest'] : hud.deathReason === 'fall'
                    ? t.deathFall
                    : hud.deathReason === 'retire'
                      ? t.deathRetire
                      : t.deathHp}
                  {hud.postMortem?.lastHitSource && (
                    <span className="ml-1.5 font-semibold text-[#ffa89e]">· {hud.postMortem.lastHitSource}</span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#f0e0ca]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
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
            <div className="grid grid-cols-2 gap-2 text-center tabular-nums sm:grid-cols-4 sm:gap-2.5">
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
                  className="gothic-card px-2.5 py-2 sm:px-3 sm:py-2.5"
                >
                  <div className="truncate text-[11px] font-semibold tracking-[0.1em] text-[#bfb09e]">
                    {cell.label}
                  </div>
                  <div
                    className={`font-display mt-0.5 truncate font-bold ${
                      cell.accent ? 'text-base text-[#faf0de] sm:text-xl' : 'text-sm text-[#efe0ca] sm:text-base'
                    }`}
                  >
                    {cell.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Optional 1-line compact unlock/synergy note */}
            {(recentUnlocks.length > 0 || (hud.postMortem?.activeSynergies.length ?? 0) > 0) && (
              <div className="gothic-inset truncate px-3 py-1.5 text-xs font-medium text-[#ffe5a4]">
                {recentUnlocks.length > 0
                  ? `${t.unlockBanner}: ${recentUnlocks.join(' · ')}`
                  : `${t.synergiesLabel}: ${hud.postMortem!.activeSynergies
                      .map((id) => SYNERGY_MAP[id].name[save.settings.lang])
                      .join(' · ')}`}
              </div>
            )}

            {/* Always-visible Footer Action Buttons (360-412px safe) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={startTrial}
                className="gothic-btn-primary font-display flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-bold tracking-[0.1em] text-[#fff6e8] sm:text-sm"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.restart}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setArmoryOpen(true);
                }}
                className="gothic-btn font-display flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 border-[#e3a858]/60 py-2.5 text-xs font-bold tracking-[0.1em] text-[#ffe4b2] sm:text-sm"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-[#ffd268]" />
                <span className="truncate">{t.armory}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  engineRef.current?.returnToTitle();
                  setMidRunSave(loadMidRunSave());
                }}
                className="gothic-btn font-display flex min-h-[44px] cursor-pointer items-center justify-center py-2.5 text-xs font-bold tracking-[0.1em] text-[#efe0c8] sm:text-sm"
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
        display={hud?.debugInfo}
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
