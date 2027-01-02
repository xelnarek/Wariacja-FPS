import type { NarratorLine } from './narration';

// Cosmetic cues never consume gameplay RNG or alter the saved simulation.
const AUTOMATIC_CHAIN = new Set<NarratorLine>(['nova','dualAlt','undertow','afterimage','lantern','execute']);
const ONCE_PER_RUN = new Set<NarratorLine>(['perfectDodge']);
const VARIANTS = {
  death: ['death', 'death2', 'death3'],
  wave: ['wave', 'wave2'],
} as const;

export class NarratorPacing {
  private last = new Map<NarratorLine, number>();
  private variants = { death: 0, wave: 0 };

  newRun() {
    this.last.clear();
  }

  select(key: NarratorLine, now: number): NarratorLine | null {
    if (AUTOMATIC_CHAIN.has(key)) return null;
    const previous = this.last.get(key);
    if (previous !== undefined && key !== 'death') {
      if (ONCE_PER_RUN.has(key) || now - previous < (key === 'wave' ? 45 : 30)) return null;
    }
    this.last.set(key, now);
    if (key === 'death' || key === 'wave') {
      const lines = VARIANTS[key];
      return lines[this.variants[key]++ % lines.length];
    }
    return key;
  }
}
