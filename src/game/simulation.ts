export const STEP = 1 / 60;

export class SimulationClock {
  private remainder = 0;

  reset() {
    this.remainder = 0;
  }

  advance(seconds: number, step: (dt: number) => void): number {
    // Limit catch-up after a stall. A background tab is paused by the engine.
    this.remainder += Math.min(0.2, Math.max(0, seconds));
    while (this.remainder >= STEP - 1e-10) {
      this.remainder = Math.max(0, this.remainder - STEP);
      step(STEP);
    }
    return this.remainder / STEP;
  }
}

export class FrameTimes {
  private readonly samples = new Float32Array(240);
  private count = 0;
  p95 = 0;
  p99 = 0;

  reset() {
    this.count = this.p95 = this.p99 = 0;
  }

  record(ms: number) {
    this.samples[this.count++ % this.samples.length] = ms;
    if (this.count % 15) return;
    const sorted = this.samples.slice(0, this.count).sort();
    this.p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
    this.p99 = sorted[Math.ceil(sorted.length * 0.99) - 1];
  }
}
