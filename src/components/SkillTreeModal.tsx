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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-4">
      <div className="flex max-h-[90vh] w-[min(920px,96vw)] flex-col border border-[#c9964e]/60 bg-[#0d0911] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9964e]/30 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#ffd268]" />
            <h2 className="font-display text-base font-bold tracking-[0.18em] text-[#f5ebd8] sm:text-lg">
              {t.altar}
            </h2>
            <span className="border border-[#c9964e]/30 bg-[#17111e] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#cbbca7] tabular-nums">
              {ranks}/27
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="border border-[#ffd268]/50 bg-[#23180c] px-3 py-1 text-xs font-bold tracking-[0.14em] text-[#ffe196] tabular-nums">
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
                className="flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/35 bg-[#15101b] px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-[#e6d6bc] transition-colors hover:border-[#ffd268] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">{t.respec}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                click();
                onClose();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9964e]/35 text-[#cbbca7] transition-colors hover:border-[#e3a858] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3-Branch Skill Tree Grid */}
        <div className="ember-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="grid gap-4 md:grid-cols-3">
            {SKILL_BRANCH_ORDER.map((branch) => {
              const Icon = BRANCH_ICONS[branch];
              const accent = BRANCH_ACCENT[branch];
              const bCopy = t.skillBranches[branch];
              const nodes = SKILL_BRANCH_NODES[branch];

              return (
                <div
                  key={branch}
                  className="flex flex-col border border-[#c9964e]/25 bg-[#130e19] p-3.5"
                >
                  <div className="border-b border-[#c9964e]/20 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" style={{ color: accent }} />
                      <h3
                        className="font-display text-xs font-bold tracking-[0.16em]"
                        style={{ color: accent }}
                      >
                        {bCopy.name}
                      </h3>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#a99a8a]">{bCopy.desc}</p>
                  </div>

                  <div className="mt-3 flex flex-col">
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
                            <div className="mx-auto h-4 w-0.5" style={{ backgroundColor: prereqMet ? `${accent}aa` : 'rgba(201,150,78,0.18)' }} />
                          )}
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              click();
                              onUpgradeNode(nodeId);
                            }}
                            className={`flex flex-col items-start border p-3 text-left transition-colors ${
                              isMax
                                ? 'cursor-default border-[#ffd268]/65 bg-[#241a10]'
                                : canBuy
                                  ? 'cursor-pointer border-[#c9964e]/55 bg-[#1a1322] hover:border-[#ffd268] hover:bg-[#251a2e]'
                                  : 'cursor-not-allowed border-[#c9964e]/16 bg-[#0f0b14] opacity-65'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="font-display text-xs font-bold tracking-wider text-[#f3e5cd]">
                                {copy.name}
                              </span>
                              <div className="flex items-center gap-1">
                                {Array.from({ length: meta.maxRank }).map((_, rIdx) => (
                                  <span
                                    key={rIdx}
                                    className="h-2 w-2 rotate-45 border"
                                    style={{
                                      borderColor: rIdx < currentRank ? accent : 'rgba(201,150,78,0.35)',
                                      backgroundColor: rIdx < currentRank ? accent : 'transparent',
                                    }}
                                  />
                                ))}
                              </div>
                            </div>

                            <p className="mt-1 text-[10.5px] leading-snug text-[#c4b6a4]">
                              {copy.desc}
                            </p>

                            <div className="mt-2 flex w-full items-center justify-between gap-2 text-[10px] font-semibold">
                              <span style={{ color: accent }}>{copy.stat}</span>
                              {isMax ? (
                                <span className="text-[#ffd268]">MAX</span>
                              ) : !prereqMet ? (
                                <span className="text-[#8d7e73]">{t.requiresPrev}</span>
                              ) : (
                                <span
                                  className={`tabular-nums ${
                                    save.essence >= cost ? 'text-[#ffe196]' : 'text-[#a97066]'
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
