import type { AmuletId, Lang, PerkKind } from './types';

export type SynergyId =
  | 'bloodFrost'
  | 'echoExecutioner'
  | 'heartStorm'
  | 'vampiricFury'
  | 'escapeWave'
  | 'voidHarvest'
  | 'endlessRhythm'
  | 'emberBastion'
  | 'novaChain'
  | 'cryoVolley'
  | 'shadowPactSyn'
  | 'bloodChapel'
  | 'fireTrinity'
  | 'clockJudgment'
  | 'abyssApotheosis';

export type SynergyTag =
  | 'blood'
  | 'frost'
  | 'ember'
  | 'void'
  | 'crit'
  | 'dash'
  | 'nova'
  | 'echo'
  | 'sustain'
  | 'ward';

export interface SynergyDef {
  id: SynergyId;
  tier: 'duo' | 'triple';
  requires: PerkKind[];
  tags: SynergyTag[];
  procCoefficient: number;
  icd: number;
  accentHex: string;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
}

export interface AmuletDef {
  id: AmuletId;
  synergyPair?: AmuletId;
  accentHex: string;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  synergyDesc: Record<Lang, string>;
}

export const AMULET_DEFS: Record<AmuletId, AmuletDef> = {
  blackPearl: {
    id: 'blackPearl',
    synergyPair: 'abyssalEye',
    accentHex: '#2e8f7b',
    name: { pl: 'Czarna Perła R’lyeh', en: 'Black Pearl of R’lyeh' },
    desc: { pl: '+18% obrażeń w słabe punkty i +10% szansy kryta.', en: '+18% weak-point damage & +10% crit chance.' },
    synergyDesc: { pl: 'Synergia z Okiem Otchłani: Kryty przywołują mackę pustki.', en: 'With Abyssal Eye: Crits summon a void tentacle strike.' },
  },
  abyssalEye: {
    id: 'abyssalEye',
    synergyPair: 'blackPearl',
    accentHex: '#8d45bf',
    name: { pl: 'Oko Pradawnego', en: 'Eye of the Elder' },
    desc: { pl: '+25% odporności na utratę Poczytalności i widoczność w mroku.', en: '+25% Sanity resist and night clarity.' },
    synergyDesc: { pl: 'Synergia z Czarną Perłą: Kryty przywołują mackę pustki.', en: 'With Black Pearl: Crits summon a void tentacle strike.' },
  },
  boneReliquary: {
    id: 'boneReliquary',
    synergyPair: 'bleedingChalice',
    accentHex: '#cc1b24',
    name: { pl: 'Relikwiarz Kości', en: 'Bone Reliquary' },
    desc: { pl: 'Egzekucja [F] leczy dodatkowo +14 PŻ i daje +12 Poczytalności.', en: 'Execute [F] heals +14 extra HP & +12 Sanity.' },
    synergyDesc: { pl: 'Synergia z Kielichem Krwi: Egzekucja wywołuje krwawą eksplozję.', en: 'With Bleeding Chalice: Execute unleashes a blood nova.' },
  },
  bleedingChalice: {
    id: 'bleedingChalice',
    synergyPair: 'boneReliquary',
    accentHex: '#8a0f18',
    name: { pl: 'Krwawiący Kielich', en: 'Bleeding Chalice' },
    desc: { pl: 'Trafienia krytyczne i krwawienie przywracają +2 PŻ.', en: 'Crits and Bleed procs restore +2 HP.' },
    synergyDesc: { pl: 'Synergia z Relikwiarzem Kości: Egzekucja wywołuje krwawą eksplozję.', en: 'With Bone Reliquary: Execute unleashes a blood nova.' },
  },
  ironLantern: {
    id: 'ironLantern',
    synergyPair: 'saltPouch',
    accentHex: '#d47a28',
    name: { pl: 'Żelazna Latarnia', en: 'Iron Lantern' },
    desc: { pl: 'Osobiste światło regeneruje +2.5 Poczytalności/s i osłabia mrok.', en: 'Personal aura regenerates +2.5 Sanity/s.' },
    synergyDesc: { pl: 'Synergia z Sakwą Soli: Stali strażnicy dostają +30% obrażeń od ognia.', en: 'With Salt Pouch: Foes near you take +30% burn damage.' },
  },
  saltPouch: {
    id: 'saltPouch',
    synergyPair: 'ironLantern',
    accentHex: '#e0b878',
    name: { pl: 'Sakwa Świętej Soli', en: 'Sacred Salt Pouch' },
    desc: { pl: '+25% siły ogłuszenia (stagger) Garłacza i Kadzielnicy.', en: '+25% stagger force on Blunderbuss & Censer.' },
    synergyDesc: { pl: 'Synergia z Żelazną Latarnią: Podpala wrogów wokół ciebie.', en: 'With Iron Lantern: Ignites foes around your lantern.' },
  },
  elderSigil: {
    id: 'elderSigil',
    synergyPair: 'voidHeart',
    accentHex: '#2e8f7b',
    name: { pl: 'Znak Starszych Bogów', en: 'Elder Sign' },
    desc: { pl: '+1 Tarcza Otchłani co falę i +20% prędkości przeładowania.', en: '+1 Ward per wave & +20% reload speed.' },
    synergyDesc: { pl: 'Synergia z Sercem Próżni: Tryb 2 [PPM] ładuje się o 35% szybciej.', en: 'With Void Heart: Mode 2 [RMB] recharges 35% faster.' },
  },
  voidHeart: {
    id: 'voidHeart',
    synergyPair: 'elderSigil',
    accentHex: '#7d3ca8',
    name: { pl: 'Serce Próżni', en: 'Heart of the Void' },
    desc: { pl: '+25% promienia wybuchów, czarnej dziury i Wybuchu Nowy.', en: '+25% radius on blasts, black holes & Nova.' },
    synergyDesc: { pl: 'Synergia ze Znakiem Starszych: Tryb 2 [PPM] ładuje się 35% szybciej.', en: 'With Elder Sign: Mode 2 [RMB] recharges 35% faster.' },
  },
  clockworkCog: {
    id: 'clockworkCog',
    synergyPair: 'crowFeather',
    accentHex: '#d47a28',
    name: { pl: 'Zębatka Kołowrotka', en: 'Windlass Gear' },
    desc: { pl: '+22% tempa przeładowania i +15% szybkostrzelności.', en: '+22% reload speed & +15% fire rate.' },
    synergyDesc: { pl: 'Synergia z Piórem Kruka: Perfekcyjny Unik daje +40% DMG na 4s.', en: 'With Crow Feather: Perfect Dodge grants +40% DMG for 4s.' },
  },
  crowFeather: {
    id: 'crowFeather',
    synergyPair: 'clockworkCog',
    accentHex: '#b4a694',
    name: { pl: 'Czarne Pióro Kruka', en: 'Raven’s Feather' },
    desc: { pl: '+10% szybkości ruchu i szersze okno Perfekcyjnego Uniku.', en: '+10% move speed & wider Perfect Dodge window.' },
    synergyDesc: { pl: 'Synergia z Zębatką: Perfekcyjny Unik daje +40% DMG na 4s.', en: 'With Windlass Gear: Perfect Dodge grants +40% DMG for 4s.' },
  },
};

