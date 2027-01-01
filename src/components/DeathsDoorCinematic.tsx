import { useEffect, useRef } from 'react';
import { FastForward, Skull } from 'lucide-react';
import type { DeathsDoorCinematicState, Lang } from '../game/types';
import deathsDoorArt from '../assets/images/deaths_door_arch_1798809614396.jpg';

interface DeathsDoorCinematicProps {
  state: DeathsDoorCinematicState;
  lang: Lang;
  reduceMotion: boolean;
  onSkip: () => void;
}

export function DeathsDoorCinematic({
  state,
  lang,
  reduceMotion,
  onSkip,
}: DeathsDoorCinematicProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressPct = Math.max(
    0,
    Math.min(100, ((state.duration - state.remaining) / Math.max(0.1, state.duration)) * 100)
  );

  // Live drifting crimson ash & ember canvas overlay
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

    const w = () => window.innerWidth;
    const h = () => window.innerHeight;
    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random() * w(),
      y: Math.random() * h(),
      vx: (Math.random() - 0.5) * 26,
      vy: -18 - Math.random() * 44,
      r: 1.2 + Math.random() * 3.0,
      alpha: 0.25 + Math.random() * 0.65,
      crimson: Math.random() < 0.62,
      phase: Math.random() * Math.PI * 2,
    }));

    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, w(), h());

      for (const p of particles) {
        p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 14) * dt;
        p.y += p.vy * dt;
        if (p.y < -12) {
          p.y = h() + 12;
          p.x = Math.random() * w();
        }
        if (p.x < -12) p.x = w() + 12;
        if (p.x > w() + 12) p.x = -12;

        const pulse = 0.72 + Math.sin(t * 3.1 + p.phase) * 0.28;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.crimson
          ? `rgba(220, 48, 52, ${p.alpha * pulse})`
          : `rgba(244, 178, 92, ${p.alpha * pulse * 0.85})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#060306] safe-top safe-bottom safe-x"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'pl' ? 'Wrota Śmierci' : "Death's Door"}
    >
      {/* Painterly eclipse archway backdrop with slow cinematic push-in */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 42%, #3a0b12 0%, #14050a 52%, #050204 100%)',
        }}
      >
        <img
          src={deathsDoorArt}
          alt={lang === 'pl' ? 'Wrota Śmierci' : "Death's Door"}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform ease-out"
          style={{
            transform: reduceMotion
              ? 'scale(1.0)'
              : `scale(${1.0 + progressPct * 0.0014})`,
            opacity: 0.92,
            filter: 'contrast(1.08) saturate(1.05)',
          }}
        />
      </div>

      {/* Animated eclipse heartbeat scrim */}
      <div
        className={`pointer-events-none absolute inset-0 ${reduceMotion ? '' : 'animate-pulse'}`}
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(200,28,34,0.16) 0%, rgba(16,4,8,0.62) 58%, rgba(4,2,4,0.94) 100%)',
          animationDuration: '1.35s',
        }}
      />

      {/* Cinematic letterbox bars */}
      <div className="pointer-events-none relative z-10 h-10 w-full bg-gradient-to-b from-black via-black/90 to-transparent sm:h-14" />

      {/* Live drifting ash / blood ember particles */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" />

      {/* Top Skip bar */}
      <div className="fixed right-4 top-4 z-30 flex items-center gap-3 safe-top safe-x sm:right-7 sm:top-6">
        <button
          type="button"
          onClick={onSkip}
          className="gothic-btn inline-flex min-h-[42px] cursor-pointer items-center gap-2 border-[#e06a5c]/75 px-4 py-2 text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#ffe4de] transition-colors hover:border-[#ffaa94] hover:text-white whitespace-nowrap shrink-0"
        >
          <FastForward className="h-4 w-4 text-[#ff8878]" />
          <span>{lang === 'pl' ? 'Pomiń [SPACE / ESC]' : 'Skip [SPACE / ESC]'}</span>
        </button>
      </div>

      {/* Center focal title & Deathblow Resist readout */}
      <div className="relative z-20 flex max-w-2xl flex-col items-center px-6 text-center">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-[0.22em] text-[#ff9384]">
          <Skull className="h-4 w-4 text-[#ff4c44]" />
          <span>
            {lang === 'pl'
              ? `Próg śmierci · Próba ${state.timesEntered}`
              : `Threshold of ruin · Entry ${state.timesEntered}`}
          </span>
        </div>

        <h1
          className="font-display mt-3 font-bold tracking-[0.2em] text-[#fff2e6] drop-shadow-[0_4px_28px_rgba(220,30,36,0.75)]"
          style={{
            fontSize: 'clamp(2.1rem, 5.2vw, 4.1rem)',
            textWrap: 'balance',
          }}
        >
          {lang === 'pl' ? 'WROTA ŚMIERCI' : "DEATH'S DOOR"}
        </h1>

        <div className="my-3.5 flex w-60 items-center gap-2">
          <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#e0483e]" />
          <span className="h-2.5 w-2.5 rotate-45 border border-[#ff8878] bg-[#781216]" />
          <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#e0483e]" />
        </div>

        <p className="font-display max-w-xl text-base leading-relaxed italic text-[#f6e8dc] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-xl">
          “{state.quote}”
        </p>

        <div className="gothic-inset mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#ffe0d6] tabular-nums">
          <span>
            {lang === 'pl' ? 'Odporność na cios śmierci:' : 'Deathblow Resist:'}{' '}
            <strong className="font-mono-num text-[#ff7365]">{state.resistChance}%</strong>
          </span>
          <span aria-hidden="true" className="text-[#8a5754]">·</span>
          <span className="text-[#e8d2c4]">{state.subQuote}</span>
        </div>
      </div>

      {/* Bottom letterbox bar + progress line */}
      <div className="relative z-20 flex w-full flex-col items-center justify-end bg-gradient-to-t from-black via-black/92 to-transparent pb-5 pt-10 sm:pb-7">
        <div className="h-[3px] w-[min(480px,80vw)] overflow-hidden bg-[#2b1014]">
          <div
            className="h-full bg-gradient-to-r from-[#8f1820] via-[#e84a3c] to-[#ffd29d] transition-[width] duration-100 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2.5 text-xs tracking-[0.14em] text-[#cbb0a9]">
          {lang === 'pl'
            ? 'Naciśnij Space, Enter lub Esc, aby natychmiast wrócić do walki'
            : 'Press Space, Enter, or Esc to return immediately to combat'}
        </div>
      </div>
    </div>
  );
}
