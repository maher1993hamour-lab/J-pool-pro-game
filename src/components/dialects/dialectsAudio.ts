import {registerAudioContext, unlockAudioContext} from '../../utils/iosAudioUnlock';

let audioCtx: AudioContext | null = null;
let activeSpeechTimers: number[] = [];
let activeSpeechStopper: (() => void) | null = null;

export function getDialectsAudioCtx(): AudioContext | null {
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
  return audioCtx;
}

/**
 * Explicitly unlock dialects Web Audio on iOS Safari: resumes context and plays silent initialization buffer.
 */
export function unlockDialectsAudio(): AudioContext | null {
  const ctx = getDialectsAudioCtx();
  if (ctx) {
    unlockAudioContext(ctx);
  }
  return ctx;
}

/** Fast ticking clock sound (accelerates / raises pitch in final 3 seconds) */
export function playTickSound(muted: boolean, urgent: boolean): void {
  if (muted) return;
  const ctx = getDialectsAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(urgent ? 980 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 640 : 420, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.14 : 0.075, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);

    if (urgent) {
      // Double-pulse heartbeat tick in final 3 seconds
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1180, now + 0.11);
      osc2.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      gain2.gain.setValueAtTime(0.0001, now + 0.11);
      gain2.gain.linearRampToValueAtTime(0.09, now + 0.118);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.11);
      osc2.stop(now + 0.175);
    }
  } catch {
    // Ignore audio errors
  }
}

/** Joyful sparkling victory chord rising with combo streak */
export function playCorrectFanfare(muted: boolean, combo: number): void {
  if (muted) return;
  const ctx = getDialectsAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const semitoneBoost = Math.min(7, Math.max(0, combo - 1)) * 0.5;
    const mul = Math.pow(2, semitoneBoost / 12);
    const notes = [523.25 * mul, 659.25 * mul, 783.99 * mul, 1046.5 * mul];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // Ignore audio errors
  }
}

/** Classic comedic descending brass trombone "Wah-Wah-Wah-Waaah!" */
export function playWahWahWrong(muted: boolean): void {
  if (muted) return;
  const ctx = getDialectsAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const steps: Array<{start: number; dur: number; f1: number; f2: number; vib?: boolean}> = [
      {start: 0.0, dur: 0.16, f1: 311.13, f2: 293.66},
      {start: 0.18, dur: 0.16, f1: 293.66, f2: 277.18},
      {start: 0.36, dur: 0.16, f1: 277.18, f2: 261.63},
      {start: 0.54, dur: 0.48, f1: 261.63, f2: 215.0, vib: true},
    ];

    steps.forEach((step) => {
      const t0 = now + step.start;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(step.f1, t0);
      osc.frequency.linearRampToValueAtTime(step.f2, t0 + step.dur);

      // Comedic vibrato on final long note
      if (step.vib) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(6.5, t0);
        lfoGain.gain.setValueAtTime(7, t0);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(t0);
        lfo.stop(t0 + step.dur);
      }

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, t0);
      filter.frequency.exponentialRampToValueAtTime(420, t0 + step.dur);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.13, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + step.dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + step.dur + 0.03);
    });
  } catch {
    // Ignore audio errors
  }
}

export function playDialectVictoryJingle(muted: boolean): void {
  if (muted) return;
  const ctx = getDialectsAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const t0 = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.15, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.35);
    });
  } catch {
    // Ignore audio errors
  }
}

export function stopDialectSpeech(): void {
  activeSpeechTimers.forEach((id) => window.clearTimeout(id));
  activeSpeechTimers = [];
  if (activeSpeechStopper) {
    try {
      activeSpeechStopper();
    } catch {
      // Ignore cleanup errors
    }
    activeSpeechStopper = null;
  }
}

/**
 * Play a hilarious Cartoon Gibberish (Animal Crossing style) voice stream via Web Audio API.
 * Generates one bouncy, expressive syllable per character using alternating triangle & sine waves
 * sweeping smoothly between 350Hz and 650Hz with playful vibrato, synchronized with mascot mouth frames.
 */
