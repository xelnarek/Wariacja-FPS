import { describe, expect, it } from 'vitest';
import { NarratorPacing } from './narratorPacing';
import { COPY } from './i18n';
import { hasRecordedPolishLine } from './narration';

describe('narrator pacing', () => {
  it('never speaks the automatically repeated seventy-kill chain', () => {
    const pacing = new NarratorPacing();
    for (const key of ['nova','dualAlt','undertow','afterimage','lantern','execute'] as const) {
      expect(pacing.select(key, 100)).toBeNull();
    }
  });
  it('alternates wave lines and limits repeated common events', () => {
    const pacing = new NarratorPacing();
    expect(pacing.select('wave', 10)).toBe('wave');
    expect(pacing.select('wave', 39)).toBeNull();
    expect(pacing.select('wave', 80)).toBe('wave2');
    expect(pacing.select('wave', 150)).toBe('wave');
    expect(pacing.select('perfectDodge', 200)).toBe('perfectDodge');
    expect(pacing.select('perfectDodge', 400)).toBeNull();
    pacing.newRun();
    expect(pacing.select('perfectDodge', 410)).toBe('perfectDodge');
  });
  it('rotates death narration across retries without immediate duplicates', () => {
    const pacing = new NarratorPacing();
    expect(pacing.select('death', 10)).toBe('death');
    pacing.newRun();
    expect(pacing.select('death', 20)).toBe('death2');
    pacing.newRun();
    expect(pacing.select('death', 30)).toBe('death3');
    pacing.newRun();
    expect(pacing.select('death', 40)).toBe('death');
  });
  it('ships a Polish recording for every localized narrator key', () => {
    for (const key of Object.keys(COPY.pl.narratorLines) as (keyof typeof COPY.pl.narratorLines)[]) {
      expect(hasRecordedPolishLine(key), key).toBe(true);
      expect(COPY.en.narratorLines[key]).toBeTruthy();
    }
  });
});
