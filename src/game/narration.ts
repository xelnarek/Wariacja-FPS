import type { COPY } from './i18n';
import type { Lang } from './types';
import { audioLevel } from './audioBudget';
import durations from './voiceDurations.json';

export type NarratorLine = keyof typeof COPY.pl.narratorLines;
const clips = import.meta.glob<string>('../assets/voice/*.mp3', { eager: true, import: 'default' });
const clipUrl = (key: NarratorLine) => clips['../assets/voice/' + key + '.mp3'];
export const hasRecordedPolishLine = (key: NarratorLine) => !!clipUrl(key);
export function narratorCaptionSeconds(lang: Lang, key: NarratorLine, text: string) {
  const estimate = Math.min(7, Math.max(2.6, text.length * .075));
  return lang === 'pl' ? Math.max(estimate, durations[key] + .25) : estimate;
}

export class Narration {
  private request = 0;
  private source?: AudioBufferSourceNode;
  private gain?: GainNode;
  private volume = 0.88;
  private decoded = new Map<string, Promise<AudioBuffer>>();

  setVolume(volume: number) {
    this.volume = audioLevel(volume, 0.88);
    if (!this.volume) this.stop();
    else if (this.gain) this.gain.gain.setTargetAtTime(this.volume, this.gain.context.currentTime, 0.02);
  }

  stop() {
    this.request++;
    const source = this.source;
    this.source = undefined;
    this.gain = undefined;
    if (source) {
      try { source.stop(); } catch { /* Already ended. */ }
    }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  private load(ctx: AudioContext, url: string): Promise<AudioBuffer> {
    let pending = this.decoded.get(url);
    if (!pending) {
      pending = fetch(url).then(response => {
        if (!response.ok) throw new Error('Missing narrator clip');
        return response.arrayBuffer();
      }).then(bytes => ctx.decodeAudioData(bytes));
      this.decoded.set(url, pending);
      void pending.catch(() => { if (this.decoded.get(url) === pending) this.decoded.delete(url); });
    }
    return pending;
  }

  async play(ctx: AudioContext, master: GainNode, lang: Lang, key: NarratorLine, text: string) {
    this.stop();
    if (!this.volume) return;
    const id = this.request;
    const url = lang === 'pl' ? clipUrl(key) : undefined;
    if (url) {
      try {
        const buffer = await this.load(ctx, url);
        if (id !== this.request || !this.volume) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = this.volume;
        source.buffer = buffer;
        source.connect(gain).connect(master);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          if (this.source === source) this.source = this.gain = undefined;
        };
        source.start();
        this.source = source;
        this.gain = gain;
      } catch {
        // Keep the text, never overlay a robotic Polish device voice on AI recordings.
      }
      return;
    }
    // Preserve the existing optional English speech fallback; Polish is AI recordings only.
    if (lang === 'pl' || id !== this.request || !('speechSynthesis' in window)) return;
    const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith(lang));
    if (!voice) return;
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.pitch = 0.8;
    line.rate = 0.94;
    line.volume = this.volume * audioLevel(master.gain.value);
    speechSynthesis.speak(line);
  }
}
