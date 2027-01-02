import { Flame, RotateCcw, Shield, Sparkles, X } from 'lucide-react';
import {
  SKILL_BRANCH_NODES,
  SKILL_BRANCH_ORDER,
  SKILL_NODES,
  type Lang,
  type SaveData,
  type SkillBranchId,
  type SkillNodeId,
} from '../game/types';
import { COPY } from '../game/i18n';
import { skillNodeCost, totalSkillRanks, totalSkillSpent } from '../game/storage';

function skillProgress(id: SkillNodeId, rank: number, lang: Lang) {
  const pl = lang === 'pl';
  const step = (value: (r:number) => string) => rank >= SKILL_NODES[id].maxRank
    ? value(rank) : value(rank) + ' → ' + value(rank + 1);
  const pct = (n: number) => step(r => (n*r) + '%');
  switch (id) {
    case 'emberEdge': return (pl?'LPM ':'LMB ') + pct(6) + (pl?' · Fala ':' · Wave ') + pct(8);
    case 'cruelFocus': return (pl?'Obrażenia krytyczne ':'Crit damage ') + pct(12);
    case 'executioner': return (pl?'Premia dobicia ':'Execute bonus ') + pct(25);
    case 'ironVessel': return 'Max HP +' + step(r => String(15*r));
    case 'bloodTithe': return step(r => !r ? '—' : (pl?'1 PŻ co ':'1 HP per ') + (7-r) + (pl?' zab.':' kills'));
    case 'wardborn': return (pl?'Tarcze z drzewka ':'Tree wards ') + step(String) + (pl?' · Cnota ':' · Virtue ') + step(r => (20 + 5*r) + '%');
    case 'windstep': return (pl?'Ruch ':'Speed ') + pct(5) + (pl?' · Odnowienie ':' · Dash CD ') + pct(-8);
    case 'soulMagnet': return (pl?'Zasięg ':'Range ') + pct(18) + (pl?' · Wynik ':' · Score ') + pct(10);
    case 'relicEcho': return (pl?'Czas ':'Duration ') + pct(20) + (pl?' · Odstęp ':' · Interval ') + pct(-15);
  }
}

interface SkillTreeModalProps {
  open: boolean;
  save: SaveData;
  onClose: () => void;
  onUpgradeNode: (nodeId: SkillNodeId) => void;
  onResetTree: () => void;
  onUiClick?: () => void;
}

const BRANCH_ICONS: Record<SkillBranchId, typeof Flame> = {
  wrath: Flame,
  vitality: Shield,
  arcana: Sparkles,
};

const BRANCH_ACCENT: Record<SkillBranchId, string> = {
  wrath: '#ff6e3a',
  vitality: '#e6584c',
  arcana: '#46efff',
};

