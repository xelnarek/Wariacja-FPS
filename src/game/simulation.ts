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
  private sum = 0;
  private readonly scratch = new Float32Array(this.samples.length);
  get average() { return this.sum / Math.max(1, Math.min(this.count, this.samples.length)); }
  p95 = 0;
  p99 = 0;

  reset() {
    this.sum = this.count = this.p95 = this.p99 = 0;
  }

  record(ms: number) {
    const index = this.count++ % this.samples.length;
    this.sum += ms - (this.count > this.samples.length ? this.samples[index] : 0);
    this.samples[index] = ms;
    if (this.count % 15) return;
    const sorted = this.scratch.subarray(0, this.count);
    sorted.set(this.samples.subarray(0, this.count));
    sorted.sort();
    this.p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
    this.p99 = sorted[Math.ceil(sorted.length * 0.99) - 1];
  }
}
