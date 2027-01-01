import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Bandage,
  Droplets,
  FastForward,
  KeyRound,
  Sparkles,
  Hand,
  SkipForward,
} from 'lucide-react';
import type {
  CurioCorridorState,
  CurioOutcomeTone,
  Lang,
  SupplyKind,
} from '../game/types';
import { ALL_SUPPLIES, getCurioDef, SUPPLY_META } from '../game/expeditionData';
import curioCorridorArt from '../assets/images/curio_corridor_hall_1798809614867.jpg';

interface CurioCorridorModalProps {
  state: CurioCorridorState;
  lang: Lang;
  reduceMotion: boolean;
  onInteract: (supply?: SupplyKind) => void;
  onLeaveCurio: () => void;
  onNext: () => void;
  onSkip: () => void;
}

function SupplyIcon({ kind, className }: { kind: SupplyKind; className?: string }) {
  if (kind === 'holyWater') return <Droplets className={className} />;
  if (kind === 'salt') return <Sparkles className={className} />;
  if (kind === 'key') return <KeyRound className={className} />;
  return <Bandage className={className} />;
}

const TONE_STYLE: Record<CurioOutcomeTone, { border: string; text: string; bg: string; labelPl: string; labelEn: string }> = {
  boon: {
    border: 'border-[#5ec49f]/65',
    text: 'text-[#8cf0c8]',
    bg: 'bg-[#0b1f1a]/92',
    labelPl: 'Łaska',
    labelEn: 'Boon',
  },
  secret: {
    border: 'border-[#f0bd5e]/75',
    text: 'text-[#ffe19b]',
    bg: 'bg-[#21170b]/92',
    labelPl: 'Rzadkie znalezisko',
    labelEn: 'Rare Discovery',
  },
  mixed: {
    border: 'border-[#c9964e]/55',
    text: 'text-[#f0cfa0]',
    bg: 'bg-[#1a130e]/92',
    labelPl: 'Ryzyko i zysk',
    labelEn: 'Risk & Reward',
  },
  curse: {
    border: 'border-[#d64545]/70',
    text: 'text-[#ff9c94]',
    bg: 'bg-[#210d0f]/92',
    labelPl: 'Klątwa',
    labelEn: 'Affliction',
  },
};

