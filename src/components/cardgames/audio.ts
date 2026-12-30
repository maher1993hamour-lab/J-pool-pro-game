import {registerAudioContext, unlockAudioContext} from '../../utils/iosAudioUnlock';

const MUTE_KEY = 'juzoor_cards_muted_v1';

class CardAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        registerAudioContext(this.ctx);
      }
    }
    unlockAudioContext(this.ctx);
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gainVal: number, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainVal, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  public playDeal(): void {
    this.tone(420, 0.055, 'triangle', 0.06, 0);
    this.tone(520, 0.05, 'triangle', 0.05, 0.045);
  }

  public playCard(): void {
    this.tone(330, 0.06, 'sine', 0.08, 0);
    this.tone(620, 0.045, 'triangle', 0.045, 0.015);
  }

  public playFlip(): void {
    this.tone(480, 0.05, 'sine', 0.06, 0);
  }

  public playBid(): void {
    this.tone(523.25, 0.08, 'sine', 0.07, 0);
    this.tone(659.25, 0.1, 'sine', 0.07, 0.07);
  }

  public playTrickWin(): void {
    this.tone(440, 0.08, 'triangle', 0.07, 0);
    this.tone(587.33, 0.12, 'triangle', 0.08, 0.07);
  }

  public playVictory(): void {
    this.tone(523.25, 0.12, 'triangle', 0.09, 0);
    this.tone(659.25, 0.12, 'triangle', 0.09, 0.1);
    this.tone(783.99, 0.16, 'triangle', 0.1, 0.2);
    this.tone(1046.5, 0.26, 'sine', 0.09, 0.32);
  }

  public playWarn(): void {
    this.tone(220, 0.12, 'sawtooth', 0.05, 0);
    this.tone(175, 0.15, 'sawtooth', 0.045, 0.08);
  }
}

export const cardAudio = new CardAudioEngine();
