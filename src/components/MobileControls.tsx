import { useRef, useState } from 'react';
import {
  ArrowUp,
  Bell,
  Compass,
  Crosshair,
  Flame,
  Repeat,
  RotateCw,
  Skull,
  Wind,
  Zap,
} from 'lucide-react';
import type { EmberEngine } from '../game/EmberEngine';
import type { HudSnapshot } from '../game/types';

interface MobileControlsProps {
  engineRef: React.RefObject<EmberEngine | null>;
  visible: boolean;
  hud?: HudSnapshot | null;
}

export function MobileControls({ engineRef, visible, hud }: MobileControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const lookRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const moveRef = useRef<{ id: number; ox: number; oy: number } | null>(null);

  // Strictly obey manual PC / Telefon / Auto switch
  if (!visible || !hud?.effectiveTouch) return null;

  const bellReady = (hud.bellReady ?? 1) >= 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none" style={{ touchAction: 'none' }}>
      {/* Left dynamic thumb joystick using pointerId capture for true multi-touch */}
      <div
        className="pointer-events-auto fixed flex h-24 w-24 items-center justify-center rounded-full border border-[#c9964e]/45 bg-[#0c0910]/55 sm:h-28 sm:w-28"
        style={{
          left: 'max(0.85rem, env(safe-area-inset-left))',
          bottom: 'max(5.5rem, calc(env(safe-area-inset-bottom) + 4.75rem))',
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
          className="h-10 w-10 rounded-full border border-[#e3a858]/80 bg-[#2a1d14]/80 transition-transform duration-75"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right-half smooth pointerId look zone */}
      <div
        className="pointer-events-auto fixed bottom-20 right-0 top-14 w-[48vw]"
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

      {/* Contextual Execute / Portal quick buttons */}
      {(hud.canExecute || hud.portalActive) && (
        <div
          className="pointer-events-auto fixed flex gap-2"
          style={{
            right: 'max(0.85rem, env(safe-area-inset-right))',
            bottom: 'max(14rem, calc(env(safe-area-inset-bottom) + 13.2rem))',
          }}
        >
          {hud.canExecute && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerExecute();
              }}
              className="flex h-10 items-center gap-1 rounded-full border border-[#ffd166]/85 bg-[#2a1808]/92 px-3 text-[11px] font-bold tracking-wider text-[#ffe48f]"
            >
              <Skull className="h-4 w-4" />
            </button>
          )}
          {hud.portalActive && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.enterPortal();
              }}
              className="flex h-10 items-center gap-1 rounded-full border border-[#4b9e96]/90 bg-[#0b231e]/92 px-3 text-[11px] font-bold tracking-wider text-[#8ef7de]"
            >
              <Compass className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Ergonomic right-thumb action cluster (no PC key letters) */}
      <div
        className="pointer-events-auto fixed grid grid-cols-4 gap-1.5 sm:gap-2"
        style={{
          right: 'max(0.85rem, env(safe-area-inset-right))',
          bottom: 'max(5.5rem, calc(env(safe-area-inset-bottom) + 4.75rem))',
          touchAction: 'none',
        }}
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerBell();
          }}
          className={`flex h-11 w-11 items-center justify-center rounded-full border ${
            bellReady
              ? 'border-[#e07c2e]/80 bg-[#26150a]/88 text-[#ffbe66]'
              : 'border-[#5a4a3a]/40 bg-[#120d0a]/75 text-[#7a6b5e]'
          }`}
          aria-label="Dzwon"
        >
          <Bell className="h-4 w-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.reloadWeapon();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c9964e]/60 bg-[#14101a]/88 text-[#e6d6bc]"
          aria-label="Przeładuj"
        >
          <RotateCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerWeaponMode2();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#4b9e96]/80 bg-[#0d2224]/88 text-[#8ff5ea]"
          aria-label="Tryb 2"
        >
          <Zap className="h-4 w-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            engineRef.current?.setTouchFire(true);
          }}
          onPointerUp={() => engineRef.current?.setTouchFire(false)}
          onPointerCancel={() => engineRef.current?.setTouchFire(false)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#d92832]/90 bg-[#320e12]/90 text-[#ff9f96]"
          aria-label="Ogień"
        >
          <Crosshair className="h-5 w-5" />
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerJump();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c9964e]/55 bg-[#15101b]/88 text-[#e6d6bc]"
          aria-label="Skok"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.cycleWeapon();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c9964e]/55 bg-[#15101b]/88 text-[#e6d6bc]"
          aria-label="Zmień broń"
        >
          <Repeat className="h-4 w-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerDash();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e3a858]/70 bg-[#1c130a]/88 text-[#f0c784]"
          aria-label="Unik"
        >
          <Wind className="h-4 w-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (hud.novaReady) engineRef.current?.triggerNova();
            else engineRef.current?.triggerDualAlt();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d47a28]/75 bg-[#24130a]/88 text-[#ffd48a]"
          aria-label="Super"
        >
          <Flame className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
