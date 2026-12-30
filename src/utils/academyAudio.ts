// 100% client-side Web Speech TTS & subtle Web Audio API sound effects engine
import {registerAudioContext, unlockAudioContext} from './iosAudioUnlock';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      registerAudioContext(audioCtx);
    } catch {
      return null;
    }
  }
  unlockAudioContext(audioCtx);
  return audioCtx;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech cancel issues
  }
}

export function speakPhrase(
  text: string,
  langCode: 'de-DE' | 'en-US' | 'fr-FR' | 'es-ES' | 'tr-TR',
  rate = 1.0,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (!isSpeechSupported()) {
    onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langCode;
    utterance.rate = Math.max(0.5, Math.min(1.4, rate));
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const prefix = langCode.split('-')[0].toLowerCase();
    const exactVoice = voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase());
    const prefixVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (exactVoice) {
      utterance.voice = exactVoice;
    } else if (prefixVoice) {
      utterance.voice = prefixVoice;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}

/* ============================================================
 * Free Browser Web Speech Recognition & Pronunciation Scoring
 * ============================================================ */
interface BrowserSpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<BrowserSpeechRecognitionResultItem>>;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: {error: string}) => void) | null;
  onend: (() => void) | null;
}

type BrowserSpeechRecognitionCtor = new () => BrowserSpeechRecognitionInstance;

