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

interface CharacterCardsProps {
  save: SaveData;
  selectedHero: HeroId;
  onSelectHero: (hero: HeroId) => void;
  onUnlockHero: (hero: HeroId) => void;
  onUiClick?: () => void;
}

function HeroPortraitSvg({ hero, accent, secondary }: { hero: HeroId; accent: string; secondary: string }) {
  return (
    <svg viewBox="0 0 120 130" className="h-full w-full select-none">
      <defs>
        <radialGradient id={`bg-${hero}`} cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="65%" stopColor="#120b18" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#070509" stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`trim-${hero}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="120" height="130" fill={`url(#bg-${hero})`} />
      {/* Gothic pointed arch & halo */}
      <path
        d="M16 128 L16 54 Q16 16 60 8 Q104 16 104 54 L104 128"
        fill="none"
        stroke={`url(#trim-${hero})`}
        strokeWidth="1.5"
        strokeOpacity="0.65"
      />
      <circle cx="60" cy="44" r="26" fill="none" stroke={accent} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.6" />
      <circle cx="60" cy="44" r="19" fill="#09060d" stroke={secondary} strokeWidth="0.8" opacity="0.85" />

      {hero === 'hunter' && (
        <g>
          {/* Tricorne & high collar */}
          <path d="M26 126 L36 74 L60 82 L84 74 L94 126 Z" fill="#17121b" stroke={accent} strokeWidth="1.2" />
          <path d="M40 74 L60 98 L80 74" fill="#231820" stroke="#7d522f" strokeWidth="1" />
          <path d="M30 42 Q60 22 90 42 L80 50 Q60 40 40 50 Z" fill="#181216" stroke={accent} strokeWidth="1.3" />
          <path d="M44 43 L48 25 L60 29 L72 25 L76 43 Z" fill="#110d13" stroke="#b88649" strokeWidth="1" />
          {/* One glowing bone-target eye */}
          <circle cx="51" cy="54" r="2.6" fill="#e6d6bc" />
          <circle cx="69" cy="54" r="3.4" fill={accent} />
          <circle cx="69" cy="54" r="1.2" fill="#fff0c8" />
          {/* Bone-silver revolver silhouette */}
          <path d="M74 96 L104 86 L106 91 L82 100 L80 112 L72 110 Z" fill="#b8aa96" stroke="#423228" strokeWidth="1" />
        </g>
      )}

      {hero === 'inquisitor' && (
        <g>
          {/* Tall iron mitre & mantle */}
          <path d="M22 126 L32 76 L60 88 L88 76 L98 126 Z" fill="#260c11" stroke={accent} strokeWidth="1.2" />
          <path d="M40 52 L60 12 L80 52 Z" fill="#1b141a" stroke="#d47a28" strokeWidth="1.4" />
          <line x1="60" y1="18" x2="60" y2="50" stroke={accent} strokeWidth="1.4" />
          <line x1="49" y1="35" x2="71" y2="35" stroke="#d47a28" strokeWidth="1.2" />
          <path d="M45 52 L48 70 L60 76 L72 70 L75 52 Z" fill="#130e14" stroke="#8a5a32" strokeWidth="1" />
          <circle cx="53" cy="58" r="2.2" fill="#ff944d" />
          <circle cx="67" cy="58" r="2.2" fill="#ff944d" />
          {/* Swinging censer */}
          <line x1="88" y1="74" x2="96" y2="96" stroke="#b88649" strokeWidth="1.2" />
          <polygon points="96,95 104,104 96,113 88,104" fill="#d47a28" stroke="#ffd27d" strokeWidth="1" />
        </g>
      )}

      {hero === 'surgeon' && (
        <g>
          {/* Plague beak mask & leather coat */}
          <path d="M24 126 L34 74 L60 84 L86 74 L96 126 Z" fill="#11221e" stroke={accent} strokeWidth="1.2" />
          <ellipse cx="60" cy="48" rx="16" ry="18" fill="#181b1a" stroke="#8a7a68" strokeWidth="1" />
          <path d="M52 50 L60 72 L68 50 Z" fill="#c2b59f" stroke="#42362a" strokeWidth="1" />
          <circle cx="51" cy="45" r="4.2" fill="#0d1917" stroke={accent} strokeWidth="1.4" />
          <circle cx="69" cy="45" r="4.2" fill="#0d1917" stroke={accent} strokeWidth="1.4" />
          <circle cx="51" cy="45" r="1.6" fill="#4cebc4" />
          <circle cx="69" cy="45" r="1.6" fill="#4cebc4" />
          {/* Surgical crossbow/scalpel */}
          <line x1="20" y1="98" x2="98" y2="90" stroke="#c8bba4" strokeWidth="2" />
          <path d="M36 82 Q24 96 38 112" fill="none" stroke={secondary} strokeWidth="1.8" />
        </g>
      )}

      {hero === 'maiden' && (
        <g>
          {/* Veiled seer with third eye sigil */}
          <path d="M24 126 L34 62 Q60 32 86 62 L96 126 Z" fill="#1c0e26" stroke={accent} strokeWidth="1.3" />
          <path d="M44 46 Q60 34 76 46 L72 68 Q60 76 48 68 Z" fill="#d2c3b2" opacity="0.2" />
          {/* Blindfold */}
          <rect x="44" y="48" width="32" height="7" rx="2" fill="#3a1632" stroke="#cc1b24" strokeWidth="0.9" />
          {/* Glowing third eye */}
          <ellipse cx="60" cy="39" rx="6" ry="3.5" fill="#13081a" stroke={secondary} strokeWidth="1.2" />
          <circle cx="60" cy="39" r="2" fill="#52ffa0" />
          {/* Levitating eldritch tome */}
          <polygon points="44,92 60,86 76,92 76,112 60,118 44,112" fill="#29123a" stroke={secondary} strokeWidth="1.2" />
          <line x1="60" y1="86" x2="60" y2="118" stroke={accent} strokeWidth="1" />
          <circle cx="60" cy="102" r="4" fill="none" stroke="#52ffa0" strokeWidth="1" />
        </g>
      )}

      {hero === 'penitent' && (
        <g>
          {/* Iron-bound bell helmet & broad armor */}
          <path d="M18 126 L26 70 L60 78 L94 70 L102 126 Z" fill="#241517" stroke="#b88649" strokeWidth="1.5" />
          <path d="M42 64 L46 22 L60 14 L74 22 L78 64 Z" fill="#2d201c" stroke={accent} strokeWidth="1.5" />
          <line x1="45" y1="42" x2="75" y2="42" stroke="#080608" strokeWidth="3" />
          <line x1="60" y1="22" x2="60" y2="62" stroke="#d47a28" strokeWidth="1.4" />
          <circle cx="53" cy="42" r="1.5" fill="#ff5c42" />
          <circle cx="67" cy="42" r="1.5" fill="#ff5c42" />
          {/* Flared blunderbuss barrel */}
          <path d="M74 96 L104 88 L108 104 L74 104 Z" fill="#3a2c26" stroke="#c9964e" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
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
  const t = COPY[lang];
  const info = t.heroes[heroId];
  const meta = HERO_META[heroId];

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 8, ry: nx * 10 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      onClick={() => {
        if (unlocked) onSelect();
      }}
      style={{
        transform: `perspective(700px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        borderColor: selected ? meta.accentHex : unlocked ? 'rgba(201,150,78,0.34)' : 'rgba(120,100,90,0.25)',
        boxShadow: selected
          ? `0 0 24px ${meta.accentHex}38, inset 0 0 20px ${meta.accentHex}16`
          : '0 8px 22px rgba(0,0,0,0.6)',
      }}
      className={`group relative flex flex-col border bg-[#0e0a13]/95 p-2.5 text-left transition-[transform,border-color,box-shadow] duration-150 ${
        unlocked ? 'cursor-pointer hover:bg-[#17111f]' : 'opacity-88'
      }`}
    >
      {/* Top corner gothic accents */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{ background: `linear-gradient(90deg, transparent, ${meta.accentHex}, transparent)` }}
      />

      {/* Portrait frame + badge */}
      <div className="relative flex gap-2.5">
        <div
          className="relative h-24 w-20 shrink-0 overflow-hidden border bg-[#08060a]"
          style={{ borderColor: `${meta.accentHex}66` }}
        >
          <HeroPortraitSvg hero={heroId} accent={meta.accentHex} secondary={meta.secondaryHex} />
          {!unlocked && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/58">
              <Lock className="h-5 w-5 text-[#cbbca7]" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1">
            <div>
              <div className="font-display text-xs font-bold leading-tight tracking-wider text-[#f5ebd8]">
                {info.name}
              </div>
              <div className="text-[9.5px] font-semibold tracking-[0.12em]" style={{ color: meta.accentHex }}>
                {info.title}
              </div>
            </div>
            {selected && (
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center border text-[#fff4e4]"
                style={{ borderColor: meta.accentHex, backgroundColor: `${meta.accentHex}38` }}
              >
                <Check className="h-3 w-3" />
              </span>
            )}
          </div>

          <p className="mt-1 line-clamp-2 text-[9.5px] italic leading-snug text-[#b9ab99]">
            {info.quote}
          </p>

          {/* Compact stat pills (text tiles, not pill badges) */}
          <div className="mt-1.5 grid grid-cols-3 gap-1 text-[9px] font-semibold tabular-nums text-[#dfd3c0]">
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
        </div>
      </div>

      {/* Lore + Weapon + Passive/Skill */}
      <div className="mt-2 space-y-1 border-t border-[#c9964e]/18 pt-2 text-[10px] leading-snug">
        <p className="line-clamp-2 text-[#b9ab99]">{info.lore}</p>
        <div className="flex items-center gap-1 text-[#e8c68e]">
          <Swords className="h-3 w-3 shrink-0" style={{ color: meta.accentHex }} />
          <span className="truncate font-semibold">{t.focusNames[meta.startForm]}</span>
        </div>
        <div className="flex items-start gap-1 text-[#cfc3b2]">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-[#2e8f7b]" />
          <span className="line-clamp-1">{info.passive}</span>
        </div>
        <div className="flex items-start gap-1 text-[#d7c6e8]">
          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#d47a28]" />
          <span className="line-clamp-1">{info.skill}</span>
        </div>
      </div>

      {/* Footer / Unlock CTA */}
      <div className="mt-2 pt-1">
        {unlocked ? (
          <div
            className="w-full border py-1 text-center text-[10px] font-bold tracking-[0.16em]"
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
