import { useEffect, useRef, useState } from 'react';
import { Compass, Crosshair, Flame, Repeat, RotateCw, Skull, Wind, Zap } from 'lucide-react';
import type { EmberEngine } from '../game/EmberEngine';
import type { HudSnapshot } from '../game/types';

interface MobileControlsProps {
  engineRef: React.RefObject<EmberEngine | null>;
  visible: boolean;
  hud?: HudSnapshot | null;
}

export function MobileControls({ engineRef, visible, hud }: MobileControlsProps) {
  const [isTouch, setIsTouch] = useState(false);
  const lookRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const moveRef = useRef<{ id: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const coarse =
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints ?? 0) > 0;
    setIsTouch(Boolean(coarse));
  }, []);

  if (!visible || !isTouch) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Left movement pad (kept clear of bottom HP/Amulets HUD bar) */}
      <div
        className="pointer-events-auto fixed bottom-24 left-3.5 flex h-24 w-24 items-center justify-center rounded-full border border-[#c9964e]/45 bg-[#0c0910]/60 sm:bottom-28 sm:left-5 sm:h-28 sm:w-28"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          const r = e.currentTarget.getBoundingClientRect();
          moveRef.current = { id: t.identifier, ox: r.left + r.width / 2, oy: r.top + r.height / 2 };
        }}
        onTouchMove={(e) => {
          if (!moveRef.current) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === moveRef.current.id) {
              const dx = Math.max(-1, Math.min(1, (t.clientX - moveRef.current.ox) / 38));
              const dy = Math.max(-1, Math.min(1, -(t.clientY - moveRef.current.oy) / 38));
              engineRef.current?.setTouchMove(dx, dy);
            }
          }
        }}
        onTouchEnd={() => {
          moveRef.current = null;
          engineRef.current?.setTouchMove(0, 0);
        }}
        onTouchCancel={() => {
          moveRef.current = null;
          engineRef.current?.setTouchMove(0, 0);
        }}
      >
        <div className="h-9 w-9 rounded-full border border-[#e3a858]/70 bg-[#2a1d14]/75" />
      </div>

      {/* Right-half smooth touch drag look area (never requests PointerLock) */}
      <div
        className="pointer-events-auto fixed bottom-24 right-0 top-14 w-[48vw]"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          lookRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          if (!lookRef.current) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === lookRef.current.id) {
              const dx = t.clientX - lookRef.current.x;
              const dy = t.clientY - lookRef.current.y;
              lookRef.current.x = t.clientX;
              lookRef.current.y = t.clientY;
              engineRef.current?.applyLook(dx * 1.45, dy * 1.45);
            }
          }
        }}
        onTouchEnd={() => {
          lookRef.current = null;
        }}
        onTouchCancel={() => {
          lookRef.current = null;
        }}
      />

      {/* Contextual Execute / Portal quick buttons above right cluster */}
      {(hud?.canExecute || hud?.portalActive) && (
        <div className="pointer-events-auto fixed bottom-56 right-4 flex gap-2">
          {hud?.canExecute && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerExecute();
              }}
              className="flex h-10 items-center gap-1 rounded-full border border-[#ffd166]/85 bg-[#2a1808]/92 px-3 text-[10px] font-bold tracking-wider text-[#ffe48f]"
            >
              <Skull className="h-4 w-4" /> F
            </button>
          )}
          {hud?.portalActive && (
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                engineRef.current?.enterPortal();
              }}
              className="flex h-10 items-center gap-1 rounded-full border border-[#2e8f7b]/90 bg-[#0b231e]/92 px-3 text-[10px] font-bold tracking-wider text-[#8ef7de]"
            >
              <Compass className="h-4 w-4" /> G
            </button>
          )}
        </div>
      )}

      {/* Action buttons: Mode 1 Fire, Mode 2 Alt, Dash, Reload, Swap, Nova */}
      <div className="pointer-events-auto fixed bottom-24 right-3.5 grid grid-cols-3 gap-1.5 sm:bottom-28 sm:right-5 sm:gap-2">
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            engineRef.current?.reloadWeapon();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c9964e]/60 bg-[#14101a]/88 text-[#e6d6bc]"
          title="Reload"
        >
          <RotateCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerWeaponMode2();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#3ef0ff]/75 bg-[#0a222b]/88 text-[#7ef6ff]"
          title="Mode 2"
        >
          <Zap className="h-4 w-4" />
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            engineRef.current?.setTouchFire(true);
          }}
          onTouchEnd={() => engineRef.current?.setTouchFire(false)}
          onTouchCancel={() => engineRef.current?.setTouchFire(false)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ff7038]/80 bg-[#2a100c]/90 text-[#ffaa80]"
          title="Fire"
        >
          <Crosshair className="h-5 w-5" />
        </button>

        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            engineRef.current?.cycleWeapon();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c9964e]/60 bg-[#15101b]/88 text-[#e6d6bc]"
          title="Switch Weapon"
        >
          <Repeat className="h-4 w-4" />
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            engineRef.current?.triggerDash();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e3a858]/70 bg-[#1c130a]/88 text-[#f0c784]"
          title="Dodge"
        >
          <Wind className="h-4 w-4" />
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            e.stopPropagation();
            if (hud?.novaReady) engineRef.current?.triggerNova();
            else engineRef.current?.triggerDualAlt();
          }}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d47a28]/75 bg-[#24130a]/88 text-[#ffd48a]"
          title="Nova / Alt"
        >
          <Flame className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
