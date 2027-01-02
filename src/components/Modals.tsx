import { Bestiary } from './Bestiary';
import { useEffect, useRef, useState } from 'react';
import { TALENTS,masteryDetail } from '../game/heroTalents';
import { BindingsEditor } from './Bindings';
import { EVOLUTION, relicEvolution } from '../game/combat';
import { AMULET_MAP } from '../game/synergies';
import { BookOpen, HelpCircle, Settings, Trophy, X } from 'lucide-react';
import {
  FOCUS_ORDER,
  HERO_META,
  HERO_ORDER,
  type ArenaStyle,
  type ControlMode,
  type Difficulty,
  type DebugTelemetry,
  type GameMode,
  type GameSettings,
  type GraphicsQuality,
  type Lang,
  type SaveData,
} from '../game/types';
import { COPY } from '../game/i18n';
import { variantKey } from '../game/storage';
import { formatTime } from './HudOverlay';

export type ModalTab = 'none' | 'bestiary' | 'hall' | 'options' | 'guide';

interface ModalProps {
  tab: ModalTab;
  display?: DebugTelemetry;
  save: SaveData;
  mode: GameMode;
  difficulty: Difficulty;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onSelectPalette: (id: number) => void;
  onResetData: () => void;
  onUiClick?: () => void;
}

