// Procedural Web Audio API synthesizer for Neon Helix Smash 3D (zero external assets)
import {registerAudioContext, unlockAudioContext} from '../../../utils/iosAudioUnlock';

let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
    registerAudioContext(audioCtx);
  }
  unlockAudioContext(audioCtx);
  return audioCtx;
}

function playSynthTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0,
  endFreq?: number
) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore Web Audio issues
  }
}

function playNoiseShatter(duration: number, volume: number, cutoffHz: number, delay = 0) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      channel[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.4);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore Web Audio issues
  }
}

export function playHelixBounce(muted: boolean) {
  if (muted) return;
  playSynthTone(240, 0.075, 'sine', 0.09, 0, 115);
  playSynthTone(480, 0.045, 'triangle', 0.04, 0, 220);
}

export function playHelixGapPass(muted: boolean, streak: number) {
  if (muted) return;
  const semitone = Math.min(12, Math.max(0, streak - 1));
  const pitch = 440 * Math.pow(2, semitone / 12);
  playSynthTone(pitch, 0.13, 'triangle', 0.075, 0, pitch * 1.25);
  playSynthTone(pitch * 1.5, 0.1, 'sine', 0.035, 0.02);
}

export function playHelixSmashReady(muted: boolean) {
  if (muted) return;
  playSynthTone(523.25, 0.14, 'sawtooth', 0.05, 0, 784);
  playSynthTone(1046.5, 0.22, 'sine', 0.07, 0.06);
}

export function playHelixRingShatter(muted: boolean, isSmashBlast: boolean) {
  if (muted) return;
  if (isSmashBlast) {
    playNoiseShatter(0.24, 0.16, 2200, 0);
    playSynthTone(165, 0.2, 'sawtooth', 0.09, 0, 48);
    playSynthTone(880, 0.12, 'triangle', 0.06, 0.01, 440);
  } else {
    playNoiseShatter(0.11, 0.065, 2900, 0);
    playSynthTone(620, 0.08, 'sine', 0.045, 0, 340);
  }
}

export function playHelixDangerCrash(muted: boolean) {
  if (muted) return;
  playNoiseShatter(0.32, 0.18, 700, 0);
  playSynthTone(210, 0.28, 'sawtooth', 0.1, 0, 52);
  playSynthTone(145, 0.34, 'triangle', 0.08, 0.08, 42);
}

export function playHelixVictory(muted: boolean) {
  if (muted) return;
  playSynthTone(523.25, 0.16, 'triangle', 0.09, 0);
  playSynthTone(659.25, 0.16, 'triangle', 0.09, 0.09);
  playSynthTone(783.99, 0.18, 'triangle', 0.09, 0.18);
  playSynthTone(1046.5, 0.45, 'sine', 0.11, 0.28);
}
