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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-4">
      <div className="flex max-h-[88vh] w-[min(900px,96vw)] flex-col border border-[#c9964e]/60 bg-[#0d0911] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9964e]/30 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-4 w-4 text-[#e3a858]" />
            <h2 className="font-display text-base font-bold tracking-[0.18em] text-[#f5ebd8] sm:text-lg">
              {t.lore}
            </h2>
            <span className="border border-[#c9964e]/30 bg-[#17111e] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#e8c68e] tabular-nums">
              {unlockedCount} / {LORE_ORDER.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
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
                onClick={() => {
                  click();
                  setTab(id);
                }}
                className={`flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] transition-colors ${
                  tab === id
                    ? 'border-[#e3a858] bg-[#2a1a12] text-[#f7ebd8]'
                    : 'border-[#c9964e]/25 bg-[#15101b] text-[#b4a593] hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3 text-[#e3a858]" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                click();
                onClose();
              }}
              className="ml-1 flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9964e]/35 text-[#cbbca7] transition-colors hover:border-[#e3a858] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab 1: Prologue & Journey Goal */}
        {tab === 'prologue' && (
          <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="mx-auto max-w-2xl">
              <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#d47a28]">
                {t.prologueSubtitle}
              </div>
              <h3 className="font-display mt-2 text-2xl font-bold tracking-[0.12em] text-[#f5ebd8] sm:text-3xl">
                {t.prologueTitle}
              </h3>
              <div className="my-4 h-px w-28 bg-[#c9964e]/55" />
              <div className="space-y-4 text-sm leading-7 text-[#ddd1bf] sm:text-[15px]">
                {t.prologueBody.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {/* 6 Circles brief itinerary */}
              <div className="mt-6 border-t border-[#c9964e]/25 pt-4">
                <div className="mb-2.5 text-[10px] font-semibold tracking-[0.22em] text-[#c9964e]">
                  {t.arena}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(['hub', 'cathedral', 'corridors', 'port', 'crypt', 'city'] as const).map((loc, idx) => (
                    <div key={loc} className="border border-[#c9964e]/22 bg-[#140f1a] p-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#f3e5cd]">
                        <span className="font-display">
                          {idx + 1}. {t.arenas[loc].label}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#b4a694]">{t.arenas[loc].lore}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Master-detail Lore Chapters */}
        {tab === 'chapters' && (
          <div className="grid flex-1 overflow-hidden md:grid-cols-[270px_1fr]">
            <div className="ember-scroll max-h-[34vh] overflow-y-auto border-b border-[#c9964e]/25 p-3 md:max-h-none md:border-b-0 md:border-r">
              <div className="space-y-1.5">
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
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#e3a858] bg-[#261a14] text-[#f7ebd8]'
                          : unlocked
                            ? 'border-[#c9964e]/20 bg-[#15101b] text-[#d6c8b6] hover:border-[#c9964e]/55'
                            : 'border-[#c9964e]/12 bg-[#100c14] text-[#7c6f65]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-display text-xs font-bold tracking-wide">
                          {ch.title}
                        </div>
                        <div className="truncate text-[9.5px] text-[#9c8d80]">
                          {unlocked ? ch.subtitle : ch.req}
                        </div>
                      </div>
                      {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-[#7c6f65]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-7">
              {activeUnlocked ? (
                <article className="mx-auto max-w-xl">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#c9964e]">
                    {activeChapter.subtitle}
                  </div>
                  <h3 className="font-display mt-2 text-2xl font-bold tracking-[0.12em] text-[#f5ebd8] sm:text-3xl">
                    {activeChapter.title}
                  </h3>
                  <div className="my-4 h-px w-24 bg-[#c9964e]/55" />
                  <p className="text-sm leading-7 text-[#ddd1bf] sm:text-[15px] sm:leading-8">
                    {activeChapter.body}
                  </p>
                </article>
              ) : (
                <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
                  <Lock className="h-8 w-8 text-[#7c6f65]" />
                  <div className="font-display mt-3 text-base font-bold tracking-[0.16em] text-[#b4a593]">
                    {t.locked}
                  </div>
                  <div className="mt-1.5 text-xs text-[#8f8074]">{activeChapter.req}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Integrated Bestiary */}
        {tab === 'bestiary' && (
          <div className="ember-scroll flex-1 overflow-y-auto p-4 sm:p-5">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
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
          </div>
        )}
      </div>
    </div>
  );
}
