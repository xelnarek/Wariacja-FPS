import { SYNERGY_DEFS } from './synergies';
import type { HeroId, Lang, PerkKind } from './types';

type Ranks = Partial<Record<PerkKind, number>>;
// Binary effects have no additional mechanical effect at rank II. Existing
// save ranks are deliberately not clamped; only subsequent purchases are capped.
export const GIFT_CAPS: Readonly<Record<PerkKind, number>> = {
  strider:3, resonance:3, focus:3, quickfire:3, capacitor:1, ward:1,
  bloodchain:3, echo:2, harvest:1, anchor:1, vampirism:2, novaforge:3,
  tempest:3, bastion:2,
};
export const EXHAUSTED_GIFT_OBOLS = 20;
const affinity: Record<HeroId, readonly PerkKind[]> = {
  hunter:['focus','strider','echo'], inquisitor:['quickfire','novaforge','tempest'],
  surgeon:['bloodchain','anchor','harvest'], maiden:['resonance','capacitor','echo'],
  penitent:['ward','bastion','vampirism'],
};
export function canUpgrade(perk: PerkKind, ranks: Ranks): boolean {
  return (ranks[perk] ?? 0) < GIFT_CAPS[perk];
}
export function giftOffers(ranks: Ranks, hero: HeroId, random: () => number, count = 3): PerkKind[] {
  const pool = (Object.keys(GIFT_CAPS) as PerkKind[]).filter(p => canUpgrade(p,ranks));
  const result: PerkKind[] = [];
  const weight = (p: PerkKind) => {
    const newPerk = !(ranks[p] ?? 0);
    const completes = newPerk && SYNERGY_DEFS.some(s => s.requires.includes(p) && s.requires.every(r => r === p || (ranks[r] ?? 0)>0));
    return 1 + Number(newPerk) * 0.6 + Number(affinity[hero].includes(p)) * 0.9 + Number(completes) * 1.8;
  };
  while (pool.length && result.length<count) {
    const weights = pool.map(weight);
    let roll = random() * weights.reduce((sum,w)=>sum+w,0);
    let index = 0;
    while (index < pool.length-1 && roll >= weights[index]) roll -= weights[index++];
    result.push(pool.splice(index,1)[0]);
  }
  return result;
}
export function giftPreview(perk: PerkKind, rank: number, lang: Lang): string {
  const pl = lang === 'pl';
  if (rank >= GIFT_CAPS[perk]) return pl ? `Limit rangi: wymiana na ${EXHAUSTED_GIFT_OBOLS} oboli` : `Rank cap: convert to ${EXHAUSTED_GIFT_OBOLS} obols`;
  const next=rank+1;
  const pair=(a:number,b:number,unit='')=>`${Math.round(a)}${unit} → ${Math.round(b)}${unit}`;
  switch(perk) {
    case 'strider': return `${pl?'Prędkość ruchu':'Move speed'} +${pair(12*rank,12*next,'%')} · ${pl?'Odnowienie uniku':'Dash cooldown'} ${pair(-14*rank,-14*next,'%')}`;
    case 'resonance': return `${pl?'Zasięg magnesu':'Gem magnet range'} +${pair(35*rank,35*next,'%')}`;
    case 'focus': return `${pl?'Obrażenia':'Damage'} +${pair(14*rank,14*next,'%')}`;
    case 'quickfire': return `${pl?'Skrócenie odstępu strzałów':'Shot interval reduction'} ${pair(100*Math.min(.28,1-0.88**rank),100*Math.min(.28,1-0.88**next),'%')}`;
    case 'capacitor': return pl?'PPM −0,6 s za zabójstwo pociskiem naprowadzanym':'−0.6 s alt fire cooldown per guided kill';
    case 'ward': return pl?'+1 tarcza teraz i po bossie (maks. 5)':'+1 ward now and per boss (max 5)';
    case 'bloodchain': return `${pl?'Obrażenia odskoku':'Arc damage'} ${pair(36*rank,36*next,'%')}`;
    case 'echo': return `${pl?'Dodatkowe pociski co 2. salwę':'Extra projectiles every 2nd volley'} ${pair(rank,next)}`;
    case 'harvest': return pl?'0 → 8 PŻ co 8 zabójstw':'0 → 8 HP every 8 kills';
    case 'anchor': return pl?'Spowolnienie po trafieniu: 0 → 2,5 s (merkury 1,8 s)':'Slow on hit: 0 → 2.5s (mercury 1.8s)';
    case 'vampirism': return `${pl?'PŻ za krytyk':'HP per crit'} ${pair(2*rank,2*next)}`;
    case 'novaforge': return `${pl?'Obrażenia fali':'Nova damage'} +${pair(40*rank,40*next,'%')}`;
    case 'tempest': return `${pl?'Szansa na pocisk':'Extra projectile chance'} ${pair(12*rank,12*next,'%')}`;
    case 'bastion': return `${pl?'Premia maks. PŻ':'Max HP bonus'} +${pair(25*rank,25*next)} · ${pl?'leczy 25 PŻ':'heals 25 HP'}`;
  }
}
