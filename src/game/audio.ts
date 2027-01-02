import { Narration, type NarratorLine } from './narration';
import type { ArenaStyle, FocusMode, Lang, WeatherKind } from './types';
import { audioLevel, CueBudget } from './audioBudget';

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private pulseTimer = 0;
  private whisperTimer = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientVolume = 0.35;
  private masterVolume = 1;
  private ambientTimer = 0;
  private cueBudget = new CueBudget();
  private sfxVolume = 0.78;
  private muted = false;
  private lastShotAt = 0;
  private lastHitAt = 0;
  private lastStepAt = 0;
  private lastRicochetAt = 0;

  readonly narrator = new Narration();

  narrate(lang: Lang, key: NarratorLine, text: string) {
    if (this.ctx && this.masterGain && !this.muted) {
      void this.narrator.play(this.ctx, this.masterGain, lang, key, text);
    }
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.masterVolume;
      master.connect(comp);
      this.masterGain = master;

      // Clean noise buffer strictly for crisp impacts, blood splatters, and gunfire
      const length = ctx.sampleRate * 1.2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.055;
        b1 = 0.96 * b1 + white * 0.1;
        b2 = 0.85 * b2 + white * 0.15;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.25));
      }
      this.noiseBuffer = buffer;
    } catch {
      this.ctx = null;
    }
  }

  setVolumes(ambient: number, sfx: number, muted: boolean, master = 1): void {
    this.ambientVolume = audioLevel(ambient,0.35);
    this.sfxVolume = audioLevel(sfx,0.78);
    this.masterVolume = audioLevel(master);
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  setAtmosphere(
    activeCombat: boolean,
    bossActive: boolean,
    weather: WeatherKind,
    weatherIntensity: number,
    dt: number,
    sanity = 100,
    hpFrac = 1,
    location: ArenaStyle = 'cathedral'
  ): void {
    // Sparse non-musical environmental sounds; no continuous drone or MIDI loop.
    if (!this.ctx || this.muted || this.masterVolume <= 0.01) return;
    if (activeCombat && this.ambientVolume > 0.01) {
      this.ambientTimer -= dt;
      if (this.ambientTimer <= 0) {
        this.ambientTimer = (weatherIntensity > 0 ? 4 : bossActive ? 6 : 10) + Math.random()*3;
        this.playAtmosphericGust(weather, bossActive, location);
      }
    }
    if (hpFrac < 0.28 && activeCombat && this.sfxLevel > 0.02) {
      this.pulseTimer -= dt;
      if (this.pulseTimer <= 0) {
        this.pulseTimer = Math.max(0.45, 0.92 - (0.28 - hpFrac) * 1.2);
        this.playHeartbeat(0.95);
      }
    }
    if (activeCombat && sanity < 22 && this.ambientVolume > 0.01) {
      this.whisperTimer -= dt;
      if (this.whisperTimer <= 0) {
        this.whisperTimer = 5.5 + Math.random() * 5.0;
        this.playSanityWhisper();
      }
    }
  }

  private playHeartbeat(intensity = 1): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    for (const [offset, freq, amp] of [
      [0, 56, 0.14],
      [0.18, 46, 0.09],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(26, now + offset + 0.16);
      g.gain.setValueAtTime(amp * intensity * this.sfxLevel, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(g);
      g.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    }
  }

  private get sfxLevel(): number {
    return this.muted || this.masterVolume <= 0.01 ? 0 : this.sfxVolume;
  }

  playShot(mode: FocusMode, secondaryMode = false, evolved = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastShotAt < 0.036) return;
    this.lastShotAt = now;

    const jitter = 0.94 + Math.random() * 0.12;
    const g = ctx.createGain();
    g.connect(master);

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(
        mode === 'stormorb'
          ? 840
          : mode === 'lance'
            ? 2100
            : mode === 'scythe'
              ? 1950
              : mode === 'emberstar'
                ? 1180
                : 2850,
        now
      );
      hp.Q.value = mode === 'lance' ? 1.35 : 1.15;
      const sg = ctx.createGain();
      const snapAmt =
        mode === 'lance'
          ? secondaryMode
            ? 0.28
            : 0.22
          : mode === 'stormorb'
            ? 0.16
            : mode === 'emberstar'
              ? 0.12
              : mode === 'daggers' || mode === 'scythe'
                ? 0.15
                : 0.11;
      sg.gain.setValueAtTime(snapAmt * this.sfxLevel, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + (mode === 'emberstar' ? 0.19 : mode === 'lance' ? 0.11 : 0.08));
      snap.connect(hp);
      hp.connect(sg);
      sg.connect(master);
      snap.start(now);
      snap.stop(now + 0.22);

      // Mechanical latch / hammer / bolt click for tactile weapon weight
      if (mode === 'daggers' || mode === 'scythe' || mode === 'lance' || mode === 'mercurypistol') {
        const mech = ctx.createOscillator();
        const mg2 = ctx.createGain();
        mech.type = 'square';
        mech.frequency.setValueAtTime(mode === 'lance' ? 1350 : 2150 * jitter, now + 0.014);
        mech.frequency.exponentialRampToValueAtTime(420, now + 0.048);
        mg2.gain.setValueAtTime((secondaryMode ? 0.085 : 0.055) * this.sfxLevel, now + 0.014);
        mg2.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
        mech.connect(mg2);
        mg2.connect(master);
        mech.start(now + 0.014);
        mech.stop(now + 0.058);
      }
    }

    // Sub-bass kick — distinctly heavier on blunderbuss, halberd, crossbow, revolver
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    const thumpStart =
      mode === 'lance'
        ? 195
        : mode === 'halberd'
          ? 165
          : mode === 'scythe'
            ? 160
            : mode === 'stormorb'
              ? 125
              : 158;
    const thumpEnd = mode === 'stormorb' ? 28 : 38;
    const thumpDur = secondaryMode ? 0.25 : mode === 'lance' || mode === 'halberd' ? 0.16 : 0.12;
    const thumpAmp =
      secondaryMode
        ? 0.3
        : mode === 'lance'
          ? 0.24
          : mode === 'daggers' || mode === 'scythe' || mode === 'halberd'
            ? 0.19
            : 0.12;
    thump.frequency.setValueAtTime(thumpStart * jitter, now);
    thump.frequency.exponentialRampToValueAtTime(thumpEnd, now + thumpDur);
    tg.gain.setValueAtTime(thumpAmp * this.sfxLevel, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + thumpDur + 0.025);
    thump.connect(tg);
    tg.connect(master);
    thump.start(now);
    thump.stop(now + thumpDur + 0.035);

    if (mode === 'daggers') {
      // Revolver z Kości i Srebra: Mode 1 crisp metallic gunshot / Mode 2 rapid heavy fan-hammer crack
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime((secondaryMode ? 720 : 560) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(76, now + (secondaryMode ? 0.16 : 0.11));
      const metallic = ctx.createOscillator();
      metallic.type = 'triangle';
      metallic.frequency.setValueAtTime((evolved ? 2350 : 1920) * jitter, now);
      metallic.frequency.exponentialRampToValueAtTime(610, now + 0.07);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(0.11 * this.sfxLevel, now);
      mg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      g.gain.setValueAtTime((secondaryMode ? 0.22 : 0.16) * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (secondaryMode ? 0.17 : 0.12));
      osc.connect(g);
      metallic.connect(mg);
      mg.connect(master);
      osc.start(now);
      metallic.start(now);
      osc.stop(now + 0.18);
      metallic.stop(now + 0.08);
    } else if (mode === 'lance') {
      // Garłacz na Sól i Krew: heavy blunderbuss blast / cursed double salvo
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime((secondaryMode ? 480 : 390) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + (secondaryMode ? 0.34 : 0.24));
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(secondaryMode ? 2050 : 1480, now);
      bp.frequency.exponentialRampToValueAtTime(190, now + 0.28);
      g.gain.setValueAtTime((secondaryMode ? 0.31 : 0.23) * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (secondaryMode ? 0.36 : 0.25));
      osc.connect(bp);
      bp.connect(g);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (mode === 'scythe') {
      // Kusza z Kołowrotkiem: piercing bolt twang / explosive bleed shriek
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((secondaryMode ? 780 : 560) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.16);
      const spring = ctx.createOscillator();
      spring.type = 'sine';
      spring.frequency.setValueAtTime(secondaryMode ? 1760 : 1320, now);
      spring.frequency.exponentialRampToValueAtTime(360, now + 0.18);
      g.gain.setValueAtTime((secondaryMode ? 0.21 : 0.15) * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g);
      spring.connect(g);
      osc.start(now);
      spring.start(now);
      osc.stop(now + 0.21);
      spring.stop(now + 0.21);
    } else if (mode === 'emberstar') {
      // Kadzielnica Płomienia: dark fire stream / heavy fireball roar
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(secondaryMode ? 620 : 940, now);
        bp.frequency.exponentialRampToValueAtTime(220, now + (secondaryMode ? 0.38 : 0.16));
        bp.Q.value = 1.4;
        g.gain.setValueAtTime((secondaryMode ? 0.26 : 0.13) * this.sfxLevel, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (secondaryMode ? 0.4 : 0.18));
        src.connect(bp);
        bp.connect(g);
        src.start(now);
        src.stop(now + 0.42);
      }
      if (secondaryMode) this.playBell(0.14, 246.9);
    } else if (mode === 'halberd') {
      // Halabarda Katowska: heavy steel cleave whoosh + metallic ring
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime((secondaryMode ? 260 : 320) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + (secondaryMode ? 0.3 : 0.18));
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1550, now);
      lp.frequency.exponentialRampToValueAtTime(210, now + 0.24);
      g.gain.setValueAtTime((secondaryMode ? 0.27 : 0.19) * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(lp);
      lp.connect(g);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (mode === 'mercurypistol') {
      // Dwa Pistolety na Rtęć: sharp high-velocity double-snap
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime((secondaryMode ? 960 : 810) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1750;
      g.gain.setValueAtTime((secondaryMode ? 0.19 : 0.14) * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(hp);
      hp.connect(g);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (mode === 'plaguebell') {
      // Dzwon Zarazy: hollow bronze toll + venomous hiss
      this.playBell(secondaryMode ? 0.28 : 0.18, secondaryMode ? 146.8 : 196);
    } else {
      // Księga / Różdżka Otchłani: homing void tendrils / black hole gravity collapse
      const osc = ctx.createOscillator();
      osc.type = secondaryMode ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime((secondaryMode ? 185 : 580) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(secondaryMode ? 38 : 1120, now + (secondaryMode ? 0.48 : 0.16));
      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime((secondaryMode ? 96 : 290) * jitter, now);
      sub.frequency.exponentialRampToValueAtTime(secondaryMode ? 28 : 660, now + (secondaryMode ? 0.44 : 0.16));
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = secondaryMode ? 520 : 2400;
      g.gain.setValueAtTime((secondaryMode ? 0.24 : 0.13) * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (secondaryMode ? 0.5 : 0.18));
      osc.connect(lp);
      sub.connect(lp);
      lp.connect(g);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.52);
      sub.stop(now + 0.52);
    }
  }

  // The recurring seventy-kill trigger is a brief weapon-specific sound, not speech.
  playWeaponSpecial(mode: FocusMode): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const profile: Record<FocusMode, readonly [number, number, number]> = {
      daggers: [1150, 3600, .28],
      lance: [780, 2600, .43],
      scythe: [860, 3100, .33],
      emberstar: [410, 1250, .49],
      halberd: [520, 1950, .40],
      mercurypistol: [1500, 4200, .23],
      plaguebell: [280, 1000, .51],
      stormorb: [160, 760, .55],
    };
    const [center, snapFreq, duration] = profile[mode];
    const level = this.sfxLevel;
    if (this.noiseBuffer) {
      const burst = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      burst.buffer = this.noiseBuffer;
      filter.type = 'bandpass';
      filter.Q.value = 0.72;
      filter.frequency.setValueAtTime(center * 1.8, now);
      filter.frequency.exponentialRampToValueAtTime(center * .35, now + duration);
      gain.gain.setValueAtTime(.27 * level, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      burst.connect(filter).connect(gain).connect(master);
      burst.onended = () => { burst.disconnect(); filter.disconnect(); gain.disconnect(); };
      burst.start(now);
      burst.stop(now + duration + .01);
    }
    const sub = ctx.createOscillator(), tick = ctx.createOscillator();
    const low = ctx.createGain(), bright = ctx.createGain();
    sub.type = 'sine'; tick.type = 'triangle';
    sub.frequency.setValueAtTime(116 + center * .025, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + duration);
    tick.frequency.setValueAtTime(snapFreq, now);
    tick.frequency.exponentialRampToValueAtTime(center, now + .11);
    low.gain.setValueAtTime(.23 * level, now);
    low.gain.exponentialRampToValueAtTime(.001, now + duration);
    bright.gain.setValueAtTime(.08 * level, now);
    bright.gain.exponentialRampToValueAtTime(.001, now + .13);
    sub.connect(low).connect(master); tick.connect(bright).connect(master);
    sub.onended = () => { sub.disconnect(); low.disconnect(); };
    tick.onended = () => { tick.disconnect(); bright.disconnect(); };
    sub.start(now); tick.start(now); sub.stop(now + duration + .01); tick.stop(now + .14);
  }

  playReload(done = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(done ? 760 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(done ? 1180 : 280, now + 0.065);
    g.gain.setValueAtTime(0.09 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playHit(crit: boolean, armored = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastHitAt < 0.028) return;
    this.lastHitAt = now;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = armored ? 'square' : crit ? 'sine' : 'triangle';
    const fStart = armored ? 260 : crit ? 1280 : 340;
    const fEnd = armored ? 140 : crit ? 1960 : 125;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + (crit ? 0.12 : 0.06));
    g.gain.setValueAtTime((crit ? 0.17 : 0.09) * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (crit ? 0.13 : 0.065));
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.14);

    if (crit) {
      this.playCritCrunch();
    }
  }

  playHeadshot(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;

    // Sharp skull/crystal snap harmonic
    const snap = ctx.createOscillator();
    const sg = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(1920, now);
    snap.frequency.exponentialRampToValueAtTime(3420, now + 0.055);
    sg.gain.setValueAtTime(0.22 * this.sfxLevel, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    snap.connect(sg);
    sg.connect(master);
    snap.start(now);
    snap.stop(now + 0.15);

    // Visceral crunch burst
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2450, now);
      bp.Q.value = 1.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.21 * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(now);
      src.stop(now + 0.12);
    }

    // Heavy low impact punch
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(240, now);
    thud.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    tg.gain.setValueAtTime(0.19 * this.sfxLevel, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    thud.connect(tg);
    tg.connect(master);
    thud.start(now);
    thud.stop(now + 0.16);
  }

  playCritCrunch(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750, now);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.17 * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(now);
      src.stop(now + 0.105);
    }
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(230, now);
    sub.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    sg.gain.setValueAtTime(0.16 * this.sfxLevel, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    sub.connect(sg);
    sg.connect(master);
    sub.start(now);
    sub.stop(now + 0.16);
  }

  playExplosion(big = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(big ? 1850 : 1150, now);
    lp.frequency.exponentialRampToValueAtTime(52, now + (big ? 0.78 : 0.4));
    const g = ctx.createGain();
    g.gain.setValueAtTime((big ? 0.36 : 0.22) * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (big ? 0.84 : 0.44));
    src.connect(lp);
    lp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + (big ? 0.86 : 0.46));

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(big ? 110 : 135, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + (big ? 0.55 : 0.26));
    sg.gain.setValueAtTime((big ? 0.32 : 0.19) * this.sfxLevel, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (big ? 0.58 : 0.28));
    sub.connect(sg);
    sg.connect(master);
    sub.start(now);
    sub.stop(now + (big ? 0.6 : 0.3));
  }

  playKill(isBoss = false): void {
    this.playExplosion(isBoss);
    if (isBoss) {
      this.playBell(0.45, 110);
      this.playChoirSwell();
    }
  }

  playChoirSwell(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    for (const freq of [196, 246.94, 293.66, 392]) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now);
      lp.frequency.exponentialRampToValueAtTime(1600, now + 0.55);
      lp.frequency.exponentialRampToValueAtTime(320, now + 1.6);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045 * this.sfxLevel, now + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.7);
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 1.75);
    }
  }

  playGem(combo: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66];
    const freq = scale[combo % scale.length];

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.09);
    g.gain.setValueAtTime(0.068 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playRelic(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.09 * this.sfxLevel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  playEventBell(): void {
    this.playBell(0.36, 146.83);
    this.playChoirSwell();
  }

  playPerfectDodge(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    [440, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + i * 0.03 + 0.22);
      g.gain.setValueAtTime(0.08 * this.sfxLevel, now + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.25);
      osc.connect(g);
      g.connect(master);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.27);
    });
  }

  playBell(volume = 0.25, baseFreq = 130.8): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const partials = [
      { mult: 1.0, amp: 1.0, dur: 2.6 },
      { mult: 2.0, amp: 0.45, dur: 1.8 },
      { mult: 2.4, amp: 0.3, dur: 1.5 },
      { mult: 3.01, amp: 0.18, dur: 1.1 },
      { mult: 4.18, amp: 0.09, dur: 0.8 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.mult, now);
      g.gain.setValueAtTime(volume * p.amp * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + p.dur + 0.05);
    }
  }

  playDamage(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    g.gain.setValueAtTime(0.26 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(lp);
    lp.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playDash(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.15 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.2);
  }

  playJump(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(295, now + 0.1);
    g.gain.setValueAtTime(0.072 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playUiClick(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.045);
    g.gain.setValueAtTime(0.045 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playTierUp(): void {
    this.playBell(0.32, 196);
    this.playChoirSwell();
    this.playRelic();
  }

  playBrazierLit(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.38);
    this.playBell(0.14, 330);
  }

  playBrazierExplode(): void {
    this.playExplosion(true);
    this.playBell(0.24, 146.8);
  }

  playExecute(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.28);
    osc2.frequency.setValueAtTime(880, now);
    osc2.frequency.exponentialRampToValueAtTime(440, now + 0.22);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    g.gain.setValueAtTime(0.22 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(master);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.34);
    osc2.stop(now + 0.34);
    this.playBell(0.22, 293.6);
  }

  playMindShift(virtue: boolean): void {
    if (virtue) {
      this.playBell(0.32, 392);
      this.playChoirSwell();
    } else {
      this.playBell(0.34, 82.4);
      const ctx = this.ctx;
      const master = this.masterGain;
      if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(260, now + 0.9);
      bp.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22 * this.sfxLevel, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(now);
      src.stop(now + 1.0);
    }
  }

  playIncoming(lateral: number, distance: number, kind: 'bolt'|'charge' = 'bolt') {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.sfxLevel <= 0 || distance > 36) return;
    const now=ctx.currentTime;
    if (!this.cueBudget.tryStart(kind,now)) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, lateral / Math.max(distance, 1)));
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const length = kind === 'charge' ? 0.48 : 0.24;
    filter.frequency.setValueAtTime(kind==='charge'?430:1900, now);
    filter.frequency.exponentialRampToValueAtTime(kind==='charge'?1250:450, now + length);
    filter.Q.value=kind==='charge'?2:1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.sfxLevel * (kind==='charge'?0.58:0.5) / (1 + distance / 16), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    source.connect(filter).connect(gain).connect(pan).connect(this.masterGain);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect();this.cueBudget.finish();};
    source.start(now, 0, length+0.01);
  }

  private playAtmosphericGust(weather:WeatherKind,boss:boolean,location:ArenaStyle) {
    const ctx=this.ctx;
    if(!ctx||!this.masterGain||!this.noiseBuffer||this.ambientVolume<=0.01) return;
    const now=ctx.currentTime;
    const source=ctx.createBufferSource();source.buffer=this.noiseBuffer;
    const filter=ctx.createBiquadFilter();filter.type='bandpass';
    filter.frequency.value=weather==='ashen'?900:weather==='blood'?540:boss?180:location==='port'?480:270;
    filter.Q.value=0.8;
    const gain=ctx.createGain();gain.gain.setValueAtTime(0.001,now);
    gain.gain.linearRampToValueAtTime(this.ambientVolume*0.095,now+0.28);
    gain.gain.exponentialRampToValueAtTime(0.001,now+1.05);
    source.connect(filter).connect(gain).connect(this.masterGain);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
    source.start(now,0,1.08);
  }

  playNarratorCue(tone: 'gold' | 'violet' | 'crimson' | 'cyan'): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const baseFreq = tone === 'gold' ? 196 : tone === 'violet' ? 116.5 : tone === 'crimson' ? 98 : 164.8;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = tone === 'violet' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.55);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = tone === 'gold' ? 680 : 380;
    g.gain.setValueAtTime(0.08 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    osc.connect(lp);
    lp.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  playWeaponPickup(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    [330, 440, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.095 * this.sfxLevel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playLanternToggle(on: boolean): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 520 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 920 : 210, now + 0.06);
    g.gain.setValueAtTime(0.08 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playFootstep(surface: ArenaStyle = 'cathedral'): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastStepAt < 0.22) return;
    this.lastStepAt = now;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    const baseFreq = surface === 'port' ? 320 : surface === 'crypt' ? 420 : 540;
    bp.frequency.setValueAtTime(baseFreq * (0.88 + Math.random() * 0.24), now);
    bp.Q.value = surface === 'port' ? 1.2 : 2.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.085);
  }

  playRicochet(shield = false): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastRicochetAt < 0.05) return;
    this.lastRicochetAt = now;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = shield ? 'square' : 'triangle';
    const startF = shield ? 1680 + Math.random() * 340 : 2100 + Math.random() * 550;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(shield ? 620 : 480, now + (shield ? 0.14 : 0.095));
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = shield ? 1400 : 1950;
    lp.Q.value = 3.2;
    g.gain.setValueAtTime((shield ? 0.11 : 0.07) * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (shield ? 0.16 : 0.11));
    osc.connect(lp);
    lp.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playBloodSplash(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.setValueAtTime(1150 + Math.random() * 400, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.16);
  }

  playSlash(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.sfxLevel <= 0.01) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16 * this.sfxLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.17);
  }

  playSanityWhisper(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer || this.muted || this.ambientVolume <= 0.01) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(640 + Math.random() * 240, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.72);
    bp.Q.value = 4.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075 * this.ambientVolume, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.78);
  }

  dispose(): void {
    this.narrator.stop();
    try {
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}
