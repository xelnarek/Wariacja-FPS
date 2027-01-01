import { test, expect } from 'vitest';
import { giftOffers, canUpgrade, GIFT_CAPS, giftPreview } from './gifts';
import { SeededRandom } from './storage';

test('gifts exclude exhausted ranks, preserve legacy ranks, and remain seed reproducible', () => {
  const perks = { anchor: 4, harvest: 1, capacitor: 1, focus: 2 };
  const a = new SeededRandom(17), b = new SeededRandom(17);
  for (let i=0;i<80;i++) {
    const offers = giftOffers(perks, 'hunter', () => a.next());
    expect(offers).toEqual(giftOffers(perks, 'hunter', () => b.next()));
    expect(new Set(offers).size).toBe(3);
    expect(offers.every(p => canUpgrade(p, perks))).toBe(true);
    expect(offers).not.toContain('anchor');
  }
  expect(perks.anchor).toBe(4);
  expect(giftOffers(GIFT_CAPS, 'hunter', () => 0)).toEqual([]);
});
test('offers weight actual class affinity and incomplete synergy, without forced duplicate choices', () => {
  let hunter = 0, maiden = 0, completion = 0, empty = 0;
  for (let seed=1;seed<=500;seed++) {
    const roll = (hero: 'hunter'|'maiden', perks = {}) => {
      const rng = new SeededRandom(seed*123457);
      return giftOffers(perks, hero, () => rng.next());
    };
    if (roll('hunter').includes('focus')) hunter++;
    if (roll('maiden').includes('focus')) maiden++;
    if (roll('hunter',{echo:1}).includes('focus')) completion++;
    if (roll('hunter').includes('focus')) empty++;
  }
  expect(hunter).toBeGreaterThan(maiden);
  expect(completion).toBeGreaterThan(empty);
});
test('rank preview displays actual cumulative damage and conversion of legacy capped offers', () => {
  expect(giftPreview('focus',1,'pl')).toContain('14% → 28%');
  expect(giftPreview('anchor',1,'pl')).toContain('20');
});