export function speakArabicDialectWord(
  text: string,
  onSpeakingChange?: (speaking: boolean) => void,
  onMouthFrame?: (open: boolean) => void
): boolean {
  stopDialectSpeech();

  const ctx = getDialectsAudioCtx();
  if (!ctx) {
    onMouthFrame?.(false);
    onSpeakingChange?.(false);
    return false;
  }

  // Extract visible characters (excluding spaces/punctuation) and cap to lively burst length
  const rawLetters = Array.from(text.replace(/[\s\u064B-\u065F.,!؟?"'()\-–—]+/g, ''));
  const targetCount = Math.max(5, Math.min(16, rawLetters.length || 6));
  const letters =
    rawLetters.length > 0
      ? Array.from({length: targetCount}, (_, i) => rawLetters[i % rawLetters.length])
      : Array.from({length: targetCount}, (_, i) => String.fromCharCode(0x0627 + i));

  try {
    const baseTime = ctx.currentTime + 0.015;
    const strideSec = 0.088; // Crisp, comical cadence (~11 syllables/sec)
    const syllableDur = 0.068;
    const createdNodes: Array<OscillatorNode | GainNode> = [];

    onSpeakingChange?.(true);

    letters.forEach((ch, idx) => {
      const t0 = baseTime + idx * strideSec;
      const code = ch.charCodeAt(0);
      // Map character code + playful up-down wave contour strictly inside 350Hz - 650Hz
      const charHash = ((code * 37 + idx * 53) % 100) / 100;
      const bounceWave = idx % 2 === 0 ? 0.14 : -0.1;
      const questionLift = idx >= targetCount - 2 ? 0.16 : 0;
      const norm = Math.max(0, Math.min(1, charHash * 0.72 + 0.15 + bounceWave + questionLift));
      const fStart = 350 + norm * 250; // 350Hz..600Hz
      const fPeak = Math.min(650, Math.max(350, fStart + (idx % 3 === 0 ? 55 : -42)));

      // Primary warm cartoon vocal body (triangle)
      const oscMain = ctx.createOscillator();
      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(fStart, t0);
      oscMain.frequency.exponentialRampToValueAtTime(fPeak, t0 + syllableDur * 0.6);
      oscMain.frequency.exponentialRampToValueAtTime(
        Math.max(350, Math.min(650, (fStart + fPeak) * 0.5)),
        t0 + syllableDur
      );

      // Gentle upper harmonic shimmer (sine)
      const oscHarm = ctx.createOscillator();
      oscHarm.type = 'sine';
      const harmStart = Math.min(650, Math.max(350, fStart * 1.18));
      const harmEnd = Math.min(650, Math.max(350, fPeak * 1.15));
      oscHarm.frequency.setValueAtTime(harmStart, t0);
      oscHarm.frequency.exponentialRampToValueAtTime(harmEnd, t0 + syllableDur);

      // Slight lively vibrato LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(19, t0);
      lfoGain.gain.setValueAtTime(14, t0);
      lfo.connect(lfoGain);
      lfoGain.connect(oscMain.frequency);

      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(0.0001, t0);
      mainGain.gain.linearRampToValueAtTime(0.15, t0 + 0.012);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, t0 + syllableDur);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.0001, t0);
      harmGain.gain.linearRampToValueAtTime(0.075, t0 + 0.012);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, t0 + syllableDur);

      oscMain.connect(mainGain);
      oscHarm.connect(harmGain);
      mainGain.connect(ctx.destination);
      harmGain.connect(ctx.destination);

      oscMain.start(t0);
      oscMain.stop(t0 + syllableDur + 0.01);
      oscHarm.start(t0);
      oscHarm.stop(t0 + syllableDur + 0.01);
      lfo.start(t0);
      lfo.stop(t0 + syllableDur + 0.01);

      createdNodes.push(oscMain, oscHarm, lfo, mainGain, harmGain, lfoGain);

      // Schedule synced mouth open/close frames for the Arab Traveler mascot
      const openDelayMs = Math.max(0, Math.round(idx * strideSec * 1000));
      const closeDelayMs = Math.max(openDelayMs + 30, Math.round((idx * strideSec + syllableDur * 0.78) * 1000));

      activeSpeechTimers.push(
        window.setTimeout(() => onMouthFrame?.(true), openDelayMs),
        window.setTimeout(() => onMouthFrame?.(false), closeDelayMs)
      );
    });

    const totalMs = Math.round(letters.length * strideSec * 1000 + 40);
    activeSpeechTimers.push(
      window.setTimeout(() => {
        onMouthFrame?.(false);
        onSpeakingChange?.(false);
        activeSpeechStopper = null;
        activeSpeechTimers = [];
      }, totalMs)
    );

    activeSpeechStopper = () => {
      createdNodes.forEach((node) => {
        if ('stop' in node && typeof node.stop === 'function') {
          try {
            node.stop();
          } catch {
            // Already stopped
          }
        }
        try {
          node.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      });
      onMouthFrame?.(false);
      onSpeakingChange?.(false);
    };

    return true;
  } catch {
    onMouthFrame?.(false);
    onSpeakingChange?.(false);
    return false;
  }
}
