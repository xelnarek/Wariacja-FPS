import type { PerkKind } from '../game/types';

export const PERK_ACCENT: Record<PerkKind, string> = {
  strider: '#70d6ff',
  resonance: '#c87cff',
  focus: '#ffd166',
  quickfire: '#ff9644',
  capacitor: '#46efff',
  ward: '#f0b464',
  bloodchain: '#ff4e6a',
  echo: '#ffbe62',
  harvest: '#e65568',
  anchor: '#62f2ff',
  vampirism: '#ff3b5c',
  novaforge: '#ff7040',
  tempest: '#64d8ff',
  bastion: '#ffc857',
};

interface PerkGlyphProps {
  perk: PerkKind;
  size?: number;
  className?: string;
}

function PerkPaths({ perk, color }: { perk: PerkKind; color: string }) {
  switch (perk) {
    case 'strider':
      // Winged gothic boot / wind-swept chevron blades
      return (
        <>
          <path d="M12 18 L28 11 L24 20 L38 14 L20 30 L24 21 Z" fill={color} fillOpacity={0.28} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M10 30 H34" stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeOpacity={0.75} />
          <path d="M14 35 H28" stroke={color} strokeWidth={1.1} strokeLinecap="round" strokeOpacity={0.45} />
          <circle cx={34} cy={14} r={2} fill="#fff4d6" />
        </>
      );
    case 'resonance':
      // Concentric mystic diamond rings with void core
      return (
        <>
          <polygon points="24,6 40,24 24,42 8,24" fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.55} />
          <polygon points="24,12 34,24 24,36 14,24" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.6} />
          <circle cx={24} cy={24} r={4} fill="#f4e6ff" />
          <path d="M24 3 V9 M24 39 V45 M5 24 H11 M37 24 H43" stroke={color} strokeWidth={1.2} strokeOpacity={0.7} />
        </>
      );
    case 'focus':
      // Crosshair reticle framed by golden solar eye
      return (
        <>
          <path d="M6 24 Q24 9 42 24 Q24 39 6 24 Z" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.7} />
          <circle cx={24} cy={24} r={7.5} fill="none" stroke={color} strokeWidth={1.5} />
          <circle cx={24} cy={24} r={2.8} fill="#fff5d0" />
          <path d="M24 8 V15 M24 33 V40 M10 24 H14 M34 24 H38" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        </>
      );
    case 'quickfire':
      // Triple blazing feathered bolt tips
      return (
        <>
          <path d="M10 34 L24 12 L28 16 L14 38 Z" fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
          <path d="M19 36 L33 10 L37 14 L23 40 Z" fill={color} fillOpacity={0.45} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M28 38 L39 20 L42 23 L31 41 Z" fill={color} fillOpacity={0.25} stroke={color} strokeWidth={1.3} strokeLinejoin="round" />
          <circle cx={35} cy={12} r={2.1} fill="#fff0c8" />
        </>
      );
    case 'capacitor':
      // Octagonal arc relic crystal with lightning forks
      return (
        <>
          <polygon points="17,10 31,10 37,24 31,38 17,38 11,24" fill={color} fillOpacity={0.16} stroke={color} strokeWidth={1.5} />
          <path d="M26 11 L19 24 H26 L21 37 L30 22 H23 Z" fill="#e6fcff" stroke={color} strokeWidth={1} strokeLinejoin="round" />
          <circle cx={11} cy={24} r={1.8} fill={color} />
          <circle cx={37} cy={24} r={1.8} fill={color} />
        </>
      );
    case 'ward':
      // Heraldic kite shield with embossed cross sigil
      return (
        <>
          <path d="M24 6 L39 12 V24 C39 33 32 39 24 42 C16 39 9 33 9 24 V12 Z" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M24 12 V36 M14 21 H34" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <polygon points="24,17 28,21 24,25 20,21" fill="#fff0d2" />
        </>
      );
    case 'bloodchain':
      // Interlocked crimson sigil links cracking with dark arc
      return (
        <>
          <path d="M12 32 L19 25 A6 6 0 0 1 28 25 L26 27 A4 4 0 0 0 21 27 L14 34" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <circle cx={16} cy={31} r={6} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={1.6} />
          <circle cx={32} cy={17} r={6} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={1.6} />
          <path d="M19 27 L25 22 L23 26 L29 20" stroke="#ffd8e0" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={24} cy={24} r={1.6} fill="#ffd8e0" />
        </>
      );
    case 'echo':
      // Layered twin crescent resonance arcs radiating from core
      return (
        <>
          <circle cx={19} cy={24} r={4.5} fill="#fff2d6" stroke={color} strokeWidth={1.4} />
          <path d="M26 15 A11 11 0 0 1 26 33" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M31 10 A17 17 0 0 1 31 38" fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeOpacity={0.75} />
          <path d="M12 18 A8 8 0 0 0 12 30" fill="none" stroke={color} strokeWidth={1.3} strokeLinecap="round" strokeOpacity={0.5} />
        </>
      );
    case 'harvest':
      // Curved ritual scythe blade over blood drop
      return (
        <>
          <path d="M12 38 L31 11" stroke="#d9c2a3" strokeWidth={2} strokeLinecap="round" />
          <path d="M31 11 C21 7 12 13 9 23 C14 18 22 16 29 19 Z" fill={color} fillOpacity={0.35} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M32 24 C32 24 38 31 38 34 A6 6 0 0 1 26 34 C26 31 32 24 32 24 Z" fill={color} fillOpacity={0.65} stroke="#ffd2d8" strokeWidth={1.1} />
        </>
      );
    case 'anchor':
      // Gothic frost anchor with crystalline crossbars
      return (
        <>
          <circle cx={24} cy={11} r={3.5} fill="none" stroke={color} strokeWidth={1.7} />
          <path d="M24 15 V38 M15 21 H33" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <path d="M11 30 C13 38 19 40 24 39 C29 40 35 38 37 30" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <polygon points="11,26 14,32 8,32" fill={color} />
          <polygon points="37,26 40,32 34,32" fill={color} />
        </>
      );
    case 'vampirism':
      // Fang-framed chalice heart drop with ruby glint
      return (
        <>
          <path d="M24 8 C24 8 36 22 36 30 A12 12 0 0 1 12 30 C12 22 24 8 24 8 Z" fill={color} fillOpacity={0.35} stroke={color} strokeWidth={1.8} />
          <path d="M17 18 L20 26 L23 19 M25 19 L28 26 L31 18" fill="#ffe6ea" stroke="#ffd2da" strokeWidth={0.8} strokeLinejoin="round" />
          <circle cx={24} cy={32} r={2.8} fill="#ffd8de" />
        </>
      );
    case 'novaforge':
      // Eight-point starburst explosion framed by forged ring
      return (
        <>
          <circle cx={24} cy={24} r={11} fill="none" stroke={color} strokeWidth={1.4} strokeDasharray="3 3" strokeOpacity={0.75} />
          <path d="M24 5 L27 18 L39 11 L30 22 L43 24 L30 27 L38 38 L27 30 L24 43 L21 30 L10 38 L18 27 L5 24 L18 21 L10 11 L21 18 Z" fill={color} fillOpacity={0.38} stroke={color} strokeWidth={1.2} strokeLinejoin="round" />
          <circle cx={24} cy={24} r={4} fill="#fff3d2" />
        </>
      );
    case 'tempest':
      // Swirling dual storm vortex arcs with lightning spear
      return (
        <>
          <path d="M10 17 C16 9 32 9 38 18" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
          <path d="M38 31 C32 39 16 39 10 30" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
          <path d="M27 8 L17 25 H25 L20 41 L32 22 H23 Z" fill={color} fillOpacity={0.45} stroke="#e6faff" strokeWidth={1.2} strokeLinejoin="round" />
        </>
      );
    case 'bastion':
      // Crowned fortress battlements over gilded shield core
      return (
        <>
          <path d="M10 14 H16 V19 H21 V12 H27 V19 H32 V14 H38 V26 C38 34 31 39 24 42 C17 39 10 34 10 26 Z" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
          <rect x={20} y={24} width={8} height={11} rx={4} fill="#fff2d0" fillOpacity={0.85} />
          <path d="M14 23 H34" stroke={color} strokeWidth={1.3} strokeOpacity={0.7} />
        </>
      );
  }
}

