// 100% Procedural Cyberpunk / Synthwave Web Audio API Engine for Freefall Panic
// Zero external files, zero piano chimes — pure electronic action synth FX.
import {registerAudioContext, unlockAudioContext} from '../../utils/iosAudioUnlock';

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;

// Continuous Cyberpunk Sawtooth Synth Bass Engine nodes
let humSawA: OscillatorNode | null = null;
let humSawB: OscillatorNode | null = null;
let humLfo: OscillatorNode | null = null;
let humLfoGain: GainNode | null = null;
let humFilter: BiquadFilterNode | null = null;
let humGain: GainNode | null = null;
let humActive = false;

let lastPulseAt = 0;
let lastNearMissAt = 0;
let lastNoiseAt = 0;

// Balanced master level for headphones and mobile speakers
const DEFAULT_MASTER_VOLUME = 0.54;

function ensureAudioBus(): {ctx: AudioContext; out: AudioNode} | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
      registerAudioContext(audioCtx);
    } catch {
      return null;
    }
  }
  unlockAudioContext(audioCtx);

  if (!masterCompressor || !masterGain) {
    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-15, audioCtx.currentTime);
    masterCompressor.knee.setValueAtTime(16, audioCtx.currentTime);
    masterCompressor.ratio.setValueAtTime(4.5, audioCtx.currentTime);
    masterCompressor.attack.setValueAtTime(0.008, audioCtx.currentTime);
    masterCompressor.release.setValueAtTime(0.14, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(DEFAULT_MASTER_VOLUME, audioCtx.currentTime);

    masterGain.connect(masterCompressor);
    masterCompressor.connect(audioCtx.destination);
  }

  return {ctx: audioCtx, out: masterGain};
}

export function getFreefallAudioCtx(): AudioContext | null {
  const bus = ensureAudioBus();
  return bus ? bus.ctx : null;
}

/**
 * Helper: create a short white-noise AudioBuffer.
 */
function createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number, decayPow = 1.6): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decayPow);
  }
  return buffer;
}

/**
 * Pulsing Cyberpunk Sawtooth Synth Bass driven through a resonant Low-Pass Filter.
 * Intensity and rhythmic pulse rate climb smoothly with descent velocity.
 */
export function updateEngineHum(
  muted: boolean,
  active: boolean,
  speedNorm: number,
  hiding = false
): void {
  if (muted || !active) {
    stopEngineHum();
    return;
  }
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, speedNorm));

  if (!humSawA || !humSawB || !humLfo || !humLfoGain || !humFilter || !humGain) {
    humSawA = ctx.createOscillator();
    humSawA.type = 'sawtooth';
    humSawA.frequency.setValueAtTime(46, t);

    humSawB = ctx.createOscillator();
    humSawB.type = 'sawtooth';
    humSawB.frequency.setValueAtTime(46.5, t);
    humSawB.detune.setValueAtTime(9, t);

    humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(160, t);
    humFilter.Q.setValueAtTime(3.2, t);

    // Rhythmic pulsing LFO modulating the low-pass filter cutoff for true synthwave drive
    humLfo = ctx.createOscillator();
    humLfo.type = 'sawtooth';
    humLfo.frequency.setValueAtTime(3.6, t);

    humLfoGain = ctx.createGain();
    humLfoGain.gain.setValueAtTime(55, t);

    humLfo.connect(humLfoGain);
    humLfoGain.connect(humFilter.frequency);

    const mixTrim = ctx.createGain();
    mixTrim.gain.setValueAtTime(0.55, t);

    humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0.0001, t);

    humSawA.connect(mixTrim);
    humSawB.connect(mixTrim);
    mixTrim.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(out);

    humSawA.start(t);
    humSawB.start(t);
    humLfo.start(t);
    humActive = true;
  }

  const baseFreq = hiding ? 40 : 45 + clamped * 34;
  const cutoff = hiding ? 115 : 155 + clamped * 290;
  const lfoRate = hiding ? 1.8 : 3.5 + clamped * 5.2;
  const lfoDepth = hiding ? 18 : 48 + clamped * 115;
  const targetGain = hiding ? 0.05 : 0.115 + clamped * 0.065;

  humSawA.frequency.setTargetAtTime(baseFreq, t, 0.11);
  humSawB.frequency.setTargetAtTime(baseFreq * 1.007, t, 0.11);
  humFilter.frequency.setTargetAtTime(cutoff, t, 0.12);
  humLfo.frequency.setTargetAtTime(lfoRate, t, 0.14);
  humLfoGain.gain.setTargetAtTime(lfoDepth, t, 0.14);
  humGain.gain.setTargetAtTime(targetGain, t, 0.14);
  humActive = true;
}

/**
 * Cleanly fade out the pulsing synth bass engine.
 */
export function stopEngineHum(): void {
  if (!humGain || !audioCtx || !humActive) return;
  const t = audioCtx.currentTime;
  try {
    humGain.gain.cancelScheduledValues(t);
    humGain.gain.setTargetAtTime(0.0001, t, 0.06);
  } catch {
    // Ignore context teardown errors
  }
  humActive = false;
}

