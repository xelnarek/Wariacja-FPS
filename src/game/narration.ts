import type { COPY } from './i18n';
import type { Lang } from './types';

export type NarratorLine = keyof typeof COPY.pl.narratorLines;
const clips = import.meta.glob<string>('../assets/voice/*.mp3', { eager: true, import: 'default' });

export class Narration {
  private request = 0;
  private source?: AudioBufferSourceNode;
  private gain?: GainNode;
  private volume = 0.88;

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.volume) this.stop();
    else if (this.gain) this.gain.gain.setTargetAtTime(this.volume, this.gain.context.currentTime, 0.02);
  }

  stop() {
    this.request++;
    this.source?.stop();
    this.source = undefined;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  async play(ctx: AudioContext, master: GainNode, lang: Lang, key: NarratorLine, text: string) {
    this.stop();
    if (!this.volume) return;
    const id = this.request;
    const url = lang === 'pl' ? clips['../assets/voice/' + key + '.mp3'] : undefined;
    if (url) {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Missing narrator clip');
        const bytes = await response.arrayBuffer();
        if (id !== this.request) return;
        const buffer = await ctx.decodeAudioData(bytes);
        if (id !== this.request) return;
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
        return;
      } catch {
        // A missing recording should never block combat or hide subtitles.
      }
    }
    if (id !== this.request || !('speechSynthesis' in window)) return;
    const voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith(lang));
    if (!voice) return;
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.pitch = 0.8;
    line.rate = 0.94;
    line.volume = this.volume;
    speechSynthesis.speak(line);
  }
}
