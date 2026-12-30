import {registerAudioContext, unlockAudioContext} from '../../../utils/iosAudioUnlock';

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
    registerAudioContext(sharedCtx);
  }
  unlockAudioContext(sharedCtx);
  return sharedCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  } catch {
    // ignore Web Audio errors
  }
}

function playNoise(duration: number, volume = 0.08, freq = 1000, delay = 0, type: BiquadFilterType = 'bandpass') {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const count = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, count, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < count; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / count);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore
  }
}

export function playBowDrawTension(muted: boolean) {
  if (muted) return;
  playTone(95, 0.09, 'sawtooth', 0.018, 0, 128);
}

export function playBowReleaseTwang(muted: boolean, power01 = 0.9) {
  if (muted) return;
  const p = Math.max(0.25, Math.min(1, power01));
  // Bowstring elastic twang
  playTone(230 + p * 90, 0.24, 'triangle', 0.075 * p, 0, 95);
  // Crisp feather whoosh
  playNoise(0.26, 0.09 * p, 1900, 0.01, 'bandpass');
}

export function playDartThrowWhoosh(muted: boolean) {
  if (muted) return;
  playNoise(0.11, 0.065, 2800, 0, 'bandpass');
  playTone(540, 0.08, 'sine', 0.025, 0, 260);
}

export function playBulletTimeWhoosh(muted: boolean) {
  if (muted) return;
  // Cinematic deep bass slowdown drop
  playTone(150, 0.65, 'sine', 0.11, 0, 42);
  playTone(220, 0.52, 'triangle', 0.04, 0.04, 66);
  playNoise(0.5, 0.06, 480, 0, 'lowpass');
}

export function playTargetImpactThud(muted: boolean, isDart = false, isBullseye = false) {
  if (muted) return;
  if (isDart) {
    // Crisp sisal dart thump
    playNoise(0.05, 0.12, 950, 0, 'lowpass');
    playTone(185, 0.07, 'triangle', 0.09, 0, 72);
  } else {
    // Heavy straw buttress embed thud
    playNoise(0.11, 0.16, 600, 0, 'lowpass');
    playTone(125, 0.14, 'triangle', 0.12, 0, 48);
  }
  if (isBullseye) {
    // Gleaming golden chime chord
    playTone(784, 0.24, 'triangle', 0.085, 0.02);
    playTone(1046, 0.34, 'sine', 0.09, 0.08);
    playTone(1568, 0.42, 'sine', 0.065, 0.14);
  }
}

export function playMissSwoosh(muted: boolean) {
  if (muted) return;
  playTone(220, 0.22, 'sawtooth', 0.035, 0, 120);
}

export function playCrowdCheer(muted: boolean) {
  if (muted) return;
  playNoise(0.65, 0.055, 1400, 0, 'bandpass');
  playTone(523, 0.16, 'triangle', 0.07, 0);
  playTone(659, 0.18, 'triangle', 0.07, 0.09);
  playTone(784, 0.22, 'triangle', 0.07, 0.18);
  playTone(1046, 0.45, 'sine', 0.085, 0.26);
}

export function playArcheryTimerTick(muted: boolean, urgent = false) {
  if (muted) return;
  playTone(urgent ? 1040 : 740, 0.045, 'sine', urgent ? 0.065 : 0.03, 0, urgent ? 860 : 650);
}

export function playArcheryArmoryUnlock(muted: boolean) {
  if (muted) return;
  playTone(659, 0.12, 'triangle', 0.08, 0);
  playTone(880, 0.16, 'triangle', 0.08, 0.08);
  playTone(1318, 0.32, 'sine', 0.09, 0.16);
}
