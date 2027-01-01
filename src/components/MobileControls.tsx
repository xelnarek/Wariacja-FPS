import { useRef, useState } from 'react';
import {
  ArrowUp,
  Compass,
  Crosshair,
  Flame,
  Skull,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import type { EmberEngine } from '../game/EmberEngine';
import type { HudSnapshot, Lang } from '../game/types';

interface MobileControlsProps {
  engineRef: React.RefObject<EmberEngine | null>;
  visible: boolean;
  hud?: HudSnapshot | null;
  lang?: Lang;
}

export function MobileControls({
  engineRef,
  visible,
  hud,
  lang = 'pl',
}: MobileControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const lookRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const moveRef = useRef<{ id: number; ox: number; oy: number } | null>(null);
  const fireAimRef = useRef<{ id: number; x: number; y: number } | null>(null);

  // Strictly obey manual PC / Telefon / Auto switch
  if (!visible || !hud?.effectiveTouch) return null;

  const isPl = lang === 'pl';
  const mode2Ready = (hud.mode2Ready ?? 1) >= 0.99;
  const dashReady = (hud.dashReady ?? 1) >= 0.99;
  const killstreakReady = Boolean(hud.killstreakReady);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Full unobstructed right-side camera look surface (underneath thumb buttons) */}
      <div
        className="pointer-events-auto fixed bottom-0 right-0 top-14 left-[38vw]"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          if (lookRef.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          lookRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!lookRef.current || e.pointerId !== lookRef.current.id) return;
          const dx = e.clientX - lookRef.current.x;
          const dy = e.clientY - lookRef.current.y;
          lookRef.current.x = e.clientX;
          lookRef.current.y = e.clientY;
          engineRef.current?.applyLook(dx * 1.45, dy * 1.45);
        }}
        onPointerUp={(e) => {
          if (lookRef.current?.id === e.pointerId) lookRef.current = null;
        }}
        onPointerCancel={(e) => {
          if (lookRef.current?.id === e.pointerId) lookRef.current = null;
        }}
      />

      {/* Left dynamic thumb joystick using pointerId capture for true multi-touch */}
      <div
        className="pointer-events-auto fixed flex h-24 w-24 items-center justify-center rounded-full border border-[#c9964e]/45 bg-[#0c0910]/50 sm:h-28 sm:w-28"
        style={{
          left: 'max(0.85rem, env(safe-area-inset-left))',
          bottom: 'max(5.2rem, calc(env(safe-area-inset-bottom) + 4.4rem))',
          touchAction: 'none',
        }}
        onPointerDown={(e) => {
          if (moveRef.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          const ox = r.left + r.width / 2;
          const oy = r.top + r.height / 2;
          moveRef.current = { id: e.pointerId, ox, oy };
          const dx = Math.max(-1, Math.min(1, (e.clientX - ox) / 38));
          const dy = Math.max(-1, Math.min(1, (e.clientY - oy) / 38));
          setKnob({ x: dx * 26, y: dy * 26 });
          engineRef.current?.setTouchMove(dx, -dy);
        }}
        onPointerMove={(e) => {
          if (!moveRef.current || e.pointerId !== moveRef.current.id) return;
          const dx = Math.max(-1, Math.min(1, (e.clientX - moveRef.current.ox) / 38));
          const dy = Math.max(-1, Math.min(1, (e.clientY - moveRef.current.oy) / 38));
          setKnob({ x: dx * 26, y: dy * 26 });
          engineRef.current?.setTouchMove(dx, -dy);
        }}
        onPointerUp={(e) => {
          if (moveRef.current?.id !== e.pointerId) return;
          moveRef.current = null;
          setKnob({ x: 0, y: 0 });
          engineRef.current?.setTouchMove(0, 0);
        }}
        onPointerCancel={(e) => {
          if (moveRef.current?.id !== e.pointerId) return;
          moveRef.current = null;
          setKnob({ x: 0, y: 0 });
          engineRef.current?.setTouchMove(0, 0);
        }}
      >
        <div
          className="h-10 w-10 rounded-full border border-[#e3a858]/80 bg-[#2a1d14]/82 transition-transform duration-75"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Contextual left-side prompts (above joystick so right aim space stays 100% clear) */}
      {(hud.canExecute || hud.portalActive || hud.nearWeaponDrop) && (
        <div
          className="pointer-events-auto fixed flex flex-col gap-2"
          style={{
            left: 'max(0.85rem, env(safe-area-inset-left))',
            bottom: 'max(12.2rem, calc(env(safe-area-inset-bottom) + 11.4rem))',
          }}
        >
          {hud.canExecute && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerExecute();
              }}
              className="flex h-11 items-center gap-1.5 rounded-full border border-[#ffd166]/90 bg-[#2a1808]/94 px-3.5 text-[11px] font-bold tracking-wider text-[#ffe48f] shadow-lg"
              aria-label={isPl ? 'Dobij' : 'Execute'}
            >
              <Skull className="h-4 w-4" />
              <span>{isPl ? 'Dobij' : 'Exec'}</span>
            </button>
          )}
          {hud.portalActive && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.enterPortal();
              }}
              className="flex h-11 items-center gap-1.5 rounded-full border border-[#4b9e96]/90 bg-[#0b231e]/94 px-3.5 text-[11px] font-bold tracking-wider text-[#8ef7de] shadow-lg"
              aria-label="Portal"
            >
              <Compass className="h-4 w-4" />
              <span>Portal</span>
            </button>
          )}
          {hud.nearWeaponDrop && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.pickupWeaponDrop();
              }}
              className="flex h-11 items-center gap-1.5 rounded-full border border-[#f09a42]/90 bg-[#1a1008]/94 px-3.5 text-[11px] font-bold tracking-wider text-[#ffd9a8] shadow-lg"
              aria-label={isPl ? 'Podnieś broń' : 'Pick up'}
            >
              <Sparkles className="h-4 w-4" />
              <span>{isPl ? 'Broń' : 'Loot'}</span>
            </button>
          )}
        </div>
      )}

      {/* Ergonomic right-thumb curved arc (4 clear controls + pulsing Special when 12/12 ready) */}
      {/* 1. Primary FIRE button — supports drag-to-aim while held */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          fireAimRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          engineRef.current?.setTouchFire(true);
        }}
        onPointerMove={(e) => {
          if (!fireAimRef.current || e.pointerId !== fireAimRef.current.id) return;
          const dx = e.clientX - fireAimRef.current.x;
          const dy = e.clientY - fireAimRef.current.y;
          fireAimRef.current.x = e.clientX;
          fireAimRef.current.y = e.clientY;
          engineRef.current?.applyLook(dx * 1.35, dy * 1.35);
        }}
        onPointerUp={(e) => {
          if (fireAimRef.current?.id === e.pointerId) fireAimRef.current = null;
          engineRef.current?.setTouchFire(false);
        }}
        onPointerCancel={(e) => {
          if (fireAimRef.current?.id === e.pointerId) fireAimRef.current = null;
          engineRef.current?.setTouchFire(false);
        }}
        style={{
          right: 'max(0.95rem, env(safe-area-inset-right))',
          bottom: 'max(5.1rem, calc(env(safe-area-inset-bottom) + 4.3rem))',
          touchAction: 'none',
        }}
        className="pointer-events-auto fixed flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#e0383e]/95 bg-[#360d12]/88 text-[#ffb2aa] shadow-[0_0_20px_rgba(217,40,50,0.35)] active:scale-95"
        aria-label={isPl ? 'Ogień' : 'Fire'}
      >
        <Crosshair className="h-6 w-6" />
        <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider leading-none">
          {isPl ? 'Ogień' : 'Fire'}
        </span>
      </button>

      {/* 2. M2 Alt-Fire (diagonal upper-left of Fire) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          engineRef.current?.triggerWeaponMode2();
        }}
        style={{
          right: 'calc(max(0.95rem, env(safe-area-inset-right)) + 4.6rem)',
          bottom: 'calc(max(5.1rem, calc(env(safe-area-inset-bottom) + 4.3rem)) + 2.35rem)',
          touchAction: 'none',
        }}
        className={`pointer-events-auto fixed flex h-12 w-12 flex-col items-center justify-center rounded-full border transition-colors active:scale-95 ${
          mode2Ready
            ? 'border-[#4b9e96]/95 bg-[#0d2628]/90 text-[#92fff2] shadow-[0_0_12px_rgba(75,158,150,0.32)]'
            : 'border-[#4a5256]/50 bg-[#0d1214]/70 text-[#728085]'
        }`}
        aria-label="M2"
      >
        <Zap className="h-4 w-4" />
        <span className="mt-0.5 text-[8.5px] font-bold uppercase tracking-wider leading-none">
          M2
        </span>
      </button>

      {/* 3. Jump (cleanly above Fire) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          engineRef.current?.triggerJump();
        }}
        style={{
          right: 'calc(max(0.95rem, env(safe-area-inset-right)) + 0.5rem)',
          bottom: 'calc(max(5.1rem, calc(env(safe-area-inset-bottom) + 4.3rem)) + 5.1rem)',
          touchAction: 'none',
        }}
        className="pointer-events-auto fixed flex h-11 w-11 flex-col items-center justify-center rounded-full border border-[#c9964e]/65 bg-[#15101b]/88 text-[#eadbc4] active:scale-95"
        aria-label={isPl ? 'Skok' : 'Jump'}
      >
        <ArrowUp className="h-4 w-4" />
        <span className="text-[8px] font-bold uppercase tracking-wider leading-none">
          {isPl ? 'Skok' : 'Jump'}
        </span>
      </button>

      {/* 4. Dash (left of Fire) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          engineRef.current?.triggerDash();
        }}
        style={{
          right: 'calc(max(0.95rem, env(safe-area-inset-right)) + 5.1rem)',
          bottom: 'calc(max(5.1rem, calc(env(safe-area-inset-bottom) + 4.3rem)) - 0.1rem)',
          touchAction: 'none',
        }}
        className={`pointer-events-auto fixed flex h-11 w-11 flex-col items-center justify-center rounded-full border active:scale-95 ${
          dashReady
            ? 'border-[#e3a858]/85 bg-[#1f140a]/90 text-[#f5cf8e]'
            : 'border-[#5a4a3a]/45 bg-[#120d0a]/72 text-[#807060]'
        }`}
        aria-label={isPl ? 'Unik' : 'Dash'}
      >
        <Wind className="h-4 w-4" />
        <span className="text-[8px] font-bold uppercase tracking-wider leading-none">
          {isPl ? 'Unik' : 'Dash'}
        </span>
      </button>

      {/* 5. Streamlined Killstreak Special — emerges ONLY when 12/12 kills are charged */}
      {killstreakReady && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerKillstreakSpecial();
          }}
          style={{
            right: 'calc(max(0.95rem, env(safe-area-inset-right)) + 4.1rem)',
            bottom: 'calc(max(5.1rem, calc(env(safe-area-inset-bottom) + 4.3rem)) + 6.1rem)',
            touchAction: 'none',
          }}
          className="pointer-events-auto fixed flex h-12 w-12 animate-pulse flex-col items-center justify-center rounded-full border-2 border-[#ffd166] bg-[#36160a]/95 text-[#ffe38a] shadow-[0_0_20px_rgba(255,160,64,0.55)] active:scale-95"
          aria-label={isPl ? 'Katarzys' : 'Catharsis'}
        >
          <Flame className="h-4 w-4 text-[#ffae42]" />
          <span className="mt-0.5 text-[7.5px] font-bold uppercase tracking-wider leading-none">
            {isPl ? 'Rzeź' : 'Fury'}
          </span>
        </button>
      )}
    </div>
  );
}
