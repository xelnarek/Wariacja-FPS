import { Archive, Compass, Flame, HelpCircle, ShieldAlert, Skull, Sparkles, Tent, X } from 'lucide-react';
import type { CircleNode, HudSnapshot, Lang } from '../game/types';
import { COPY } from '../game/i18n';
import worldMapBg from '../assets/images/world_map_bg_1798808545565.jpg';

interface CircleMapModalProps {
  hud: HudSnapshot;
  lang: Lang;
  onSelectNode: (nodeId: string) => void;
  onClose: () => void;
}

const NODE_COLORS: Record<CircleNode['nodeType'], string> = {
  hub: '#e3963e',
  combat: '#c92e2e',
  altar: '#9b59d0',
  relic: '#3fa38d',
  secret: '#efc464',
  curio: '#42c4b8',
  camp: '#f2a14b',
  boss: '#ff4834',
};

function NodeIcon({ type }: { type: CircleNode['nodeType'] }) {
  if (type === 'hub') return <Flame className="h-4 w-4 sm:h-5 sm:w-5" />;
  if (type === 'altar') return <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />;
  if (type === 'relic') return <Compass className="h-4 w-4 sm:h-5 sm:w-5" />;
  if (type === 'secret') return <HelpCircle className="h-4 w-4 sm:h-5 sm:w-5" />;
  if (type === 'curio') return <Archive className="h-4 w-4 sm:h-5 sm:w-5" />;
  if (type === 'camp') return <Tent className="h-4 w-4 sm:h-5 sm:w-5" />;
  if (type === 'boss') return <Skull className="h-4 w-4 sm:h-5 sm:w-5" />;
  return <ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5" />;
}

