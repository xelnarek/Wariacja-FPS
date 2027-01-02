import type { GraphicsQuality } from './types';

export function normalizeRenderScale(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.max(.65, Math.min(1.5, value)) * 20) / 20 : 1;
}

// Graphics limits should not change when a phone gets a mouse, or a PC uses touch controls.
export function mobileGraphics() {
  if (typeof window === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse) and (hover: none)').matches);
}

const PC_PIXELS = {low:2_100_000, medium:3_800_000, high:5_100_000, ultra:8_294_400};
const TOUCH_PIXELS = {low:900_000, medium:1_450_000, high:2_000_000, ultra:2_500_000};
const QUALITY_CAP = {low:1.15, medium:1.65, high:2.0, ultra:3};

export function renderBounds(q:GraphicsQuality, mobile:boolean, software:boolean, width:number, height:number, dpr:number, scale:number) {
  const area = Math.max(1, width * height);
  if (software) {
    const max = Math.min(1, Math.sqrt(480_000 / area));
    return {min:max, max};
  }
  const budget = (mobile ? TOUCH_PIXELS : PC_PIXELS)[q] ?? PC_PIXELS.medium;
  const cap = QUALITY_CAP[q] ?? 1.65;
  const max = Math.min(cap, Math.max(.5, dpr || 1) * normalizeRenderScale(scale), Math.sqrt(budget / area));
  // Preserve legibility on small screens without imposing an expensive fixed DPR on 4K.
  const min = Math.min(max, Math.max(max * (mobile ? .36 : .42), Math.min(1, Math.sqrt((mobile ? 230_400 : 518_400) / area))));
  return {min, max};
}

export function shadowMapSize(q:GraphicsQuality, mobile:boolean, software:boolean) {
  if (software || q === 'low') return 512;
  if (mobile) return q === 'medium' ? 768 : 1024;
  return q === 'medium' ? 1024 : q === 'high' ? 2048 : 3072;
}

// Gameplay markers use logical viewport units, never the fluctuating drawing buffer.
export function markerHeight(cssHeight: number, mobile: boolean) {
  return Math.max(mobile ? 540 : 480, Math.min(1080, cssHeight * (mobile ? 1.35 : 1)));
}

export interface GovernorState {ratio:number; bad:number; good:number}
export function governResolution(state:GovernorState, bounds:{min:number;max:number}, avgMs:number, p95Ms:number):GovernorState {
  const ratio = Math.max(bounds.min, Math.min(bounds.max, state.ratio));
  const settled = {ratio, bad:0, good:0};
  if (!Number.isFinite(avgMs) || !Number.isFinite(p95Ms) || avgMs <= 0) return settled;
  // Half-second windows. Two very slow windows trigger a larger cut, while a
  // single shader compilation or a few uneven frames never lower the scale.
  const severe = avgMs >= 29;
  if (avgMs > 20 || (avgMs > 17.8 && p95Ms > 26)) {
    const bad = state.bad + (severe ? 2 : 1);
    if (bad < 4) return {ratio,bad,good:0};
    const factor = severe ? .8 : .91;
    return {...settled, ratio:Math.max(bounds.min, Math.round(ratio * factor * 40) / 40)};
  }
  if (avgMs < 17.5 && p95Ms > 0 && p95Ms < 21) {
    const good = state.good + 1;
    if (good < 8) return {ratio,bad:0,good};
    return {...settled, ratio:Math.min(bounds.max, Math.ceil(ratio * 1.055 * 40) / 40)};
  }
  return settled;
}