function getSpeechRecognitionCtor(): BrowserSpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: BrowserSpeechRecognitionCtor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function normalizeForSpeech(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface WordMatchResult {
  word: string;
  matched: boolean;
}

export interface PronunciationEvaluation {
  score: number;
  spoken: string;
  words: WordMatchResult[];
  feedbackAr: string;
  feedbackEn: string;
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function comparePronunciation(
  targetText: string,
  spokenText: string
): PronunciationEvaluation {
  const rawWords = targetText
    .replace(/[()[\]{}]/g, '')
    .split(/\s+/)
    .filter((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length > 0);
  const spokenNorm = normalizeForSpeech(spokenText);
  const spokenTokens = spokenNorm.length > 0 ? spokenNorm.split(' ') : [];

  let matchedCount = 0;
  let partialCredit = 0;

  const words: WordMatchResult[] = rawWords.map((raw) => {
    const clean = normalizeForSpeech(raw);
    if (!clean) return {word: raw, matched: true};
    let bestSim = 0;
    for (const st of spokenTokens) {
      if (st === clean) {
        bestSim = 1;
        break;
      }
      const dist = editDistance(clean, st);
      const maxLen = Math.max(clean.length, st.length);
      const sim = maxLen > 0 ? 1 - dist / maxLen : 0;
      if (sim > bestSim) bestSim = sim;
    }
    const isMatch = bestSim >= 0.72;
    if (isMatch) {
      matchedCount += 1;
    } else if (bestSim >= 0.45) {
      partialCredit += bestSim * 0.5;
    }
    return {word: raw, matched: isMatch};
  });

  const denom = Math.max(1, rawWords.length);
  const score = Math.min(100, Math.round(((matchedCount + partialCredit) / denom) * 100));

  let feedbackAr = '';
  let feedbackEn = '';
  if (score >= 90) {
    feedbackAr = 'نطق ممتاز وواضح جداً! أحسنت 👏';
    feedbackEn = 'Outstanding, crystal-clear pronunciation! 👏';
  } else if (score >= 70) {
    feedbackAr = 'أداء جيد جداً! أعد الكلمات المميّزة لمزيد من الإتقان.';
    feedbackEn = 'Great job! Practice the highlighted words once more.';
  } else if (score >= 40) {
    feedbackAr = 'محاولة جيدة! استمع بالسرعة البطيئة (0.65x) ثم أعد المحاولة.';
    feedbackEn = 'Good try! Listen at slow speed (0.65x) and try again.';
  } else {
    feedbackAr = 'حاول مرة أخرى بصوت أوضح وأقرب للميكروفون.';
    feedbackEn = 'Try again speaking clearly closer to your microphone.';
  }

  return {
    score,
    spoken: spokenText,
    words,
    feedbackAr,
    feedbackEn,
  };
}

export interface SpeechSessionHandle {
  stop: () => void;
}

export function startSpeechRecognition(
  langCode: 'de-DE' | 'en-US' | 'fr-FR' | 'es-ES' | 'tr-TR',
  callbacks: {
    onResult: (transcript: string) => void;
    onError: (errorCode: string) => void;
    onEnd: () => void;
  }
): SpeechSessionHandle | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('not-supported');
    callbacks.onEnd();
    return null;
  }

  try {
    stopSpeech();
    const rec = new Ctor();
    rec.lang = langCode;
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 3;

    let gotResult = false;
    rec.onresult = (ev) => {
      const list = ev.results?.[0];
      if (!list || !list[0]) return;
      gotResult = true;
      callbacks.onResult(list[0].transcript || '');
    };
    rec.onerror = (ev) => {
      callbacks.onError(ev.error || 'unknown');
    };
    rec.onend = () => {
      if (!gotResult) {
        // caller handles silence cleanly via onEnd
      }
      callbacks.onEnd();
    };
    rec.start();
    return {
      stop: () => {
        try {
          rec.stop();
        } catch {
          // ignore stop error
        }
      },
    };
  } catch {
    callbacks.onError('start-failed');
    callbacks.onEnd();
    return null;
  }
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.09,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

export function playTileTap(muted: boolean): void {
  if (muted) return;
  playTone(540, 0.06, 'triangle', 0.05);
}

export function playSuccessChime(muted: boolean): void {
  if (muted) return;
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.16, 'triangle', 0.09, 0.07);
  playTone(783.99, 0.24, 'sine', 0.08, 0.14);
}

export function playMatchPair(muted: boolean): void {
  if (muted) return;
  playTone(587.33, 0.1, 'sine', 0.08, 0);
  playTone(880, 0.18, 'triangle', 0.08, 0.06);
}

export function playErrorTone(muted: boolean): void {
  if (muted) return;
  playTone(260, 0.14, 'sine', 0.07, 0);
  playTone(215, 0.2, 'sine', 0.06, 0.09);
}

export function playStageCompleteFanfare(muted: boolean): void {
  if (muted) return;
  playTone(523.25, 0.16, 'triangle', 0.09, 0);
  playTone(659.25, 0.16, 'triangle', 0.09, 0.09);
  playTone(783.99, 0.18, 'triangle', 0.09, 0.18);
  playTone(1046.5, 0.36, 'sine', 0.1, 0.28);
}

export function playTickWarning(muted: boolean): void {
  if (muted) return;
  playTone(880, 0.05, 'square', 0.03);
}

const SEQUENCE_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export function playSequenceNote(index: number, muted: boolean): void {
  if (muted) return;
  const freq = SEQUENCE_FREQS[Math.abs(index) % SEQUENCE_FREQS.length];
  playTone(freq, 0.16, 'sine', 0.08);
}

export function playReactionGo(muted: boolean): void {
  if (muted) return;
  playTone(880, 0.11, 'triangle', 0.07);
}

export function playArcadeJump(muted: boolean, isDouble = false): void {
  if (muted) return;
  const startFreq = isDouble ? 460 : 320;
  const endFreq = isDouble ? 740 : 540;
  playTone(startFreq, 0.07, 'square', 0.04, 0);
  playTone(endFreq, 0.09, 'triangle', 0.05, 0.04);
}

export function playArcadeStar(muted: boolean): void {
  if (muted) return;
  playTone(784, 0.07, 'triangle', 0.06, 0);
  playTone(1046.5, 0.12, 'sine', 0.06, 0.05);
}

export function playArcadeBounce(muted: boolean): void {
  if (muted) return;
  playTone(440, 0.05, 'square', 0.035);
}

export function playArcadeLaser(muted: boolean): void {
  if (muted) return;
  playTone(680, 0.045, 'sawtooth', 0.025);
}

export function playArcadeHit(muted: boolean): void {
  if (muted) return;
  playTone(170, 0.14, 'sawtooth', 0.06, 0);
  playTone(115, 0.18, 'triangle', 0.06, 0.06);
}

export function playAdrenalineExplosion(muted: boolean, combo = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime;
    // Punchy low sub-bass thump
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(160 + Math.min(combo, 10) * 14, start);
    sub.frequency.exponentialRampToValueAtTime(42, start + 0.14);
    subGain.gain.setValueAtTime(0.11, start);
    subGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(start);
    sub.stop(start + 0.17);

    // Bright upper crunch
    playTone(380 + Math.min(combo, 10) * 55, 0.07, 'square', 0.055, 0.015);
  } catch {
    // Ignore audio context errors
  }
}

export function playLavaSpring(muted: boolean, boost = false): void {
  if (muted) return;
  playTone(boost ? 420 : 290, 0.08, 'triangle', 0.06, 0);
  playTone(boost ? 760 : 480, 0.1, 'sine', 0.05, 0.04);
}

export function playLightningSnap(muted: boolean, streak = 1): void {
  if (muted) return;
  const base = 520 + Math.min(streak, 12) * 45;
  playTone(base, 0.05, 'sawtooth', 0.05, 0);
  playTone(base * 1.4, 0.08, 'triangle', 0.06, 0.03);
}

export function playComicBoing(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, start);
    osc.frequency.exponentialRampToValueAtTime(680, start + 0.09);
    osc.frequency.exponentialRampToValueAtTime(340, start + 0.19);
    gain.gain.setValueAtTime(0.09, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.21);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.22);
  } catch {
    // Ignore audio context errors
  }
}

export function playDramaticFailBuzzer(muted: boolean): void {
  if (muted) return;
  playTone(230, 0.15, 'sawtooth', 0.065, 0);
  playTone(175, 0.16, 'sawtooth', 0.065, 0.13);
  playTone(118, 0.28, 'sawtooth', 0.07, 0.27);
}