export function GameModal({
  tab,
  display,
  save,
  mode,
  difficulty,
  onClose,
  onUpdateSettings,
  onSelectPalette,
  onResetData,
  onUiClick,
}: ModalProps) {
  const [optionsPage,setOptionsPage]=useState<'graphics'|'controls'|'audio'|'general'>('graphics');
  const [confirmReset,setConfirmReset]=useState(false);
  const bodyRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{setConfirmReset(false);if(bodyRef.current)bodyRef.current.scrollTop=0;},[tab,optionsPage]);
  if (tab === 'none') return null;
  const lang: Lang = save.settings.lang;
  const t = COPY[lang];
  const pl = lang === 'pl';
  const maxQuality = save.settings.quality === 'ultra' && save.settings.renderScale === 1.5;
  const hallEntries = save.hallOfFame[variantKey(mode, difficulty)] ?? [];

  const title =
    tab === 'bestiary'
      ? t.bestiary
      : tab === 'hall'
        ? t.hall
        : tab === 'options'
          ? t.options
          : t.guide;

  const Icon =
    tab === 'bestiary'
      ? BookOpen
      : tab === 'hall'
        ? Trophy
        : tab === 'options'
          ? Settings
          : HelpCircle;

  const click = () => onUiClick?.();

  return (
    <div data-menu-dialog role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 safe-top safe-bottom safe-x sm:p-5">
      <div className={`gothic-panel relative flex max-h-[calc(100dvh-24px)] w-[min(920px,96vw)] flex-col ${tab === 'bestiary' ? 'folio-panel' : ''}`}>
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c9964e]/35 px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <Icon className="h-5 w-5 text-[#e8b464]" />
            <h2 className="font-display text-xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-2xl">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              click();
              onClose();
            }}
            data-menu-close aria-label={t.close}
            className="gothic-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#dfd0bc] transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {tab==='options'&&<div className="grid shrink-0 grid-cols-4 gap-1 border-b border-[#c9964e]/35 px-3 py-2" role="group" aria-label={lang==='pl'?'Kategorie ustawień':'Settings categories'}>
          {(['graphics','controls','audio','general'] as const).map(page=><button type="button" key={page} aria-pressed={optionsPage===page} data-options-page={page}
            onClick={()=>{click();setOptionsPage(page);}} className={`min-h-[44px] px-1 text-[11px] font-bold sm:text-sm ${optionsPage===page?'gothic-card-active text-[#fff3de]':'gothic-btn text-[#cbbca7]'}`}>
            {({graphics:lang==='pl'?'Grafika':'Graphics',controls:lang==='pl'?'Sterowanie':'Controls',audio:lang==='pl'?'Dźwięk':'Audio',general:lang==='pl'?'Ogólne':'General'})[page]}
          </button>)}
        </div>}
        {/* Body */}
        <div ref={bodyRef} className={tab === 'bestiary' ? 'ember-scroll folio-scroll overflow-y-auto' : 'ember-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5'}>
          {tab === 'bestiary' && <Bestiary save={save} click={click}/>}
          {tab === 'hall' && (
            <div>
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-sm text-[#cbbca8]">
                <span>
                  {t.modes[mode].label} · {t.difficulties[difficulty]}
                </span>
                <div className="flex items-center gap-4 tabular-nums text-[#f0c584]">
                  <span>
                    {t.best}: {formatTime(save.bestTime)}
                  </span>
                  <span>
                    {t.bestScore}: {save.bestScore.toLocaleString()}
                  </span>
                </div>
              </div>
              {hallEntries.length === 0 ? (
                <div className="gothic-card py-12 text-center text-base text-[#bfb09e]">
                  {t.noRecords}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {hallEntries.map((entry, idx) => {
                    const heroId = entry.hero && HERO_META[entry.hero] ? entry.hero : 'hunter';
                    const heroColor = HERO_META[heroId].accentHex;
                    return (
                      <div
                        key={`${entry.date}-${idx}`}
                        className="gothic-card flex items-center justify-between px-4 py-3 text-sm sm:text-base tabular-nums"
                      >
                        <div className="flex items-center gap-3.5">
                          <span className="font-display w-6 text-lg font-bold text-[#e8b464]">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-bold text-[#f8eedb]">
                                {formatTime(entry.time)}
                              </span>
                              <span
                                className="text-xs font-semibold uppercase tracking-[0.12em]"
                                style={{ color: heroColor }}
                              >
                                · {t.heroes[heroId].name}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs text-[#bfb09e]">
                              {t.wave} {entry.wave} · {entry.date}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-[#f0c578]">{entry.score}</div>
                          <div className="text-xs text-[#bfb09e]">
                            {t.kills}: {entry.kills}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'options' && (
            <div className="space-y-4">
              {/* Language & Arena style */}
              {optionsPage==='general'&&<div className="grid gap-3.5 sm:grid-cols-2">
                <div className="gothic-card p-4">
                  <div className="mb-2.5 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                    {t.language}
                  </div>
                  <div className="flex gap-2.5">
                    {(['pl', 'en'] as Lang[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          click();
                          onUpdateSettings({ lang: code });
                        }}
                        className={`min-h-[42px] flex-1 cursor-pointer border px-3 py-2 text-sm font-semibold uppercase tracking-wider transition-colors ${
                          save.settings.lang === code
                            ? 'gothic-card-active text-[#fff3de]'
                            : 'gothic-inset text-[#cbbca7] hover:border-[#e3a858]/60 hover:text-white'
                        }`}
                      >
                        {code === 'pl' ? 'Polski' : 'English'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gothic-card p-4">
                  <div className="mb-2.5 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                    {t.arena}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['hub', 'cathedral', 'corridors', 'port', 'crypt', 'city'] as ArenaStyle[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        title={t.arenas[style].desc}
                        onClick={() => {
                          click();
                          onUpdateSettings({ arenaStyle: style });
                        }}
                        className={`min-h-[40px] cursor-pointer border px-2.5 py-2 text-xs sm:text-[13px] font-semibold transition-colors ${
                          save.settings.arenaStyle === style
                            ? 'gothic-card-active text-[#fff3de]'
                            : 'gothic-inset text-[#cbbca7] hover:border-[#e3a858]/60 hover:text-white'
                        }`}
                      >
                        {t.arenas[style].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>}

              {optionsPage==='graphics'&&<>
              {/* Graphics Quality */}
              <div className="gothic-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold tracking-widest text-[#e6b162]">{t.quality}</div>
                    {display && <div className="mt-1 text-sm tabular-nums text-[#f3e7d2]" aria-live="polite">
                      {display.backend} · {display.width} × {display.height}
                      {display.software && (pl ? ' · Tryb programowy' : ' · Software renderer')}
                    </div>}
                  </div>
                  <button type="button" className="gothic-btn-primary min-h-[44px] px-4 text-sm font-bold text-[#fff2ce]"
                    aria-pressed={maxQuality} onClick={() => {click(); onUpdateSettings({quality:'ultra', renderScale:1.5});}}>
                    {maxQuality && '✓ '}{pl ? 'Maksymalna jakość' : 'Maximum quality'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      aria-pressed={save.settings.quality === q}
                      type="button"
                      onClick={() => {
                        click();
                        onUpdateSettings({ quality: q });
                      }}
                      className={`min-h-[42px] cursor-pointer border px-3 py-2 text-xs sm:text-sm font-semibold tracking-wider transition-colors ${
                        save.settings.quality === q
                          ? 'gothic-card-active text-[#fff3de]'
                          : 'gothic-inset text-[#cbbca7] hover:border-[#e3a858]/60 hover:text-white'
                      }`}
                    >
                      {t.qualities[q]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="gothic-card p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wider text-[#e6b162]">{pl ? 'SKALA RENDEROWANIA' : 'RENDER SCALE'}</span>
                  <button type="button" aria-pressed={save.settings.autoDpr}
                    className="gothic-btn min-h-[42px] px-3 text-xs font-semibold text-[#f3dbb3]"
                    onClick={() => {click(); onUpdateSettings({autoDpr:!save.settings.autoDpr});}}>
                    {t.autoDpr} · {save.settings.autoDpr ? t.on : t.off}
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {[.7,.85,1,1.25,1.5].map(scale=><button key={scale} type="button" aria-pressed={save.settings.renderScale === scale} className={'min-h-[40px] border text-xs font-semibold '+(Math.abs(save.settings.renderScale-scale)<.01?'gothic-card-active text-[#fff3de]':'gothic-inset text-[#cbbca7]')} onClick={()=>{click();onUpdateSettings({renderScale:scale});}}>{Math.round(scale*100)}%</button>)}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#d3c5b3]">
                  {save.settings.autoDpr
                    ? pl ? 'Gra startuje od wybranego maksimum. Gdy płynność spada, obniża rozdzielczość sceny i stopniowo ją przywraca. Interfejs pozostaje ostry.'
                         : 'Start at the selected ceiling. The game scales the scene down under load and restores detail as performance recovers. The interface stays sharp.'
                    : pl ? 'Stała skala obrazu. Przy spadkach płynności włącz automatyczne skalowanie.'
                         : 'Fixed render scale. Enable automatic scaling if frame rates drop.'}
                  {' '}{pl ? 'Rozdzielczość ogranicza budżet pikseli urządzenia.' : 'The device pixel budget limits output resolution.'}
                </p>
              </div>

              </>}
              {/* Control Mode (PC / Telefon / Auto) */}
              {optionsPage==='controls'&&<div className="gothic-card p-4">
                <div className="mb-2.5 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                  {lang === 'pl' ? 'STEROWANIE (PC / TELEFON)' : 'CONTROLS (PC / TOUCH)'}
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'auto', label: lang === 'pl' ? 'Auto' : 'Auto' },
                      { id: 'pc', label: 'PC' },
                      { id: 'touch', label: lang === 'pl' ? 'Telefon' : 'Touch' },
                    ] as Array<{ id: ControlMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        click();
                        onUpdateSettings({ controlMode: opt.id });
                      }}
                      className={`min-h-[42px] cursor-pointer border px-3 py-2 text-xs sm:text-sm font-semibold tracking-wider transition-colors ${
                        save.settings.controlMode === opt.id
                          ? 'gothic-card-active text-[#fff3de]'
                          : 'gothic-inset text-[#cbbca7] hover:border-[#e3a858]/60 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              }
              {/* Sliders */}
              {(optionsPage!=='general')&&<div className="grid gap-3.5 sm:grid-cols-2">
                <label hidden={optionsPage!=='audio'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{lang === 'pl' ? 'Głośność główna' : 'Master volume'}</span>
                    <span className="font-mono-num text-[#f0c578]">{Math.round(save.settings.masterVolume * 100)}%</span>
                  </div>
                  <input type="range" min={0} max={1} step={0.05} value={save.settings.masterVolume} onChange={(e) => onUpdateSettings({masterVolume:Number(e.target.value)})} className="ember-range" />
                </label>
                <label hidden={optionsPage!=='audio'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{lang === 'pl' ? 'Tło / Ambient' : 'Ambient'}</span>
                    <span className="font-mono-num text-[#f0c578]">
                      {Math.round(save.settings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.volume}
                    onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>
                <label className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{lang === 'pl' ? 'Głos narratora' : 'Narrator voice'}</span>
                    <span className="font-mono-num text-[#f0c578]">
                      {Math.round(save.settings.voiceVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.voiceVolume}
                    onChange={(e) => onUpdateSettings({ voiceVolume: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>

                <label hidden={optionsPage!=='audio'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{t.sfxVolume}</span>
                    <span className="font-mono-num text-[#f0c578]">
                      {Math.round(save.settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.sfxVolume}
                    onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>

                <label hidden={optionsPage!=='controls'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{t.sensitivity}</span>
                    <span className="font-mono-num text-[#f0c578]">
                      {save.settings.sensitivity.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.4}
                    step={0.1}
                    value={save.settings.sensitivity}
                    onChange={(e) => onUpdateSettings({ sensitivity: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>

                <label hidden={optionsPage!=='graphics'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{t.fov}</span>
                    <span className="font-mono-num text-[#f0c578]">{save.settings.fov}°</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={105}
                    step={1}
                    value={save.settings.fov}
                    onChange={(e) => onUpdateSettings({ fov: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>

                <label hidden={optionsPage!=='graphics'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{t.screenShake}</span>
                    <span className="font-mono-num text-[#f0c578]">
                      {Math.round(save.settings.screenShake * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={save.settings.screenShake}
                    onChange={(e) => onUpdateSettings({ screenShake: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>

                <label hidden={optionsPage!=='graphics'} className="gothic-card p-4">
                  <div className="mb-2.5 flex justify-between text-sm font-medium text-[#f2e6d4] tabular-nums">
                    <span>{t.critShake}</span>
                    <span className="font-mono-num text-[#f0c578]">
                      {Math.round(save.settings.critShake * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={save.settings.critShake}
                    onChange={(e) => onUpdateSettings({ critShake: Number(e.target.value) })}
                    className="ember-range"
                  />
                </label>
              </div>}

              {optionsPage==='controls'&&<BindingsEditor pl={lang === 'pl'} bindings={save.settings.bindings} update={bindings => onUpdateSettings({bindings})} />}
              {/* Toggles */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { key: 'autoFire' as const, label: t.autoFire, val: save.settings.autoFire },
                  {
                    key: 'aimAssist' as const,
                    label: lang === 'pl' ? 'Aim-Assist (dotyk)' : 'Aim-Assist (touch)',
                    val: save.settings.aimAssist,
                  },
                  { key: 'showEnemyHealth' as const, label: pl ? 'Paski zdrowia wrogów' : 'Enemy health bars', val: save.settings.showEnemyHealth },
                  { key: 'showRadar' as const, label: t.showRadar, val: save.settings.showRadar },
                  {
                    key: 'showDamageNumbers' as const,
                    label: t.showDamageNumbers,
                    val: save.settings.showDamageNumbers,
                  },
                  { key: 'invertY' as const, label: t.invertY, val: save.settings.invertY },
                  {
                    key: 'reduceMotion' as const,
                    label: t.reduceMotion,
                    val: save.settings.reduceMotion,
                  },
                  {
                    key: 'narratorMuted' as const,
                    label: t.narratorLabel,
                    val: !save.settings.narratorMuted,
                  },
                ].filter(item=>optionsPage===(
                  item.key==='narratorMuted'?'audio':item.key==='reduceMotion'||item.key==='showRadar'||item.key==='showEnemyHealth'||item.key==='showDamageNumbers'?'graphics':'controls'
                )).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      click();
                      onUpdateSettings({
                        [item.key]: item.key === 'narratorMuted' ? item.val : !item.val,
                      });
                    }}
                    className="gothic-card flex min-h-[44px] cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium text-[#efe4d2] transition-colors hover:border-[#e3a858]"
                  >
                    <span>{item.label}</span>
                    <span
                      className={`shrink-0 font-bold tracking-wider ${
                        item.val ? 'text-[#6ef6ff]' : 'text-[#a39386]'
                      }`}
                    >
                      {item.val ? t.on : t.off}
                    </span>
                  </button>
                ))}
              </div>

              {/* Unlocked gauntlet skins quick summary */}
              {optionsPage==='general'&&<>
              <div className="gothic-card p-4 text-sm text-[#d6c6b2]">
                <div className="text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                  {t.palette}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#f8eedb]">
                    {t.skins[save.armory.skin]?.name} · {t.chromas[save.armory.chroma]?.name}
                  </span>
                  <span className="text-xs text-[#b5a492]">{t.armory}</span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    click();
                    setConfirmReset(true);
                  }}
                  className="min-h-[42px] cursor-pointer border border-[#c94a38]/60 bg-[#230e0d] px-4 py-2 text-xs sm:text-sm font-semibold text-[#ffa08e] transition-colors hover:bg-[#381613]"
                >
                  {t.resetScores}
                </button>
              </div>
              {confirmReset&&<div className="gothic-card border-[#c94a38] p-3" role="alert">
                <p className="text-sm text-[#ffc3af]">{lang==='pl'?'Usunąć cały lokalny postęp, rekordy i zapis próby? Tego nie można cofnąć.':'Delete local progress, records and checkpoint? This cannot be undone.'}</p>
                <div className="mt-2 flex gap-2"><button type="button" onClick={()=>setConfirmReset(false)} className="gothic-btn min-h-[44px] flex-1">{lang==='pl'?'Anuluj':'Cancel'}</button>
                  <button type="button" onClick={()=>{setConfirmReset(false);onResetData();}} className="gothic-btn-primary min-h-[44px] flex-1">{lang==='pl'?'Usuń zapis':'Delete save'}</button></div>
              </div>}
              </>}
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-2">
                {t.controls.map(([k, desc]) => (
                  <div
                    key={k}
                    className="gothic-card flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm"
                  >
                    <span className="font-bold text-[#f0c074]">{k}</span>
                    <span className="text-right text-[#e2d6c5]">{desc}</span>
                  </div>
                ))}
              </div>
              <div className="gothic-card p-4 text-sm text-[#dfd3c2]">
                <h3 className="mb-2 text-[#efba76]">{lang==='pl'?'Mistrzostwo klas w podejściu':'Class mastery during a run'}</h3>
                <p className="mb-2 text-xs text-[#b8a795]">{lang==='pl'?'Ranga II po 3, III po 7 naturalnych aktywacjach talentu. Relikty mogą odnowić efekt, ale nie podnoszą rangi.':'Rank II at 3 and III at 7 natural triggers. Relics can refresh the effect but do not grant rank.'}</p>
                {HERO_ORDER.map(hero=><div key={hero} className="border-t border-[#594435]/60 py-2"><strong className="text-[#e7c58c]">{TALENTS[hero].name[lang]}</strong><div className="text-xs">{TALENTS[hero].effect[lang]}</div><div className="text-xs text-[#92f5dc]">I: {masteryDetail(hero,0,lang)} → III: {masteryDetail(hero,7,lang)}</div></div>)}
              </div>
              <div className="gothic-card p-4 text-sm leading-relaxed text-[#dfd3c2]">
                <h3 className="mb-2 text-[#efba76]">{lang === 'pl' ? 'Ewolucje od poziomu 2' : 'Evolutions at level 2'}</h3>
                <p className="mb-2 text-xs text-[#b8a795]">{lang==='pl'?'Relikt od poziomu 2: +10% obrażeń LPM, nowe działanie PPM zamiast ogólnego wzmocnienia. Mistrzostwo Celność + Szybkostrzelność nie kumuluje się z tą premią.':'Relic from tier 2: +10% LMB damage, transformed RMB replaces the generic boost. Focus + Quickfire mastery does not stack.'}</p>
                {FOCUS_ORDER.map(mode => <div key={mode} className="border-t border-[#594435]/60 py-2"><div className="font-semibold text-[#ebc88e]">{t.focusNames[mode]} + {AMULET_MAP[EVOLUTION[mode]].name[lang]} → {relicEvolution(mode,2,[EVOLUTION[mode]])?.label[lang]}</div><div className="text-xs text-[#d3c4b2]">{relicEvolution(mode,2,[EVOLUTION[mode]])?.description[lang]}</div></div>)}
              </div>
              <div className="gothic-card p-4 text-sm leading-relaxed text-[#dfd3c2]">
                {lang === 'pl'
                  ? 'Zaczynasz z bronią klasy. Drugie miejsce uzupełniasz zrzutem. Przy pełnym ekwipunku T wymienia aktywną broń. Dostępne bronie to Sztylety, Lanca, Kosa, Gwiazda Żaru, Kula Burzy, Halabarda Kościana, Pistolety Rtęciowe i Dzwon Zarazy. Każda broń posiada Tryb 1 (LPM), alternatywny Tryb 2 (PPM), magazynek oraz przeładowanie [R]. Na mapie odnajdziesz losowe upuszczone bronie z rzadkościami (Pradawna, Przeklęta) i afiksami (Wampiryczna, Krwawiąca, Solona, Cienia, Żaru) zbierane klawiszem [T]. Pasowa latarnia naftowa [L] rozświetla ciemność i chroni Poczytalność. Perfekcyjny Unik [Shift] w chwili ataku daje spowolnienie czasu i styl. Po 70 zabójstwach specjalny atak i dobicie działają automatycznie. Klawisz [F3] pokazuje diagnostykę silnika (domyślny WebGPU z fallbackiem WebGL2 na ustawieniach Ultra).'
                  : 'Start with your class weapon. Pick up a second weapon. When full, T replaces the active one. Available weapons include Daggers, Lance, Scythe, Ember Star, Storm Orb, Bone Halberd, Mercury Pistols, and Plague Bell. Each features Mode 1 (LMB), Mode 2 (RMB), ammo & Reload [R]. Pick up randomized world weapon drops with Rarities (Ancient, Cursed) and Affixes (Vampiric, Bleeding, Salt, Shadow, Ember) via [T]. The belt lantern [L] pierces the dark and maintains Sanity. Perfect Dodge [Shift] grants slow-mo and style. Specials and finishers fire automatically after 70 kills. Press [F3] for engine diagnostics (default WebGPU with WebGL2 fallback on Ultra quality).'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
