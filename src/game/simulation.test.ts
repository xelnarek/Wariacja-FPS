import { expect, test } from 'vitest';
import { SimulationClock } from './simulation';
import { SeededRandom } from './storage';
import { FireBuffer } from './input';
import { rollCurios, rollCampRituals } from './expeditionData';

test('seeded decisions use the same fixed ticks despite rendering and FX', () => {
  function run(fps: number) {
    const clock = new SimulationClock();
    const rng = new SeededRandom(495);
    let ticks = 0;
    for (let frame=0; frame<fps*300; frame++) {
      Math.random();
      clock.advance(1/fps, () => { ticks++; rng.next(); });
    }
    return {ticks, curios: rollCurios(3, () => rng.next()), rituals: rollCampRituals(5, () => rng.next())};
  }
  expect(run(30).ticks).toBe(18000);
  expect(run(30)).toEqual(run(60));
  expect(run(120)).toEqual(run(60));
});

test('fire taps survive cooldown for a bounded time', () => {
  const b = new FireBuffer();
  b.press();
  b.consume(0.08,false);
  expect(b.consume(0.016,true)).toBe(true);
  expect(b.consume(0.016,true)).toBe(false);
  b.press();
  b.consume(0.13,false);
  expect(b.consume(0.016,true)).toBe(false);
});