export function SkillTreeModal({
  open,
  save,
  onClose,
  onUpgradeNode,
  onResetTree,
  onUiClick,
}: SkillTreeModalProps) {
  if (!open) return null;
  const lang: Lang = save.settings.lang;
  const t = COPY[lang];
  const tree = save.skillTree;
  const spent = totalSkillSpent(tree);
  const ranks = totalSkillRanks(tree);
  const click = () => onUiClick?.();

  return (
    <div data-menu-dialog role="dialog" aria-modal="true" aria-label={t.altar} className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-3 safe-top safe-bottom safe-x sm:p-5">
      <div className="gothic-panel relative flex max-h-[calc(100dvh-24px)] w-[min(940px,96vw)] flex-col">
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9964e]/35 px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-[#ffd268]" />
            <h2 className="font-display text-xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-2xl">
              {t.altar}
            </h2>
            <span className="text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#cbbca7] tabular-nums">
              · {ranks}/27
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="gothic-inset px-3.5 py-1.5 text-xs sm:text-sm font-bold tracking-[0.12em] text-[#ffe196] tabular-nums">
              {t.essence}: {save.essence.toLocaleString()}
            </div>
            {spent > 0 && (
              <button
                type="button"
                onClick={() => {
                  click();
                  onResetTree();
                }}
                title={t.respec}
                className="gothic-btn flex min-h-[40px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold tracking-[0.1em] text-[#efe4d2] transition-colors hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.respec}</span>
              </button>
            )}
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
        </div>

        {/* 3-Branch Skill Tree Grid */}
        <div className="ember-scroll flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          <div className="grid gap-4 md:grid-cols-3">
            {SKILL_BRANCH_ORDER.map((branch) => {
              const Icon = BRANCH_ICONS[branch];
              const accent = BRANCH_ACCENT[branch];
              const bCopy = t.skillBranches[branch];
              const nodes = SKILL_BRANCH_NODES[branch];

              return (
                <div key={branch} className="gothic-card flex flex-col p-4">
                  <div className="border-b border-[#c9964e]/25 pb-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" style={{ color: accent }} />
                      <h3
                        className="font-display text-sm font-bold tracking-[0.14em]"
                        style={{ color: accent }}
                      >
                        {bCopy.name}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-[13px] leading-snug text-[#bfb09e]">
                      {bCopy.desc}
                    </p>
                  </div>

                  <div className="mt-3.5 flex flex-col">
                    {nodes.map((nodeId, idx) => {
                      const meta = SKILL_NODES[nodeId];
                      const copy = t.skillNodes[nodeId];
                      const currentRank = tree[nodeId] ?? 0;
                      const isMax = currentRank >= meta.maxRank;
                      const prereqMet = !meta.requires || (tree[meta.requires] ?? 0) >= 1;
                      const cost = skillNodeCost(nodeId, currentRank);
                      const canBuy = prereqMet && !isMax && save.essence >= cost;

                      return (
                        <div key={nodeId} className="flex flex-col">
                          {idx > 0 && (
                            <div
                              className="mx-auto h-4 w-0.5"
                              style={{
                                backgroundColor: prereqMet ? `${accent}aa` : 'rgba(201,150,78,0.22)',
                              }}
                            />
                          )}
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              click();
                              onUpgradeNode(nodeId);
                            }}
                            className={`flex min-h-[44px] flex-col items-start border p-3.5 text-left transition-colors ${
                              isMax
                                ? 'gothic-card-active cursor-default'
                                : canBuy
                                  ? 'gothic-card cursor-pointer hover:border-[#ffd268]'
                                  : 'gothic-inset cursor-not-allowed opacity-65'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="font-display text-sm font-bold tracking-wider text-[#f8eedb]">
                                {copy.name}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {Array.from({ length: meta.maxRank }).map((_, rIdx) => (
                                  <span
                                    key={rIdx}
                                    className="h-2.5 w-2.5 rotate-45 border"
                                    style={{
                                      borderColor:
                                        rIdx < currentRank ? accent : 'rgba(201,150,78,0.38)',
                                      backgroundColor: rIdx < currentRank ? accent : 'transparent',
                                    }}
                                  />
                                ))}
                              </div>
                            </div>

                            <p className="mt-1.5 text-xs leading-relaxed text-[#d6c8b6]">
                              {copy.desc}
                            </p>

                            <div className="mt-2.5 flex w-full items-center justify-between gap-2 text-xs font-semibold">
                              <span className="text-[#96ddcb] tabular-nums">{skillProgress(nodeId,currentRank,lang)}</span>
                              {isMax ? (
                                <span className="text-[#ffd268]">MAX</span>
                              ) : !prereqMet ? (
                                <span className="text-[#9e8e80]">{t.requiresPrev}</span>
                              ) : (
                                <span
                                  className={`font-mono-num tabular-nums ${
                                    save.essence >= cost ? 'text-[#ffe196]' : 'text-[#c27b70]'
                                  }`}
                                >
                                  {cost} {t.essence}
                                </span>
                              )}
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
