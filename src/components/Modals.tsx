import { BookOpen, HelpCircle, Settings, Trophy, X } from 'lucide-react';
import {
  BESTIARY_ORDER,
  HERO_META,
  bestiaryNext,
  bestiaryRank,
  type ArenaStyle,
  type ControlMode,
  type Difficulty,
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
  save,
  mode,
  difficulty,
  onClose,
  onUpdateSettings,
  onSelectPalette,
  onResetData,
  onUiClick,
}: ModalProps) {
  if (tab === 'none') return null;
  const lang: Lang = save.settings.lang;
  const t = COPY[lang];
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-3 safe-top safe-bottom safe-x sm:p-4">
      <div className="flex max-h-[90dvh] w-[min(720px,96vw)] flex-col border border-[#c9964e]/55 bg-[#0e0a12] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c9964e]/30 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 text-[#e3a858]" />
            <h2 className="font-display text-base font-bold tracking-[0.18em] text-[#f5ebd8] sm:text-lg">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              click();
              onClose();
            }}
            aria-label={t.close}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9964e]/35 text-[#cbbca7] transition-colors hover:border-[#e3a858] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="ember-scroll flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          {tab === 'bestiary' && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {BESTIARY_ORDER.map((kind) => {
                const kills = save.bestiaryKills[kind] ?? 0;
                const info = t.enemies[kind];
                const rank = bestiaryRank(kind, kills);
                const next = bestiaryNext(kind, kills);
                const pct = Math.min(100, (kills / next) * 100);
                return (
                  <div key={kind} className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold tracking-wider text-[#f3e5cd]">
                        {info.name}
                      </span>
                      <span className="text-[10px] font-semibold tracking-[0.14em] text-[#e3a858]">
                        {kills <= 0 ? t.undiscovered : t.mastery[rank]}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#9b8a7d]">
                      {info.threat}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#d2c6b6]">{info.desc}</p>
                    <div className="mt-2 text-[11px] text-[#e8b878]">
                      <span className="text-[#9b8a7d]">{t.weakPoint}: </span>
                      {info.weak}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#a99a8a] tabular-nums">
                      <span>{t.killsLabel}</span>
                      <span>
                        {kills} / {next}
                      </span>
                    </div>
                    <div className="mt-1 h-1 w-full bg-[#241c2c]">
                      <div className="h-full bg-[#c9964e]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'hall' && (
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b8a998]">
                <span>
                  {t.modes[mode].label} · {t.difficulties[difficulty]}
                </span>
                <div className="flex items-center gap-3 tabular-nums text-[#e8b878]">
                  <span>
                    {t.best}: {formatTime(save.bestTime)}
                  </span>
                  <span>
                    {t.bestScore}: {save.bestScore.toLocaleString()}
                  </span>
                </div>
              </div>
              {hallEntries.length === 0 ? (
                <div className="border border-[#c9964e]/20 bg-[#15101b] py-10 text-center text-sm text-[#a69887]">
                  {t.noRecords}
                </div>
              ) : (
                <div className="space-y-2">
                  {hallEntries.map((entry, idx) => {
                    const heroId = entry.hero && HERO_META[entry.hero] ? entry.hero : 'hunter';
                    const heroColor = HERO_META[heroId].accentHex;
                    return (
                      <div
                        key={`${entry.date}-${idx}`}
                        className="flex items-center justify-between border border-[#c9964e]/25 bg-[#15101b] px-4 py-2.5 text-sm tabular-nums"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-display w-5 text-base font-bold text-[#e3a858]">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#f5ebd8]">
                                {formatTime(entry.time)}
                              </span>
                              <span
                                className="border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]"
                                style={{
                                  borderColor: `${heroColor}66`,
                                  color: heroColor,
                                }}
                              >
                                {t.heroes[heroId].name}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#a69887]">
                              {t.wave} {entry.wave} · {entry.date}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-[#e8b86d]">{entry.score}</div>
                          <div className="text-[11px] text-[#a69887]">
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
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#c9964e]">
                    {t.language}
                  </div>
                  <div className="flex gap-2">
                    {(['pl', 'en'] as Lang[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          click();
                          onUpdateSettings({ lang: code });
                        }}
                        className={`flex-1 cursor-pointer border py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                          save.settings.lang === code
                            ? 'border-[#e3a858] bg-[#2a1d14] text-[#f5e7ce]'
                            : 'border-[#c9964e]/25 text-[#a99a8a] hover:text-white'
                        }`}
                      >
                        {code === 'pl' ? 'Polski' : 'English'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#c9964e]">
                    {t.arena}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['hub', 'cathedral', 'corridors', 'port', 'crypt', 'city'] as ArenaStyle[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        title={t.arenas[style].desc}
                        onClick={() => {
                          click();
                          onUpdateSettings({ arenaStyle: style });
                        }}
                        className={`cursor-pointer border px-2 py-1 text-[11px] font-medium transition-colors ${
                          save.settings.arenaStyle === style
                            ? 'border-[#e3a858] bg-[#2a1d14] text-[#f5e7ce]'
                            : 'border-[#c9964e]/20 text-[#a99a8a] hover:text-white'
                        }`}
                      >
                        {t.arenas[style].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Graphics Quality */}
              <div className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                <div className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#c9964e]">
                  {t.quality}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        click();
                        onUpdateSettings({ quality: q });
                      }}
                      className={`cursor-pointer border py-1.5 text-xs font-semibold tracking-wider transition-colors ${
                        save.settings.quality === q
                          ? 'border-[#e3a858] bg-[#2a1d14] text-[#f5e7ce]'
                          : 'border-[#c9964e]/20 text-[#a99a8a] hover:text-white'
                      }`}
                    >
                      {t.qualities[q]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Control Mode (PC / Telefon / Auto) */}
              <div className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                <div className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#c9964e]">
                  {lang === 'pl' ? 'STEROWANIE (PC / TELEFON)' : 'CONTROLS (PC / TOUCH)'}
                </div>
                <div className="grid grid-cols-3 gap-2">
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
                      className={`cursor-pointer border py-1.5 text-xs font-semibold tracking-wider transition-colors ${
                        save.settings.controlMode === opt.id
                          ? 'border-[#e3a858] bg-[#2a1d14] text-[#f5e7ce]'
                          : 'border-[#c9964e]/20 text-[#a99a8a] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 flex justify-between text-xs text-[#e0d4c2] tabular-nums">
                    <span>{lang === 'pl' ? 'Tło / Ambient' : 'Ambient'}</span>
                    <span>{Math.round(save.settings.volume * 100)}%</span>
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

                <label className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 flex justify-between text-xs text-[#e0d4c2] tabular-nums">
                    <span>{t.sfxVolume}</span>
                    <span>{Math.round(save.settings.sfxVolume * 100)}%</span>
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

                <label className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 flex justify-between text-xs text-[#e0d4c2] tabular-nums">
                    <span>{t.sensitivity}</span>
                    <span>{save.settings.sensitivity.toFixed(1)}x</span>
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

                <label className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 flex justify-between text-xs text-[#e0d4c2] tabular-nums">
                    <span>{t.fov}</span>
                    <span>{save.settings.fov}°</span>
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

                <label className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 flex justify-between text-xs text-[#e0d4c2] tabular-nums">
                    <span>{t.screenShake}</span>
                    <span>{Math.round(save.settings.screenShake * 100)}%</span>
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

                <label className="border border-[#c9964e]/25 bg-[#15101b] p-3">
                  <div className="mb-2 flex justify-between text-xs text-[#e0d4c2] tabular-nums">
                    <span>{t.critShake}</span>
                    <span>{Math.round(save.settings.critShake * 100)}%</span>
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
              </div>

              {/* Toggles */}
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { key: 'autoFire' as const, label: t.autoFire, val: save.settings.autoFire },
                  {
                    key: 'aimAssist' as const,
                    label: lang === 'pl' ? 'Aim-Assist (dotyk)' : 'Aim-Assist (touch)',
                    val: save.settings.aimAssist,
                  },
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
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      click();
                      onUpdateSettings({
                        [item.key]: item.key === 'narratorMuted' ? item.val : !item.val,
                      });
                    }}
                    className="flex cursor-pointer items-center justify-between border border-[#c9964e]/25 bg-[#15101b] px-3 py-2 text-xs text-[#e0d4c2] hover:border-[#e3a858]"
                  >
                    <span>{item.label}</span>
                    <span className={item.val ? 'font-bold text-[#6ef6ff]' : 'text-[#8e8074]'}>
                      {item.val ? t.on : t.off}
                    </span>
                  </button>
                ))}
              </div>

              {/* Unlocked gauntlet skins quick summary */}
              <div className="border border-[#c9964e]/25 bg-[#15101b] p-3 text-xs text-[#cbbca7]">
                <div className="text-[10px] font-semibold tracking-[0.16em] text-[#c9964e]">
                  {t.palette}
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-semibold text-[#f3e5cd]">
                    {t.skins[save.armory.skin]?.name} · {t.chromas[save.armory.chroma]?.name}
                  </span>
                  <span className="text-[11px] text-[#a99a8a]">{t.armory}</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    click();
                    onResetData();
                  }}
                  className="cursor-pointer border border-[#c94a38]/50 px-3 py-1.5 text-xs text-[#ff9480] transition-colors hover:bg-[#2a1210]"
                >
                  {t.resetScores}
                </button>
              </div>
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-3">
              <div className="grid gap-1.5 sm:grid-cols-2">
                {t.controls.map(([k, desc]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-3 border border-[#c9964e]/20 bg-[#15101b] px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#e8b86d]">{k}</span>
                    <span className="text-right text-[#d2c6b6]">{desc}</span>
                  </div>
                ))}
              </div>
              <div className="border border-[#c9964e]/25 bg-[#15101b] p-3 text-xs leading-relaxed text-[#cfc3b2]">
                {lang === 'pl'
                  ? '8 unikalnych broni (klawisze 1–8): Sztylety, Lanca, Kosa, Gwiazda Żaru, Kula Burzy, Halabarda Kościana, Pistolety Rtęciowe i Dzwon Zarazy. Każda broń posiada Tryb 1 (LPM), alternatywny Tryb 2 (PPM), magazynek oraz przeładowanie [R]. Na mapie odnajdziesz losowe upuszczone bronie z rzadkościami (Pradawna, Przeklęta) i afiksami (Wampiryczna, Krwawiąca, Solona, Cienia, Żaru) zbierane klawiszem [T]. Pasowa latarnia naftowa [L] rozświetla ciemność i chroni Poczytalność. Perfekcyjny Unik [Shift] w chwili ataku daje spowolnienie czasu i styl; Egzekucja [F] leczy PŻ. Klawisz [F3] pokazuje diagnostykę silnika (domyślny WebGPU z fallbackiem WebGL2 na ustawieniach Ultra).'
                  : '8 unique horror weapons (keys 1–8): Daggers, Lance, Scythe, Ember Star, Storm Orb, Bone Halberd, Mercury Pistols, and Plague Bell. Each features Mode 1 (LMB), Mode 2 (RMB), ammo & Reload [R]. Pick up randomized world weapon drops with Rarities (Ancient, Cursed) and Affixes (Vampiric, Bleeding, Salt, Shadow, Ember) via [T]. The belt lantern [L] pierces the dark and maintains Sanity. Perfect Dodge [Shift] grants slow-mo and style; Execute [F] restores HP. Press [F3] for engine diagnostics (default WebGPU with WebGL2 fallback on Ultra quality).'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
