import {registerAudioContext, unlockAudioContext} from '../../utils/iosAudioUnlock';

class AncientAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      registerAudioContext(this.ctx);
    }
    unlockAudioContext(this.ctx);
    return this.ctx;
  }

  private noiseBurst(duration: number, filterFreq: number, q: number, gainPeak: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration);
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const now = ctx.currentTime + delay;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Crisp rock-cracking pickaxe impact */
  playPickaxe(): void {
    this.noiseBurst(0.14, 520, 1.1, 0.14);
    this.tone(185, 0.09, 'triangle', 0.11, 0, 75);
    this.tone(620, 0.045, 'square', 0.03, 0.01, 240);
  }

  /** Soft sand brush sweep */
  playBrushSand(): void {
    this.noiseBurst(0.16, 2600, 1.5, 0.07);
    this.tone(420, 0.06, 'sine', 0.025, 0, 620);
  }

  /** Sparkling golden chime when polishing exposed artifact */
  playBrushGold(progressRatio: number): void {
    this.noiseBurst(0.12, 3200, 1.8, 0.05);
    const base = 580 + progressRatio * 420;
    this.tone(base, 0.14, 'sine', 0.055, 0);
    this.tone(base * 1.5, 0.18, 'triangle', 0.04, 0.045);
  }

  /** Neutralizing a fragile trap safely with brush */
  playTrapSafe(): void {
    this.noiseBurst(0.12, 2200, 1.4, 0.05);
    this.tone(523.25, 0.12, 'sine', 0.06, 0);
    this.tone(659.25, 0.16, 'sine', 0.05, 0.06);
  }

  /** Sci-fi / sonar scanner ping sweep */
  playScanner(): void {
    this.tone(440, 0.28, 'sine', 0.07, 0, 1180);
    this.tone(880, 0.22, 'triangle', 0.04, 0.08, 1560);
  }

  /** Fragile point hit warning (pickaxe damaged artifact/trap!) */
  playFragileWarning(): void {
    this.noiseBurst(0.18, 900, 0.8, 0.1);
    this.tone(210, 0.16, 'sawtooth', 0.07, 0, 130);
    this.tone(160, 0.22, 'sawtooth', 0.06, 0.09, 100);
  }

  /** Artifact unearthed chime */
  playTreasureReveal(): void {
    this.tone(523.25, 0.18, 'triangle', 0.06, 0);
    this.tone(659.25, 0.2, 'triangle', 0.06, 0.08);
    this.tone(783.99, 0.3, 'sine', 0.07, 0.16);
  }

  /** Celebratory stage win fanfare */
  playStageWin(): void {
    this.tone(392.0, 0.22, 'triangle', 0.08, 0);
    this.tone(523.25, 0.22, 'triangle', 0.08, 0.09);
    this.tone(659.25, 0.24, 'triangle', 0.08, 0.18);
    this.tone(783.99, 0.34, 'triangle', 0.09, 0.28);
    this.tone(1046.5, 0.6, 'sine', 0.08, 0.4);
  }

  /** Museum brush polish */
  playBrush(): void {
    this.playBrushGold(0.5);
  }

  playDiscovery(): void {
    this.playStageWin();
  }
}

export const ancientAudio = new AncientAudio();
