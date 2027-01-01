import { useState } from 'react';
import { BookMarked, BookOpen, Compass, Lock, X } from 'lucide-react';
import {
  BESTIARY_ORDER,
  LORE_ORDER,
  bestiaryNext,
  bestiaryRank,
  type Lang,
  type LoreChapterId,
  type SaveData,
} from '../game/types';
import { COPY } from '../game/i18n';
import { isLoreUnlocked } from '../game/storage';

interface LoreModalProps {
  open: boolean;
  save: SaveData;
  onClose: () => void;
  onUiClick?: () => void;
}

type ChronicleTab = 'prologue' | 'chapters' | 'bestiary';

export function LoreModal({ open, save, onClose, onUiClick }: LoreModalProps) {
  const [tab, setTab] = useState<ChronicleTab>('prologue');
  const [selected, setSelected] = useState<LoreChapterId>('fall');
  if (!open) return null;

  const lang: Lang = save.settings.lang;
  const t = COPY[lang];
  const unlockedCount = LORE_ORDER.filter((id) => isLoreUnlocked(id, save)).length;
  const activeUnlocked = isLoreUnlocked(selected, save);
  const activeChapter = t.loreChapters[selected];
  const click = () => onUiClick?.();

  return (
    <div data-menu-dialog role="dialog" aria-modal="true" aria-label={t.lore} className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-3 safe-top safe-bottom safe-x sm:p-5">
      <div className="gothic-panel relative flex max-h-[calc(100dvh-24px)] w-[min(920px,96vw)] flex-col">
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9964e]/35 px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <BookMarked className="h-5 w-5 text-[#e8b464]" />
            <h2 className="font-display text-xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-2xl">
              {t.lore}
            </h2>
            <span className="text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#e8c68e] tabular-nums">
              · {unlockedCount} / {LORE_ORDER.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {(
              [
                { id: 'prologue' as ChronicleTab, label: t.chronicleTabPrologue, Icon: Compass },
                { id: 'chapters' as ChronicleTab, label: t.chronicleTabChapters, Icon: BookMarked },
                { id: 'bestiary' as ChronicleTab, label: t.chronicleTabBestiary, Icon: BookOpen },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={tab===id}
                onClick={() => {
                  click();
                  setTab(id);
                }}
                className={`flex min-h-[40px] cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-bold tracking-[0.1em] transition-colors ${
                  tab === id
                    ? 'gothic-card-active text-[#fff3de]'
                    : 'gothic-btn text-[#cbbca7] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#e8b464]" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                click();
                onClose();
              }}
              data-menu-close aria-label={t.close}
              className="gothic-btn ml-1 flex h-10 w-10 cursor-pointer items-center justify-center text-[#dfd0bc] transition-colors hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab 1: Prologue & Journey Goal */}
        {tab === 'prologue' && (
          <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="mx-auto max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e08938]">
                {t.prologueSubtitle}
              </div>
              <h3 className="font-display mt-2 text-2xl font-bold tracking-[0.12em] text-[#f8eedb] sm:text-3xl">
                {t.prologueTitle}
              </h3>
              <div className="my-4 h-px w-28 bg-[#c9964e]/55" />
              <div className="space-y-4 text-sm leading-7 text-[#e3d6c4] sm:text-[15px]">
                {t.prologueBody.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {/* 6 Circles brief itinerary */}
              <div className="mt-6 border-t border-[#c9964e]/30 pt-4">
                <div className="mb-3 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                  {t.arena}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(['hub', 'cathedral', 'corridors', 'port', 'crypt', 'city'] as const).map((loc, idx) => (
                    <div key={loc} className="gothic-card p-3.5">
                      <div className="flex items-center justify-between text-sm font-bold text-[#f7ebd4]">
                        <span className="font-display">
                          {idx + 1}. {t.arenas[loc].label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#cbbca8]">
                        {t.arenas[loc].lore}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Master-detail Lore Chapters */}
        {tab === 'chapters' && (
          <div className="grid flex-1 overflow-hidden md:grid-cols-[280px_1fr]">
            <div className="ember-scroll max-h-[34vh] overflow-y-auto border-b border-[#c9964e]/30 p-3 md:max-h-none md:border-b-0 md:border-r">
              <div className="space-y-2">
                {LORE_ORDER.map((id) => {
                  const unlocked = isLoreUnlocked(id, save);
                  const ch = t.loreChapters[id];
                  const active = selected === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        click();
                        setSelected(id);
                      }}
                      className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'gothic-card-active text-[#fff3de]'
                          : unlocked
                            ? 'gothic-card text-[#e2d4c2] hover:border-[#e3a858]'
                            : 'gothic-inset text-[#8c7e74]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-display text-xs sm:text-sm font-bold tracking-wide">
                          {ch.title}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-[#b5a596]">
                          {unlocked ? ch.subtitle : ch.req}
                        </div>
                      </div>
                      {!unlocked && <Lock className="h-4 w-4 shrink-0 text-[#8c7e74]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-7">
              {activeUnlocked ? (
                <article className="mx-auto max-w-xl">
                  <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e6b162]">
                    {activeChapter.subtitle}
                  </div>
                  <h3 className="font-display mt-2 text-2xl font-bold tracking-[0.12em] text-[#f8eedb] sm:text-3xl">
                    {activeChapter.title}
                  </h3>
                  <div className="my-4 h-px w-24 bg-[#c9964e]/55" />
                  <p className="text-sm leading-7 text-[#e3d6c4] sm:text-[15px] sm:leading-8">
                    {activeChapter.body}
                  </p>
                </article>
              ) : (
                <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
                  <Lock className="h-9 w-9 text-[#8c7e74]" />
                  <div className="font-display mt-3 text-lg font-bold tracking-[0.14em] text-[#c7b7a5]">
                    {t.locked}
                  </div>
                  <div className="mt-1.5 text-xs sm:text-sm text-[#a19184]">{activeChapter.req}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Integrated Bestiary */}
        {tab === 'bestiary' && (
          <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-6">
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {BESTIARY_ORDER.map((kind) => {
                const kills = save.bestiaryKills[kind] ?? 0;
                const info = t.enemies[kind];
                const rank = bestiaryRank(kind, kills);
                const next = bestiaryNext(kind, kills);
                const pct = Math.min(100, (kills / next) * 100);
                return (
                  <div key={kind} className="gothic-card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold tracking-wider text-[#f7ebd4]">
                        {info.name}
                      </span>
                      <span className="text-xs font-semibold tracking-[0.12em] text-[#e8b464]">
                        {kills <= 0 ? t.undiscovered : t.mastery[rank]}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold tracking-[0.1em] text-[#b5a492]">
                      {info.threat}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#dfd3c2]">{info.desc}</p>
                    <div className="mt-2.5 text-xs sm:text-[13px] text-[#f0c584]">
                      <span className="text-[#b5a492]">{t.weakPoint}: </span>
                      {info.weak}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#bfb09e] tabular-nums">
                      <span>{t.killsLabel}</span>
                      <span className="font-semibold text-[#f3e5cd]">
                        {kills} / {next}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#241c2c]">
                      <div className="h-full bg-[#d49a4e]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
