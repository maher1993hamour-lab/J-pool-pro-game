import {registerAudioContext, unlockAudioContext} from '../../utils/iosAudioUnlock';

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
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore Web Audio errors
  }
}

function playNoiseBurst(duration: number, volume = 0.07, filterFreq = 800, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  } catch {
    // ignore
  }
}

// Chess sounds
export function playChessMove(muted: boolean) {
  if (muted) return;
  playNoiseBurst(0.045, 0.09, 1400);
  playTone(290, 0.06, 'triangle', 0.07, 0, 140);
}

export function playChessCapture(muted: boolean) {
  if (muted) return;
  playNoiseBurst(0.08, 0.14, 900);
  playTone(190, 0.11, 'triangle', 0.1, 0, 82);
  playTone(420, 0.06, 'sine', 0.04, 0.02, 220);
}

export function playChessCheck(muted: boolean) {
  if (muted) return;
  playTone(587, 0.12, 'triangle', 0.09, 0);
  playTone(880, 0.22, 'sine', 0.08, 0.09);
}

// Connect 4 sounds
export function playDiscDrop(muted: boolean) {
  if (muted) return;
  playTone(460, 0.09, 'sine', 0.08, 0, 180);
  playTone(240, 0.06, 'triangle', 0.06, 0.12, 160);
  playTone(190, 0.05, 'triangle', 0.04, 0.18, 150);
}

// Battleship sounds
export function playMissileLaunch(muted: boolean) {
  if (muted) return;
  playTone(680, 0.22, 'sawtooth', 0.04, 0, 190);
}

export function playWaterSplash(muted: boolean) {
  if (muted) return;
  playNoiseBurst(0.28, 0.1, 1600, 0);
  playTone(320, 0.14, 'sine', 0.04, 0.02, 110);
}

export function playShipExplosion(muted: boolean) {
  if (muted) return;
  playNoiseBurst(0.38, 0.18, 520, 0);
  playTone(110, 0.35, 'sawtooth', 0.1, 0, 38);
}

export function playShipSunk(muted: boolean) {
  if (muted) return;
  playShipExplosion(muted);
  playTone(160, 0.5, 'sawtooth', 0.08, 0.14, 95);
  playTone(120, 0.65, 'triangle', 0.08, 0.28, 70);
}

// Laser & Crystal sounds
export function playMirrorRotate(muted: boolean) {
  if (muted) return;
  playTone(720, 0.06, 'sine', 0.05, 0, 1080);
  playNoiseBurst(0.025, 0.04, 2400);
}

export function playCrystalLit(muted: boolean) {
  if (muted) return;
  playTone(880, 0.24, 'sine', 0.07, 0);
  playTone(1318, 0.28, 'sine', 0.05, 0.05);
}

// Shared victory / defeat / notification sounds
export function playVictoryFanfare(muted: boolean) {
  if (muted) return;
  playTone(523, 0.18, 'triangle', 0.09, 0);
  playTone(659, 0.18, 'triangle', 0.09, 0.1);
  playTone(784, 0.18, 'triangle', 0.09, 0.2);
  playTone(1046, 0.42, 'sine', 0.1, 0.3);
}

export function playDefeatTone(muted: boolean) {
  if (muted) return;
  playTone(392, 0.2, 'triangle', 0.08, 0);
  playTone(330, 0.2, 'triangle', 0.08, 0.16);
  playTone(261, 0.42, 'triangle', 0.08, 0.32);
}

export function playMatchFound(muted: boolean) {
  if (muted) return;
  playTone(659, 0.12, 'sine', 0.08, 0);
  playTone(987, 0.26, 'sine', 0.09, 0.1);
}

// Royal 8-Ball Pool Pro velocity-scaled sound effects
export function playPoolCueStrike(muted: boolean, power01 = 0.7) {
  if (muted) return;
  const p = Math.max(0.15, Math.min(1, power01));
  playNoiseBurst(0.032, 0.06 + p * 0.1, 1800 + p * 1200);
  playTone(185 + p * 85, 0.055, 'triangle', 0.05 + p * 0.08, 0, 95);
}

export function playPoolBreakShot(muted: boolean, power01 = 0.9) {
  if (muted) return;
  const p = Math.max(0.35, Math.min(1, power01));
  // Crisp cue tip snap + deep sub thud on break
  playNoiseBurst(0.04, 0.16 * p, 2400);
  playTone(150, 0.11, 'triangle', 0.14 * p, 0, 52);
  // Staggered phenolic resin rack explosion clacks (authentic 15-ball scatter)
  const delays = [0.025, 0.055, 0.088, 0.125, 0.175];
  const freqs = [1850, 1620, 2120, 1480, 1940];
  delays.forEach((d, i) => {
    const vol = (0.095 - i * 0.014) * p;
    playNoiseBurst(0.026, vol, 3600 - i * 320, d);
    playTone(freqs[i], 0.032, 'sine', vol * 0.65, d, 680);
  });
}

export function playPoolBallClack(muted: boolean, impact01 = 0.6) {
  if (muted) return;
  const k = Math.max(0.08, Math.min(1, impact01));
  // Crisp phenolic resin billiard ball clack
  playNoiseBurst(0.018, 0.035 + k * 0.11, 3200 + k * 2200);
  playTone(1450 + k * 480, 0.028, 'sine', 0.025 + k * 0.06, 0, 620);
}

export function playPoolRailBounce(muted: boolean, impact01 = 0.5) {
  if (muted) return;
  const k = Math.max(0.08, Math.min(1, impact01));
  playTone(125 + k * 40, 0.06, 'sine', 0.02 + k * 0.055, 0, 62);
}

export function playPoolPocketDrop(muted: boolean) {
  if (muted) return;
  playNoiseBurst(0.09, 0.11, 680, 0);
  playTone(190, 0.08, 'triangle', 0.08, 0.02, 110);
  playTone(130, 0.12, 'triangle', 0.07, 0.09, 75);
}

export function playPoolScratchFoul(muted: boolean) {
  if (muted) return;
  playTone(240, 0.14, 'sawtooth', 0.05, 0, 175);
  playTone(175, 0.24, 'sawtooth', 0.05, 0.12, 115);
}

export function playPoolTimerTick(muted: boolean, urgent = false) {
  if (muted) return;
  playTone(urgent ? 980 : 720, 0.045, 'sine', urgent ? 0.065 : 0.035, 0, urgent ? 820 : 640);
}

export function playPoolPocketCall(muted: boolean) {
  if (muted) return;
  playTone(620, 0.07, 'triangle', 0.06, 0, 880);
}

export function playPoolArmoryUnlock(muted: boolean) {
  if (muted) return;
  playTone(587, 0.12, 'triangle', 0.08, 0);
  playTone(784, 0.14, 'triangle', 0.08, 0.08);
  playTone(1174, 0.3, 'sine', 0.09, 0.16);
}

export function playPoolReplayChime(muted: boolean) {
  if (muted) return;
  playTone(440, 0.24, 'sine', 0.06, 0, 660);
  playTone(660, 0.36, 'triangle', 0.05, 0.1, 880);
}

export function playPoolCrystalRackClink(muted: boolean, stackSize = 1) {
  if (muted) return;
  const hasPrevBall = stackSize > 1;
  // Soft rolling marble/crystal contact tap with subtle glass harmonic overtone
  playNoiseBurst(0.014, 0.038, 4200, 0);
  playTone(hasPrevBall ? 2180 : 1840, 0.055, 'sine', 0.048, 0, 1460);
  if (hasPrevBall) {
    playTone(3240, 0.045, 'triangle', 0.024, 0.012, 2400);
  }
}
