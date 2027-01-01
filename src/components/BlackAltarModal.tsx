import {
  Brain,
  Coins,
  Droplets,
  Flame,
  Hammer,
  Heart,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { HudSnapshot, Lang } from '../game/types';
import { COPY } from '../game/i18n';

interface BlackAltarModalProps {
  hud: HudSnapshot;
  lang: Lang;
  onBuyHoly: () => void;
  onBuyMinor: () => void;
  onBuyCursed: () => void;
  onBuyForge: () => void;
  onChalice: (choice: 'light' | 'ink') => void;
  onReroll: () => void;
  onTransmute: () => void;
  onClose: () => void;
}

const ROMAN = ['0', 'I', 'II', 'III'] as const;

export function BlackAltarModal({
  hud,
  lang,
  onBuyHoly,
  onBuyMinor,
  onBuyCursed,
  onBuyForge,
  onChalice,
  onReroll,
  onTransmute,
  onClose,
}: BlackAltarModalProps) {
  const shop = hud.shopState;
  if (!shop) return null;
  const t = COPY[lang];
  const cursedMeta = t.cursedRelics[shop.cursedId];
  const forgeMax = hud.weaponForgeLevel >= 3;
  const canAffordHoly = !shop.holyBought && hud.obols >= shop.holyCost;
  const canAffordMinor = !shop.minorBought && hud.obols >= shop.minorCost;
  const canAffordForge = !forgeMax && hud.obols >= shop.forgeCost;
  const canReroll = hud.obols >= shop.rerollCost;
  const canTransmute = !shop.transmuteUsed && hud.obols >= 45 && hud.sanity >= 15;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-3 sm:p-5">
      <div className="ember-scroll flex max-h-[92vh] w-[min(860px,96vw)] flex-col gap-4 overflow-y-auto border border-[#c9964e]/60 bg-[#0d0912] p-4 shadow-2xl sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#c9964e]/25 pb-3">
          <div>
            <div className="text-[10px] font-semibold tracking-[0.28em] text-[#b975ff]">
              {t.blackAltarSub}
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-[0.18em] text-[#f5ebd8]">
              {t.blackAltar}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.12em] tabular-nums">
            <span className="inline-flex items-center gap-1.5 border border-[#ffd166]/55 bg-[#1e160c] px-2.5 py-1 text-[#ffe196]">
              <Coins className="h-3.5 w-3.5 text-[#ffd166]" /> {hud.obols} {t.obols}
            </span>
            <span className="inline-flex items-center gap-1.5 border border-[#d64b33]/50 bg-[#1d0d0c] px-2.5 py-1 text-[#ffafa0]">
              <Heart className="h-3.5 w-3.5 text-[#ff6d54]" /> {hud.hp}/{hud.maxHp}
            </span>
            <span className="inline-flex items-center gap-1.5 border border-[#b975ff]/50 bg-[#190f24] px-2.5 py-1 text-[#e0b8ff]">
              <Brain className="h-3.5 w-3.5 text-[#c882ff]" /> {hud.sanity}
            </span>
            <span className="inline-flex items-center gap-1.5 border border-[#46efff]/45 bg-[#0c1d24] px-2.5 py-1 text-[#9cf5ff]">
              <Hammer className="h-3.5 w-3.5 text-[#46efff]" /> +{ROMAN[hud.weaponForgeLevel] ?? hud.weaponForgeLevel}
            </span>
          </div>
        </div>

        {/* Narrator line inside shop */}
        {hud.narrator && (
          <div className="border-x-2 border-[#b938ff] bg-[#140d1d] px-4 py-1.5 text-center text-xs italic text-[#e8ddee]">
            “{hud.narrator.text}”
          </div>
        )}

        {/* Relic offerings */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          {/* Holy Relic */}
          <button
            type="button"
            disabled={!canAffordHoly}
            onClick={onBuyHoly}
            className={`flex cursor-pointer flex-col items-start justify-between border p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
              shop.holyBought
                ? 'border-[#c9964e]/20 bg-[#120e17] opacity-55'
                : canAffordHoly
                  ? 'border-[#ffd166]/60 bg-[#1c150c] hover:border-[#ffe28a] hover:bg-[#2a1f10]'
                  : 'border-[#c9964e]/28 bg-[#140f19] opacity-65'
            }`}
          >
            <div className="w-full">
              <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-[#ffd166]">
                <span className="inline-flex items-center gap-1">
                  <Sun className="h-3 w-3" /> {t.holyLabel}
                </span>
                <span className="tabular-nums">{shop.holyBought ? t.purchased : `${shop.holyCost}`}</span>
              </div>
              <div className="font-display mt-2 text-base font-bold tracking-wider text-[#f5ebd8]">
                {t.relics[shop.holyRelic]}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#cfc3b2]">
                {t.relicDesc[shop.holyRelic]}
              </p>
              <div className="mt-2 border-t border-[#ffd166]/18 pt-1.5 text-[10px] font-semibold text-[#ffe08a]">
                +20 MAX HP · +1 {t.perks.ward.name} · +25 {t.sanity}
              </div>
            </div>
          </button>

          {/* Minor Relic */}
          <button
            type="button"
            disabled={!canAffordMinor}
            onClick={onBuyMinor}
            className={`flex cursor-pointer flex-col items-start justify-between border p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
              shop.minorBought
                ? 'border-[#c9964e]/20 bg-[#120e17] opacity-55'
                : canAffordMinor
                  ? 'border-[#46efff]/55 bg-[#0c1a22] hover:border-[#8ef6ff] hover:bg-[#122733]'
                  : 'border-[#c9964e]/28 bg-[#140f19] opacity-65'
            }`}
          >
            <div className="w-full">
              <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-[#46efff]">
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3 w-3" /> {t.minorLabel}
                </span>
                <span className="tabular-nums">{shop.minorBought ? t.purchased : `${shop.minorCost}`}</span>
              </div>
              <div className="font-display mt-2 text-base font-bold tracking-wider text-[#f5ebd8]">
                {t.relics[shop.minorRelic]}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#cfc3b2]">
                {t.relicDesc[shop.minorRelic]}
              </p>
              <div className="mt-2 border-t border-[#46efff]/18 pt-1.5 text-[10px] font-semibold text-[#9af6ff]">
                +12 HP
              </div>
            </div>
          </button>

          {/* Cursed Relic */}
          <button
            type="button"
            disabled={shop.cursedBought}
            onClick={onBuyCursed}
            className={`flex cursor-pointer flex-col items-start justify-between border p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
              shop.cursedBought
                ? 'border-[#b938ff]/20 bg-[#120e17] opacity-55'
                : 'border-[#e04232]/70 bg-[#200c14] hover:border-[#ff7264] hover:bg-[#2f121d]'
            }`}
          >
            <div className="w-full">
              <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.18em] text-[#ff7c6e]">
                <span className="inline-flex items-center gap-1">
                  <Skull className="h-3 w-3" /> {t.cursedLabel}
                </span>
                <span>{shop.cursedBought ? t.purchased : cursedMeta.cost}</span>
              </div>
              <div className="font-display mt-2 text-base font-bold tracking-wider text-[#ffe2df]">
                {cursedMeta.name}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#e6c4c2]">{cursedMeta.effect}</p>
              <div className="mt-2 border-t border-[#e04232]/25 pt-1.5 text-[10px] font-semibold text-[#ff9f94]">
                0 {t.obols} · {cursedMeta.cost}
              </div>
            </div>
          </button>
        </div>

        {/* Forge & Chalice row */}
        <div className="grid gap-2.5 md:grid-cols-2">
          {/* Dual-Fire Forge */}
          <button
            type="button"
            disabled={!canAffordForge}
            onClick={onBuyForge}
            className={`flex cursor-pointer flex-col items-start border p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
              forgeMax
                ? 'border-[#ffd166]/45 bg-[#1b140c] opacity-70'
                : canAffordForge
                  ? 'border-[#e3a858]/65 bg-[#1f140d] hover:border-[#ffd268] hover:bg-[#2d1d12]'
                  : 'border-[#c9964e]/28 bg-[#140f19] opacity-65'
            }`}
          >
            <div className="flex w-full items-center justify-between text-[10px] font-bold tracking-[0.18em] text-[#e8b86d]">
              <span className="inline-flex items-center gap-1.5">
                <Hammer className="h-3.5 w-3.5" /> {t.altForge}
              </span>
              <span className="tabular-nums">
                {forgeMax ? t.forgeMax : `${shop.forgeCost} ${t.obols}`}
              </span>
            </div>
            <div className="font-display mt-1.5 text-base font-bold tracking-wider text-[#f5ebd8]">
              {t.forgeBtn} · {t.dualAltNames[hud.focusMode]}
            </div>
            <div className="mt-1 text-xs text-[#cfc3b2]">
              +28% {t.altFire} DMG · +15% radius · {t.altFire} 100%
            </div>
            <div className="mt-2 flex gap-1.5">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className="h-1.5 w-10 border border-[#c9964e]/40"
                  style={{
                    backgroundColor: idx < hud.weaponForgeLevel ? '#ffd166' : 'rgba(20,15,25,0.9)',
                  }}
                />
              ))}
            </div>
          </button>

          {/* Chalice choice */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={shop.chaliceUsed}
              onClick={() => onChalice('light')}
              className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors disabled:cursor-not-allowed ${
                shop.chaliceUsed
                  ? 'border-[#c9964e]/18 bg-[#120e17] opacity-50'
                  : 'border-[#ffbe52]/55 bg-[#20160c] hover:border-[#ffe08a] hover:bg-[#2f2011]'
              }`}
            >
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.15em] text-[#ffd479]">
                <Flame className="h-3.5 w-3.5" /> {t.chaliceLight}
              </span>
              <span className="mt-1.5 text-[11px] leading-snug text-[#ddd1bf]">
                {t.chaliceLightDesc}
              </span>
            </button>
            <button
              type="button"
              disabled={shop.chaliceUsed}
              onClick={() => onChalice('ink')}
              className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors disabled:cursor-not-allowed ${
                shop.chaliceUsed
                  ? 'border-[#b938ff]/18 bg-[#120e17] opacity-50'
                  : 'border-[#b938ff]/60 bg-[#1a0f26] hover:border-[#d79cff] hover:bg-[#28163a]'
              }`}
            >
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.15em] text-[#d79cff]">
                <Droplets className="h-3.5 w-3.5" /> {t.chaliceInk}
              </span>
              <span className="mt-1.5 text-[11px] leading-snug text-[#dcd0e8]">
                {t.chaliceInkDesc}
              </span>
            </button>
          </div>
        </div>

        {/* Utility row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c9964e]/25 pt-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!canTransmute}
              onClick={onTransmute}
              title={t.transmuteDesc}
              className={`flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[11px] font-bold tracking-[0.12em] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                canTransmute
                  ? 'border-[#b975ff]/70 bg-[#1d102b] text-[#e8caff] hover:bg-[#2c1842]'
                  : 'border-[#c9964e]/25 bg-[#140f19] text-[#a89b8d]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#c882ff]" />
              {t.transmuteBtn} (45 / -15 {t.sanity})
            </button>
            <button
              type="button"
              disabled={!canReroll}
              onClick={onReroll}
              className={`flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[11px] font-bold tracking-[0.12em] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                canReroll
                  ? 'border-[#46efff]/55 bg-[#0e242c] text-[#b4f7ff] hover:bg-[#163844]'
                  : 'border-[#c9964e]/25 bg-[#140f19] text-[#a89b8d]'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.rerollOffer} ({shop.rerollCost})
            </button>
          </div>

          <div className="flex items-center gap-3">
            {(hud.cursedRelics > 0 || hud.transmutedCount > 0) && (
              <div className="hidden text-[10px] font-semibold tracking-[0.12em] text-[#b9a8bf] sm:block">
                {hud.cursedRelics > 0 && `${t.cursedLabel}: ${hud.cursedRelics}`}
                {hud.cursedRelics > 0 && hud.transmutedCount > 0 && ' · '}
                {hud.transmutedCount > 0 && `T${hud.transmutedCount}`}
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="font-display cursor-pointer border border-[#f0b464] bg-[#8f3018] px-5 py-2 text-xs font-bold tracking-[0.18em] text-[#fff4e4] transition-colors hover:bg-[#b53e1e]"
            >
              {t.leaveAltar}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
