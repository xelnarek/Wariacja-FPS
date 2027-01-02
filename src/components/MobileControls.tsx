import { useRef, useState } from 'react';
import {
  ArrowUp,
  Compass,
  Crosshair,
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
      {(hud.nearPortal || hud.nearWeaponDrop) && (
        <div
          className="pointer-events-auto fixed flex flex-col gap-2"
          style={{
            left: 'max(0.85rem, env(safe-area-inset-left))',
            bottom: 'max(12.2rem, calc(env(safe-area-inset-bottom) + 11.4rem))',
          }}
        >
          {hud.nearPortal && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.enterPortal();
              }}
              className="flex h-11 items-center gap-1.5 rounded-full border border-[#4b9e96]/90 bg-[#0b231e]/94 px-4 text-xs font-bold tracking-wider text-[#8ef7de] shadow-lg"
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
              className="flex h-11 items-center gap-1.5 rounded-full border border-[#f09a42]/90 bg-[#1a1008]/94 px-4 text-xs font-bold tracking-wider text-[#ffd9a8] shadow-lg"
              aria-label={isPl ? 'Podnieś broń' : 'Pick up'}
            >
              <Sparkles className="h-4 w-4" />
              <span>{isPl ? 'Broń' : 'Loot'}</span>
            </button>
          )}
        </div>
      )}

      {hud.eclipseShard?.ready&&<button type="button" aria-label={isPl?'Wywołaj Szał':'Unleash Surge'} onPointerDown={(e)=>{e.stopPropagation();engineRef.current?.activateEclipseShard();}}
        className="pointer-events-auto fixed left-1/2 top-[15%] z-30 flex min-h-11 max-w-[43vw] -translate-x-1/2 flex-col items-center justify-center rounded border border-[#b8926f] bg-[#21150e]/95 px-3 py-1 text-xs font-bold text-[#e6dac3]">
        <span className="flex items-center gap-1"><Sparkles className="h-4 w-4"/>{isPl?'Szał':'Surge'} · {hud.eclipseShard.seconds}s</span>
        <span className="text-[9px] font-normal">{isPl?'Furia 7s · +15 PŻ':'Fury 7s · +15 HP'}</span>
      </button>}

      {/* Ergonomic right-thumb curved arc (4 clear controls) */}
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
          bottom: 'max(5.5rem, calc(env(safe-area-inset-bottom) + 4.8rem))',
          touchAction: 'none',
        }}
        className="pointer-events-auto fixed flex h-17 w-17 flex-col items-center justify-center rounded-full border-2 border-[#e0383e]/95 bg-[#360d12]/90 text-[#ffbeb6] shadow-[0_0_22px_rgba(217,40,50,0.38)] active:scale-95"
        aria-label={isPl ? 'Ogień' : 'Fire'}
      >
        <Crosshair className="h-6 w-6" />
        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider leading-none">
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
          right: 'calc(max(0.95rem, env(safe-area-inset-right)) + 4.8rem)',
          bottom: 'calc(max(5.5rem, calc(env(safe-area-inset-bottom) + 4.8rem)) + 2.45rem)',
          touchAction: 'none',
        }}
        className={`pointer-events-auto fixed flex h-12 w-12 flex-col items-center justify-center rounded-full border transition-colors active:scale-95 ${
          mode2Ready
            ? 'border-[#4b9e96]/95 bg-[#0d2628]/92 text-[#92fff2] shadow-[0_0_12px_rgba(75,158,150,0.32)]'
            : 'border-[#556065]/55 bg-[#0d1214]/78 text-[#8f9ea3]'
        }`}
        aria-label="M2"
      >
        <Zap className="h-4 w-4" />
        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider leading-none">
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
          bottom: 'calc(max(5.5rem, calc(env(safe-area-inset-bottom) + 4.8rem)) + 5.2rem)',
          touchAction: 'none',
        }}
        className="pointer-events-auto fixed flex h-12 w-12 flex-col items-center justify-center rounded-full border border-[#c9964e]/75 bg-[#15101b]/90 text-[#f2e4ce] active:scale-95"
        aria-label={isPl ? 'Skok' : 'Jump'}
      >
        <ArrowUp className="h-4 w-4" />
        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider leading-none">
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
          right: 'calc(max(0.95rem, env(safe-area-inset-right)) + 5.2rem)',
          bottom: 'calc(max(5.5rem, calc(env(safe-area-inset-bottom) + 4.8rem)) - 0.1rem)',
          touchAction: 'none',
        }}
        className={`pointer-events-auto fixed flex h-12 w-12 flex-col items-center justify-center rounded-full border active:scale-95 ${
          dashReady
            ? 'border-[#e3a858]/90 bg-[#1f140a]/92 text-[#f7d496]'
            : 'border-[#5a4a3a]/55 bg-[#120d0a]/78 text-[#948474]'
        }`}
        aria-label={isPl ? 'Unik' : 'Dash'}
      >
        <Wind className="h-4 w-4" />
        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider leading-none">
          {isPl ? 'Unik' : 'Dash'}
        </span>
      </button>

    </div>
  );
}
