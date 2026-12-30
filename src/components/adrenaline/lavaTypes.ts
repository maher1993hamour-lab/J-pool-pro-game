import {registerAudioContext, unlockAudioContext} from '../../utils/iosAudioUnlock';

export type LavaSkinId = 'astronaut' | 'ninja' | 'gold_robot' | 'phoenix';

export interface LavaHeroSkin {
  id: LavaSkinId;
  nameAr: string;
  nameEn: string;
  trailAr: string;
  trailEn: string;
  primary: string;
  secondary: string;
  visorGlow: string;
  trailColors: [string, string];
  badgeEmoji: string;
}

export const LAVA_HERO_SKINS: LavaHeroSkin[] = [
  {
    id: 'astronaut',
    nameAr: 'رائد الفضاء',
    nameEn: 'Space Explorer',
    trailAr: 'ذيل البلازما السماوي',
    trailEn: 'Starlight Plasma Trail',
    primary: '#38BDF8',
    secondary: '#1D4ED8',
    visorGlow: '#7DD3FC',
    trailColors: ['#BAE6FD', '#38BDF8'],
    badgeEmoji: '👨‍🚀',
  },
  {
    id: 'ninja',
    nameAr: 'نينجا السايبر',
    nameEn: 'Cyber Ninja',
    trailAr: 'ذيل الوشاح الليزري',
    trailEn: 'Neon Blade Ribbon',
    primary: '#F43F5E',
    secondary: '#06B6D4',
    visorGlow: '#22D3EE',
    trailColors: ['#FB7185', '#22D3EE'],
    badgeEmoji: '🥷',
  },
  {
    id: 'gold_robot',
    nameAr: 'روبوت الذهب',
    nameEn: 'Gold Mech',
    trailAr: 'ذيل الشرار الذهبي',
    trailEn: '24K Gold Spark Trail',
    primary: '#F59E0B',
    secondary: '#FDE047',
    visorGlow: '#34D399',
    trailColors: ['#FEF08A', '#F59E0B'],
    badgeEmoji: '🤖',
  },
  {
    id: 'phoenix',
    nameAr: 'عنقاء النار',
    nameEn: 'Fire Phoenix',
    trailAr: 'ذيل ريش اللهب',
    trailEn: 'Blazing Ember Wings',
    primary: '#FB7185',
    secondary: '#F97316',
    visorGlow: '#FDE047',
    trailColors: ['#FDE047', '#EF4444'],
    badgeEmoji: '🔥',
  },
];

const LAVA_SKIN_STORAGE_KEY = 'juzoor_lava_hero_skin_v1';

export function loadSavedLavaSkin(): LavaSkinId {
  try {
    const raw = window.localStorage.getItem(LAVA_SKIN_STORAGE_KEY);
    if (LAVA_HERO_SKINS.some((s) => s.id === raw)) {
      return raw as LavaSkinId;
    }
  } catch {
    // ignore storage errors
  }
  return 'astronaut';
}

export function saveLavaSkin(id: LavaSkinId): void {
  try {
    window.localStorage.setItem(LAVA_SKIN_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function getLavaSkinById(id: LavaSkinId): LavaHeroSkin {
  return LAVA_HERO_SKINS.find((s) => s.id === id) ?? LAVA_HERO_SKINS[0];
}

export type PlatformKind = 'solid' | 'moving' | 'crumble' | 'boost';
export type PowerUpKind = 'jetpack' | 'shield' | 'magnet' | 'freeze';

export interface Platform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  broken: boolean;
  vx: number;
  minX: number;
  maxX: number;
  springCompress: number;
  pulsePhase: number;
}

export interface PowerUpItem {
  x: number;
  y: number;
  kind: PowerUpKind;
  collected: boolean;
  bobPhase: number;
}

export interface CoinItem {
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

export interface ObstacleItem {
  x: number;
  y: number;
  baseY: number;
  r: number;
  vx: number;
  minX: number;
  maxX: number;
  phase: number;
  destroyed: boolean;
}

export interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
  size: number;
  color: string;
}

export interface CrumblePiece {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  alpha: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
}

export interface Ember {
  xNorm: number; // 0..1 across full viewport width
  yNorm: number; // 0..1 across full viewport height
  vy: number;
  vx: number;
  r: number;
  alpha: number;
  phase: number;
}

export interface LavaBubble {
  xNorm: number; // 0..1 across full viewport width
  r: number;
  maxR: number;
  speed: number;
  phase: number;
}

export interface ScarfNode {
  x: number;
  y: number;
}

// Synthesized Web Audio SFX Engine (Zero external files, 0 API credits)
let sharedAudioCtx: AudioContext | null = null;

export function getLavaAudioCtx(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
      registerAudioContext(sharedAudioCtx);
    }
    unlockAudioContext(sharedAudioCtx);
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  muted: boolean,
  startFreq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  delay = 0
): void {
  if (muted) return;
  const ctx = getLavaAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore audio issues
  }
}

