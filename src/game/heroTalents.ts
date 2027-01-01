import type { HeroId, RelicKind } from './types';

interface Talent {
  relics: readonly RelicKind[];
  name: {pl:string; en:string};
  effect: {pl:string; en:string};
  duration: number;
}

export const TALENTS: Record<HeroId,Talent> = {
  hunter: {
    name: {pl:'Srebrne oko',en:'Silver Eye'}, relics:['haste'], duration:4,
    effect: {pl:'Perfekcyjny unik daje +35 p.p. szansy na trafienie krytyczne.', en:'Perfect dodges add 35 percentage points to critical chance.'},
  },
  inquisitor: {
    name: {pl:'Stygmat',en:'Stigma'}, relics:['bloodfury'], duration:5,
    effect: {pl:'Zabicie płonącego wroga podpala cele kolejnych strzałów i skraca przeładowanie o 30%.',en:'Kill a burning foe to ignite targets with every shot and cut reload time by 30%.'},
  },
  surgeon: {
    name: {pl:'Sekcja',en:'Dissection'}, relics:['gravity'], duration:4,
    effect: {pl:'Po trafieniu w słaby punkt pociski wywołują krwawienie i przebijają dodatkowy cel.',en:'Hit a weak spot to make shots bleed targets and pierce one extra enemy.'},
  },
  maiden: {
    name: {pl:'Chór głębin',en:'Deep Choir'}, relics:['chrono','veil'], duration:5,
    effect: {pl:'Zniszcz pocisk Dzwonem, by strzały przeskakiwały na drugiego wroga, a zabójstwa zwracały 3 pkt poczytalności.',en:'Cancel a bolt with the Bell to chain shots and restore 3 sanity per kill.'},
  },
  penitent: {
    name: {pl:'Odwet',en:'Retribution'}, relics:['aegis'], duration:5,
    effect: {pl:'Po zablokowaniu ciosu tarczą zadajesz o 30% więcej obrażeń pociskami i podwajasz odrzut wrogów.',en:'Block a hit with a ward to deal 30% more projectile damage and double knockback.'},
  },
};

// A single, run-bound choice paired with the first gift from level two onward.
export const SPECIALIZATIONS = [
  { id: 'echo', pl: 'Echo · Dzwon co 12 zabójstw aktywuje talent klasy.', en: 'Echo · Every 12 kills, the Bell activates your class talent.' },
  { id: 'vigil', pl: 'Czuwanie · Każda aktywacja talentu trwa o 2 s dłużej.', en: 'Vigil · Every talent activation lasts 2 s longer.' },
  { id: 'zeal', pl: 'Gorliwość · Po zakończeniu talent odnawia się w 1 s zamiast 3 s.', en: 'Zeal · Your talent recovers 1 s after it ends instead of 3 s.' },
] as const;
export type Specialization = typeof SPECIALIZATIONS[number]['id'];
