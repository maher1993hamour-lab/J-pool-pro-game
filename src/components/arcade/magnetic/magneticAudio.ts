// Procedural Web Audio API SFX & Ambient Synthwave Space Music for Neon Magnetic Sling

export class MagneticAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;

  // Continuous orbit hum nodes
  private orbitOsc: OscillatorNode | null = null;
  private orbitOsc2: OscillatorNode | null = null;
  private orbitGain: GainNode | null = null;

  // Ambient space music scheduler
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicPlaying = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopOrbitHum();
      this.stopMusic();
    } else if (this.musicEnabled && this.musicPlaying) {
      this.startMusicLoop();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (!this.muted && this.musicPlaying) {
      this.startMusicLoop();
    }
  }

  public unlockAndStartMusic(shouldPlay: boolean): void {
    this.musicPlaying = shouldPlay;
    if (this.muted || !this.musicEnabled || !shouldPlay) return;
    this.ensureContext();
    this.startMusicLoop();
  }

  public stopAll(): void {
    this.stopOrbitHum();
    this.stopMusic();
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || this.muted || !this.musicEnabled) return;
    // Ambient cosmic minor-9th arpeggio notes (Hz): C3, G3, Eb4, Bb4, D4, G4
    const bassSeq = [65.41, 65.41, 77.78, 58.27]; // C2, C2, Eb2, Bb1
    const arpSeq = [261.63, 311.13, 392.0, 466.16, 392.0, 587.33, 523.25, 392.0];

    const playBeat = () => {
      if (this.muted || !this.musicEnabled || !this.musicPlaying) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const step = this.musicStep++;

      // Soft warm synth arpeggio pluck
      const arpFreq = arpSeq[step % arpSeq.length];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(arpFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.36);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);

      // Deep sub-pad every 4 beats
      if (step % 4 === 0) {
        const bassFreq = bassSeq[Math.floor(step / 4) % bassSeq.length];
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(bassFreq, now);
        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.linearRampToValueAtTime(0.045, now + 0.16);
        padGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        pad.connect(padGain);
        padGain.connect(ctx.destination);
        pad.start(now);
        pad.stop(now + 1.4);
      }
    };

    playBeat();
    this.musicTimer = window.setInterval(playBeat, 360);
  }

  private stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playMagnetLock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public startOrbitHum(): void {
    if (this.muted || this.orbitOsc) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(135, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(270, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.08);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    this.orbitOsc = osc1;
    this.orbitOsc2 = osc2;
    this.orbitGain = gain;
  }

  public updateOrbitHum(chargeNorm: number): void {
    if (this.muted || !this.ctx || !this.orbitOsc || !this.orbitOsc2 || !this.orbitGain) return;
    const clamped = Math.max(0, Math.min(1, chargeNorm));
    const now = this.ctx.currentTime;
    const baseFreq = 135 + clamped * 165;
    this.orbitOsc.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.orbitOsc2.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.04);
    this.orbitGain.gain.setTargetAtTime(0.065 + clamped * 0.05, now, 0.05);
  }

  public stopOrbitHum(): void {
    try {
      if (this.orbitGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.orbitGain.gain.setTargetAtTime(0.0001, now, 0.03);
      }
      if (this.orbitOsc) {
        this.orbitOsc.stop(this.ctx ? this.ctx.currentTime + 0.06 : 0);
        this.orbitOsc.disconnect();
      }
      if (this.orbitOsc2) {
        this.orbitOsc2.stop(this.ctx ? this.ctx.currentTime + 0.06 : 0);
        this.orbitOsc2.disconnect();
      }
    } catch {
      // Ignore already stopped oscillators
    }
    this.orbitOsc = null;
    this.orbitOsc2 = null;
    this.orbitGain = null;
  }

  public playSlingLaunch(chargeNorm: number): void {
    this.stopOrbitHum();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startF = 240 + chargeNorm * 180;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 2.6, now + 0.16);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playSuperSlingshot(mult: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = mult >= 5 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playPlanetScore(combo: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = Math.min(1180, 460 + combo * 42);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.12);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playExplosion(): void {
    this.stopOrbitHum();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub bass detonation sweep
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.5);

    // 2. Filtered noise burst
    const sampleCount = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.32));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.42);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
