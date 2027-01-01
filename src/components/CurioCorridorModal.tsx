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
      <div className="ember-scroll relative z-10 flex max-h-[92dvh] w-[min(920px,96vw)] flex-col gap-4 overflow-y-auto border border-[#c9964e]/60 bg-[#0d0a10]/88 p-4 shadow-[0_28px_80px_rgba(0,0,0,0.92)] sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#c9964e]/30 pb-3">
          <div>
            <div className="text-[10px] font-semibold tracking-[0.26em] text-[#7ed6c8]">
              {lang === 'pl'
                ? `Wędrówka między kręgami · Osobliwość ${Math.min(state.currentIndex + 1, state.curios.length)} / ${state.curios.length}`
                : `Between Circles · Curio ${Math.min(state.currentIndex + 1, state.curios.length)} / ${state.curios.length}`}
            </div>
            <h2 className="font-display mt-0.5 text-xl font-bold tracking-[0.16em] text-[#f5ebd8] sm:text-2xl">
              {lang === 'pl' ? 'Korytarz Osobliwości' : 'Curio Corridor'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/50 bg-[#1a1316] px-3.5 py-2 text-xs font-semibold tracking-[0.12em] text-[#ecd7b7] transition-colors hover:border-[#f0b464] hover:text-white whitespace-nowrap shrink-0"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>{lang === 'pl' ? 'Pomiń korytarz [ESC]' : 'Skip Corridor [ESC]'}</span>
          </button>
        </div>

        {/* Tactical Supplies Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cfc0ac]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 tabular-nums">
            {ALL_SUPPLIES.map((s) => {
              const count = state.supplies[s] ?? 0;
              return (
                <span
                  key={s}
                  className={`inline-flex items-center gap-1.5 ${count > 0 ? 'text-[#f2e5d2]' : 'text-[#7f7268]'}`}
                >
                  <SupplyIcon kind={s} className="h-3.5 w-3.5" />
                  <span>{SUPPLY_META[s].name[lang]}</span>
                  <strong className="font-mono text-[11px]" style={{ color: count > 0 ? SUPPLY_META[s].accent : '#6e6258' }}>
                    ×{count}
                  </strong>
                </span>
              );
            })}
          </div>
          <span className="text-[11px] text-[#a79887]">
            {state.curios.map((_, idx) => (idx < state.currentIndex ? '◆' : idx === state.currentIndex ? '◈' : '◇')).join(' ')}
          </span>
        </div>

        {/* Active Curio OR Result View */}
        {state.completed ? (
          <div className="flex flex-col items-center gap-4 border border-[#c9964e]/35 bg-[#120e16]/85 px-6 py-8 text-center">
            <h3 className="font-display text-xl font-bold tracking-[0.14em] text-[#f5ebd8]">
              {lang === 'pl' ? 'Przeszedłeś mroczny korytarz' : 'Corridor Traversed'}
            </h3>
            <p className="max-w-lg text-sm text-[#cfc0ac]">
              {lang === 'pl'
                ? 'Pochodnie za tobą przygasają. Czas wrócić do kręgu i wykorzystać to, co ocalało.'
                : 'Torches dim behind you. Return to the abyss and spend what you survived to claim.'}
            </p>
            <button
              type="button"
              onClick={onSkip}
              className="font-display inline-flex cursor-pointer items-center gap-2 border border-[#f0b464] bg-[#8f3018] px-6 py-2.5 text-sm font-bold tracking-[0.14em] text-[#fff4e4] transition-colors hover:bg-[#b53e1e]"
            >
              <span>{lang === 'pl' ? 'Ruszaj dalej' : 'Continue'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : showingResult && state.lastResult ? (
          (() => {
            const st = TONE_STYLE[state.lastResult.tone];
            return (
              <div className={`flex flex-col gap-4 border p-5 sm:p-6 ${st.border} ${st.bg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-[11px] font-semibold tracking-[0.2em] ${st.text}`}>
                    {lang === 'pl' ? st.labelPl : st.labelEn}
                  </span>
                  <span className="text-[11px] text-[#baa999]">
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
                  <h3 className="font-display text-xl font-bold tracking-[0.12em] text-[#f7ebd8]">
                    {state.lastResult.title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed italic text-[#e1d4c3]">
                    “{state.lastResult.narrative}”
                  </p>
                </div>

                <div className="border-t border-white/10 pt-3 text-sm font-semibold text-[#ffe4b0] tabular-nums">
                  {state.lastResult.summary}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onNext}
                    className="font-display inline-flex cursor-pointer items-center gap-2 border border-[#f0b464] bg-[#8f3018] px-5 py-2 text-xs font-bold tracking-[0.15em] text-[#fff4e4] transition-colors hover:bg-[#b53e1e]"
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
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })()
        ) : def ? (
          <div className="flex flex-col gap-4 border border-[#c9964e]/40 bg-[#120d15]/84 p-5 sm:p-6">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-[0.12em] text-[#f5ebd8]">
                {def.name[lang]}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#dfd1be]">
                {def.flavor[lang]}
              </p>
              <p className="mt-2 text-xs italic text-[#8ccfc5]">{def.hint[lang]}</p>
            </div>

            {/* Interaction Controls */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {/* Bare-handed RNG roll */}
              <button
                type="button"
                onClick={() => onInteract(undefined)}
                className="flex cursor-pointer flex-col items-start gap-1 border border-[#c9964e]/55 bg-[#1f1613] p-3.5 text-left transition-colors hover:border-[#f0b464] hover:bg-[#2c1f1a]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-[#f5d59c]">
                  <Hand className="h-3.5 w-3.5" />
                  {lang === 'pl' ? 'Zbadaj gołą ręką' : 'Inspect Bare-Handed'}
                </span>
                <span className="text-[11px] text-[#cbb8a3]">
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
                    className={`flex flex-col items-start gap-1 border p-3.5 text-left transition-colors ${
                      isDisabled
                        ? 'cursor-not-allowed border-[#c9964e]/18 bg-[#120d14] opacity-45'
                        : 'cursor-pointer border-[#5f8d88]/55 bg-[#101c1c] hover:border-[#8ee8dc] hover:bg-[#16292a]'
                    }`}
                  >
                    <span className="inline-flex w-full items-center justify-between gap-2 text-xs font-bold tracking-[0.08em] text-[#eef5f3]">
                      <span className="inline-flex items-center gap-1.5">
                        <SupplyIcon kind={s} className="h-3.5 w-3.5" />
                        {SUPPLY_META[s].name[lang]}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums" style={{ color: SUPPLY_META[s].accent }}>
                        ×{count}
                      </span>
                    </span>
                    <span className="text-[11px] text-[#b2c4c0]">{SUPPLY_META[s].shortDesc[lang]}</span>
                  </button>
                );
              })}

              {/* Leave untouched */}
              <button
                type="button"
                onClick={onLeaveCurio}
                className="flex cursor-pointer flex-col items-start gap-1 border border-[#75675b]/45 bg-[#141016] p-3.5 text-left transition-colors hover:border-[#b8a594] hover:bg-[#1e1820]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-[#d7c9b8]">
                  <SkipForward className="h-3.5 w-3.5" />
                  {lang === 'pl' ? 'Omiń ostrożnie' : 'Leave Alone'}
                </span>
                <span className="text-[11px] text-[#a7988b]">
                  {lang === 'pl' ? 'Zero ryzyka i zero nagrody' : 'No risk, no reward'}
                </span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Compact Corridor Log */}
        {state.resolved.length > 0 && (
          <div className="border-t border-[#c9964e]/25 pt-3">
            <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#b8a48d]">
              {lang === 'pl' ? 'Dziennik przejścia' : 'Corridor Log'}
            </div>
            <div className="flex flex-col gap-1.5 text-xs">
              {state.resolved.map((entry, i) => (
                <div key={`${entry.curioId}-${i}`} className="flex flex-wrap items-center justify-between gap-2 text-[#d8cbb9]">
                  <span>
                    <strong className={TONE_STYLE[entry.tone].text}>{entry.title}</strong>
                    <span className="mx-1.5 text-[#6c5f55]">·</span>
                    <span className="text-[#b8aa99]">{getCurioDef(entry.curioId).name[lang]}</span>
                  </span>
                  <span className="text-[11px] text-[#ffe1a4] tabular-nums">{entry.summary}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
