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
  const forgeBonus = (step: number) => '+' + step * hud.weaponForgeLevel + '%' +
    (forgeMax ? '' : ' → +' + step * (hud.weaponForgeLevel + 1) + '%');
  const canAffordHoly = !shop.holyBought && hud.obols >= shop.holyCost;
  const canAffordMinor = !shop.minorBought && hud.obols >= shop.minorCost;
  const canAffordForge = !forgeMax && hud.obols >= shop.forgeCost;
  const canReroll = hud.obols >= shop.rerollCost;
  const canTransmute = !shop.transmuteUsed && hud.obols >= 45 && hud.sanity >= 15;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-3 safe-top safe-bottom safe-x sm:p-5">
      <div className="gothic-panel relative flex max-h-[92dvh] w-[min(900px,96vw)] flex-col">
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#c9964e]/35 px-5 py-4 sm:px-6">
          <div>
            <div className="text-xs font-semibold tracking-[0.22em] text-[#c896ff]">
              {t.blackAltarSub}
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-3xl">
              {t.blackAltar}
            </h2>
          </div>

          <div className="gothic-inset flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#ffe196]">
              <Coins className="h-4 w-4 text-[#ffd166]" /> {hud.obols} {t.obols}
            </span>
            <span aria-hidden="true" className="text-[#6e5c4e]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#ffafa0]">
              <Heart className="h-4 w-4 text-[#ff6d54]" /> {hud.hp}/{hud.maxHp}
            </span>
            <span aria-hidden="true" className="text-[#6e5c4e]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#e0b8ff]">
              <Brain className="h-4 w-4 text-[#c882ff]" /> {hud.sanity}
            </span>
            <span aria-hidden="true" className="text-[#6e5c4e]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#9cf5ff]">
              <Hammer className="h-4 w-4 text-[#46efff]" /> +{ROMAN[hud.weaponForgeLevel] ?? hud.weaponForgeLevel}
            </span>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="ember-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* Narrator line inside shop */}
          {hud.narrator && (
            <div className="gothic-inset px-4 py-2.5 text-center text-sm italic text-[#efe3d2]">
              “{hud.narrator.text}”
            </div>
          )}

          {/* Relic offerings */}
          <div className="grid gap-3 sm:grid-cols-3">
            {/* Holy Relic */}
            <button
              type="button"
              disabled={!canAffordHoly}
              onClick={onBuyHoly}
              className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-between p-4 text-left transition-colors disabled:cursor-not-allowed ${
                shop.holyBought
                  ? 'gothic-inset opacity-55'
                  : canAffordHoly
                    ? 'gothic-card hover:border-[#ffe28a]'
                    : 'gothic-inset opacity-65'
              }`}
            >
              <div className="w-full">
                <div className="flex items-center justify-between text-xs font-bold tracking-[0.14em] text-[#ffd166]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5" /> {t.holyLabel}
                  </span>
                  <span className="font-mono-num">{shop.holyBought ? t.purchased : `${shop.holyCost}`}</span>
                </div>
                <div className="font-display mt-2 text-lg font-bold tracking-wider text-[#f8eedb]">
                  {t.relics[shop.holyRelic]}
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#ddd1bf]">
                  {t.relicDesc[shop.holyRelic]}
                </p>
                <div className="mt-3 border-t border-[#ffd166]/20 pt-2 text-xs font-semibold text-[#ffe08a]">
                  +20 MAX HP · +1 {t.perks.ward.name} · +25 {t.sanity}
                </div>
              </div>
            </button>

            {/* Minor Relic */}
            <button
              type="button"
              disabled={!canAffordMinor}
              onClick={onBuyMinor}
              className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-between p-4 text-left transition-colors disabled:cursor-not-allowed ${
                shop.minorBought
                  ? 'gothic-inset opacity-55'
                  : canAffordMinor
                    ? 'gothic-card hover:border-[#8ef6ff]'
                    : 'gothic-inset opacity-65'
              }`}
            >
              <div className="w-full">
                <div className="flex items-center justify-between text-xs font-bold tracking-[0.14em] text-[#6ceeff]">
                  <span className="inline-flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5" /> {t.minorLabel}
                  </span>
                  <span className="font-mono-num">{shop.minorBought ? t.purchased : `${shop.minorCost}`}</span>
                </div>
                <div className="font-display mt-2 text-lg font-bold tracking-wider text-[#f8eedb]">
                  {t.relics[shop.minorRelic]}
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#ddd1bf]">
                  {t.relicDesc[shop.minorRelic]}
                </p>
                <div className="mt-3 border-t border-[#46efff]/20 pt-2 text-xs font-semibold text-[#9af6ff]">
                  +12 HP
                </div>
              </div>
            </button>

            {/* Cursed Relic */}
            <button
              type="button"
              disabled={shop.cursedBought}
              onClick={onBuyCursed}
              className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-between p-4 text-left transition-colors disabled:cursor-not-allowed ${
                shop.cursedBought
                  ? 'gothic-inset opacity-55'
                  : 'gothic-card border-[#e04232]/65 hover:border-[#ff7c6e]'
              }`}
            >
              <div className="w-full">
                <div className="flex items-center justify-between text-xs font-bold tracking-[0.14em] text-[#ff8b7e]">
                  <span className="inline-flex items-center gap-1.5">
                    <Skull className="h-3.5 w-3.5" /> {t.cursedLabel}
                  </span>
                  <span>{shop.cursedBought ? t.purchased : cursedMeta.cost}</span>
                </div>
                <div className="font-display mt-2 text-lg font-bold tracking-wider text-[#ffe8e5]">
                  {cursedMeta.name}
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#ead0ce]">
                  {cursedMeta.effect}
                </p>
                <div className="mt-3 border-t border-[#e04232]/25 pt-2 text-xs font-semibold text-[#ffa79d]">
                  0 {t.obols} · {cursedMeta.cost}
                </div>
              </div>
            </button>
          </div>

          {/* Forge & Chalice row */}
          <div className="grid gap-3 md:grid-cols-2">
            {/* Dual-Fire Forge */}
            <button
              type="button"
              disabled={!canAffordForge}
              onClick={onBuyForge}
              className={`flex min-h-[44px] cursor-pointer flex-col items-start p-4 text-left transition-colors disabled:cursor-not-allowed ${
                forgeMax
                  ? 'gothic-card-active opacity-75'
                  : canAffordForge
                    ? 'gothic-card hover:border-[#ffd268]'
                    : 'gothic-inset opacity-65'
              }`}
            >
              <div className="flex w-full items-center justify-between text-xs font-bold tracking-[0.14em] text-[#f0c074]">
                <span className="inline-flex items-center gap-1.5">
                  <Hammer className="h-4 w-4" /> {t.altForge}
                </span>
                <span className="font-mono-num">
                  {forgeMax ? t.forgeMax : `${shop.forgeCost} ${t.obols}`}
                </span>
              </div>
              <div className="font-display mt-2 text-lg font-bold tracking-wider text-[#f8eedb]">
                {t.forgeBtn} · {t.dualAltNames[hud.focusMode]}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-[#ddd1bf]">
                <div className="text-[#a5ddc5] tabular-nums">AUTO ×12 · {forgeBonus(28)} {lang==='pl'?'obrażeń':'damage'}</div>
                <div>{lang==='pl'?'Promień':'Radius'} {forgeBonus(15)} · {lang==='pl'?'Fala':'Wave'} {forgeBonus(20)}</div>
                {!forgeMax && <div>{lang==='pl'?'Zakup natychmiast odnawia PPM.':'Purchase resets alt fire immediately.'}</div>}
              </div>
              <div className="mt-2.5 flex gap-2">
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className="h-2 w-12 border border-[#c9964e]/45"
                    style={{
                      backgroundColor: idx < hud.weaponForgeLevel ? '#ffd166' : 'rgba(14,10,18,0.9)',
                    }}
                  />
                ))}
              </div>
            </button>

            {/* Chalice choice */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={shop.chaliceUsed}
                onClick={() => onChalice('light')}
                className={`flex min-h-[44px] cursor-pointer flex-col items-start p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
                  shop.chaliceUsed
                    ? 'gothic-inset opacity-50'
                    : 'gothic-card hover:border-[#ffe08a]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-[#ffd479]">
                  <Flame className="h-4 w-4" /> {t.chaliceLight}
                </span>
                <span className="mt-2 text-xs sm:text-[13px] leading-snug text-[#e2d6c4]">
                  {t.chaliceLightDesc}
                </span>
              </button>
              <button
                type="button"
                disabled={shop.chaliceUsed}
                onClick={() => onChalice('ink')}
                className={`flex min-h-[44px] cursor-pointer flex-col items-start p-3.5 text-left transition-colors disabled:cursor-not-allowed ${
                  shop.chaliceUsed
                    ? 'gothic-inset opacity-50'
                    : 'gothic-card hover:border-[#d79cff]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-[#d79cff]">
                  <Droplets className="h-4 w-4" /> {t.chaliceInk}
                </span>
                <span className="mt-2 text-xs sm:text-[13px] leading-snug text-[#dfd4ec]">
                  {t.chaliceInkDesc}
                </span>
              </button>
            </div>
          </div>

          {/* Utility row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c9964e]/30 pt-3.5">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={!canTransmute}
                onClick={onTransmute}
                title={t.transmuteDesc}
                className={`gothic-btn flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  canTransmute ? 'text-[#ebd0ff]' : 'text-[#a89b8d]'
                }`}
              >
                <Sparkles className="h-4 w-4 text-[#c882ff]" />
                <span>
                  {t.transmuteBtn} (45 / -15 {t.sanity})
                </span>
              </button>
              <button
                type="button"
                disabled={!canReroll}
                onClick={onReroll}
                className={`gothic-btn flex min-h-[42px] cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  canReroll ? 'text-[#b4f7ff]' : 'text-[#a89b8d]'
                }`}
              >
                <RefreshCw className="h-4 w-4 text-[#66efff]" />
                <span>
                  {t.rerollOffer} ({shop.rerollCost})
                </span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              {(hud.cursedRelics > 0 || hud.transmutedCount > 0) && (
                <div className="hidden text-xs font-semibold tracking-[0.1em] text-[#cbb8d2] sm:block tabular-nums">
                  {hud.cursedRelics > 0 && `${t.cursedLabel}: ${hud.cursedRelics}`}
                  {hud.cursedRelics > 0 && hud.transmutedCount > 0 && ' · '}
                  {hud.transmutedCount > 0 && `T${hud.transmutedCount}`}
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="gothic-btn-primary font-display min-h-[44px] cursor-pointer px-6 py-2 text-xs sm:text-sm font-bold tracking-[0.16em] text-[#fff6e8] transition-colors"
              >
                {t.leaveAltar}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
