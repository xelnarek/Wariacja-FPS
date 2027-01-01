import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  FastForward,
  Flame,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  CampRitualId,
  CampState,
  Lang,
} from '../game/types';
import { getCampRitualDef } from '../game/expeditionData';
import campfireArt from '../assets/images/campfire_respite_crypt_1798809614775.jpg';

interface CampfireModalProps {
  state: CampState;
  hp: number;
  maxHp: number;
  sanity: number;
  obols: number;
  lang: Lang;
  reduceMotion: boolean;
  onUseRitual: (id: CampRitualId) => void;
  onFinishCamp: () => void;
  onSkip: () => void;
}

export function CampfireModal({
  state,
  hp,
  maxHp,
  sanity,
  obols,
  lang,
  reduceMotion,
  onUseRitual,
  onFinishCamp,
  onSkip,
}: CampfireModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ending = state.endingResult;

  // Live crackling rising campfire sparks & warm drifting embers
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
    const sparks = Array.from({ length: 42 }, () => ({
      x: window.innerWidth * (0.38 + Math.random() * 0.24),
      y: window.innerHeight * (0.55 + Math.random() * 0.35),
      vx: (Math.random() - 0.5) * 32,
      vy: -32 - Math.random() * 68,
      r: 1.1 + Math.random() * 2.5,
      alpha: 0.4 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const s of sparks) {
        s.x += (s.vx + Math.sin(t * 2.6 + s.phase) * 18) * dt;
        s.y += s.vy * dt;
        if (s.y < -10) {
          s.y = window.innerHeight * (0.72 + Math.random() * 0.24);
          s.x = window.innerWidth * (0.4 + Math.random() * 0.2);
        }
        const flick = 0.65 + 0.35 * Math.sin(t * 7 + s.phase);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, ${155 + Math.floor(flick * 80)}, 68, ${s.alpha * flick})`;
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

  const effectiveAmbush = state.nightWatchActive
    ? 0
    : Math.max(10, Math.min(85, state.ambushRisk + (sanity < 40 ? 15 : 0)));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#080607] p-2 safe-top safe-bottom safe-x sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'pl' ? 'Obozowisko przy ognisku' : 'Campfire Respite'}
    >
      {/* Warm gothic campfire crypt painting */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 62%, #3a1f0e 0%, #140b09 58%, #050406 100%)',
        }}
      >
        <img
          src={campfireArt}
          alt={lang === 'pl' ? 'Obozowisko przy ognisku' : 'Campfire Respite'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-65"
        />
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,5,6,0.78) 0%, rgba(16,9,7,0.34) 48%, rgba(7,4,6,0.9) 100%)',
        }}
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      <div className="ember-scroll relative z-10 flex max-h-[92dvh] w-[min(940px,96vw)] flex-col gap-4 overflow-y-auto border border-[#d99446]/60 bg-[#100a0b]/88 p-4 shadow-[0_28px_80px_rgba(0,0,0,0.94)] sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d99446]/30 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.26em] text-[#ffaf5c]">
              <Flame className="h-3.5 w-3.5" />
              <span>
                {lang === 'pl' ? 'Chwila wytchnienia w krypcie' : 'Respite by the Hearth'}
              </span>
            </div>
            <h2 className="font-display mt-0.5 text-xl font-bold tracking-[0.16em] text-[#f7ebd4] sm:text-2xl">
              {lang === 'pl' ? 'Obozowisko' : 'Campfire Respite'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/50 bg-[#1b1210] px-3.5 py-2 text-xs font-semibold tracking-[0.12em] text-[#eed8b8] transition-colors hover:border-[#f0b464] hover:text-white whitespace-nowrap shrink-0"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>{lang === 'pl' ? 'Pomiń obóz [ESC]' : 'Skip Camp [ESC]'}</span>
          </button>
        </div>

        {/* Unboxed Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#dbcab4] tabular-nums">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              {lang === 'pl' ? 'Zapał:' : 'Respite:'}{' '}
              <strong className="font-mono text-[#ffbe68]">
                {state.respitePoints} / {state.maxRespitePoints}
              </strong>
            </span>
            <span className="text-[#6b594b]">·</span>
            <span>
              HP <strong className="text-[#ffa094]">{Math.round(hp)}/{maxHp}</strong>
            </span>
            <span className="text-[#6b594b]">·</span>
            <span>
              {lang === 'pl' ? 'Poczyt.' : 'Sanity'}{' '}
              <strong className="text-[#d6b2ff]">{Math.round(sanity)}</strong>
            </span>
            <span className="text-[#6b594b]">·</span>
            <span>
              {lang === 'pl' ? 'Obole' : 'Obols'}{' '}
              <strong className="text-[#ffd878]">{obols}</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
            {state.nightWatchActive ? (
              <>
                <ShieldCheck className="h-4 w-4 text-[#6ee0b6]" />
                <span className="text-[#8ef0c8]">
                  {lang === 'pl' ? 'Warta aktywna · 0% zasadzki' : 'Watch kept · 0% ambush'}
                </span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4 text-[#f08c4a]" />
                <span className="text-[#ffb984]">
                  {lang === 'pl'
                    ? `Ryzyko zasadzki: ${effectiveAmbush}%`
                    : `Ambush risk: ${effectiveAmbush}%`}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Ending Resolution OR Ritual Selection */}
        {ending ? (
          <div
            className={`flex flex-col gap-3 border p-6 text-center ${
              ending.kind === 'ambush'
                ? 'border-[#e04a3d]/75 bg-[#240d0e]/92'
                : ending.kind === 'pilgrim'
                  ? 'border-[#f0bd5e]/75 bg-[#22180c]/92'
                  : 'border-[#64c49c]/60 bg-[#0d1e19]/92'
            }`}
          >
            <div className="mx-auto inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-[#ffe1a6]">
              <Sparkles className="h-4 w-4" />
              <span>
                {ending.kind === 'ambush'
                  ? lang === 'pl'
                    ? 'Alarm w ciemności'
                    : 'Night Alarm'
                  : ending.kind === 'pilgrim'
                    ? lang === 'pl'
                      ? 'Niespodziewany dar'
                      : 'Unexpected Grace'
                    : lang === 'pl'
                      ? 'Ogień wygasa spokojnie'
                      : 'Calm Embers'}
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold tracking-[0.14em] text-[#f8eedb]">
              {ending.title}
            </h3>
            <p className="mx-auto max-w-xl text-sm leading-relaxed italic text-[#e3d5c4]">
              “{ending.narrative}”
            </p>
            <div className="text-sm font-semibold text-[#ffe3a8]">{ending.detail}</div>
            <div className="mt-2 flex justify-center">
              <button
                type="button"
                onClick={onSkip}
                className="font-display inline-flex cursor-pointer items-center gap-2 border border-[#f0b464] bg-[#8f3018] px-6 py-2.5 text-sm font-bold tracking-[0.15em] text-[#fff4e4] transition-colors hover:bg-[#b53e1e]"
              >
                <span>
                  {ending.kind === 'ambush'
                    ? lang === 'pl'
                      ? 'Odeprzyj zasadzkę!'
                      : 'Face the Ambush!'
                    : lang === 'pl'
                      ? 'Wróć do walki'
                      : 'Return to Combat'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {state.availableRituals.map((id) => {
                const def = getCampRitualDef(id);
                const used = state.usedRituals.includes(id);
                const notEnoughRespite = state.respitePoints < def.cost;
                const notEnoughObols = def.obolCost !== undefined && obols < def.obolCost;
                const notEnoughHp = def.hpCost !== undefined && hp <= def.hpCost + 1;
                const notEnoughSanity = def.sanityCost !== undefined && sanity < def.sanityCost;
                const disabled =
                  used || notEnoughRespite || notEnoughObols || notEnoughHp || notEnoughSanity;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUseRitual(id)}
                    className={`flex flex-col items-start justify-between gap-2 border p-3.5 text-left transition-colors ${
                      used
                        ? 'cursor-default border-[#c9964e]/18 bg-[#140e0e]/60 opacity-45'
                        : disabled
                          ? 'cursor-not-allowed border-[#c9964e]/20 bg-[#140e0f]/75 opacity-55'
                          : 'cursor-pointer border-[#d99446]/55 bg-[#201410]/90 hover:border-[#ffd27c] hover:bg-[#2f1d14]'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#ffbe68] tabular-nums">
                        <span className="font-display text-sm tracking-[0.06em] text-[#f6ead6]">
                          {def.name[lang]}
                        </span>
                        <span className="shrink-0 font-mono text-[11px]">
                          {used ? (lang === 'pl' ? 'Użyto' : 'Used') : `${def.cost} pkt`}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-snug text-[#d4c2ac]">{def.desc[lang]}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Finish Camp CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d99446]/25 pt-3">
              <div className="text-xs text-[#bfa992]">
                {lang === 'pl'
                  ? 'Możesz wygasić ognisko w dowolnym momencie — bez warty grozi zasadzka.'
                  : 'Break camp whenever you wish — sleeping unguarded risks an ambush.'}
              </div>
              <button
                type="button"
                onClick={onFinishCamp}
                className="font-display inline-flex cursor-pointer items-center gap-2 border border-[#f0b464] bg-[#8f3018] px-5 py-2 text-xs font-bold tracking-[0.15em] text-[#fff4e4] transition-colors hover:bg-[#b53e1e] whitespace-nowrap shrink-0"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>{lang === 'pl' ? 'Zakończ odpoczynek' : 'Break Camp'}</span>
              </button>
            </div>
          </>
        )}

        {/* Camp Log */}
        {state.log.length > 0 && (
          <div className="border-t border-[#d99446]/22 pt-3">
            <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#c4ab90]">
              {lang === 'pl' ? 'Kronika obozu' : 'Campfire Log'}
            </div>
            <div className="flex flex-col gap-1.5 text-xs">
              {state.log.map((entry, idx) => (
                <div key={`${entry.ritualId}-${idx}`} className="flex flex-col gap-0.5 border-b border-white/5 pb-1.5 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[#ffe2b0]">{entry.title}</strong>
                    <span className="text-[11px] font-semibold text-[#9be4c6] tabular-nums">
                      {entry.summary}
                    </span>
                  </div>
                  <p className="text-[11px] italic text-[#cbb9a4]">“{entry.narrative}”</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