/**
 * Filtered sawtooth turbine surge pulse at high velocity (no melodic tones).
 */
export function playPanicScream(
  muted: boolean,
  intensity = 0.5,
  force = false
): void {
  if (muted) return;
  const nowMs = performance.now();
  const minInterval = force ? 600 : 2900;
  if (nowMs - lastPulseAt < minInterval) return;

  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  lastPulseAt = nowMs;

  const t = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, intensity));
  const dur = 0.28;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(58 + clamped * 26, t);
  osc.frequency.exponentialRampToValueAtTime(112 + clamped * 44, t + dur * 0.4);
  osc.frequency.exponentialRampToValueAtTime(52, t + dur);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(220, t);
  filter.frequency.exponentialRampToValueAtTime(640 + clamped * 320, t + dur * 0.4);
  filter.frequency.exponentialRampToValueAtTime(160, t + dur);
  filter.Q.setValueAtTime(4.0, t);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.065 + clamped * 0.03, t + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/**
 * Crisp Cyberpunk Electric Spark / Laser Zap on Near-Miss & Combo (zero piano chime).
 */
export function playNearMissGasp(
  muted: boolean,
  speedIntensity = 0.6,
  comboLevel = 1
): void {
  if (muted) return;
  const nowMs = performance.now();
  if (nowMs - lastNearMissAt < 140) return;
  lastNearMissAt = nowMs;

  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, speedIntensity));
  const boost = Math.min(7, Math.max(0, comboLevel - 1));
  const freqMul = 1 + boost * 0.1;

  // 1. Sharp resonant laser zap sweep (sawtooth -> tight lowpass)
  const zap = ctx.createOscillator();
  zap.type = 'sawtooth';
  zap.frequency.setValueAtTime((920 + clamped * 220) * freqMul, t);
  zap.frequency.exponentialRampToValueAtTime(175 * freqMul, t + 0.115);

  const zapFilter = ctx.createBiquadFilter();
  zapFilter.type = 'bandpass';
  zapFilter.frequency.setValueAtTime(1450 * freqMul, t);
  zapFilter.frequency.exponentialRampToValueAtTime(340, t + 0.12);
  zapFilter.Q.setValueAtTime(3.6, t);

  const zapGain = ctx.createGain();
  zapGain.gain.setValueAtTime(0.0001, t);
  zapGain.gain.linearRampToValueAtTime(0.18, t + 0.006);
  zapGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.125);

  zap.connect(zapFilter);
  zapFilter.connect(zapGain);
  zapGain.connect(out);
  zap.start(t);
  zap.stop(t + 0.135);

  // 2. Tight electric arc spark burst for high-energy combo feedback
  if (nowMs - lastNoiseAt > 140) {
    lastNoiseAt = nowMs;
    const sparkDur = 0.085;
    const noise = ctx.createBufferSource();
    noise.buffer = createWhiteNoiseBuffer(ctx, sparkDur, 2.4);

    const bp = ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.setValueAtTime(1800, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(5200, t);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.12, t);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + sparkDur);

    noise.connect(bp);
    bp.connect(lp);
    lp.connect(nGain);
    nGain.connect(out);
    noise.start(t);
  }
}

/**
 * Electronic stealth-cloak power-down sweep when slipping into a Safe Pod.
 */
export function playReliefSigh(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  const dur = 0.26;
  const noise = ctx.createBufferSource();
  noise.buffer = createWhiteNoiseBuffer(ctx, dur, 1.4);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(980, t);
  filter.frequency.exponentialRampToValueAtTime(210, t + dur);
  filter.Q.setValueAtTime(1.8, t);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, t);
  nGain.gain.linearRampToValueAtTime(0.085, t + 0.04);
  nGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(out);
  noise.start(t);
}

/**
 * Cybernetic boost lock-in pulse awarded inside a Safe Pod (no piano notes).
 */
export function playHideBonusChime(muted: boolean, multiplier = 2): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;
  const mul = 1 + Math.min(5, Math.max(0, multiplier - 1)) * 0.08;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(190 * mul, t);
  osc.frequency.exponentialRampToValueAtTime(520 * mul, t + 0.14);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, t);
  filter.frequency.exponentialRampToValueAtTime(1600, t + 0.12);
  filter.Q.setValueAtTime(3.0, t);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.095, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

  osc.connect(filter);
  filter.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.17);
}

/**
 * Punchy Collision Explosion: Deep Sub-Bass Boom + Crisp White Noise Blast with fast decay.
 */
