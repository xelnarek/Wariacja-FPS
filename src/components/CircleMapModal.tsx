import { Compass, Flame, HelpCircle, ShieldAlert, Skull, Sparkles, X } from 'lucide-react';
import type { CircleNode, HudSnapshot, Lang } from '../game/types';
import { COPY } from '../game/i18n';

interface CircleMapModalProps {
  hud: HudSnapshot;
  lang: Lang;
  onSelectNode: (nodeId: string) => void;
  onClose: () => void;
}

const NODE_COLORS: Record<CircleNode['nodeType'], string> = {
  hub: '#d47a28',
  combat: '#cc1b24',
  altar: '#8d45bf',
  relic: '#2e8f7b',
  secret: '#ffd166',
  boss: '#ff4232',
};

function NodeIcon({ type }: { type: CircleNode['nodeType'] }) {
  if (type === 'hub') return <Flame className="h-4 w-4" />;
  if (type === 'altar') return <Sparkles className="h-4 w-4" />;
  if (type === 'relic') return <Compass className="h-4 w-4" />;
  if (type === 'secret') return <HelpCircle className="h-4 w-4" />;
  if (type === 'boss') return <Skull className="h-4 w-4" />;
  return <ShieldAlert className="h-4 w-4" />;
}

export function CircleMapModal({ hud, lang, onSelectNode, onClose }: CircleMapModalProps) {
  const t = COPY[lang];
  const nodes = hud.circleNodes;
  const maxStage = 5;

  const nodeLabel = (type: CircleNode['nodeType']) => {
    if (lang === 'pl') {
      switch (type) {
        case 'hub':
          return 'Obóz / Start';
        case 'altar':
          return 'Czarny Ołtarz';
        case 'relic':
          return 'Relikt / Amulet';
        case 'secret':
          return 'Ukryta Kapliczka';
        case 'boss':
          return 'Strażnik Finału';
        default:
          return 'Krąg Walki';
      }
    }
    switch (type) {
      case 'hub':
        return 'Camp / Hub';
      case 'altar':
        return 'Black Altar';
      case 'relic':
        return 'Relic / Amulet';
      case 'secret':
        return 'Hidden Shrine';
      case 'boss':
        return 'Final Guardian';
      default:
        return 'Combat Circle';
    }
  };

  // Group nodes by stage 0..5
  const stages = Array.from({ length: maxStage + 1 }, (_, s) =>
    nodes.filter((n) => n.stage === s).sort((a, b) => a.row - b.row)
  );

  const nodePos = (node: CircleNode) => {
    const colList = stages[node.stage] ?? [node];
    const idx = colList.findIndex((n) => n.id === node.id);
    const total = Math.max(1, colList.length);
    const x = 8 + (node.stage / maxStage) * 84;
    const y = total === 1 ? 50 : 28 + (idx / (total - 1)) * 44;
    return { x, y };
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-[min(920px,96vw)] flex-col border border-[#c9964e]/60 bg-[#0b080f] p-4 shadow-2xl sm:p-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#c9964e]/30 pb-3">
          <div>
            <div className="text-[10px] font-semibold tracking-[0.26em] text-[#d47a28]">
              {t.portalReady}
            </div>
            <h2 className="font-display mt-0.5 text-lg font-bold tracking-[0.16em] text-[#f5ebd8] sm:text-2xl">
              {t.circleMapTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#b8a998]">{t.circleMapSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9964e]/40 text-[#cbbca7] hover:border-[#e3a858] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Slay the Spire / Darkest Dungeon branching SVG + interactive node overlay */}
        <div className="relative mt-4 h-[300px] w-full overflow-hidden border border-[#c9964e]/28 bg-[#07050b] sm:h-[340px]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            {nodes.map((node) => {
              const p1 = nodePos(node);
              return node.nextIds.map((nid) => {
                const target = nodes.find((n) => n.id === nid);
                if (!target) return null;
                const p2 = nodePos(target);
                const lit = node.cleared && (target.available || target.cleared);
                return (
                  <line
                    key={`${node.id}-${nid}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={lit ? '#d47a28' : 'rgba(201,150,78,0.22)'}
                    strokeWidth={lit ? '0.65' : '0.4'}
                    strokeDasharray={lit ? undefined : '1.4 1.2'}
                  />
                );
              });
            })}
          </svg>

          {nodes.map((node) => {
            const pos = nodePos(node);
            const color = NODE_COLORS[node.nodeType];
            const isCurrent = node.location === hud.locationId && node.stage === hud.circleStage;
            const clickable = node.available;
            return (
              <button
                key={node.id}
                type="button"
                disabled={!clickable}
                onClick={() => onSelectNode(node.id)}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  borderColor: clickable ? color : node.cleared ? '#2e8f7b' : 'rgba(180,160,140,0.25)',
                  backgroundColor: isCurrent ? '#261812' : clickable ? '#170f1d' : '#0f0b14',
                  boxShadow: clickable ? `0 0 18px ${color}55` : 'none',
                }}
                className={`absolute flex w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center border p-2 text-center transition-all sm:w-32 ${
                  clickable
                    ? 'cursor-pointer hover:scale-105 hover:bg-[#22152a]'
                    : 'cursor-default opacity-80'
                }`}
              >
                <div className="flex items-center gap-1" style={{ color: clickable ? color : node.cleared ? '#2e8f7b' : '#9c8d80' }}>
                  <NodeIcon type={node.nodeType} />
                  <span className="text-[9px] font-bold tracking-[0.14em] uppercase">
                    {nodeLabel(node.nodeType)}
                  </span>
                </div>
                <div className="font-display mt-1 text-[10.5px] leading-tight font-bold text-[#f5ebd8]">
                  {t.arenas[node.location].label}
                </div>
                <div className="mt-0.5 text-[8.5px] text-[#9c8d80]">
                  {node.cleared
                    ? lang === 'pl'
                      ? 'OCZYSZCZONO'
                      : 'CLEARED'
                    : clickable
                      ? lang === 'pl'
                        ? 'WYBIERZ PORTAL'
                        : 'ENTER PORTAL'
                      : `${lang === 'pl' ? 'KRĄG' : 'CIRCLE'} ${node.stage + 1}`}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#b8a998]">
          <span>
            {lang === 'pl' ? 'Aktualna lokacja:' : 'Current location:'}{' '}
            <strong className="text-[#f5ebd8]">{t.arenas[hud.locationId].label}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#c9964e]/40 bg-[#15101b] px-4 py-1.5 text-xs font-semibold tracking-[0.14em] text-[#e6d6bc] hover:border-[#e3a858]"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
