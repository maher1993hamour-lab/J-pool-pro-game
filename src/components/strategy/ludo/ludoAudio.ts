// Procedural Web Audio sound effects for Royal Ludo 4-Player Pro (0 API credits)
import {registerAudioContext, unlockAudioContext} from '../../../utils/iosAudioUnlock';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      registerAudioContext(audioCtx);
    }
    unlockAudioContext(audioCtx);
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = 'sine',
  vol = 0.09,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

// Realistic cascading wooden/ivory dice clatter
export function playDiceRollSound(muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const clicks = [0, 0.055, 0.11, 0.175, 0.25, 0.34, 0.45];
  clicks.forEach((delay, idx) => {
    const pitch = 680 + ((idx * 137) % 340);
    const vol = 0.075 * (1 - idx * 0.09);
    tone(pitch, 0.032, 'triangle', vol, delay, pitch * 0.45);
    tone(pitch * 1.9, 0.018, 'square', vol * 0.28, delay + 0.004, pitch * 0.8);
  });
}

// Crisp tactile wooden hop sound (escalating pitch per step)
export function playPawnHopSound(muted: boolean, stepIdx = 0) {
  if (muted) return;
  const base = 310 + Math.min(stepIdx, 6) * 28;
  tone(base, 0.065, 'triangle', 0.08, 0, base * 1.4);
  tone(base * 2.1, 0.03, 'sine', 0.03, 0.008);
}

// Dramatic capture boom + metallic gong chime
export function playCaptureSound(muted: boolean) {
  if (muted) return;
  tone(155, 0.24, 'sawtooth', 0.11, 0, 52);
  tone(523.25, 0.28, 'triangle', 0.09, 0.04, 392);
  tone(783.99, 0.35, 'sine', 0.08, 0.08);
}

// Golden royal harp chime on rolling a 6
export function playRoyalSixSound(muted: boolean) {
  if (muted) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(f, 0.22, 'triangle', 0.075, i * 0.055);
  });
}

// Crystalline chime for landing on a safe star
export function playSafeStarSound(muted: boolean) {
  if (muted) return;
  tone(880, 0.18, 'sine', 0.07, 0);
  tone(1318.5, 0.28, 'sine', 0.055, 0.06);
}

// Home-goal triumph fanfare
export function playHomeGoalSound(muted: boolean) {
  if (muted) return;
  [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
    tone(f, 0.28, 'triangle', 0.08, i * 0.065);
  });
}

// Subtle clock tick at <=5s remaining
export function playTimerTickSound(muted: boolean) {
  if (muted) return;
  tone(1050, 0.035, 'square', 0.035, 0, 720);
}

// Victory royal brass/bell chord
export function playVictoryFanfare(muted: boolean) {
  if (muted) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
  notes.forEach((f, i) => {
    tone(f, 0.42, 'triangle', 0.085, i * 0.085);
    tone(f * 0.5, 0.38, 'sine', 0.04, i * 0.085);
  });
}

// Coin / armory unlock chime
export function playArmoryUnlockSound(muted: boolean) {
  if (muted) return;
  tone(987.77, 0.12, 'sine', 0.08, 0);
  tone(1318.5, 0.24, 'triangle', 0.09, 0.07);
  tone(1567.98, 0.32, 'sine', 0.07, 0.14);
}