export function PerkGlyph({ perk, size = 48, className = '' }: PerkGlyphProps) {
  const color = PERK_ACCENT[perk];
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center border ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: `${color}88`,
        background: `radial-gradient(circle at 50% 35%, ${color}28 0%, #160f1e 68%, #0b0710 100%)`,
        boxShadow: `inset 0 0 14px ${color}22, 0 0 12px ${color}18`,
      }}
    >
      {/* Tiny corner brass rivets */}
      <span className="pointer-events-none absolute left-0.5 top-0.5 h-1 w-1" style={{ backgroundColor: `${color}99` }} />
      <span className="pointer-events-none absolute right-0.5 top-0.5 h-1 w-1" style={{ backgroundColor: `${color}99` }} />
      <span className="pointer-events-none absolute bottom-0.5 left-0.5 h-1 w-1" style={{ backgroundColor: `${color}99` }} />
      <span className="pointer-events-none absolute bottom-0.5 right-0.5 h-1 w-1" style={{ backgroundColor: `${color}99` }} />
      <svg
        viewBox="0 0 48 48"
        width={Math.round(size * 0.78)}
        height={Math.round(size * 0.78)}
        aria-hidden="true"
      >
        <PerkPaths perk={perk} color={color} />
      </svg>
    </div>
  );
}