export function CurioCorridorModal({
  state,
  lang,
  reduceMotion,
  onInteract,
  onLeaveCurio,
  onNext,
  onSkip,
}: CurioCorridorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentId = state.curios[state.currentIndex];
  const def = currentId ? getCurioDef(currentId) : null;
  const showingResult = state.lastResult !== null;

  // Ambient torch motes & drifting teal crypt mist particles
  useEffect(() => {
    if (reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 18,
      r: 1.0 + Math.random() * 2.4,
      teal: Math.random() < 0.36,
      phase: Math.random() * Math.PI * 2,
    }));
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const m of motes) {
        m.x += (m.vx + Math.sin(t + m.phase) * 10) * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = window.innerHeight + 10;
          m.x = Math.random() * window.innerWidth;
        }
        const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.1 + m.phase));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.teal ? `rgba(88,210,194,${a})` : `rgba(244,174,78,${a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#07060a] p-2 safe-top safe-bottom safe-x sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'pl' ? 'Korytarz Osobliwości' : 'Curio Corridor'}
    >
      {/* Painterly vaulted gothic corridor backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 45%, #241916 0%, #0d0a0f 65%, #050408 100%)',
        }}
      >
        <img
          src={curioCorridorArt}
          alt={lang === 'pl' ? 'Korytarz Osobliwości' : 'Curio Corridor'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-58"
        />
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,5,9,0.78) 0%, rgba(7,5,10,0.48) 45%, rgba(6,4,8,0.88) 100%)',
        }}
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Main Content Container */}
      <div className="gothic-panel ember-scroll relative z-10 flex max-h-[92dvh] w-[min(940px,96vw)] flex-col gap-4 overflow-y-auto p-5 sm:p-6">
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#c9964e]/35 pb-3.5">
          <div>
            <div className="text-xs font-semibold tracking-[0.2em] text-[#7ed6c8]">
              {lang === 'pl'
                ? `Wędrówka między kręgami · Osobliwość ${Math.min(state.currentIndex + 1, state.curios.length)} / ${state.curios.length}`
                : `Between Circles · Curio ${Math.min(state.currentIndex + 1, state.curios.length)} / ${state.curios.length}`}
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-3xl">
              {lang === 'pl' ? 'Korytarz Osobliwości' : 'Curio Corridor'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="gothic-btn inline-flex min-h-[42px] cursor-pointer items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#ecd7b7] transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <FastForward className="h-4 w-4" />
            <span>{lang === 'pl' ? 'Pomiń korytarz [ESC]' : 'Skip Corridor [ESC]'}</span>
          </button>
        </div>

        {/* Tactical Supplies Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#d6c8b6]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 tabular-nums">
            {ALL_SUPPLIES.map((s) => {
              const count = state.supplies[s] ?? 0;
              return (
                <span
                  key={s}
                  className={`inline-flex items-center gap-1.5 ${count > 0 ? 'text-[#f8eedb]' : 'text-[#8c7e74]'}`}
                >
                  <SupplyIcon kind={s} className="h-4 w-4" />
                  <span>{SUPPLY_META[s].name[lang]}</span>
                  <strong className="font-mono-num text-xs" style={{ color: count > 0 ? SUPPLY_META[s].accent : '#786b60' }}>
                    ×{count}
                  </strong>
                </span>
              );
            })}
          </div>
          <span className="text-xs text-[#b5a594]">
            {state.curios.map((_, idx) => (idx < state.currentIndex ? '◆' : idx === state.currentIndex ? '◈' : '◇')).join(' ')}
          </span>
        </div>

        {/* Active Curio OR Result View */}
        {state.completed ? (
          <div className="gothic-card flex flex-col items-center gap-4 px-6 py-8 text-center">
            <h3 className="font-display text-2xl font-bold tracking-[0.14em] text-[#f8eedb]">
              {lang === 'pl' ? 'Przeszedłeś mroczny korytarz' : 'Corridor Traversed'}
            </h3>
            <p className="max-w-lg text-sm sm:text-base text-[#d6c8b6]">
              {lang === 'pl'
                ? 'Pochodnie za tobą przygasają. Czas wrócić do kręgu i wykorzystać to, co ocalało.'
                : 'Torches dim behind you. Return to the abyss and spend what you survived to claim.'}
            </p>
            <button
              type="button"
              onClick={onSkip}
              className="gothic-btn-primary font-display inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-6 py-2.5 text-sm font-bold tracking-[0.14em] text-[#fff6e8] transition-colors"
            >
              <span>{lang === 'pl' ? 'Ruszaj dalej' : 'Continue'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : showingResult && state.lastResult ? (
          (() => {
            const st = TONE_STYLE[state.lastResult.tone];
            return (
              <div className={`gothic-card flex flex-col gap-4 p-5 sm:p-6 ${st.border}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs font-semibold tracking-[0.18em] ${st.text}`}>
                    {lang === 'pl' ? st.labelPl : st.labelEn}
                  </span>
                  <span className="text-xs text-[#cbb8a6]">
                    {state.lastResult.usedSupply === 'bare'
                      ? lang === 'pl'
                        ? 'Zbadano gołą ręką'
                        : 'Bare hands'
                      : state.lastResult.usedSupply === 'skip'
                        ? lang === 'pl'
                          ? 'Ominięto'
                          : 'Left alone'
                        : SUPPLY_META[state.lastResult.usedSupply].name[lang]}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold tracking-[0.12em] text-[#f8eedb]">
                    {state.lastResult.title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm sm:text-base leading-relaxed italic text-[#e4d7c7]">
                    “{state.lastResult.narrative}”
                  </p>
                </div>

                <div className="border-t border-white/10 pt-3 text-sm sm:text-base font-semibold text-[#ffe4b0] tabular-nums">
                  {state.lastResult.summary}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onNext}
                    className="gothic-btn-primary font-display inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-6 py-2 text-xs sm:text-sm font-bold tracking-[0.15em] text-[#fff6e8] transition-colors"
                  >
                    <span>
                      {state.currentIndex + 1 >= state.curios.length
                        ? lang === 'pl'
                          ? 'Zakończ korytarz'
                          : 'Exit Corridor'
                        : lang === 'pl'
                          ? 'Następna osobliwość'
                          : 'Next Curio'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })()
        ) : def ? (
          <div className="gothic-card flex flex-col gap-4 p-5 sm:p-6">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-[0.12em] text-[#f8eedb]">
                {def.name[lang]}
              </h3>
              <p className="mt-2 max-w-2xl text-sm sm:text-base leading-relaxed text-[#e2d4c2]">
                {def.flavor[lang]}
              </p>
              <p className="mt-2 text-xs sm:text-sm italic text-[#8ccfc5]">{def.hint[lang]}</p>
            </div>

            {/* Interaction Controls */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {/* Bare-handed RNG roll */}
              <button
                type="button"
                onClick={() => onInteract(undefined)}
                className="gothic-card flex min-h-[44px] cursor-pointer flex-col items-start gap-1.5 p-4 text-left transition-colors hover:border-[#f0b464]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold tracking-[0.08em] text-[#f5d59c]">
                  <Hand className="h-4 w-4" />
                  {lang === 'pl' ? 'Zbadaj gołą ręką' : 'Inspect Bare-Handed'}
                </span>
                <span className="text-xs text-[#cbb8a3]">
                  {lang === 'pl' ? 'Losowy efekt · ryzyko klątwy' : 'Random outcome · risk of curse'}
                </span>
              </button>

              {/* Tactical Supplies */}
              {ALL_SUPPLIES.map((s) => {
                const count = state.supplies[s] ?? 0;
                const isDisabled = count <= 0;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => onInteract(s)}
                    className={`flex min-h-[44px] flex-col items-start gap-1.5 p-4 text-left transition-colors ${
                      isDisabled
                        ? 'gothic-inset cursor-not-allowed opacity-45'
                        : 'gothic-card cursor-pointer hover:border-[#8ee8dc]'
                    }`}
                  >
                    <span className="inline-flex w-full items-center justify-between gap-2 text-xs sm:text-sm font-bold tracking-[0.06em] text-[#eef5f3]">
                      <span className="inline-flex items-center gap-1.5">
                        <SupplyIcon kind={s} className="h-4 w-4" />
                        {SUPPLY_META[s].name[lang]}
                      </span>
                      <span className="font-mono-num text-xs tabular-nums" style={{ color: SUPPLY_META[s].accent }}>
                        ×{count}
                      </span>
                    </span>
                    <span className="text-xs text-[#b8cbc7]">{SUPPLY_META[s].shortDesc[lang]}</span>
                  </button>
                );
              })}

              {/* Leave untouched */}
              <button
                type="button"
                onClick={onLeaveCurio}
                className="gothic-btn flex min-h-[44px] cursor-pointer flex-col items-start gap-1.5 p-4 text-left transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold tracking-[0.08em] text-[#dfd1c0]">
                  <SkipForward className="h-4 w-4" />
                  {lang === 'pl' ? 'Omiń ostrożnie' : 'Leave Alone'}
                </span>
                <span className="text-xs text-[#b5a596]">
                  {lang === 'pl' ? 'Zero ryzyka i zero nagrody' : 'No risk, no reward'}
                </span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Compact Corridor Log */}
        {state.resolved.length > 0 && (
          <div className="gothic-inset p-3.5">
            <div className="mb-2 text-xs font-bold tracking-[0.18em] text-[#cbb79f]">
              {lang === 'pl' ? 'Dziennik przejścia' : 'Corridor Log'}
            </div>
            <div className="flex flex-col gap-1.5 text-xs sm:text-sm">
              {state.resolved.map((entry, i) => (
                <div key={`${entry.curioId}-${i}`} className="flex flex-wrap items-center justify-between gap-2 text-[#dfd2c0]">
                  <span>
                    <strong className={TONE_STYLE[entry.tone].text}>{entry.title}</strong>
                    <span className="mx-1.5 text-[#6c5f55]">·</span>
                    <span className="text-[#bfb1a0]">{getCurioDef(entry.curioId).name[lang]}</span>
                  </span>
                  <span className="text-xs font-semibold text-[#ffe1a4] tabular-nums">{entry.summary}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
