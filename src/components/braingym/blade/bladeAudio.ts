// Synthesized Web Audio FX engine for Royal Blade & Reflex 3D (Zero external files, 0 API credits)
import {registerAudioContext, unlockAudioContext} from '../../../utils/iosAudioUnlock';

let sharedCtx: AudioContext | null = null;
let lastSwishAt = 0;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctx();
      registerAudioContext(sharedCtx);
    } catch {
      return null;
    }
  }
  unlockAudioContext(sharedCtx);
  return sharedCtx;
}

export function playKatanaSwish(muted: boolean, speedRatio = 1): void {
  if (muted) return;
  const nowMs = performance.now();
  if (nowMs - lastSwishAt < 85) return;
  lastSwishAt = nowMs;

  const ctx = getAudioCtx();
  if (!ctx) return;

  const dur = 0.14;
  const now = ctx.currentTime;
  const sampleRate = ctx.sampleRate;
  const len = Math.floor(sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  const baseFreq = 900 + Math.min(1800, speedRatio * 750);
  filter.frequency.setValueAtTime(baseFreq, now);
  filter.frequency.exponentialRampToValueAtTime(baseFreq * 2.1, now + dur * 0.6);
  filter.Q.value = 3.2;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);
}

export function playCrownSlice(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Metallic royal chime + crisp slice click
  const freqs = [880, 1318.5, 1760];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(f, now + idx * 0.02);
    osc.frequency.exponentialRampToValueAtTime(f * 1.03, now + 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.08, now + 0.015 + idx * 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.02);
    osc.stop(now + 0.31);
  });
}

export function playCrystalShatter(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [1480, 1975, 2489, 2960];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.014);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.18 + i * 0.014);
    gain.gain.setValueAtTime(0.001, now + i * 0.014);
    gain.gain.linearRampToValueAtTime(0.075, now + i * 0.014 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + i * 0.014);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.014);
    osc.stop(now + 0.24 + i * 0.014);
  });
}

export function playOrbSlice(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(1320, now + 0.14);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.13, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function playComboChime(muted: boolean, combo: number): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const semitoneBoost = Math.min(12, Math.max(0, combo - 2));
  const base = 523.25 * Math.pow(2, semitoneBoost / 12);
  [base, base * 1.25, base * 1.5].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.03);
    gain.gain.setValueAtTime(0.001, now + idx * 0.03);
    gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.03 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.03);
    osc.stop(now + idx * 0.03 + 0.24);
  });
}

export function playOverdriveActivate(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const chord = [440, 554.37, 659.25, 880, 1108.73];
  chord.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.35);

    osc.frequency.setValueAtTime(freq * 0.75, now + idx * 0.04);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.3 + idx * 0.04);
    gain.gain.setValueAtTime(0.001, now + idx * 0.04);
    gain.gain.linearRampToValueAtTime(0.06, now + idx * 0.04 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.04);
    osc.stop(now + 0.68);
  });
}

export function playBombExplosion(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const dur = 0.45;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.32));
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(360, now);
  filter.frequency.exponentialRampToValueAtTime(65, now + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);

  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(115, now);
  sub.frequency.exponentialRampToValueAtTime(34, now + 0.36);
  subGain.gain.setValueAtTime(0.28, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.4);
}

export function playQuickDrawSignal(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1174.66, now);
  osc.frequency.exponentialRampToValueAtTime(1567.98, now + 0.08);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.3);
}

export function playArmoryUnlock(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + idx * 0.06);
    gain.gain.setValueAtTime(0.001, now + idx * 0.06);
    gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.06 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.26);
  });
}

export function playVictoryFanfare(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + idx * 0.08);
    gain.gain.setValueAtTime(0.001, now + idx * 0.08);
    gain.gain.linearRampToValueAtTime(0.13, now + idx * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.38);
  });
}