export function CircleMapModal({ hud, lang, onSelectNode, onClose }: CircleMapModalProps) {
  const t = COPY[lang];
  const nodes = hud.circleNodes;
  const maxStage = 5;

  const nodeLabel = (type: CircleNode['nodeType']) => {
    if (lang === 'pl') {
      switch (type) {
        case 'hub':
          return 'Obóz';
        case 'altar':
          return 'Czarny Ołtarz';
        case 'relic':
          return 'Relikt';
        case 'secret':
          return 'Kapliczka';
        case 'curio':
          return 'Osobliwości';
        case 'camp':
          return 'Obozowisko';
        case 'boss':
          return 'Strażnik Finału';
        default:
          return 'Krąg Walki';
      }
    }
    switch (type) {
      case 'hub':
        return 'Camp';
      case 'altar':
        return 'Black Altar';
      case 'relic':
        return 'Relic';
      case 'secret':
        return 'Shrine';
      case 'curio':
        return 'Curios';
      case 'camp':
        return 'Campfire';
      case 'boss':
        return 'Final Guardian';
      default:
        return 'Combat';
    }
  };

  const stages = Array.from({ length: maxStage + 1 }, (_, s) =>
    nodes.filter((n) => n.stage === s).sort((a, b) => a.row - b.row)
  );

  const nodePos = (node: CircleNode) => {
    const colList = stages[node.stage] ?? [node];
    const idx = colList.findIndex((n) => n.id === node.id);
    const total = Math.max(1, colList.length);
    const x = 9 + (node.stage / maxStage) * 82;
    const wave = node.stage % 2 === 1 ? -4 : 4;
    const y = total === 1 ? 50 + (node.stage === 5 ? 0 : wave * 0.6) : 26 + (idx / (total - 1)) * 46;
    return { x, y };
  };

  const legendItems: { type: CircleNode['nodeType']; label: string }[] = [
    { type: 'hub', label: nodeLabel('hub') },
    { type: 'combat', label: nodeLabel('combat') },
    { type: 'curio', label: nodeLabel('curio') },
    { type: 'camp', label: nodeLabel('camp') },
    { type: 'altar', label: nodeLabel('altar') },
    { type: 'relic', label: nodeLabel('relic') },
    { type: 'boss', label: nodeLabel('boss') },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/88 p-2 safe-top safe-bottom safe-x sm:p-5">
      <div className="relative flex max-h-[92dvh] w-[min(1040px,96vw)] flex-col overflow-hidden border border-[#c9964e]/65 bg-[#0d080c] p-3 shadow-[0_24px_80px_rgba(0,0,0,0.95)] sm:p-5">
        {/* Corner brass filigree ticks */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#e8bc74]/80" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#e8bc74]/80" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#e8bc74]/80" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#e8bc74]/80" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#c9964e]/35 pb-2.5">
          <div>
            <div className="text-[10px] font-semibold tracking-[0.28em] text-[#d98b3a]">
              {t.portalReady}
            </div>
            <h2 className="font-display mt-0.5 text-lg font-bold tracking-[0.16em] text-[#f5e7cf] sm:text-2xl">
              {t.circleMapTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#c2b19d]">{t.circleMapSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border border-[#c9964e]/45 bg-[#171015] text-[#dccab1] transition-colors hover:border-[#f0b464] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Parchment Atlas Viewport */}
        <div
          className="relative mt-3 h-[330px] w-full overflow-hidden border border-[#a97d42]/55 bg-[#140e0d] sm:h-[420px]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 55% 45%, #241914 0%, #120c0c 68%, #090608 100%)',
          }}
        >
          {/* Painted dark fantasy cartography texture */}
          <img
            src={worldMapBg}
            alt={t.circleMapTitle}
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-82"
          />
          {/* Subtle measured vignette scrim so medallions stay ultra legible */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(10,6,9,0.28) 0%, rgba(7,4,8,0.68) 100%)',
            }}
          />

          {/* Stage numeral markers along top edge */}
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-between px-[7%] text-[9px] font-bold tracking-[0.22em] text-[#e3c79b]/70">
            {['I', 'II', 'III', 'IV', 'V', 'VI'].map((r) => (
              <span key={r} className="font-display">
                {lang === 'pl' ? `KRĄG ${r}` : `CIRCLE ${r}`}
              </span>
            ))}
          </div>

          {/* Curved antique-ink & glowing ember rune paths */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {nodes.map((node) => {
              const p1 = nodePos(node);
              return node.nextIds.map((nid) => {
                const target = nodes.find((n) => n.id === nid);
                if (!target) return null;
                const p2 = nodePos(target);
                const mx = (p1.x + p2.x) * 0.5;
                const cOffset = (p2.y - p1.y) * 0.2;
                const d = `M ${p1.x} ${p1.y} Q ${mx} ${p1.y + cOffset}, ${p2.x} ${p2.y}`;
                const lit = node.cleared && (target.available || target.cleared);
                return (
                  <g key={`${node.id}-${nid}`}>
                    {lit && (
                      <path
                        d={d}
                        fill="none"
                        stroke="#e88730"
                        strokeWidth="1.15"
                        strokeOpacity="0.28"
                      />
                    )}
                    <path
                      d={d}
                      fill="none"
                      stroke={lit ? '#f2a84b' : 'rgba(214,174,116,0.42)'}
                      strokeWidth={lit ? '0.62' : '0.38'}
                      strokeDasharray={lit ? undefined : '1.3 1.1'}
                      strokeLinecap="round"
                    />
                  </g>
                );
              });
            })}
          </svg>

          {/* Ornate wax-seal / brass medallion nodes */}
          {nodes.map((node) => {
            const pos = nodePos(node);
            const color = NODE_COLORS[node.nodeType];
            const isCurrent = node.location === hud.locationId && node.stage === hud.circleStage;
            const clickable = node.available;
            return (
              <div
                key={node.id}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              >
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => onSelectNode(node.id)}
                  title={`${t.arenas[node.location].label} — ${nodeLabel(node.nodeType)}`}
                  style={{
                    borderColor: clickable
                      ? color
                      : node.cleared
                        ? '#3fa38d'
                        : 'rgba(198,158,98,0.48)',
                    backgroundColor: isCurrent
                      ? '#331c14'
                      : clickable
                        ? '#221319'
                        : 'rgba(16,11,14,0.9)',
                    boxShadow: clickable
                      ? `0 0 22px ${color}66, inset 0 0 10px ${color}33`
                      : '0 4px 14px rgba(0,0,0,0.8)',
                    color: clickable ? color : node.cleared ? '#57ccb2' : '#c2b098',
                  }}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform sm:h-13 sm:w-13 ${
                    clickable
                      ? 'cursor-pointer hover:scale-110'
                      : 'cursor-default opacity-90'
                  }`}
                >
                  <NodeIcon type={node.nodeType} />
                </button>
                <div
                  className="pointer-events-none mt-1.5 max-w-[96px] rounded-xs border px-1.5 py-0.5 text-center sm:max-w-[118px]"
                  style={{
                    borderColor: clickable ? `${color}88` : 'rgba(198,158,98,0.28)',
                    backgroundColor: 'rgba(10,7,9,0.88)',
                  }}
                >
                  <div className="font-display text-[9px] leading-tight font-bold text-[#f7ebd4] sm:text-[10px]">
                    {t.arenas[node.location].label}
                  </div>
                  <div
                    className="mt-0.5 text-[7.5px] leading-none tracking-[0.08em] uppercase sm:text-[8px]"
                    style={{
                      color: node.cleared ? '#5ecab2' : clickable ? color : '#b8a590',
                    }}
                  >
                    {node.cleared
                      ? lang === 'pl'
                        ? 'Oczyszczono'
                        : 'Cleared'
                      : isCurrent
                        ? lang === 'pl'
                          ? 'Tutaj jesteś'
                          : 'Current'
                        : nodeLabel(node.nodeType)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clean unboxed legend & footer */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb8a0]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <span>
              {lang === 'pl' ? 'Lokacja:' : 'Location:'}{' '}
              <strong className="text-[#f7ebd4]">{t.arenas[hud.locationId].label}</strong>
            </span>
            <span className="text-[#7c6a58]">·</span>
            {legendItems.map((it) => (
              <span key={it.type} className="inline-flex items-center gap-1">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: NODE_COLORS[it.type] }}
                />
                <span>{it.label}</span>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#c9964e]/55 bg-[#1b1214] px-5 py-1.5 text-xs font-semibold tracking-[0.14em] text-[#f2dfc4] transition-colors hover:border-[#f0b464] hover:text-white"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
