import { EVOLUTION } from '../game/combat';
import { AMULET_DEFS } from '../game/synergies';
import { TALENTS } from '../game/heroTalents';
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

import heroHunterImg from '../assets/images/hero_hunter_1798807860617.webp';
import heroInquisitorImg from '../assets/images/hero_inquisitor_1798807861435.webp';
import heroSurgeonImg from '../assets/images/hero_surgeon_1798807861664.webp';
import heroMaidenImg from '../assets/images/hero_maiden_1798807861513.webp';
import heroPenitentImg from '../assets/images/hero_penitent_1798807863368.webp';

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
  const [imgFailed, setImgFailed] = useState(false);
  const t = COPY[lang];
  const info = t.heroes[heroId];
  const meta = HERO_META[heroId];
  const talent = TALENTS[heroId];

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    e.currentTarget.style.setProperty('--tilt-x',(-ny*6)+'deg');
    e.currentTarget.style.setProperty('--tilt-y',(nx*8)+'deg');
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={e=>{e.currentTarget.style.setProperty('--tilt-x','0deg');e.currentTarget.style.setProperty('--tilt-y','0deg');}}
      onClick={() => {
        if (unlocked) onSelect();
      }}
      style={{
        transform: 'perspective(760px) rotateX(var(--tilt-x,0deg)) rotateY(var(--tilt-y,0deg))',
        borderColor: selected ? meta.accentHex : unlocked ? 'rgba(201,150,78,0.34)' : 'rgba(120,100,90,0.25)',
        boxShadow: selected
          ? `0 0 24px ${meta.accentHex}38, inset 0 0 20px ${meta.accentHex}16`
          : '0 8px 22px rgba(0,0,0,0.62)',
      }}
      className={`gothic-card group relative flex h-full flex-col p-3 text-left transition-[transform,border-color,box-shadow] duration-150 ${
        unlocked ? 'cursor-pointer hover:brightness-110' : 'opacity-88'
      }`}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{ background: `linear-gradient(90deg, transparent, ${meta.accentHex}, transparent)` }}
      />

      {/* Painterly oil-canvas portrait */}
      <div
        className="relative aspect-[4/3] w-full shrink-0 overflow-hidden border bg-[#09070c]"
        style={{ borderColor: `${meta.accentHex}75` }}
      >
        {!imgFailed ? (
          <img
            src={HERO_PORTRAITS[heroId]}
            alt={info.name}
            loading={selected?'eager':'lazy'}
            decoding="async"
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
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
          style={{ background: 'linear-gradient(to top, rgba(12,8,16,0.96), rgba(12,8,16,0.45) 55%, transparent)' }}
        />
        {selected && (
          <span
            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center border text-[#fff4e4] shadow-md"
            style={{ borderColor: meta.accentHex, backgroundColor: `${meta.accentHex}66` }}
          >
            <Check className="h-3.5 w-3.5" />
          </span>
        )}
        {!unlocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/62">
            <Lock className="h-6 w-6 text-[#d6c6b0]" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-1.5">
          <div className="font-display text-sm font-bold leading-tight tracking-wider text-[#faf0de] drop-shadow">
            {info.name}
          </div>
          <div className="text-[11px] font-semibold tracking-[0.06em]" style={{ color: meta.accentHex }}>
            {info.title}
          </div>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[11px] font-bold tabular-nums text-[#ebe0ce]">
        <span className="gothic-inset px-1.5 py-1 text-center">
          +{meta.bonusHp} HP
        </span>
        <span className="gothic-inset px-1.5 py-1 text-center">
          SPD {Math.round(meta.speedMult * 100)}%
        </span>
        <span className="gothic-inset px-1.5 py-1 text-center">
          SAN {Math.round(meta.sanityResist * 100)}%
        </span>
      </div>

      {/* Full readable descriptions — zero ellipsis truncation */}
      <div className="mt-2.5 flex-1 space-y-2 border-t border-[#c9964e]/24 pt-2.5 text-xs leading-snug">
        <p className="italic text-[#cbbba6]">{info.quote}</p>
        <div className="flex items-start gap-1.5 text-[#f0cf95]">
          <Swords className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: meta.accentHex }} />
          <span className="font-semibold">{t.focusNames[meta.startForm]}
            <span className="block pt-1 font-normal text-stone-300">AUTO ×12 · {t.dualAltNames[meta.startForm]}</span>
            <span className="block pt-1 font-normal text-teal-200">{t.tier} 2 + {AMULET_DEFS[EVOLUTION[meta.startForm]].name[lang]} → {t.evolvedNames[meta.startForm]}</span>
          </span>
        </div>
        <div className="flex items-start gap-1.5 text-[#dfd3c2]">
          <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#52b8ae]" />
          <span>{info.passive}</span>
        </div>
        <div className="flex items-start gap-1.5 text-[#e4d6f4]">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#e88838]" />
          <span>
            <strong className="text-[#ffdb97]">{talent.name[lang]} · {talent.duration} s</strong>
            <br />{talent.effect[lang]}
            <span className="mt-1 block text-[#80d5c7]">
              {lang === 'pl' ? 'Aktywuje też' : 'Also triggered by'} {talent.relics.map(r=>t.relics[r]).join(' / ')}
            </span>
          </span>
        </div>
      </div>

      {/* Footer / Unlock CTA */}
      <div className="mt-3 pt-1">
        {unlocked ? (
          <button type="button" aria-pressed={selected} onClick={e=>{e.stopPropagation();onSelect();}}
            className="flex min-h-[44px] w-full items-center justify-center border py-1.5 text-center font-display text-xs font-bold tracking-[0.12em]"
            style={{
              borderColor: selected ? meta.accentHex : 'rgba(201,150,78,0.34)',
              backgroundColor: selected ? `${meta.accentHex}30` : 'rgba(18,13,24,0.9)',
              color: selected ? '#fff6e6' : '#dcd0be',
            }}
          >
            {selected ? t.equipped : lang === 'pl' ? 'WYBIERZ POSTAĆ' : 'SELECT HERO'}
          </button>
        ) : (
          <button
            type="button"
            disabled={!canAfford}
            onClick={(e) => {
              e.stopPropagation();
              onUnlock();
            }}
            className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 border border-[#ff8b4a]/75 bg-[#2d160e] py-1.5 text-xs font-bold tracking-[0.1em] text-[#ffe5b4] transition-colors hover:bg-[#422014] disabled:cursor-not-allowed disabled:border-[#5b4d42]/40 disabled:bg-[#141016] disabled:text-[#8c7c72]"
          >
            <Flame className="h-3.5 w-3.5 text-[#ff8b4a]" />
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
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
