import { useState, type MouseEvent } from 'react';
import { Check, Flame, Lock, Shield, Sparkles, Swords } from 'lucide-react';
import {
  HERO_META,
  HERO_ORDER,
  type HeroId,
  type Lang,
  type SaveData,
} from '../game/types';
import { COPY } from '../game/i18n';
import { isHeroUnlocked } from '../game/storage';

import heroHunterImg from '../assets/images/hero_hunter_1798807860617.jpg';
import heroInquisitorImg from '../assets/images/hero_inquisitor_1798807861435.jpg';
import heroSurgeonImg from '../assets/images/hero_surgeon_1798807861664.jpg';
import heroMaidenImg from '../assets/images/hero_maiden_1798807861513.jpg';
import heroPenitentImg from '../assets/images/hero_penitent_1798807863368.jpg';

const HERO_PORTRAITS: Record<HeroId, string> = {
  hunter: heroHunterImg,
  inquisitor: heroInquisitorImg,
  surgeon: heroSurgeonImg,
  maiden: heroMaidenImg,
  penitent: heroPenitentImg,
};

interface CharacterCardsProps {
  save: SaveData;
  selectedHero: HeroId;
  onSelectHero: (hero: HeroId) => void;
  onUnlockHero: (hero: HeroId) => void;
  onUiClick?: () => void;
}

function CharacterCard({
  heroId,
  lang,
  selected,
  unlocked,
  canAfford,
  onSelect,
  onUnlock,
}: {
  heroId: HeroId;
  lang: Lang;
  selected: boolean;
  unlocked: boolean;
  canAfford: boolean;
  onSelect: () => void;
  onUnlock: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgFailed, setImgFailed] = useState(false);
  const t = COPY[lang];
  const info = t.heroes[heroId];
  const meta = HERO_META[heroId];

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 6, ry: nx * 8 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      onClick={() => {
        if (unlocked) onSelect();
      }}
      style={{
        transform: `perspective(760px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        borderColor: selected ? meta.accentHex : unlocked ? 'rgba(201,150,78,0.34)' : 'rgba(120,100,90,0.25)',
        boxShadow: selected
          ? `0 0 24px ${meta.accentHex}38, inset 0 0 20px ${meta.accentHex}16`
          : '0 8px 22px rgba(0,0,0,0.62)',
      }}
      className={`group relative flex h-full flex-col border bg-[#0e0a13]/95 p-2.5 text-left transition-[transform,border-color,box-shadow] duration-150 ${
        unlocked ? 'cursor-pointer hover:bg-[#17111f]' : 'opacity-88'
      }`}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{ background: `linear-gradient(90deg, transparent, ${meta.accentHex}, transparent)` }}
      />

      {/* Painterly oil-canvas portrait */}
      <div
        className="relative aspect-[4/3] w-full shrink-0 overflow-hidden border bg-[#09070c]"
        style={{ borderColor: `${meta.accentHex}66` }}
      >
        {!imgFailed ? (
          <img
            src={HERO_PORTRAITS[heroId]}
            alt={info.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.06] ${
              heroId === 'maiden' ? 'scale-[1.15]' : 'scale-[1.02]'
            }`}
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center font-display text-sm font-bold tracking-widest text-[#f5ebd8]"
            style={{ background: `radial-gradient(circle, ${meta.accentHex}44, #09070c)` }}
          >
            {info.name}
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
          style={{ background: 'linear-gradient(to top, rgba(14,10,19,0.92), transparent)' }}
        />
        {selected && (
          <span
            className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center border text-[#fff4e4]"
            style={{ borderColor: meta.accentHex, backgroundColor: `${meta.accentHex}55` }}
          >
            <Check className="h-3 w-3" />
          </span>
        )}
        {!unlocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/58">
            <Lock className="h-5 w-5 text-[#cbbca7]" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-2 bottom-1">
          <div className="font-display text-[12px] font-bold leading-tight tracking-wider text-[#f5ebd8]">
            {info.name}
          </div>
          <div className="text-[10px] font-semibold tracking-[0.08em]" style={{ color: meta.accentHex }}>
            {info.title}
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] font-semibold tabular-nums text-[#dfd3c0]">
        <span className="border border-[#c9964e]/22 bg-[#16101d] px-1 py-0.5 text-center">
          +{meta.bonusHp} HP
        </span>
        <span className="border border-[#c9964e]/22 bg-[#16101d] px-1 py-0.5 text-center">
          SPD {Math.round(meta.speedMult * 100)}%
        </span>
        <span className="border border-[#c9964e]/22 bg-[#16101d] px-1 py-0.5 text-center">
          SAN {Math.round(meta.sanityResist * 100)}%
        </span>
      </div>

      {/* Full readable descriptions — zero ellipsis truncation */}
      <div className="mt-2 flex-1 space-y-1.5 border-t border-[#c9964e]/18 pt-2 text-[11px] leading-snug">
        <p className="italic text-[#c2b29d]">{info.quote}</p>
        <div className="flex items-start gap-1 text-[#e8c68e]">
          <Swords className="mt-0.5 h-3 w-3 shrink-0" style={{ color: meta.accentHex }} />
          <span className="font-semibold">{t.focusNames[meta.startForm]}</span>
        </div>
        <div className="flex items-start gap-1 text-[#d5c8b6]">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-[#4b9e96]" />
          <span>{info.passive}</span>
        </div>
        <div className="flex items-start gap-1 text-[#dacbe9]">
          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#e07c2e]" />
          <span>{info.skill}</span>
        </div>
      </div>

      {/* Footer / Unlock CTA */}
      <div className="mt-2 pt-1">
        {unlocked ? (
          <div
            className="w-full border py-1 text-center font-display text-[10px] font-bold tracking-[0.14em]"
            style={{
              borderColor: selected ? meta.accentHex : 'rgba(201,150,78,0.28)',
              backgroundColor: selected ? `${meta.accentHex}2a` : '#15101b',
              color: selected ? '#fff4e4' : '#d2c5b2',
            }}
          >
            {selected ? t.equipped : lang === 'pl' ? 'WYBIERZ ŁOWCĘ' : 'SELECT HUNTER'}
          </div>
        ) : (
          <button
            type="button"
            disabled={!canAfford}
            onClick={(e) => {
              e.stopPropagation();
              onUnlock();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#ff8b4a]/70 bg-[#2a150e] py-1 text-[10px] font-bold tracking-[0.14em] text-[#ffe1a8] transition-colors hover:bg-[#3f1e14] disabled:cursor-not-allowed disabled:border-[#5b4d42]/40 disabled:bg-[#141016] disabled:text-[#7f7066]"
          >
            <Flame className="h-3 w-3 text-[#ff8b4a]" />
            <span>
              {t.unlockFor} {meta.essenceCost} {t.essence}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function CharacterCards({
  save,
  selectedHero,
  onSelectHero,
  onUnlockHero,
  onUiClick,
}: CharacterCardsProps) {
  const lang = save.settings.lang;

  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {HERO_ORDER.map((id) => {
        const unlocked = isHeroUnlocked(id, save);
        const canAfford = save.essence >= HERO_META[id].essenceCost;
        return (
          <CharacterCard
            key={id}
            heroId={id}
            lang={lang}
            selected={selectedHero === id}
            unlocked={unlocked}
            canAfford={canAfford}
            onSelect={() => {
              onUiClick?.();
              onSelectHero(id);
            }}
            onUnlock={() => {
              onUiClick?.();
              onUnlockHero(id);
            }}
          />
        );
      })}
    </div>
  );
}