export const AMULET_MAP = AMULET_DEFS;

export const PERK_TAGS: Record<PerkKind, SynergyTag[]> = {
  strider: ['dash'],
  resonance: ['void'],
  focus: ['crit', 'ember'],
  quickfire: ['ember', 'echo'],
  capacitor: ['void', 'nova'],
  ward: ['ward'],
  bloodchain: ['blood', 'void'],
  echo: ['echo'],
  harvest: ['blood', 'sustain'],
  anchor: ['frost'],
  vampirism: ['blood', 'crit', 'sustain'],
  novaforge: ['nova', 'ember'],
  tempest: ['void', 'echo'],
  bastion: ['ward', 'sustain'],
};

export const SYNERGY_DEFS: SynergyDef[] = [
  {
    id: 'bloodFrost',
    tier: 'duo',
    requires: ['bloodchain', 'anchor'],
    tags: ['blood', 'frost'],
    procCoefficient: 0.72,
    icd: 0.55,
    accentHex: '#2e8f7b',
    name: { pl: 'Krwawy Mróz', en: 'Blood Frost' },
    desc: {
      pl: 'Trafienie spowolnionego wroga wywołuje krwawo-lodowy rozprysk AoE.',
      en: 'Hitting slowed foes triggers a frost-blood AoE shatter.',
    },
  },
  {
    id: 'echoExecutioner',
    tier: 'duo',
    requires: ['echo', 'focus'],
    tags: ['echo', 'crit'],
    procCoefficient: 1.0,
    icd: 0.75,
    accentHex: '#d47a28',
    name: { pl: 'Egzekutor Echa', en: 'Echo Executioner' },
    desc: {
      pl: 'Co 4. salwa wypuszcza dodatkowy samonaprowadzający odłamek kryta.',
      en: 'Every 4th volley launches a crit-boosted seeking shard.',
    },
  },
  {
    id: 'heartStorm',
    tier: 'duo',
    requires: ['novaforge', 'tempest'],
    tags: ['nova', 'void'],
    procCoefficient: 1.0,
    icd: 1.2,
    accentHex: '#2e8f7b',
    name: { pl: 'Burza Serca', en: 'Heart Storm' },
    desc: {
      pl: 'Wybuch Otchłani uwalnia 4 samonaprowadzające błyskawice.',
      en: 'Abyssal Nova unleashes 4 seeking lightning bolts.',
    },
  },
  {
    id: 'vampiricFury',
    tier: 'duo',
    requires: ['vampirism', 'harvest'],
    tags: ['blood', 'crit', 'sustain'],
    procCoefficient: 0.85,
    icd: 0.8,
    accentHex: '#cc1b24',
    name: { pl: 'Wampiryczny Szał', en: 'Vampiric Fury' },
    desc: {
      pl: 'Kryty dodają dodatkowy Styl, ładują Nowę i leczą +2 PŻ.',
      en: 'Crits grant bonus Style, Nova charge & heal +2 HP.',
    },
  },
  {
    id: 'escapeWave',
    tier: 'duo',
    requires: ['strider', 'ward'],
    tags: ['dash', 'ward'],
    procCoefficient: 1.0,
    icd: 0.9,
    accentHex: '#d47a28',
    name: { pl: 'Fala Ucieczki', en: 'Escape Wave' },
    desc: {
      pl: 'Unik wyzwala falę uderzeniową odrzucającą i spowalniającą wrogów.',
      en: 'Dashing emits a shockwave that knocks back & slows foes.',
    },
  },
  {
    id: 'voidHarvest',
    tier: 'duo',
    requires: ['resonance', 'capacitor'],
    tags: ['void', 'nova'],
    procCoefficient: 0.9,
    icd: 0.45,
    accentHex: '#8d45bf',
    name: { pl: 'Żniwa Próżni', en: 'Void Harvest' },
    desc: {
      pl: 'Klejnoty przyśpieszają ładowanie ALT i skracają odnowienie uniku.',
      en: 'Gems recharge ALT faster and trim dash cooldown.',
    },
  },
  {
    id: 'endlessRhythm',
    tier: 'duo',
    requires: ['quickfire', 'echo'],
    tags: ['ember', 'echo'],
    procCoefficient: 0.8,
    icd: 0.4,
    accentHex: '#d47a28',
    name: { pl: 'Nieskończony Rytm', en: 'Endless Rhythm' },
    desc: {
      pl: 'Od serii 8x każde trafienie znacznie przyspiesza ładowanie ALT.',
      en: 'At 8x+ combo every hit accelerates ALT recharge.',
    },
  },
  {
    id: 'emberBastion',
    tier: 'duo',
    requires: ['bastion', 'ward'],
    tags: ['ward', 'ember'],
    procCoefficient: 1.0,
    icd: 1.0,
    accentHex: '#d47a28',
    name: { pl: 'Bastion Żaru', en: 'Ember Bastion' },
    desc: {
      pl: 'Strata Tarczy wyzwala kontrfalę raniącą pobliskie cienie.',
      en: 'Losing a Ward triggers a blazing counter-blast.',
    },
  },
  {
    id: 'novaChain',
    tier: 'duo',
    requires: ['bloodchain', 'novaforge'],
    tags: ['blood', 'nova'],
    procCoefficient: 0.78,
    icd: 0.5,
    accentHex: '#cc1b24',
    name: { pl: 'Łańcuch Nowy', en: 'Nova Chain' },
    desc: {
      pl: 'Zabójstwa z łańcucha dają dodatkowy ładunek Nowy i +1 Obol.',
      en: 'Kills feed bonus Nova charge & +1 Obol.',
    },
  },
  {
    id: 'cryoVolley',
    tier: 'duo',
    requires: ['anchor', 'quickfire'],
    tags: ['frost', 'ember'],
    procCoefficient: 1.0,
    icd: 0.0,
    accentHex: '#2e8f7b',
    name: { pl: 'Kriogeniczna Salwa', en: 'Cryo Volley' },
    desc: {
      pl: 'Spowolnieni wrogowie otrzymują +22% obrażeń.',
      en: 'Chilled enemies take +22% increased damage.',
    },
  },
  {
    id: 'shadowPactSyn',
    tier: 'duo',
    requires: ['strider', 'resonance'],
    tags: ['dash', 'void'],
    procCoefficient: 1.0,
    icd: 0.6,
    accentHex: '#8d45bf',
    name: { pl: 'Taniec Próżni', en: 'Void Step' },
    desc: {
      pl: 'Podwaja zasięg ssania klejnotów podczas uniku i ładuje ALT.',
      en: 'Doubles dash gem vacuum range and charges ALT.',
    },
  },
  {
    id: 'bloodChapel',
    tier: 'duo',
    requires: ['vampirism', 'bloodchain'],
    tags: ['blood', 'sustain'],
    procCoefficient: 0.75,
    icd: 0.9,
    accentHex: '#8a0f18',
    name: { pl: 'Krwawa Kaplica', en: 'Blood Chapel' },
    desc: {
      pl: 'Przeskok łańcucha krwi przywraca +1 PŻ i dodaje 1 pieczęć.',
      en: 'Bloodchain arcs restore +1 HP & apply a mark stack.',
    },
  },
  {
    id: 'fireTrinity',
    tier: 'triple',
    requires: ['echo', 'tempest', 'focus'],
    tags: ['ember', 'echo', 'crit'],
    procCoefficient: 1.0,
    icd: 1.1,
    accentHex: '#d47a28',
    name: { pl: 'Trójca Ognia', en: 'Solar Trinity' },
    desc: {
      pl: 'TRÓJKA: Co 6. salwa wystrzeliwuje przebijającą lancę słoneczną.',
      en: 'TRIPLE: Every 6th volley unleashes a piercing solar lance.',
    },
  },
  {
    id: 'clockJudgment',
    tier: 'triple',
    requires: ['anchor', 'novaforge', 'capacitor'],
    tags: ['frost', 'nova', 'void'],
    procCoefficient: 1.0,
    icd: 2.2,
    accentHex: '#2e8f7b',
    name: { pl: 'Sąd Zegara', en: 'Clock Judgment' },
    desc: {
      pl: 'TRÓJKA: Wyrok lub Nowa krótko zamraża czas wokół ciebie.',
      en: 'TRIPLE: Execute or Nova briefly slows time (Chrono).',
    },
  },
  {
    id: 'abyssApotheosis',
    tier: 'triple',
    requires: ['bloodchain', 'vampirism', 'strider'],
    tags: ['blood', 'dash', 'crit'],
    procCoefficient: 1.0,
    icd: 1.6,
    accentHex: '#cc1b24',
    name: { pl: 'Apoteoza Otchłani', en: 'Abyss Apotheosis' },
    desc: {
      pl: 'TRÓJKA: Wyrok resetuje Unik i wyzwala krwawą falę wokół celu.',
      en: 'TRIPLE: Execute resets Dash & blasts nearby enemies.',
    },
  },
];

export const SYNERGY_MAP: Record<SynergyId, SynergyDef> = SYNERGY_DEFS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<SynergyId, SynergyDef>
);

export function computeActiveSynergies(perks: Partial<Record<PerkKind, number>>): SynergyId[] {
  const out: SynergyId[] = [];
  for (const s of SYNERGY_DEFS) {
    if (s.requires.every((p) => (perks[p] ?? 0) > 0)) {
      out.push(s.id);
    }
  }
  return out;
}

export function computeActiveAmuletSynergies(amulets: AmuletId[]): Array<[AmuletId, AmuletId]> {
  const pairs: Array<[AmuletId, AmuletId]> = [
    ['blackPearl', 'abyssalEye'],
    ['boneReliquary', 'bleedingChalice'],
    ['ironLantern', 'saltPouch'],
    ['elderSigil', 'voidHeart'],
    ['clockworkCog', 'crowFeather'],
  ];
  return pairs.filter(([a, b]) => amulets.includes(a) && amulets.includes(b));
}