export function playCrashBoingBonk(muted: boolean): void {
  stopEngineHum();
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  // 1. Tight deep Sub-Bass Boom drop
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(132, t);
  sub.frequency.exponentialRampToValueAtTime(26, t + 0.34);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.0001, t);
  subGain.gain.linearRampToValueAtTime(0.46, t + 0.008);
  subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

  sub.connect(subGain);
  subGain.connect(out);
  sub.start(t);
  sub.stop(t + 0.38);

  // 2. White Noise explosion burst with fast decay
  const noiseDur = 0.28;
  const noise = ctx.createBufferSource();
  noise.buffer = createWhiteNoiseBuffer(ctx, noiseDur, 1.9);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2600, t);
  lp.frequency.exponentialRampToValueAtTime(140, t + noiseDur);
  lp.Q.setValueAtTime(0.9, t);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, t);
  nGain.gain.linearRampToValueAtTime(0.32, t + 0.006);
  nGain.gain.exponentialRampToValueAtTime(0.0001, t + noiseDur);

  noise.connect(lp);
  lp.connect(nGain);
  nGain.connect(out);
  noise.start(t);
}

/**
 * Sharp tactical radar lock double-tick when the bottom red laser sight appears.
 */
export function playLaserLockWarning(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  [
    {offset: 0, startF: 680, endF: 440},
    {offset: 0.13, startF: 880, endF: 520},
  ].forEach(({offset, startF, endF}) => {
    const start = t + offset;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startF, start);
    osc.frequency.exponentialRampToValueAtTime(endF, start + 0.065);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, start);
    filter.Q.setValueAtTime(2.5, start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.085, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);

    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(start);
    osc.stop(start + 0.082);
  });
}

/**
 * High-energy synthwave thruster ignition whoosh (on drop start or missile launch).
 */
export function playLaunchWhoosh(muted: boolean, intensity = 0.7): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;
  const dur = 0.22;

  const noise = ctx.createBufferSource();
  noise.buffer = createWhiteNoiseBuffer(ctx, dur, 1.5);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(260, t);
  filter.frequency.exponentialRampToValueAtTime(1350 + intensity * 450, t + dur * 0.55);
  filter.frequency.exponentialRampToValueAtTime(320, t + dur);
  filter.Q.setValueAtTime(1.5, t);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.12 + intensity * 0.04, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  noise.connect(filter);
  filter.connect(g);
  g.connect(out);
  noise.start(t);

  // Sawtooth sub thruster kick
  const kick = ctx.createOscillator();
  kick.type = 'sawtooth';
  kick.frequency.setValueAtTime(68, t);
  kick.frequency.exponentialRampToValueAtTime(210, t + 0.11);
  kick.frequency.exponentialRampToValueAtTime(58, t + 0.21);

  const kf = ctx.createBiquadFilter();
  kf.type = 'lowpass';
  kf.frequency.setValueAtTime(480, t);

  const kg = ctx.createGain();
  kg.gain.setValueAtTime(0.0001, t);
  kg.gain.linearRampToValueAtTime(0.11, t + 0.015);
  kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

  kick.connect(kf);
  kf.connect(kg);
  kg.connect(out);
  kick.start(t);
  kick.stop(t + 0.23);
}

/**
 * Cyberpunk warning siren pulse when a laser storm triggers.
 */
export function playStormAlert(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  [0, 0.18].forEach((offset) => {
    const start = t + offset;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, start);
    osc.frequency.exponentialRampToValueAtTime(160, start + 0.13);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, start);
    filter.Q.setValueAtTime(2.8, start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.09, start + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(start);
    osc.stop(start + 0.15);
  });
}

/**
 * Electronic energy-shield charge-up sweep (zero piano notes).
 */
export function playShieldPickupSound(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(180, t);
  osc.frequency.exponentialRampToValueAtTime(760, t + 0.19);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(520, t);
  filter.frequency.exponentialRampToValueAtTime(2400, t + 0.18);
  filter.Q.setValueAtTime(3.2, t);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.11, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

  osc.connect(filter);
  filter.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.24);
}

/**
 * Punchy energy-field deflection zap + noise burst when Shield blocks a hit.
 */
export function playShieldBreakSound(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.exponentialRampToValueAtTime(70, t + 0.2);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, t);
  filter.frequency.exponentialRampToValueAtTime(220, t + 0.2);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.16, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

  osc.connect(filter);
  filter.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.23);

  const noise = ctx.createBufferSource();
  noise.buffer = createWhiteNoiseBuffer(ctx, 0.14, 2.2);
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(1600, t);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.14, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  noise.connect(hp);
  hp.connect(ng);
  ng.connect(out);
  noise.start(t);
}

/**
 * Crisp cyber-gate activation sweep when passing a Checkpoint.
 */
export function playCheckpointSavedSound(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(620, t + 0.14);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(700, t);
  filter.frequency.exponentialRampToValueAtTime(1800, t + 0.13);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.095, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

  osc.connect(filter);
  filter.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.19);
}

/**
 * High-energy emergency warp-out boost when Checkpoint rescues the player.
 */
export function playCheckpointRescueSound(muted: boolean): void {
  if (muted) return;
  const bus = ensureAudioBus();
  if (!bus) return;
  const {ctx, out} = bus;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(130, t);
  osc.frequency.exponentialRampToValueAtTime(840, t + 0.24);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, t);
  filter.frequency.exponentialRampToValueAtTime(2600, t + 0.22);
  filter.Q.setValueAtTime(3.0, t);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.14, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

  osc.connect(filter);
  filter.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.28);
}