export function sfxBounce(muted: boolean, combo: number): void {
  const boost = Math.min(240, combo * 16);
  playTone(muted, 245 + boost * 0.4, 540 + boost, 0.11, 'triangle', 0.14);
}

export function sfxSuperBoost(muted: boolean): void {
  playTone(muted, 270, 940, 0.22, 'triangle', 0.16);
  playTone(muted, 440, 1260, 0.22, 'sine', 0.09, 0.04);
}

export function sfxCombo10Activate(muted: boolean): void {
  playTone(muted, 523.25, 783.99, 0.14, 'triangle', 0.14);
  playTone(muted, 783.99, 1046.5, 0.18, 'sine', 0.13, 0.07);
  playTone(muted, 1046.5, 1567.98, 0.24, 'triangle', 0.11, 0.14);
}

export function sfxCrumble(muted: boolean): void {
  playTone(muted, 190, 68, 0.15, 'sawtooth', 0.1);
  playTone(muted, 310, 120, 0.09, 'square', 0.05, 0.02);
}

export function sfxCoin(muted: boolean, streak: number): void {
  const base = 760 + Math.min(420, streak * 35);
  playTone(muted, base, base * 1.48, 0.1, 'sine', 0.11);
}

export function sfxPowerUp(muted: boolean, kind: PowerUpKind): void {
  if (kind === 'jetpack') {
    playTone(muted, 180, 640, 0.25, 'sawtooth', 0.11);
    playTone(muted, 520, 1040, 0.28, 'triangle', 0.12, 0.06);
  } else if (kind === 'shield') {
    playTone(muted, 440, 880, 0.18, 'sine', 0.12);
    playTone(muted, 660, 1320, 0.24, 'triangle', 0.1, 0.07);
  } else if (kind === 'freeze') {
    // Crisp crystalline glacial chime
    playTone(muted, 880, 1760, 0.2, 'sine', 0.13);
    playTone(muted, 1174, 2349, 0.24, 'triangle', 0.1, 0.06);
    playTone(muted, 1567, 2637, 0.26, 'sine', 0.08, 0.12);
  } else {
    playTone(muted, 520, 780, 0.14, 'triangle', 0.12);
    playTone(muted, 780, 1170, 0.18, 'sine', 0.11, 0.06);
  }
}

export function sfxIceBounce(muted: boolean): void {
  playTone(muted, 640, 1320, 0.15, 'sine', 0.13);
  playTone(muted, 960, 1860, 0.16, 'triangle', 0.09, 0.03);
}

export function sfxJetpackTick(muted: boolean): void {
  playTone(muted, 115 + Math.random() * 45, 58, 0.08, 'sawtooth', 0.05);
}

export function sfxShieldSave(muted: boolean): void {
  playTone(muted, 380, 1120, 0.25, 'sine', 0.16);
  playTone(muted, 560, 1480, 0.22, 'triangle', 0.1, 0.05);
}

export function sfxGameOver(muted: boolean): void {
  playTone(muted, 340, 150, 0.22, 'sawtooth', 0.13);
  playTone(muted, 200, 72, 0.35, 'triangle', 0.13, 0.12);
}
