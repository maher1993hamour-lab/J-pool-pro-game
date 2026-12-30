import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  Flame,
  Heart,
  Lock,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star as StarIcon,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Language} from '../../types';
import {createSeededRandom} from '../campaign/campaignTypes';
import {useGameExit} from '../campaign/GameExitContext';
import {useUnifiedFullscreen} from '../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../common/UnifiedFullscreenButton';
import {incrementGameAttempt} from '../campaign/ViralChallengeBar';
import {buildDirectInviteUrl} from '../../utils/deepLinks';
import {ArcadeShareBanner} from './ArcadeShareBanner';
import {drawRoundedRect} from './arcadeTypes';
import type {ArcadePhase} from './arcadeTypes';

interface BrickBreakerCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  campaignLevel?: number;
  bestScore: number;
  muted: boolean;
  onGameOver: (score: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

type BreakerPlayMode = 'stages' | 'survival';
type SkinId = 'neon_classic' | 'solar_gold' | 'emerald_plasma' | 'violet_galaxy';
type BrickKind = 'glass' | 'titanium' | 'obsidian' | 'tnt' | 'portal' | 'mystery' | 'boss';
type PowerUpKind =
  | 'multiball'
  | 'fireball'
  | 'laser'
  | 'magnet'
  | 'expand'
  | 'life'
  | 'danger_shrink'
  | 'danger_speed';

interface BreakerSkin {
  id: SkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  gridColor: string;
  paddleTop: string;
  paddleMid: string;
  paddleGlow: string;
  ballCore: string;
  ballGlow: string;
  swatch: string;
}

const BREAKER_SKINS: BreakerSkin[] = [
  {
    id: 'neon_classic',
    nameAr: 'نيون كلاسيك',
    nameEn: 'Neon Classic',
    cost: 0,
    bgTop: '#040615',
    bgMid: '#070E29',
    bgBottom: '#0A0820',
    gridColor: '56, 189, 248',
    paddleTop: '#E0F2FE',
    paddleMid: '#0EA5E9',
    paddleGlow: 'rgba(56, 189, 248, 0.4)',
    ballCore: '#FFFFFF',
    ballGlow: 'rgba(56, 189, 248, 0.82)',
    swatch: 'from-cyan-400 to-blue-600',
  },
  {
    id: 'solar_gold',
    nameAr: 'لهب الشمس الذهبي',
    nameEn: 'Golden Solar Flame',
    cost: 10,
    bgTop: '#140804',
    bgMid: '#240F07',
    bgBottom: '#160914',
    gridColor: '251, 191, 36',
    paddleTop: '#FEF9C3',
    paddleMid: '#F59E0B',
    paddleGlow: 'rgba(251, 191, 36, 0.45)',
    ballCore: '#FEF08A',
    ballGlow: 'rgba(249, 115, 22, 0.88)',
    swatch: 'from-amber-300 to-orange-600',
  },
  {
    id: 'emerald_plasma',
    nameAr: 'بلازما الزمرد',
    nameEn: 'Emerald Plasma',
    cost: 20,
    bgTop: '#03130F',
    bgMid: '#05221B',
    bgBottom: '#04121E',
    gridColor: '52, 211, 153',
    paddleTop: '#D1FAE5',
    paddleMid: '#10B981',
    paddleGlow: 'rgba(52, 211, 153, 0.42)',
    ballCore: '#ECFDF5',
    ballGlow: 'rgba(16, 185, 129, 0.85)',
    swatch: 'from-emerald-300 to-teal-600',
  },
  {
    id: 'violet_galaxy',
    nameAr: 'المجرة البنفسجية',
    nameEn: 'Violet Galaxy',
    cost: 35,
    bgTop: '#0C051C',
    bgMid: '#170933',
    bgBottom: '#090720',
    gridColor: '192, 132, 252',
    paddleTop: '#F3E8FF',
    paddleMid: '#A855F7',
    paddleGlow: 'rgba(192, 132, 252, 0.45)',
    ballCore: '#FAF5FF',
    ballGlow: 'rgba(232, 121, 249, 0.85)',
    swatch: 'from-fuchsia-400 to-purple-700',
  },
];

const STARS_STORAGE_KEY = 'juzoor_brick_stars_v1';
const SKINS_STORAGE_KEY = 'juzoor_brick_skins_v1';
const ACTIVE_SKIN_STORAGE_KEY = 'juzoor_brick_active_skin_v1';

function loadStarWallet(): number {
  try {
    const raw = window.localStorage.getItem(STARS_STORAGE_KEY);
    const val = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveStarWallet(val: number) {
  try {
    window.localStorage.setItem(STARS_STORAGE_KEY, String(Math.max(0, Math.floor(val))));
  } catch {
    // Ignore storage errors
  }
}

function loadUnlockedSkins(): SkinId[] {
  try {
    const raw = window.localStorage.getItem(SKINS_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as SkinId[];
      if (Array.isArray(arr) && arr.includes('neon_classic')) return arr;
    }
  } catch {
    // Ignore storage errors
  }
  return ['neon_classic'];
}

function saveUnlockedSkins(skins: SkinId[]) {
  try {
    window.localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(skins));
  } catch {
    // Ignore storage errors
  }
}

function loadActiveSkinId(): SkinId {
  try {
    const raw = window.localStorage.getItem(ACTIVE_SKIN_STORAGE_KEY) as SkinId | null;
    if (raw && BREAKER_SKINS.some((s) => s.id === raw)) return raw;
  } catch {
    // Ignore storage errors
  }
  return 'neon_classic';
}

function saveActiveSkinId(id: SkinId) {
  try {
    window.localStorage.setItem(ACTIVE_SKIN_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

interface Brick {
  id: number;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  color: string;
  glowColor: string;
  portalPairId?: number;
  portalFlash: number;
  hitFlash: number;
  isBoss?: boolean;
  bossVx?: number;
  shieldCooldown?: number;
  baseNy?: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  trail: Array<{x: number; y: number}>;
  stuckOffset: number | null;
  aimAngle: number;
  portalCooldown: number;
  topWallStreak: number;
  lastTopHitTime: number;
}

interface PowerUpCapsule {
  x: number;
  y: number;
  vy: number;
  w: number;
  h: number;
  kind: PowerUpKind;
  phase: number;
}

interface StarPickup {
  x: number;
  y: number;
  vy: number;
  rot: number;
  r: number;
}

interface LaserBolt {
  x: number;
  y: number;
  vy: number;
}

interface DebrisShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  alpha: number;
  life: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  alpha: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  scale: number;
}

interface StarBg {
  nx: number;
  ny: number;
  size: number;
  speed: number;
  layer: number;
  twinkle: number;
}

const POWERUP_META: Record<
  PowerUpKind,
  {
    icon: string;
    shortAr: string;
    labelAr: string;
    labelEn: string;
    color: string;
    bg: string;
  }
> = {
  multiball: {
    icon: '⚡',
    shortAr: 'x3 كرات',
    labelAr: '⚡ كرات متعددة x3',
    labelEn: 'MULTI x3',
    color: '#38BDF8',
    bg: '#0C4A6E',
  },
  fireball: {
    icon: '🔥',
    shortAr: 'نارية',
    labelAr: '🔥 الكرة النارية',
    labelEn: 'FIREBALL',
    color: '#FB923C',
    bg: '#7C2D12',
  },
  laser: {
    icon: '🔫',
    shortAr: 'ليزر',
    labelAr: '🔫 مدفع الليزر',
    labelEn: 'LASER',
    color: '#F43F5E',
    bg: '#881337',
  },
  magnet: {
    icon: '🧲',
    shortAr: 'مغناطيس',
    labelAr: '🧲 مغناطيس الكرة',
    labelEn: 'MAGNET',
    color: '#C084FC',
    bg: '#581C87',
  },
  expand: {
    icon: '↔️',
    shortAr: 'توسيع',
    labelAr: '↔️ توسيع المضرب',
    labelEn: 'EXPAND',
    color: '#34D399',
    bg: '#065F46',
  },
  life: {
    icon: '❤️',
    shortAr: 'قلب +1',
    labelAr: '❤️ قلب إضافي',
    labelEn: '+1 LIFE',
    color: '#FB7185',
    bg: '#831843',
  },
  danger_shrink: {
    icon: '💀',
    shortAr: 'تقليص',
    labelAr: '💀 تقليص المضرب!',
    labelEn: 'PADDLE SHRINK!',
    color: '#EF4444',
    bg: '#450A0A',
  },
  danger_speed: {
    icon: '💀',
    shortAr: 'تسريع',
    labelAr: '💀 تسريع الكرة الفائق!',
    labelEn: 'SPEED SURGE!',
    color: '#F97316',
    bg: '#431407',
  },
};

const ICONIC_PATTERNS_AR = [
  'بوابة النيون',
  'الهرم الذهبي',
  'البرجان التوأم',
  'مصفوفة الألماس',
  'الزعيم: حارس المفاعل',
  'الحلزون المزدوج',
  'الحصن السيبراني',
  'بوابات الليزر',
  'خلية البلازما',
  'الزعيم: مدمرة الدروع',
  'دوامة المجرة',
  'متاهة الأوبسيديان',
  'قبو الانفجار',
  'قلعة النيون',
  'الزعيم: نواة أوميغا',
];

// --- Web Audio API Synthesizer ---
let sharedCtx: AudioContext | null = null;
function getAudio(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedCtx) sharedCtx = new Ctx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function synthTone(
  muted: boolean,
  f0: number,
  f1: number,
  dur: number,
  type: OscillatorType = 'sine',
  peak = 0.12,
  delay = 0
) {
  if (muted) return;
  const ctx = getAudio();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, f0), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

function sfxPaddle(muted: boolean) {
  synthTone(muted, 240, 440, 0.09, 'triangle', 0.14);
}
function sfxWall(muted: boolean) {
  synthTone(muted, 310, 220, 0.05, 'sine', 0.08);
}
function sfxGlassBreak(muted: boolean, combo: number) {
  const pitch = 440 + Math.min(540, combo * 38);
  synthTone(muted, pitch, pitch * 1.38, 0.11, 'sine', 0.12);
  synthTone(muted, pitch * 1.5, pitch * 2.0, 0.08, 'triangle', 0.06, 0.01);
}
function sfxTitaniumHit(muted: boolean) {
  synthTone(muted, 620, 280, 0.08, 'square', 0.07);
  synthTone(muted, 920, 480, 0.06, 'triangle', 0.06);
}
function sfxObsidianClink(muted: boolean) {
  synthTone(muted, 180, 110, 0.07, 'square', 0.08);
}
function sfxTntExplosion(muted: boolean) {
  synthTone(muted, 150, 32, 0.42, 'sawtooth', 0.19);
  synthTone(muted, 240, 48, 0.34, 'triangle', 0.15, 0.03);
}
function sfxPortalWarp(muted: boolean) {
  synthTone(muted, 340, 980, 0.16, 'sine', 0.11);
  synthTone(muted, 980, 520, 0.14, 'triangle', 0.08, 0.07);
}
function sfxLaserPew(muted: boolean) {
  synthTone(muted, 1100, 260, 0.09, 'sawtooth', 0.065);
}
function sfxPowerUp(muted: boolean) {
  synthTone(muted, 480, 720, 0.12, 'triangle', 0.12);
  synthTone(muted, 720, 1080, 0.16, 'sine', 0.12, 0.06);
}
function sfxStarCollect(muted: boolean) {
  synthTone(muted, 880, 1320, 0.11, 'sine', 0.11);
  synthTone(muted, 1320, 1760, 0.12, 'triangle', 0.09, 0.05);
}
function sfxFeverStart(muted: boolean) {
  synthTone(muted, 520, 1040, 0.2, 'sawtooth', 0.12);
  synthTone(muted, 780, 1560, 0.25, 'triangle', 0.13, 0.08);
}
function sfxLifeLost(muted: boolean) {
  synthTone(muted, 320, 120, 0.25, 'sawtooth', 0.13);
  synthTone(muted, 190, 68, 0.32, 'triangle', 0.12, 0.12);
}
function sfxVictory(muted: boolean) {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    synthTone(muted, f, f * 1.02, 0.22, 'triangle', 0.13, idx * 0.09);
  });
}

function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const NEON_COLORS: Array<{color: string; glow: string}> = [
  {color: '#38BDF8', glow: 'rgba(56, 189, 248, 0.65)'},
  {color: '#EC4899', glow: 'rgba(236, 72, 153, 0.65)'},
  {color: '#34D399', glow: 'rgba(52, 211, 153, 0.65)'},
  {color: '#A78BFA', glow: 'rgba(167, 139, 250, 0.65)'},
  {color: '#FBBF24', glow: 'rgba(251, 191, 36, 0.65)'},
];

function createStars(): StarBg[] {
  return Array.from({length: 80}, (_, i) => ({
    nx: ((i * 73 + 17) % 100) / 100,
    ny: ((i * 41 + 29) % 100) / 100,
    size: i % 5 === 0 ? 2.2 : i % 2 === 0 ? 1.5 : 1.0,
    speed: 0.008 + (i % 3) * 0.01,
    layer: (i % 3) + 1,
    twinkle: i * 0.7,
  }));
}

let nextBrickUid = 1;

function makeGridBrick(
  r: number,
  c: number,
  rows: number,
  cols: number,
  kind: BrickKind,
  hpOverride?: number,
  portalPairId?: number
): Brick {
  const padX = 0.035;
  const gapX = 0.008;
  const gapY = 0.012;
  const availW = 1 - padX * 2 - gapX * (cols - 1);
  const nw = availW / cols;
  const nh = Math.min(0.082, (0.9 - gapY * (rows - 1)) / Math.max(6, rows));
  const nx = padX + c * (nw + gapX);
  const ny = 0.02 + r * (nh + gapY);

  const palette = NEON_COLORS[(r + c) % NEON_COLORS.length];
  let hp = 1;
  let color = palette.color;
  let glowColor = palette.glow;

  if (kind === 'titanium') {
    hp = Math.max(2, Math.min(5, hpOverride ?? 2));
    if (hp >= 5) {
      color = '#F59E0B';
      glowColor = 'rgba(245, 158, 11, 0.7)';
    } else if (hp === 4) {
      color = '#38BDF8';
      glowColor = 'rgba(56, 189, 248, 0.65)';
    } else if (hp === 3) {
      color = '#E2E8F0';
      glowColor = 'rgba(226, 232, 240, 0.6)';
    } else {
      color = '#94A3B8';
      glowColor = 'rgba(148, 163, 184, 0.55)';
    }
  } else if (kind === 'obsidian') {
    hp = 9999;
    color = '#64748B';
    glowColor = 'rgba(148, 163, 184, 0.55)';
  } else if (kind === 'tnt') {
    hp = 1;
    color = '#EF4444';
    glowColor = 'rgba(249, 115, 22, 0.85)';
  } else if (kind === 'portal') {
    hp = 9999;
    color = portalPairId === 1 ? '#06B6D4' : '#A855F7';
    glowColor = portalPairId === 1 ? 'rgba(6, 182, 212, 0.85)' : 'rgba(168, 85, 247, 0.85)';
  } else if (kind === 'mystery') {
    hp = 1;
    color = '#F59E0B';
    glowColor = 'rgba(250, 204, 21, 0.85)';
  } else if (kind === 'boss') {
    hp = hpOverride ?? 16;
    color = '#E11D48';
    glowColor = 'rgba(244, 63, 94, 0.9)';
  }

  return {
    id: nextBrickUid++,
    nx,
    ny,
    nw,
    nh,
    x: 0,
    y: 0,
    w: 40,
    h: 18,
    kind,
    hp,
    maxHp: hp,
    color,
    glowColor,
    portalPairId,
    portalFlash: 0,
    hitFlash: 0,
    isBoss: kind === 'boss',
  };
}

/**
 * 150 Progressive Stages (Levels 1..150):
 * - Dense 8..11 row neon brick formations across 10 columns.
 * - Armored multi-hit bricks (2..5 HP with visible crack states & numbers),
 *   explosive bomb bricks (💣), portal warps, and 30 Boss Core battles!
 */
function buildProgressiveStage(stageNum: number, hardcore = false): Brick[] {
  const safeLevel = Math.max(1, Math.min(150, stageNum));
  const bricks: Brick[] = [];
  const rows = Math.min(11, 8 + Math.floor((safeLevel + 1) / 3) + (hardcore ? 1 : 0));
  const cols = 10;
  const rng = createSeededRandom(safeLevel, 1337);
  const isBossStage = safeLevel % 5 === 0;
  const bossTier = Math.floor(safeLevel / 5); // 1..30

  const push = (
    r: number,
    c: number,
    kind: BrickKind,
    hp?: number,
    portalPairId?: number
  ) => {
    bricks.push(makeGridBrick(r, c, rows, cols, kind, hp, portalPairId));
  };

  if (isBossStage) {
    const bossHp = Math.min(54, (hardcore ? 18 : 14) + bossTier * 2);
    bricks.push({
      id: nextBrickUid++,
      nx: 0.37,
      ny: 0.14,
      nw: 0.26,
      nh: 0.12,
      x: 0,
      y: 0,
      w: 84,
      h: 28,
      kind: 'boss',
      hp: bossHp,
      maxHp: bossHp,
      color: '#E11D48',
      glowColor: 'rgba(244, 63, 94, 0.95)',
      portalFlash: 0,
      hitFlash: 0,
      isBoss: true,
      bossVx: Math.min(0.42, (hardcore ? 0.2 : 0.14) + bossTier * 0.012),
      shieldCooldown: Math.max(4.5, 9.0 - bossTier * 0.12),
      baseNy: 0.14,
    });

    const shieldHp = Math.min(5, Math.max(3, 2 + Math.floor(bossTier / 2) + (hardcore ? 1 : 0)));
    for (let r = 4; r <= 6; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 5 && (c === 2 || c === 7)) push(r, c, 'tnt');
        else if (r === 4 && (c === 3 || c === 6)) push(r, c, 'mystery');
        else if (r === 4) push(r, c, 'titanium', shieldHp);
        else push(r, c, (r + c) % 2 === 0 ? 'titanium' : 'glass', Math.max(3, shieldHp - 1));
      }
    }
    push(6, 0, 'obsidian');
    push(6, 9, 'obsidian');
    if (safeLevel >= 5 || hardcore) {
      push(7, 2, 'obsidian');
      push(7, 7, 'obsidian');
      push(3, 0, 'portal', 9999, 1);
      push(0, 9, 'portal', 9999, 1);
    }
    return bricks;
  }

  // Balanced Stage 1: Armored 3-4 HP frontline + unbreakable steel deflectors & tactical corridors
  if (safeLevel === 1 && !hardcore) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < cols; c++) {
        // Steel deflectors create narrow flanking & center aiming corridors
        if (r === 6 && (c === 2 || c === 7)) {
          push(r, c, 'obsidian');
        } else if (r === 3 && (c === 0 || c === cols - 1)) {
          push(r, c, 'obsidian');
        } else if ((r === 4 && c === 4) || (r === 2 && c === 7)) {
          push(r, c, 'tnt');
        } else if (r === 3 && (c === 3 || c === 6)) {
          push(r, c, 'mystery');
        } else if (r === 0 || r === 5) {
          push(r, c, 'titanium', r === 0 ? 4 : 3);
        } else if (r === 6 && (c === 3 || c === 4 || c === 5 || c === 6)) {
          push(r, c, 'titanium', 3);
        } else if (r === 7 && (c === 0 || c === cols - 1)) {
          continue; // Keep bottom outer corners open for clean entry shots
        } else {
          push(r, c, 'glass');
        }
      }
    }
    return bricks;
  }

  // Dense 9..11 row formations for Stages 2..150 with armored 3-5 HP rows & steel corridors
  const armorChance = hardcore
    ? Math.min(0.68, 0.34 + safeLevel / 150)
    : Math.min(0.56, 0.26 + safeLevel / 200);
  const maxArmorHp = 5;
  const minArmorHp = safeLevel >= 4 || hardcore ? 3 : 2;
  const pattern = ((safeLevel - 1) % 12) + 1;

  const pickArmorOrGlass = (r: number): {kind: BrickKind; hp: number} => {
    const roll = rng();
    if (roll < 0.045) return {kind: 'tnt', hp: 1};
    if (roll < 0.095) return {kind: 'mystery', hp: 1};
    if (r === 0 || r === 1 || r === rows - 2 || roll < 0.095 + armorChance) {
      const span = maxArmorHp - minArmorHp + 1;
      const hpRoll = minArmorHp + Math.floor(rng() * span);
      return {kind: 'titanium', hp: Math.max(3, Math.min(5, hpRoll))};
    }
    return {kind: 'glass', hp: 1};
  };

  const halfC = Math.floor(cols / 2);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < halfC; c++) {
      let place = true;
      if (pattern % 4 === 0) {
        place = !(r >= rows - 2 && (c === 0 || c === 1)) && rng() > 0.06;
      } else if (pattern % 4 === 1) {
        place = (r + c) % 7 !== 0 && rng() > 0.05;
      } else if (pattern % 4 === 2) {
        place = !(r === Math.floor(rows / 2) && c === 2) && rng() > 0.07;
      } else {
        place = rng() > (hardcore ? 0.05 : 0.1);
      }

      if (place) {
        const picked = pickArmorOrGlass(r);
        push(r, c, picked.kind, picked.hp);
        push(r, cols - 1 - c, picked.kind, picked.hp);
      }
    }
  }

  // Ensure every non-boss stage has tactical unbreakable steel deflectors (always leaving solvable corridors)
  const setBrickAt = (targetR: number, targetC: number, kind: BrickKind, hp = 9999) => {
    const sample = makeGridBrick(targetR, targetC, rows, cols, kind, hp);
    const idx = bricks.findIndex(
      (b) => Math.abs(b.nx - sample.nx) < sample.nw * 0.45 && Math.abs(b.ny - sample.ny) < sample.nh * 0.45
    );
    if (idx >= 0) bricks.splice(idx, 1);
    bricks.push(sample);
  };

  const steelRow = Math.min(rows - 1, Math.max(4, rows - 2));
  const steelVariant = safeLevel % 4;
  if (steelVariant === 0) {
    // Narrow center gate framed by steel blocks
    setBrickAt(steelRow, 2, 'obsidian');
    setBrickAt(steelRow, cols - 3, 'obsidian');
    setBrickAt(Math.max(2, steelRow - 3), 0, 'obsidian');
    setBrickAt(Math.max(2, steelRow - 3), cols - 1, 'obsidian');
  } else if (steelVariant === 1) {
    // Twin mid-column pillars forcing bank shots
    setBrickAt(steelRow - 1, 1, 'obsidian');
    setBrickAt(steelRow - 1, cols - 2, 'obsidian');
    setBrickAt(Math.max(2, steelRow - 4), 4, 'obsidian');
    setBrickAt(Math.max(2, steelRow - 4), 5, 'obsidian');
  } else if (steelVariant === 2) {
    // Steel center bunker protecting high-HP core
    setBrickAt(steelRow, 3, 'obsidian');
    setBrickAt(steelRow, cols - 4, 'obsidian');
    setBrickAt(steelRow, 0, 'obsidian');
    setBrickAt(steelRow, cols - 1, 'obsidian');
  } else {
    // Staggered fortress deflectors
    setBrickAt(steelRow - 1, 2, 'obsidian');
    setBrickAt(steelRow - 1, cols - 3, 'obsidian');
    setBrickAt(Math.max(2, steelRow - 3), 1, 'obsidian');
    setBrickAt(Math.max(2, steelRow - 3), cols - 2, 'obsidian');
  }

  // Keep a guaranteed armored 3-5 HP row across the middle or top
  const armorRow = Math.min(rows - 1, Math.max(1, Math.floor(rows / 3)));
  for (let c = 0; c < cols; c++) {
    const sample = makeGridBrick(armorRow, c, rows, cols, 'titanium', 4);
    const hasSteel = bricks.some(
      (b) =>
        b.kind === 'obsidian' &&
        Math.abs(b.nx - sample.nx) < sample.nw * 0.45 &&
        Math.abs(b.ny - sample.ny) < sample.nh * 0.45
    );
    if (!hasSteel && c % 2 === 0) {
      setBrickAt(armorRow, c, 'titanium', Math.min(5, 3 + ((safeLevel + c) % 3)));
    }
  }

  if (!bricks.some((b) => b.kind === 'tnt')) {
    setBrickAt(Math.floor(rows / 2), 4, 'tnt', 1);
    setBrickAt(Math.floor(rows / 2), 5, 'tnt', 1);
  }
  if (!bricks.some((b) => b.kind === 'mystery')) {
    setBrickAt(2, 4, 'mystery', 1);
  }
  if (safeLevel >= 6 || hardcore) {
    setBrickAt(rows - 1, 0, 'portal', 9999);
    bricks[bricks.length - 1].portalPairId = 1;
    bricks[bricks.length - 1].color = '#06B6D4';
    bricks[bricks.length - 1].glowColor = 'rgba(6, 182, 212, 0.85)';
    setBrickAt(0, cols - 1, 'portal', 9999);
    bricks[bricks.length - 1].portalPairId = 1;
    bricks[bricks.length - 1].color = '#06B6D4';
    bricks[bricks.length - 1].glowColor = 'rgba(6, 182, 212, 0.85)';
  }

  return bricks;
}

function buildSurvivalInitialRows(): Brick[] {
  const bricks: Brick[] = [];
  const rows = 9;
  const cols = 10;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 5 !== 0 || r < 3) {
        const kind: BrickKind =
          r === 3 && (c === 2 || c === 7)
            ? 'tnt'
            : r === 2 && c === 5
            ? 'mystery'
            : r === 0 || (r === 4 && c % 2 === 0)
            ? 'titanium'
            : 'glass';
        bricks.push(makeGridBrick(r, c, rows, cols, kind, r === 0 ? 4 : 3));
      }
    }
  }
  return bricks;
}

export function BrickBreakerCanvas({
  lang,
  mode = 'campaign',
  campaignLevel = 1,
  bestScore,
  muted: parentMuted,
  onGameOver,
  onCampaignWin,
}: BrickBreakerCanvasProps) {
  const isAr = lang === 'ar';
  const exitToGames = useGameExit();
  const [isHardcore, setIsHardcore] = useState(false);
  const initialStage = Math.max(1, Math.min(150, mode === 'campaign' ? campaignLevel : 1));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({w: 720, h: 460, dpr: 1});

  const [phase, setPhase] = useState<ArcadePhase>('IDLE');
  const [playMode, setPlayMode] = useState<BreakerPlayMode>(
    mode === 'endless' ? 'survival' : 'stages'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fs = useUnifiedFullscreen({
    targetRef: containerRef,
    isFullscreen,
    exitOnEscape: false,
    onChange: setIsFullscreen,
  });
  const [localMuted, setLocalMuted] = useState(parentMuted);
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState(initialStage);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [feverLeft, setFeverLeft] = useState(0);
  const [starsWallet, setStarsWallet] = useState<number>(() => loadStarWallet());
  const [unlockedSkins, setUnlockedSkins] = useState<SkinId[]>(() => loadUnlockedSkins());
  const [activeSkinId, setActiveSkinId] = useState<SkinId>(() => loadActiveSkinId());
  const [bricksLeft, setBricksLeft] = useState(
    () =>
      buildProgressiveStage(initialStage, false).filter(
        (b) => b.kind !== 'obsidian' && b.kind !== 'portal'
      ).length
  );
  const [totalBricks, setTotalBricks] = useState(
    () =>
      buildProgressiveStage(initialStage, false).filter(
        (b) => b.kind !== 'obsidian' && b.kind !== 'portal'
      ).length
  );
  const [isNewBest, setIsNewBest] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [stageBanner, setStageBanner] = useState<{title: string; sub: string} | null>(null);
  const [hasStuckBall, setHasStuckBall] = useState(true);
  const [activeEffects, setActiveEffects] = useState<{
    fireball: number;
    laser: number;
    magnet: number;
    expand: number;
  }>({fireball: 0, laser: 0, magnet: 0, expand: 0});
  const [tauntTicker, setTauntTicker] = useState<{
    id: number;
    text: string;
    tone: 'hype' | 'warn' | 'combo' | 'win';
  }>({
    id: 1,
    text: isAr
      ? '🔥 95% يفشلون في هذه المرحلة! أرِنا مهارتك'
      : '🔥 95% fail this stage! Show us your skill!',
    tone: 'hype',
  });
  const tauntLockUntilRef = useRef(0);

  useEffect(() => {
    setLocalMuted(parentMuted);
  }, [parentMuted]);

  const mutedRef = useRef(localMuted);
  mutedRef.current = localMuted;
  const playModeRef = useRef(playMode);
  playModeRef.current = playMode;
  const isHardcoreRef = useRef(isHardcore);
  isHardcoreRef.current = isHardcore;
  const activeSkinRef = useRef<BreakerSkin>(
    BREAKER_SKINS.find((s) => s.id === activeSkinId) || BREAKER_SKINS[0]
  );
  activeSkinRef.current =
    BREAKER_SKINS.find((s) => s.id === activeSkinId) || BREAKER_SKINS[0];

  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;

  const inputRef = useRef({
    left: false,
    right: false,
    pointerActive: false,
  });

  const layoutBricksToArena = useCallback((bricks: Brick[], w: number, h: number) => {
    const topBand = Math.max(88, h * 0.17);
    const bandH = Math.max(175, h * 0.48);
    for (const b of bricks) {
      b.x = b.nx * w;
      b.y = topBand + b.ny * bandH;
      b.w = b.nw * w;
      b.h = b.nh * bandH;
    }
  }, []);

  const getPaddleDims = (w: number, h: number, expandTimer: number, shrinkDanger = false) => {
    const baseW = Math.max(82, Math.min(138, w * 0.21));
    const pw = shrinkDanger ? baseW * 0.72 : expandTimer > 0 ? baseW * 1.44 : baseW;
    const ph = Math.max(13, Math.min(18, h * 0.028));
    const py = h - Math.max(30, h * 0.075);
    return {pw, ph, py};
  };

  const stageBannerTimerRef = useRef<number | null>(null);
  const touchDragRef = useRef<{
    pointerId: number | null;
    startClientX: number;
    startPaddleX: number;
    moved: boolean;
  }>({pointerId: null, startClientX: 0, startPaddleX: 0, moved: false});

  const makeInitialState = useCallback(
    (startStage: number, keepScore = 0, keepLives = 3, selectedPlayMode: BreakerPlayMode = 'stages', hardcore = false) => {
      const {w, h} = sizeRef.current;
      const bricks =
        selectedPlayMode === 'survival'
          ? buildSurvivalInitialRows()
          : buildProgressiveStage(startStage, hardcore);
      layoutBricksToArena(bricks, w, h);
      const {pw, py} = getPaddleDims(w, h, 0);
      const ballR = Math.max(7, Math.min(10, Math.min(w, h) * 0.017));
      return {
        paddleX: w / 2 - pw / 2,
        targetPaddleX: w / 2 - pw / 2,
        paddleW: pw,
        paddleH: 15,
        paddleY: py,
        paddleRecoil: 0,
        balls: [
          {
            x: w / 2,
            y: py - ballR - 2,
            vx: 250,
            vy: -410, // +15% snappier initial ball speed for Stage 1!
            r: ballR,
            trail: [],
            stuckOffset: 0,
            aimAngle: 0.26,
            portalCooldown: 0,
            topWallStreak: 0,
            lastTopHitTime: 0,
          },
        ] as Ball[],
        bricks,
        capsules: [] as PowerUpCapsule[],
        starPickups: [] as StarPickup[],
        lasers: [] as LaserBolt[],
        shards: [] as DebrisShard[],
        shockwaves: [] as ShockwaveRing[],
        popups: [] as FloatingPopup[],
        comboPopup: null as {
          combo: number;
          pts: number;
          x: number;
          y: number;
          alpha: number;
          scale: number;
          color: string;
        } | null,
        starsBg: createStars(),
        score: keepScore,
        stage: startStage,
        survivalWave: 1,
        survivalDropTimer: 5.5,
        lives: keepLives,
        combo: 0,
        feverTimer: 0,
        maxCombo: 0,
        elapsed: 0,
        hudTick: 0,
        shakePower: 0,
        gridFlash: 0,
        fireballTimer: 0,
        laserTimer: 0,
        laserCooldown: 0,
        magnetTimer: 0,
        expandTimer: 0,
        shrinkTimer: 0,
        multiballCooldown: 0,
      };
    },
    [layoutBricksToArena]
  );

  const stateRef = useRef(makeInitialState(initialStage, 0, 3, playMode, isHardcore));

  // Keep canvas high-DPI & zero black bars across mobile portrait (9:16) and desktop
  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const prevW = sizeRef.current.w;
      const prevH = sizeRef.current.h;
      const newW = rect.width;
      const newH = rect.height;

      canvas.width = Math.round(newW * dpr);
      canvas.height = Math.round(newH * dpr);
      sizeRef.current = {w: newW, h: newH, dpr};

      const s = stateRef.current;
      layoutBricksToArena(s.bricks, newW, newH);
      const {pw, ph, py} = getPaddleDims(newW, newH, s.expandTimer);
      const scaleX = newW / Math.max(1, prevW);
      const scaleY = newH / Math.max(1, prevH);
      s.paddleX = Math.max(6, Math.min(newW - pw - 6, s.paddleX * scaleX));
      s.targetPaddleX = Math.max(6, Math.min(newW - pw - 6, s.targetPaddleX * scaleX));
      s.paddleW = pw;
      s.paddleH = ph;
      s.paddleY = py;
      const ballR = Math.max(7, Math.min(10, Math.min(newW, newH) * 0.017));
      for (const b of s.balls) {
        b.r = ballR;
        if (b.stuckOffset !== null) {
          b.x = s.paddleX + pw / 2 + b.stuckOffset;
          b.y = py - ballR - 2;
        } else {
          b.x = Math.max(ballR, Math.min(newW - ballR, b.x * scaleX));
          b.y = Math.max(ballR, Math.min(py - ballR - 4, b.y * scaleY));
        }
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    window.addEventListener('resize', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, [isFullscreen, layoutBricksToArena]);

  const showStageAnnouncement = useCallback(
    (lvl: number, selectedMode: BreakerPlayMode) => {
      if (stageBannerTimerRef.current !== null) {
        window.clearTimeout(stageBannerTimerRef.current);
      }
      if (selectedMode === 'survival') {
        setStageBanner({
          title: isAr ? 'وضع البقاء اللانهائي' : 'Endless Survival',
          sub: isAr ? 'حطّم الصفوف قبل هبوطها!' : 'Smash rows before they drop!',
        });
      } else {
        const isBoss = lvl % 5 === 0;
        const idx = (lvl - 1) % 15;
        setStageBanner({
          title: isAr ? `المرحلة ${lvl}` : `Stage ${lvl}`,
          sub: isBoss
            ? isAr
              ? `معركة الزعيم #${Math.floor(lvl / 5)} — دمّر النواة`
              : `Boss #${Math.floor(lvl / 5)} — Destroy the Core`
            : isAr
            ? ICONIC_PATTERNS_AR[idx]
            : `Sector ${lvl}`,
        });
      }
      stageBannerTimerRef.current = window.setTimeout(() => {
        setStageBanner(null);
        stageBannerTimerRef.current = null;
      }, 1500);
    },
    [isAr]
  );

  useEffect(() => {
    return () => {
      if (stageBannerTimerRef.current !== null) {
        window.clearTimeout(stageBannerTimerRef.current);
      }
    };
  }, []);

  const releaseStuckBalls = useCallback(() => {
    const s = stateRef.current;
    const {w, h} = sizeRef.current;
    const baseSpeed = Math.max(365, Math.min(590, Math.hypot(w, h) * 0.56 + (s.stage - 1) * 4));
    let launched = false;
    for (const b of s.balls) {
      if (b.stuckOffset !== null) {
        const ang = b.aimAngle;
        b.vx = Math.sin(ang) * baseSpeed;
        b.vy = -Math.cos(ang) * baseSpeed;
        b.stuckOffset = null;
        launched = true;
      }
    }
    if (launched) {
      setHasStuckBall(false);
      sfxPaddle(mutedRef.current);
    }
  }, []);

  const loadStage = useCallback(
    (
      nextStage: number,
      keepScore: number,
      keepLives: number,
      selectedMode: BreakerPlayMode
    ) => {
      const fresh = makeInitialState(nextStage, keepScore, keepLives, selectedMode);
      stateRef.current = fresh;
      const destructible = fresh.bricks.filter(
        (b) => b.kind !== 'obsidian' && b.kind !== 'portal'
      ).length;
      setStage(nextStage);
      setScore(keepScore);
      setLives(keepLives);
      setCombo(0);
      setFeverLeft(0);
      setHasStuckBall(true);
      setTotalBricks(destructible);
      setBricksLeft(destructible);
      setActiveEffects({fireball: 0, laser: 0, magnet: 0, expand: 0});
      tauntLockUntilRef.current = performance.now() + 2500;
      setTauntTicker({
        id: Date.now(),
        text:
          selectedMode === 'survival'
            ? isAr
              ? '🔥 وضع البقاء: هل تصمد أمام الهبوط المستمر؟'
              : '🔥 Survival Mode: Can you hold the line?'
            : nextStage % 5 === 0
              ? isAr
                ? `👑 تحدي الزعيم #${Math.floor(nextStage / 5)}! أثبت جدارتك!`
                : `👑 Boss #${Math.floor(nextStage / 5)}! Prove your skill!`
              : isAr
                ? '🔥 95% يفشلون في هذه المرحلة! أرِنا مهارتك'
                : '🔥 95% fail this stage! Show us your skill!',
        tone: 'hype',
      });
      showStageAnnouncement(nextStage, selectedMode);
    },
    [isAr, makeInitialState, showStageAnnouncement]
  );

  const startGame = useCallback(
    (overrideMode?: BreakerPlayMode) => {
      const chosenMode = overrideMode ?? playModeRef.current;
      getAudio();
      incrementGameAttempt('brick_breaker');
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.pointerActive = false;
      setIsNewBest(false);
      setCopiedChallenge(false);
      loadStage(chosenMode === 'stages' ? initialStage : 1, 0, 3, chosenMode);
      setPhase('PLAYING');
      setIsFullscreen(true);
    },
    [initialStage, loadStage]
  );

  const movePaddleToClientX = useCallback((clientX: number, instant = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const s = stateRef.current;
    const {w} = sizeRef.current;
    const lx = ((clientX - rect.left) * w) / rect.width;
    const nextX = Math.max(6, Math.min(w - s.paddleW - 6, lx - s.paddleW / 2));
    s.targetPaddleX = nextX;
    if (instant) s.paddleX = nextX;
    for (const b of s.balls) {
      if (b.stuckOffset !== null) {
        b.x = s.paddleX + s.paddleW / 2 + b.stuckOffset;
        b.y = s.paddleY - b.r - 2;
      }
    }
  }, []);

  const handleSelectOrUnlockSkin = (skin: BreakerSkin) => {
    if (unlockedSkins.includes(skin.id)) {
      setActiveSkinId(skin.id);
      saveActiveSkinId(skin.id);
      sfxPowerUp(localMuted);
      return;
    }
    if (starsWallet >= skin.cost) {
      const nextStars = starsWallet - skin.cost;
      const nextSkins = [...unlockedSkins, skin.id];
      setStarsWallet(nextStars);
      saveStarWallet(nextStars);
      setUnlockedSkins(nextSkins);
      saveUnlockedSkins(nextSkins);
      setActiveSkinId(skin.id);
      saveActiveSkinId(skin.id);
      sfxVictory(localMuted);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'ArrowUp') {
        if (phase === 'PLAYING') {
          e.preventDefault();
          releaseStuckBalls();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phase === 'PLAYING') setPhase('PAUSED');
        else if (phase === 'PAUSED') setPhase('PLAYING');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
    };
    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.pointerActive = false;
    };
    const onVis = () => {
      if (document.hidden && phase === 'PLAYING') setPhase('PAUSED');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [phase, releaseStuckBalls]);

  // --- Draw Loop ---
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {w, h, dpr} = sizeRef.current;
    const s = stateRef.current;
    const skin = activeSkinRef.current;
    const isFever = s.feverTimer > 0;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Micro screen shake
    if (s.shakePower > 0.2) {
      const ox = (Math.random() - 0.5) * s.shakePower * 2;
      const oy = (Math.random() - 0.5) * s.shakePower * 2;
      ctx.translate(ox, oy);
    }

    // 1. Deep Cosmic Skin Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, skin.bgTop);
    bg.addColorStop(0.55, skin.bgMid);
    bg.addColorStop(1, skin.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // Ambient nebula / Fever overdrive bloom
    const neb = ctx.createRadialGradient(
      w * 0.5,
      h * 0.3,
      20,
      w * 0.5,
      h * 0.32,
      Math.max(w, h) * 0.68
    );
    neb.addColorStop(0, isFever ? 'rgba(250, 204, 21, 0.18)' : skin.paddleGlow);
    neb.addColorStop(0.55, 'rgba(139, 92, 246, 0.08)');
    neb.addColorStop(1, 'rgba(4, 6, 21, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, w, h);

    // Parallax starfield
    for (const st of s.starsBg) {
      const sx = st.nx * w;
      const sy = ((st.ny + s.elapsed * st.speed) % 1) * h;
      const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(s.elapsed * 2.4 + st.twinkle));
      ctx.fillStyle = isFever
        ? `rgba(254, 240, 138, ${alpha})`
        : st.layer === 3
        ? `rgba(125, 211, 252, ${alpha})`
        : `rgba(226, 232, 240, ${alpha * 0.78})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reactive Neon Cyber Grid
    const gridRgb = isFever ? '250, 204, 21' : skin.gridColor;
    const gridAlpha = (isFever ? 0.14 : 0.07) + s.gridFlash * 0.18;
    ctx.strokeStyle = `rgba(${gridRgb}, ${gridAlpha})`;
    ctx.lineWidth = 1;
    const step = Math.max(36, Math.round(Math.min(w, h) * 0.085));
    const offset = (s.elapsed * 18) % step;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = offset; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Pulsing Golden Fever Arena Border!
    if (isFever) {
      const pulse = 0.55 + 0.45 * Math.sin(s.elapsed * 12);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.restore();
    }

    // Danger zone indicator in Survival Mode
    if (playModeRef.current === 'survival') {
      const dangerY = s.paddleY - 14;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, dangerY);
      ctx.lineTo(w, dangerY);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Shockwaves
    for (const sw of s.shockwaves) {
      ctx.save();
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. 3D-Styled Bricks
    for (const b of s.bricks) {
      if (b.hp <= 0) continue;
      ctx.save();
      ctx.fillStyle = b.glowColor;
      ctx.globalAlpha = b.hitFlash > 0 ? 0.65 : 0.22;
      drawRoundedRect(ctx, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 7);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (b.kind === 'portal') {
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const r = Math.min(b.w, b.h) * 0.55;
        ctx.fillStyle = '#090D1F';
        drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 8);
        ctx.fill();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        const pGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 1.15);
        pGrad.addColorStop(0, '#FFFFFF');
        pGrad.addColorStop(0.45, b.color);
        pGrad.addColorStop(1, 'rgba(9, 13, 31, 0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r * (0.95 + Math.sin(s.elapsed * 8) * 0.15), 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.72, s.elapsed * 5, s.elapsed * 5 + Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (b.kind === 'obsidian') {
        // Unbreakable brushed steel block with bevel, rivets & metallic sheen
        const oGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        oGrad.addColorStop(0, b.hitFlash > 0 ? '#F1F5F9' : '#94A3B8');
        oGrad.addColorStop(0.28, '#475569');
        oGrad.addColorStop(0.75, '#1E293B');
        oGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = oGrad;
        drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 4);
        ctx.fill();

        // Diagonal brushed-steel sheen
        ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.beginPath();
        ctx.moveTo(b.x + 4, b.y + b.h - 2);
        ctx.lineTo(b.x + b.w * 0.36, b.y + 2);
        ctx.lineTo(b.x + b.w * 0.54, b.y + 2);
        ctx.lineTo(b.x + b.w * 0.22, b.y + b.h - 2);
        ctx.closePath();
        ctx.fill();

        // Steel border rim
        ctx.strokeStyle = b.hitFlash > 0 ? '#FFFFFF' : '#CBD5E1';
        ctx.lineWidth = 1.6;
        drawRoundedRect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4);
        ctx.stroke();

        // Corner rivets
        const rv = Math.min(2, Math.max(1.2, b.h * 0.1));
        ctx.fillStyle = '#E2E8F0';
        for (const [rx, ry] of [
          [b.x + 4, b.y + 4],
          [b.x + b.w - 4, b.y + 4],
          [b.x + 4, b.y + b.h - 4],
          [b.x + b.w - 4, b.y + b.h - 4],
        ]) {
          ctx.beginPath();
          ctx.arc(rx, ry, rv, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      if (b.hitFlash > 0) {
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(1, b.color);
      } else {
        g.addColorStop(0, b.color);
        g.addColorStop(
          1,
          b.kind === 'titanium' ? '#334155' : b.kind === 'boss' ? '#881337' : '#0F172A'
        );
      }
      ctx.fillStyle = g;
      drawRoundedRect(ctx, b.x, b.y, b.w, b.h, b.isBoss ? 10 : 5);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      drawRoundedRect(ctx, b.x + 4, b.y + 2.5, Math.max(8, b.w - 8), Math.max(2.5, b.h * 0.2), 2);
      ctx.fill();

      ctx.strokeStyle = b.kind === 'tnt' ? '#FED7AA' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = b.isBoss ? 2.4 : 1.2;
      drawRoundedRect(ctx, b.x, b.y, b.w, b.h, b.isBoss ? 10 : 5);
      ctx.stroke();

      if (b.kind === 'titanium') {
        if (b.hp < b.maxHp) {
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(b.x + b.w * 0.25, b.y);
          ctx.lineTo(b.x + b.w * 0.4, b.y + b.h * 0.55);
          ctx.lineTo(b.x + b.w * 0.32, b.y + b.h);
          if (b.maxHp - b.hp >= 2) {
            ctx.moveTo(b.x + b.w * 0.75, b.y);
            ctx.lineTo(b.x + b.w * 0.62, b.y + b.h * 0.48);
            ctx.lineTo(b.x + b.w * 0.76, b.y + b.h);
          }
          if (b.maxHp - b.hp >= 3) {
            ctx.moveTo(b.x + b.w * 0.4, b.y + b.h * 0.55);
            ctx.lineTo(b.x + b.w * 0.62, b.y + b.h * 0.48);
          }
          ctx.stroke();
        }
        // Remaining Armor HP Badge Number (2..5)
        ctx.font = `900 ${Math.max(10, Math.round(b.h * 0.62))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
        ctx.fillText(String(b.hp), b.x + b.w / 2 + 1, b.y + b.h / 2 + 1.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(b.hp), b.x + b.w / 2, b.y + b.h / 2 + 0.5);
      }

      if (b.kind === 'tnt') {
        const pulse = 0.8 + 0.2 * Math.sin(s.elapsed * 9);
        ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
        ctx.font = `900 ${Math.max(11, Math.round(b.h * 0.62))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💣', b.x + b.w / 2, b.y + b.h / 2 + 0.5);
      } else if (b.kind === 'mystery') {
        ctx.fillStyle = '#FFFBEB';
        ctx.font = `900 ${Math.max(11, Math.round(b.h * 0.62))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', b.x + b.w / 2, b.y + b.h / 2 + 1);
      } else if (b.isBoss) {
        ctx.fillStyle = '#FFF1F2';
        ctx.font = '900 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`BOSS ${b.hp}`, b.x + b.w / 2, b.y + b.h / 2 - 2);
        const barW = b.w - 14;
        const pct = Math.max(0, Math.min(1, b.hp / b.maxHp));
        ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
        drawRoundedRect(ctx, b.x + 7, b.y + b.h - 8, barW, 4.5, 2);
        ctx.fill();
        ctx.fillStyle = pct > 0.4 ? '#FDE047' : '#FB7185';
        drawRoundedRect(ctx, b.x + 7, b.y + b.h - 8, Math.max(4, barW * pct), 4.5, 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Collectible Golden Stars
    for (const sp of s.starPickups) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      // Halo
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, sp.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      // 5-pointed Golden Star
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? sp.r : sp.r * 0.46;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Widened Falling Power-Up Capsules (Zero Text Clipping)
    for (const cap of s.capsules) {
      const meta = POWERUP_META[cap.kind];
      const label = isAr ? `${meta.icon} ${meta.shortAr}` : `${meta.icon} ${meta.labelEn}`;
      ctx.save();
      ctx.translate(cap.x, cap.y);
      ctx.font = '800 11px sans-serif';
      const pillW = Math.max(cap.w, Math.ceil(ctx.measureText(label).width) + 24);
      const pillH = Math.max(cap.h, 26);

      ctx.fillStyle = meta.color;
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(cap.phase * 3);
      drawRoundedRect(ctx, -pillW / 2 - 4, -pillH / 2 - 4, pillW + 8, pillH + 8, 14);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = meta.bg;
      drawRoundedRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 13);
      ctx.fill();
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    }

    // 6. Twin Plasma Laser Bolts
    for (const l of s.lasers) {
      ctx.save();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
      drawRoundedRect(ctx, l.x - 4, l.y - 2, 8, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#FECDD3';
      drawRoundedRect(ctx, l.x - 1.8, l.y, 3.6, 14, 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Morphing Cyber Paddle (Flames on Fireball, Turrets on Laser, Energy Arcs on Wide)
    const py = s.paddleY + s.paddleRecoil;
    ctx.save();

    // Fireball Mode blue/gold flames erupting along paddle edge
    if (s.fireballTimer > 0) {
      for (let fx = s.paddleX + 10; fx < s.paddleX + s.paddleW - 6; fx += 14) {
        const fh = 9 + Math.sin(s.elapsed * 32 + fx) * 4;
        const fGrad = ctx.createLinearGradient(fx, py + 2, fx, py - fh);
        fGrad.addColorStop(0, '#38BDF8');
        fGrad.addColorStop(0.55, '#FACC15');
        fGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(fx - 5, py + 2);
        ctx.lineTo(fx + 5, py + 2);
        ctx.lineTo(fx, py - fh - 4);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Wide Paddle glowing energy arcs expanding around both ends
    if (s.expandTimer > 0) {
      const arcPulse = 0.65 + 0.35 * Math.sin(s.elapsed * 14);
      ctx.strokeStyle = `rgba(52, 211, 153, ${arcPulse})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(s.paddleX, py + s.paddleH / 2, 13, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s.paddleX + s.paddleW, py + s.paddleH / 2, 13, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    // Paddle outer aura
    ctx.fillStyle =
      s.fireballTimer > 0
        ? 'rgba(251, 146, 60, 0.5)'
        : isFever
        ? 'rgba(250, 204, 21, 0.55)'
        : skin.paddleGlow;
    drawRoundedRect(ctx, s.paddleX - 5, py - 4, s.paddleW + 10, s.paddleH + 8, 10);
    ctx.fill();

    // Paddle body gradient
    const pGrad = ctx.createLinearGradient(s.paddleX, py, s.paddleX, py + s.paddleH);
    pGrad.addColorStop(0, isFever ? '#FEF9C3' : skin.paddleTop);
    pGrad.addColorStop(
      0.38,
      isFever ? '#F59E0B' : s.magnetTimer > 0 ? '#A855F7' : skin.paddleMid
    );
    pGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = pGrad;
    drawRoundedRect(ctx, s.paddleX, py, s.paddleW, s.paddleH, 8);
    ctx.fill();

    // Metallic wing tips
    ctx.fillStyle = isFever ? '#FEF08A' : '#F59E0B';
    drawRoundedRect(ctx, s.paddleX + 2, py + 2, 10, s.paddleH - 4, 4);
    ctx.fill();
    drawRoundedRect(ctx, s.paddleX + s.paddleW - 12, py + 2, 10, s.paddleH - 4, 4);
    ctx.fill();

    // Twin Glowing Laser Turrets when Laser Paddle is active
    if (s.laserTimer > 0) {
      for (const tx of [s.paddleX + 7, s.paddleX + s.paddleW - 15]) {
        ctx.fillStyle = '#F43F5E';
        drawRoundedRect(ctx, tx, py - 10, 8, 11, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#FECDD3';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(tx + 4, py - 11, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Magnet coil arc
    if (s.magnetTimer > 0) {
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.paddleX + s.paddleW / 2, py, s.paddleW * 0.36, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();

    // 8. Plasma Balls + Dotted Neon Aiming Trajectory Line + Golden Fever Comet Trails
    const isFireball = s.fireballTimer > 0;
    for (const ball of s.balls) {
      // Dotted Neon Aiming Sight before launch!
      if (ball.stuckOffset !== null) {
        ctx.save();
        const aimLen = Math.min(w, h) * 0.28;
        const endX = ball.x + Math.sin(ball.aimAngle) * aimLen;
        const endY = ball.y - Math.cos(ball.aimAngle) * aimLen;
        ctx.strokeStyle = isFever ? '#FACC15' : '#38BDF8';
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -s.elapsed * 32;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.setLineDash([]);
        // Aim reticle ring at tip
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(endX, endY, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Multi-node comet plasma trail
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        const ratio = (i + 1) / ball.trail.length;
        ctx.save();
        ctx.globalAlpha = ratio * (isFever ? 0.72 : 0.56);
        ctx.fillStyle = isFever ? '#FACC15' : isFireball ? '#F97316' : skin.paddleMid;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ball.r * ratio * 0.96, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Outer plasma halo
      const bHalo = ctx.createRadialGradient(ball.x, ball.y, 1, ball.x, ball.y, ball.r * 2.5);
      bHalo.addColorStop(0, '#FFFFFF');
      bHalo.addColorStop(
        0.4,
        isFever ? 'rgba(250, 204, 21, 0.92)' : isFireball ? 'rgba(251, 146, 60, 0.88)' : skin.ballGlow
      );
      bHalo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = bHalo;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Core ball
      ctx.fillStyle = isFever || isFireball ? '#FEF08A' : skin.ballCore;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9. Crystalline Shatter Debris Shards
    for (const sh of s.shards) {
      ctx.save();
      ctx.globalAlpha = sh.alpha;
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.fillStyle = sh.color;
      ctx.beginPath();
      ctx.moveTo(0, -sh.size * 0.65);
      ctx.lineTo(sh.size * 0.55, sh.size * 0.4);
      ctx.lineTo(-sh.size * 0.5, sh.size * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 10. Floating Popups & Single Smooth Updating Combo Popup (No Overlapping!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of s.popups) {
      ctx.globalAlpha = pop.alpha;
      ctx.font = `900 ${Math.round(13 * pop.scale)}px sans-serif`;
      ctx.fillStyle = '#020617';
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    if (s.comboPopup && s.comboPopup.alpha > 0.02) {
      const cp = s.comboPopup;
      ctx.globalAlpha = cp.alpha;
      ctx.font = `900 ${Math.round(15 * cp.scale)}px sans-serif`;
      const comboText = `COMBO x${cp.combo}! +${cp.pts}`;
      ctx.fillStyle = '#020617';
      ctx.fillText(comboText, cp.x + 1.5, cp.y + 1.5);
      ctx.fillStyle = cp.color;
      ctx.fillText(comboText, cp.x, cp.y);
    }
    ctx.restore();

    ctx.restore();
  }, []);

  useEffect(() => {
    drawFrame();
  }, [drawFrame, activeSkinId]);

  // --- Physics Loop ---
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const spawnShards = (x: number, y: number, color: string, count: number, power = 200) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * power;
        s.shards.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 5 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 14,
          color,
          alpha: 1,
          life: 0.55 + Math.random() * 0.35,
        });
      }
    };

    const pushTaunt = (
      text: string,
      tone: 'hype' | 'warn' | 'combo' | 'win',
      force = false
    ) => {
      const now = performance.now();
      if (!force && now < tauntLockUntilRef.current) return;
      tauntLockUntilRef.current = now + 2800;
      setTauntTicker({id: now, text, tone});
    };

    const maybeDropPowerUp = (brick: Brick, forceDrop = false) => {
      const s = stateRef.current;
      const chance = forceDrop ? 0.92 : brick.kind === 'mystery' ? 1 : 0.13;
      if (Math.random() <= chance) {
        const allowMulti = s.multiballCooldown <= 0 && s.balls.length < 4;
        const pool: PowerUpKind[] = allowMulti
          ? ['multiball', 'fireball', 'laser', 'magnet', 'expand', 'life']
          : ['fireball', 'laser', 'magnet', 'expand', 'life'];
        const weights = allowMulti
          ? [0.1, 0.22, 0.24, 0.17, 0.19, 0.08]
          : [0.24, 0.26, 0.19, 0.22, 0.09];
        let r = Math.random();
        let kind: PowerUpKind = pool[pool.length - 1];
        for (let i = 0; i < pool.length; i++) {
          r -= weights[i];
          if (r <= 0) {
            kind = pool[i];
            break;
          }
        }
        if (kind === 'multiball') {
          s.multiballCooldown = 11;
        }
        s.capsules.push({
          x: Math.max(58, Math.min(sizeRef.current.w - 58, brick.x + brick.w / 2)),
          y: brick.y + brick.h / 2,
          vy: 155,
          w: 98,
          h: 26,
          kind,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Drop collectible Golden Stars!
      const starChance = brick.isBoss ? 1 : brick.kind === 'mystery' || brick.kind === 'tnt' ? 0.65 : 0.2;
      if (Math.random() <= starChance) {
        const count = brick.isBoss ? 3 : 1;
        for (let i = 0; i < count; i++) {
          s.starPickups.push({
            x: brick.x + brick.w / 2 + (i - (count - 1) / 2) * 18,
            y: brick.y + brick.h / 2,
            vy: 120 + Math.random() * 35,
            rot: Math.random() * Math.PI,
            r: 10,
          });
        }
      }
    };

    const damageBrick = (brick: Brick, hitX: number, hitY: number, fromTnt = false) => {
      const s = stateRef.current;
      if (brick.hp <= 0) return;
      if (brick.kind === 'portal') {
        brick.portalFlash = 0.4;
        return;
      }
      if (brick.kind === 'obsidian') {
        brick.hitFlash = 0.16;
        sfxObsidianClink(mutedRef.current);
        spawnShards(hitX, hitY, '#E2E8F0', 5, 130);
        return;
      }

      brick.hp -= 1;
      brick.hitFlash = 0.16;
      const prevCombo = s.combo;
      s.combo += 1;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      s.gridFlash = Math.min(1, s.gridFlash + 0.35);

      // Trigger 6-second Golden Fever Overdrive Mode at COMBO x10!
      if (prevCombo < 10 && s.combo >= 10) {
        s.feverTimer = 6.0;
        const {w, h} = sizeRef.current;
        sfxFeverStart(mutedRef.current);
        s.shockwaves.push({
          x: w / 2,
          y: h / 2,
          r: 20,
          maxR: Math.max(w, h) * 0.65,
          color: '#FACC15',
          alpha: 1,
        });
        s.popups.push({
          x: w / 2,
          y: h * 0.42,
          vy: -38,
          text: isAr ? '🔥 وضع الغضب الذهبي 2X!' : '🔥 GOLDEN FEVER 2X!',
          color: '#FDE047',
          alpha: 1,
          scale: 1.45,
        });
        pushTaunt(
          isAr ? '⚡ كفو! كومبو أسطوري! استمر بالتحطيم!' : '⚡ Legend! Unstoppable Combo!',
          'combo',
          true
        );
      } else if (prevCombo < 6 && s.combo >= 6) {
        pushTaunt(
          isAr ? '⚡ كفو! كومبو أسطوري!' : '⚡ Awesome! Legendary Combo!',
          'combo'
        );
      }

      const feverMult = s.feverTimer > 0 ? 2 : 1;
      const comboMult = (s.combo >= 8 ? 3 : s.combo >= 4 ? 2 : 1) * feverMult;
      const destroyed = brick.hp <= 0;

      if (destroyed) {
        const pts = (brick.isBoss ? 500 : brick.kind === 'titanium' ? 45 : 25) * comboMult;
        s.score += pts;
        s.shakePower = Math.max(s.shakePower, brick.isBoss ? 12 : brick.kind === 'tnt' ? 12 : 4.8);
        spawnShards(
          brick.x + brick.w / 2,
          brick.y + brick.h / 2,
          s.feverTimer > 0 ? '#FACC15' : brick.color,
          brick.isBoss ? 28 : 12,
          230
        );

        if (s.combo >= 3) {
          // Single smooth updating combo popup (no overlapping stacks!)
          const {w, h} = sizeRef.current;
          const prevPts = s.comboPopup && s.comboPopup.alpha > 0.2 ? s.comboPopup.pts : 0;
          s.comboPopup = {
            combo: s.combo,
            pts: prevPts + pts,
            x: Math.max(85, Math.min(w - 85, brick.x + brick.w / 2)),
            y: Math.max(h * 0.22, Math.min(h * 0.65, brick.y + brick.h / 2)),
            alpha: 1,
            scale: s.combo >= 8 ? 1.32 : 1.18,
            color: s.feverTimer > 0 ? '#FDE047' : '#FACC15',
          };
        } else if (s.popups.length < 6) {
          s.popups.push({
            x: brick.x + brick.w / 2,
            y: brick.y + brick.h / 2,
            vy: -48,
            text: `+${pts}`,
            color: '#E0F2FE',
            alpha: 1,
            scale: 1,
          });
        }

        if (brick.kind === 'tnt') {
          const cx = brick.x + brick.w / 2;
          const cy = brick.y + brick.h / 2;
          // Strictly 3x3 adjacent brick blast radius (never clears the whole screen)
          const reachX = brick.w * 1.32;
          const reachY = brick.h * 1.48;
          s.shockwaves.push({
            x: cx,
            y: cy,
            r: 8,
            maxR: Math.hypot(brick.w * 1.25, brick.h * 1.35),
            color: '#FB923C',
            alpha: 1,
          });
          sfxTntExplosion(mutedRef.current);
          if (s.popups.length < 6) {
            s.popups.push({
              x: cx,
              y: cy - 14,
              vy: -50,
              text: isAr ? '💣 3×3!' : '💣 3×3!',
              color: '#FED7AA',
              alpha: 1,
              scale: 1.12,
            });
          }
          // Only allow single-wave 3x3 blast (no infinite chain wiping the entire board)
          if (!fromTnt) {
            const targets = s.bricks.filter((other) => {
              if (
                other.id === brick.id ||
                other.hp <= 0 ||
                other.kind === 'portal' ||
                other.kind === 'obsidian'
              ) {
                return false;
              }
              const ox = other.x + other.w / 2;
              const oy = other.y + other.h / 2;
              return Math.abs(ox - cx) <= reachX && Math.abs(oy - cy) <= reachY;
            });
            for (const other of targets) {
              damageBrick(other, other.x + other.w / 2, other.y + other.h / 2, true);
            }
          }
        } else {
          sfxGlassBreak(mutedRef.current, s.combo);
        }

        maybeDropPowerUp(brick, brick.kind === 'mystery' || Boolean(brick.isBoss));
      } else {
        s.score += 10 * comboMult;
        s.shakePower = Math.max(s.shakePower, 2.5);
        spawnShards(hitX, hitY, '#E2E8F0', 5, 130);
        sfxTitaniumHit(mutedRef.current);
      }
    };

    const applyPowerUp = (kind: PowerUpKind) => {
      const s = stateRef.current;
      const {w, h} = sizeRef.current;
      sfxPowerUp(mutedRef.current);
      const meta = POWERUP_META[kind];
      s.popups.push({
        x: Math.max(70, Math.min(w - 70, s.paddleX + s.paddleW / 2)),
        y: s.paddleY - 22,
        vy: -52,
        text: isAr ? meta.labelAr : meta.labelEn,
        color: meta.color,
        alpha: 1,
        scale: 1.12,
      });

      if (kind === 'multiball') {
        const refBall = s.balls[0];
        if (refBall && s.balls.length < 6) {
          const baseSpd = Math.max(365, Math.hypot(refBall.vx, refBall.vy));
          const deltas = s.balls.length <= 2 ? [-0.4, 0.4] : [0.35];
          for (const deltaAng of deltas) {
            if (s.balls.length >= 6) break;
            const curAng = Math.atan2(refBall.vx, -refBall.vy) + deltaAng;
            s.balls.push({
              x: refBall.x,
              y: Math.min(refBall.y, s.paddleY - refBall.r - 4),
              vx: Math.sin(curAng) * baseSpd,
              vy: -Math.abs(Math.cos(curAng) * baseSpd),
              r: refBall.r,
              trail: [],
              stuckOffset: null,
              aimAngle: 0,
              portalCooldown: 0,
              topWallStreak: 0,
              lastTopHitTime: 0,
            });
          }
        }
      } else if (kind === 'fireball') {
        s.fireballTimer = 6;
      } else if (kind === 'laser') {
        s.laserTimer = 10;
        s.laserCooldown = 0.05;
      } else if (kind === 'magnet') {
        s.magnetTimer = 12;
      } else if (kind === 'expand') {
        s.expandTimer = 14;
        const {pw} = getPaddleDims(w, h, s.expandTimer);
        s.paddleW = pw;
        s.paddleX = Math.max(6, Math.min(w - pw - 6, s.paddleX));
        s.targetPaddleX = Math.max(6, Math.min(w - pw - 6, s.targetPaddleX));
      } else if (kind === 'life') {
        s.lives = Math.min(5, s.lives + 1);
        setLives(s.lives);
      }
    };

    const enforceAntiSoftlockAngle = (ball: Ball, minVyRatio = 0.42) => {
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd < 10) return;
      const minVy = spd * minVyRatio;
      if (Math.abs(ball.vy) < minVy) {
        const signY = ball.vy >= 0 ? 1 : -1;
        const signX = ball.vx >= 0 ? 1 : -1;
        ball.vy = signY * minVy;
        ball.vx = signX * Math.sqrt(Math.max(1, spd * spd - ball.vy * ball.vy));
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const {w, h} = sizeRef.current;
      s.elapsed += dt;
      s.shakePower = Math.max(0, s.shakePower - dt * 28);
      s.gridFlash = Math.max(0, s.gridFlash - dt * 2.5);
      s.paddleRecoil = Math.max(0, s.paddleRecoil - dt * 22);
      s.feverTimer = Math.max(0, s.feverTimer - dt);
      s.multiballCooldown = Math.max(0, s.multiballCooldown - dt);

      const prevExpand = s.expandTimer;
      s.fireballTimer = Math.max(0, s.fireballTimer - dt);
      s.laserTimer = Math.max(0, s.laserTimer - dt);
      s.magnetTimer = Math.max(0, s.magnetTimer - dt);
      s.expandTimer = Math.max(0, s.expandTimer - dt);
      if (prevExpand > 0 && s.expandTimer === 0) {
        const {pw} = getPaddleDims(w, h, 0);
        s.paddleW = pw;
        s.paddleX = Math.max(6, Math.min(w - pw - 6, s.paddleX));
        s.targetPaddleX = Math.max(6, Math.min(w - pw - 6, s.targetPaddleX));
      }

      // Keyboard & smooth pointer paddle tracking
      const paddleSpeed = Math.max(540, w * 0.92);
      if (inputRef.current.left) {
        s.targetPaddleX = Math.max(6, s.targetPaddleX - paddleSpeed * dt);
      }
      if (inputRef.current.right) {
        s.targetPaddleX = Math.min(w - s.paddleW - 6, s.targetPaddleX + paddleSpeed * dt);
      }
      const lerpAlpha = Math.min(1, dt * 28);
      s.paddleX += (s.targetPaddleX - s.paddleX) * lerpAlpha;
      if (Math.abs(s.targetPaddleX - s.paddleX) < 0.2) s.paddleX = s.targetPaddleX;

      // Auto-fire twin laser turrets
      if (s.laserTimer > 0) {
        s.laserCooldown -= dt;
        if (s.laserCooldown <= 0) {
          s.laserCooldown = 0.28;
          s.lasers.push(
            {x: s.paddleX + 11, y: s.paddleY - 12, vy: -680},
            {x: s.paddleX + s.paddleW - 11, y: s.paddleY - 12, vy: -680}
          );
          sfxLaserPew(mutedRef.current);
        }
      }

      // Survival Mode: gradually descend all bricks and spawn fresh rows at the top!
      if (playModeRef.current === 'survival') {
        s.survivalDropTimer -= dt;
        if (s.survivalDropTimer <= 0) {
          s.survivalDropTimer = Math.max(3.4, 6.2 - s.survivalWave * 0.14);
          s.survivalWave += 1;
          for (const b of s.bricks) {
            if (b.hp <= 0) continue;
            b.ny += 0.08;
          }
          // Spawn new row at r = 0
          const rng = createSeededRandom(s.survivalWave, 991);
          for (let c = 0; c < 10; c++) {
            if (rng() > 0.16) {
              const rRoll = rng();
              const kind: BrickKind =
                rRoll < 0.1 ? 'tnt' : rRoll < 0.16 ? 'mystery' : rRoll < 0.42 ? 'titanium' : 'glass';
              s.bricks.push(makeGridBrick(0, c, 9, 10, kind, 2));
            }
          }
          layoutBricksToArena(s.bricks, w, h);

          // Check if any destructible brick reached the danger zone
          const breached = s.bricks.some(
            (b) => b.hp > 0 && b.kind !== 'portal' && b.y + b.h >= s.paddleY - 14
          );
          if (breached) {
            sfxLifeLost(mutedRef.current);
            drawFrame();
            const newRecord = onGameOverRef.current(s.score);
            setIsNewBest(newRecord);
            setScore(s.score);
            setPhase('GAMEOVER');
            return;
          }
        }
      }

      // Update Bricks (Boss movement + shield regeneration)
      for (const b of s.bricks) {
        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
        if (b.portalFlash > 0) b.portalFlash = Math.max(0, b.portalFlash - dt);
        if (b.isBoss && b.hp > 0) {
          const vx = b.bossVx ?? 0.16;
          b.nx += vx * dt;
          if (b.nx <= 0.06) {
            b.nx = 0.06;
            b.bossVx = Math.abs(vx);
          } else if (b.nx + b.nw >= 0.94) {
            b.nx = 0.94 - b.nw;
            b.bossVx = -Math.abs(vx);
          }
          const bobNy = (b.baseNy ?? 0.14) + Math.sin(s.elapsed * 2.2) * 0.025;
          b.ny = bobNy;
          b.x = b.nx * w;
          b.y = Math.max(88, h * 0.17) + b.ny * Math.max(175, h * 0.48);

          if (typeof b.shieldCooldown === 'number') {
            b.shieldCooldown -= dt;
            if (b.shieldCooldown <= 0) {
              b.shieldCooldown = 9.0;
              const shieldCount = s.bricks.filter(
                (x) => x.hp > 0 && !x.isBoss && x.kind === 'glass'
              ).length;
              if (shieldCount < 7) {
                for (let c = 2; c <= 7; c += 2) {
                  const nb = makeGridBrick(5, c, 9, 10, 'glass');
                  layoutBricksToArena([nb], w, h);
                  s.bricks.push(nb);
                }
                s.popups.push({
                  x: b.x + b.w / 2,
                  y: b.y + b.h + 18,
                  vy: -25,
                  text: isAr ? '🛡️ درع المفاعل!' : '🛡️ SHIELD REGEN!',
                  color: '#FCA5A5',
                  alpha: 1,
                  scale: 1,
                });
              }
            }
          }
        }
      }

      // Update Laser Bolts
      for (let i = s.lasers.length - 1; i >= 0; i--) {
        const l = s.lasers[i];
        l.y += l.vy * dt;
        if (l.y < -20) {
          s.lasers.splice(i, 1);
          continue;
        }
        let hit = false;
        for (const b of s.bricks) {
          if (b.hp <= 0 || b.kind === 'portal') continue;
          if (l.x >= b.x && l.x <= b.x + b.w && l.y >= b.y && l.y <= b.y + b.h) {
            damageBrick(b, l.x, l.y, false);
            hit = true;
            break;
          }
        }
        if (hit) s.lasers.splice(i, 1);
      }

      // Update Golden Star Pickups (gentle magnetic pull toward paddle)
      for (let i = s.starPickups.length - 1; i >= 0; i--) {
        const sp = s.starPickups[i];
        sp.y += sp.vy * dt;
        sp.rot += dt * 3.5;
        const pcx = s.paddleX + s.paddleW / 2;
        if (Math.abs(sp.y - s.paddleY) < 90 && Math.abs(sp.x - pcx) < 120) {
          sp.x += Math.sign(pcx - sp.x) * 140 * dt;
        }
        if (
          sp.y + sp.r >= s.paddleY &&
          sp.y - sp.r <= s.paddleY + s.paddleH &&
          sp.x + sp.r >= s.paddleX - 8 &&
          sp.x - sp.r <= s.paddleX + s.paddleW + 8
        ) {
          sfxStarCollect(mutedRef.current);
          setStarsWallet((prev) => {
            const next = prev + 1;
            saveStarWallet(next);
            return next;
          });
          s.popups.push({
            x: sp.x,
            y: s.paddleY - 16,
            vy: -42,
            text: '+1 ⭐',
            color: '#FACC15',
            alpha: 1,
            scale: 1.05,
          });
          s.starPickups.splice(i, 1);
          continue;
        }
        if (sp.y - sp.r > h) s.starPickups.splice(i, 1);
      }

      // Update Power-Up Capsules
      for (let i = s.capsules.length - 1; i >= 0; i--) {
        const cap = s.capsules[i];
        cap.y += cap.vy * dt;
        cap.phase += dt * 3;
        if (
          cap.y + cap.h / 2 >= s.paddleY &&
          cap.y - cap.h / 2 <= s.paddleY + s.paddleH &&
          cap.x + cap.w / 2 >= s.paddleX &&
          cap.x - cap.w / 2 <= s.paddleX + s.paddleW
        ) {
          applyPowerUp(cap.kind);
          s.capsules.splice(i, 1);
          continue;
        }
        if (cap.y - cap.h > h) s.capsules.splice(i, 1);
      }

      // Update Balls
      const isFireball = s.fireballTimer > 0;
      let anyStuck = false;
      for (let bi = s.balls.length - 1; bi >= 0; bi--) {
        const ball = s.balls[bi];
        ball.portalCooldown = Math.max(0, ball.portalCooldown - dt);

        if (ball.stuckOffset !== null) {
          anyStuck = true;
          ball.x = s.paddleX + s.paddleW / 2 + ball.stuckOffset;
          ball.y = s.paddleY - ball.r - 2;
          ball.aimAngle = Math.sin(s.elapsed * 2.6) * 0.48;
          continue;
        }

        ball.trail.push({x: ball.x, y: ball.y});
        if (ball.trail.length > (s.feverTimer > 0 ? 15 : 10)) ball.trail.shift();

        const frameDist = Math.hypot(ball.vx, ball.vy) * dt;
        const steps = Math.min(6, Math.max(2, Math.ceil(frameDist / Math.max(4, ball.r * 0.75))));
        const subDt = dt / steps;
        for (let st = 0; st < steps; st++) {
          const prevY = ball.y;
          ball.x += ball.vx * subDt;
          ball.y += ball.vy * subDt;

          if (ball.x - ball.r < 0) {
            ball.x = ball.r;
            ball.vx = Math.abs(ball.vx);
            enforceAntiSoftlockAngle(ball);
            sfxWall(mutedRef.current);
          } else if (ball.x + ball.r > w) {
            ball.x = w - ball.r;
            ball.vx = -Math.abs(ball.vx);
            enforceAntiSoftlockAngle(ball);
            sfxWall(mutedRef.current);
          }
          if (ball.y - ball.r < 0) {
            ball.y = ball.r + 1;
            const spd = Math.hypot(ball.vx, ball.vy);
            if (s.elapsed - ball.lastTopHitTime < 1.1) {
              ball.topWallStreak += 1;
            } else {
              ball.topWallStreak = 1;
            }
            ball.lastTopHitTime = s.elapsed;

            // Prevent the ball from riding or getting trapped along the top ceiling
            const minDownRatio = ball.topWallStreak >= 2 ? 0.68 : 0.52;
            ball.vy = Math.max(Math.abs(ball.vy), spd * minDownRatio);
            const signX =
              ball.topWallStreak >= 2
                ? ball.x > w * 0.5
                  ? -1
                  : 1
                : ball.vx >= 0
                  ? 1
                  : -1;
            ball.vx = signX * Math.sqrt(Math.max(1, spd * spd - ball.vy * ball.vy));
            if (ball.topWallStreak >= 2) {
              ball.y = ball.r + 3;
            }
            sfxWall(mutedRef.current);
          }

          if (
            ball.vy > 0 &&
            prevY + ball.r <= s.paddleY + 8 &&
            ball.y + ball.r >= s.paddleY &&
            ball.y - ball.r <= s.paddleY + s.paddleH &&
            ball.x + ball.r >= s.paddleX - 4 &&
            ball.x - ball.r <= s.paddleX + s.paddleW + 4
          ) {
            if (s.magnetTimer > 0) {
              ball.stuckOffset = Math.max(
                -s.paddleW * 0.36,
                Math.min(s.paddleW * 0.36, ball.x - (s.paddleX + s.paddleW / 2))
              );
              ball.y = s.paddleY - ball.r - 2;
              s.paddleRecoil = 4;
              anyStuck = true;
              sfxPaddle(mutedRef.current);
              break;
            }
            const hitRatio = Math.max(
              -0.95,
              Math.min(0.95, (ball.x - (s.paddleX + s.paddleW / 2)) / (s.paddleW / 2))
            );
            const curSpd = Math.min(640, Math.max(365, Math.hypot(ball.vx, ball.vy) * 1.005));
            const angle = hitRatio * (Math.PI / 2.75);
            ball.vx = Math.sin(angle) * curSpd;
            ball.vy = -Math.cos(angle) * curSpd;
            ball.y = s.paddleY - ball.r - 1;
            ball.topWallStreak = 0;
            s.paddleRecoil = 5;
            spawnShards(ball.x, s.paddleY, '#38BDF8', 5, 110);
            sfxPaddle(mutedRef.current);
          }

          for (const b of s.bricks) {
            if (b.hp <= 0) continue;
            if (
              ball.x + ball.r > b.x &&
              ball.x - ball.r < b.x + b.w &&
              ball.y + ball.r > b.y &&
              ball.y - ball.r < b.y + b.h
            ) {
              if (b.kind === 'portal') {
                if (ball.portalCooldown <= 0) {
                  const twin = s.bricks.find(
                    (o) =>
                      o.id !== b.id && o.kind === 'portal' && o.portalPairId === b.portalPairId
                  );
                  if (twin) {
                    ball.x = twin.x + twin.w / 2;
                    ball.y =
                      twin.y +
                      twin.h / 2 +
                      (ball.vy > 0 ? twin.h / 2 + ball.r + 3 : -twin.h / 2 - ball.r - 3);
                    ball.portalCooldown = 0.45;
                    b.portalFlash = 0.5;
                    twin.portalFlash = 0.5;
                    spawnShards(twin.x + twin.w / 2, twin.y + twin.h / 2, twin.color, 10, 170);
                    sfxPortalWarp(mutedRef.current);
                    break;
                  }
                }
                continue;
              }

              const overlapL = ball.x + ball.r - b.x;
              const overlapR = b.x + b.w - (ball.x - ball.r);
              const overlapT = ball.y + ball.r - b.y;
              const overlapB = b.y + b.h - (ball.y - ball.r);

              const shouldBounce = !isFireball || b.kind === 'obsidian' || b.isBoss;
              if (shouldBounce) {
                if (Math.min(overlapL, overlapR) < Math.min(overlapT, overlapB)) {
                  ball.vx = overlapL < overlapR ? -Math.abs(ball.vx) : Math.abs(ball.vx);
                } else {
                  ball.vy = overlapT < overlapB ? -Math.abs(ball.vy) : Math.abs(ball.vy);
                }
                enforceAntiSoftlockAngle(ball, 0.42);
              }

              damageBrick(b, ball.x, ball.y, false);
              if (shouldBounce) break;
            }
          }
        }

        if (ball.y - ball.r > h + 14) {
          s.balls.splice(bi, 1);
        }
      }

      if (s.balls.length === 0) {
        s.lives -= 1;
        s.combo = 0;
        s.comboPopup = null;
        s.feverTimer = 0;
        s.fireballTimer = 0;
        s.laserTimer = 0;
        s.magnetTimer = 0;
        s.shakePower = 14;
        setCombo(0);
        setFeverLeft(0);
        setLives(s.lives);
        sfxLifeLost(mutedRef.current);

        if (s.lives <= 0) {
          drawFrame();
          const newRecord = onGameOverRef.current(s.score);
          setIsNewBest(newRecord);
          setScore(s.score);
          setPhase('GAMEOVER');
          return;
        }

        if (s.lives === 1) {
          pushTaunt(
            isAr ? '😱 انتبه! الكرة الأخيرة! لا تضيّعها!' : '😱 Watch out! Last ball!',
            'warn',
            true
          );
        }

        const ballR = Math.max(7, Math.min(10, Math.min(w, h) * 0.017));
        s.balls.push({
          x: s.paddleX + s.paddleW / 2,
          y: s.paddleY - ballR - 2,
          vx: 200,
          vy: -360,
          r: ballR,
          trail: [],
          stuckOffset: 0, // Back on paddle with dotted aiming trajectory!
          aimAngle: 0.25,
          portalCooldown: 0,
          topWallStreak: 0,
          lastTopHitTime: 0,
        });
        anyStuck = true;
      }

      for (let i = s.shards.length - 1; i >= 0; i--) {
        const sh = s.shards[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.vy += 420 * dt;
        sh.rot += sh.vrot * dt;
        sh.life -= dt;
        sh.alpha = Math.max(0, sh.life / 0.7);
        if (sh.life <= 0) s.shards.splice(i, 1);
      }
      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 11);
        sw.alpha -= dt * 2.5;
        if (sw.alpha <= 0) s.shockwaves.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const p = s.popups[i];
        p.y += p.vy * dt;
        p.alpha -= dt * 1.15;
        if (p.alpha <= 0) s.popups.splice(i, 1);
      }
      if (s.comboPopup) {
        s.comboPopup.y -= 18 * dt;
        s.comboPopup.scale += (1 - s.comboPopup.scale) * Math.min(1, dt * 10);
        s.comboPopup.alpha -= dt * 0.75;
        if (s.comboPopup.alpha <= 0) s.comboPopup = null;
      }

      const remaining = s.bricks.filter(
        (b) => b.hp > 0 && b.kind !== 'obsidian' && b.kind !== 'portal'
      ).length;
      if (remaining > 0 && remaining <= 5) {
        pushTaunt(
          isAr ? '🏆 خطوة واحدة على النصر! أنهِ المهمة!' : '🏆 Almost there! Smash the last bricks!',
          'win'
        );
      }

      if (remaining === 0) {
        sfxVictory(mutedRef.current);
        if (playModeRef.current === 'stages' && mode === 'campaign') {
          setScore(s.score);
          setBricksLeft(0);
          drawFrame();
          onCampaignWinRef.current?.(campaignLevel);
          setPhase('WON');
          return;
        } else {
          const bonus = 150 * s.stage;
          const nextScore = s.score + bonus;
          const nextStage = Math.min(150, s.stage + 1);
          loadStage(nextStage, nextScore, Math.min(5, s.lives), playModeRef.current);
        }
      }

      s.hudTick += dt;
      if (s.hudTick >= 0.08) {
        s.hudTick = 0;
        setScore(s.score);
        setCombo(s.combo);
        setFeverLeft(Math.ceil(s.feverTimer));
        setHasStuckBall(anyStuck);
        setBricksLeft(remaining);
        setActiveEffects({
          fireball: Math.ceil(s.fireballTimer),
          laser: Math.ceil(s.laserTimer),
          magnet: Math.ceil(s.magnetTimer),
          expand: Math.ceil(s.expandTimer),
        });
      }

      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, drawFrame, loadStage, mode, campaignLevel, isAr, layoutBricksToArena]);

  const handleCopyChallenge = useCallback(() => {
    const url = buildDirectInviteUrl('brick_breaker');
    const msg = isAr
      ? `🎮 تحدَّني في تحطيم المكعبات النيون! وصلت للمرحلة ${stage}/150 وسجلت ${score} نقطة 🔥\nالعب الآن: ${url}`
      : `🎮 Beat my score in Neon Brick Breaker! Stage ${stage}/150 · ${score} pts 🔥\nPlay now: ${url}`;
    copyTextSafe(msg).then((ok) => {
      if (ok) {
        setCopiedChallenge(true);
        window.setTimeout(() => setCopiedChallenge(false), 2400);
      }
    });
  }, [isAr, score, stage]);

  const displayBest = Math.max(bestScore, score);
  const currentSkin = activeSkinRef.current;

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        data-juzoor-fs-root="true"
        data-juzoor-fs-mode={fs.mode}
        className={
          isFullscreen
            ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x overflow-hidden bg-[#040615]'
            : 'relative aspect-[9/14] w-full overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#040615] shadow-2xl shadow-cyan-950/50 sm:aspect-[16/10]'
        }
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (phase !== 'PLAYING') return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relY = e.clientY - rect.top;
            const isTouchLike = e.pointerType === 'touch' || e.pointerType === 'pen';
            if (isTouchLike && relY < rect.height * 0.42) {
              // Tapping upper half while ball is stuck still launches cleanly
              return;
            }
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore capture error on unsupported environments
            }
            inputRef.current.pointerActive = true;
            touchDragRef.current = {
              pointerId: e.pointerId,
              startClientX: e.clientX,
              startPaddleX: stateRef.current.targetPaddleX,
              moved: false,
            };
            if (!isTouchLike) {
              movePaddleToClientX(e.clientX);
            }
          }}
          onPointerMove={(e) => {
            if (phase !== 'PLAYING') return;
            const isTouchLike = e.pointerType === 'touch' || e.pointerType === 'pen';
            if (isTouchLike) {
              if (touchDragRef.current.pointerId !== e.pointerId) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              const s = stateRef.current;
              const {w} = sizeRef.current;
              const deltaClient = e.clientX - touchDragRef.current.startClientX;
              if (Math.abs(deltaClient) > 4) touchDragRef.current.moved = true;
              const deltaCanvas = (deltaClient * w) / rect.width;
              const sensitivity = 1.15;
              s.targetPaddleX = Math.max(
                6,
                Math.min(w - s.paddleW - 6, touchDragRef.current.startPaddleX + deltaCanvas * sensitivity)
              );
              for (const b of s.balls) {
                if (b.stuckOffset !== null) {
                  b.x = s.paddleX + s.paddleW / 2 + b.stuckOffset;
                  b.y = s.paddleY - b.r - 2;
                }
              }
            } else {
              movePaddleToClientX(e.clientX);
            }
          }}
          onPointerUp={(e) => {
            if (touchDragRef.current.pointerId === e.pointerId) {
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              touchDragRef.current.pointerId = null;
            }
            if (phase === 'PLAYING') {
              inputRef.current.pointerActive = false;
              releaseStuckBalls();
            }
          }}
          onPointerCancel={(e) => {
            if (touchDragRef.current.pointerId === e.pointerId) {
              touchDragRef.current.pointerId = null;
            }
            inputRef.current.pointerActive = false;
          }}
          className="block h-full w-full cursor-ew-resize touch-none select-none"
        />

        {/* Sleek Floating Glassmorphic Arabic HUD (Right Controls Always Pinned Top-Right z-30) */}
        <div
          dir="ltr"
          className="pointer-events-none absolute inset-x-2 top-2 z-40 flex flex-nowrap items-start justify-between gap-1.5 sm:inset-x-4 sm:top-3 sm:gap-2"
        >
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="pointer-events-auto flex min-w-0 items-center gap-1.5 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/75 px-2.5 py-1.5 text-[10px] font-bold backdrop-blur-md sm:gap-3 sm:px-3.5 sm:text-xs"
          >
            <span className="shrink-0 whitespace-nowrap text-cyan-300">
              {playMode === 'survival'
                ? isAr
                  ? 'البقاء 🔥'
                  : 'Survival'
                : isAr
                ? `م ${stage}/150`
                : `Stg ${stage}/150`}
            </span>
            <span className="text-slate-600">·</span>
            <span className="shrink-0 whitespace-nowrap text-amber-300">
              <strong className="font-mono text-white tabular-nums">{score}</strong>
            </span>
            <span className="hidden text-slate-600 sm:inline">·</span>
            <span className="hidden shrink-0 whitespace-nowrap text-emerald-300 sm:inline">
              {isAr ? 'الأعلى:' : 'Best:'}{' '}
              <strong className="font-mono text-white tabular-nums">{displayBest}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex shrink-0 items-center gap-0.5" aria-label={isAr ? 'القلوب' : 'Lives'}>
              {Array.from({length: Math.max(3, lives)}).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${
                    idx < lives ? 'fill-rose-500 text-rose-400' : 'text-slate-600'
                  }`}
                />
              ))}
            </span>
            <span className="hidden shrink-0 items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-200 tabular-nums sm:inline-flex">
              ⭐ {starsWallet}
            </span>
          </div>

          {/* Pinned Top-Right Controls (z-30, never pushed off-screen) */}
          <div className="pointer-events-auto relative z-30 flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setLocalMuted((m) => !m)}
              aria-label={isAr ? 'كتم/تشغيل الصوت' : 'Toggle Mute'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-slate-950/80 text-slate-200 backdrop-blur-md transition hover:bg-slate-800"
            >
              {localMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              )}
            </button>

            {(phase === 'PLAYING' || phase === 'PAUSED') && (
              <button
                type="button"
                onClick={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
                aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/50 bg-slate-950/80 text-amber-200 backdrop-blur-md transition hover:bg-amber-500/20 sm:w-auto sm:px-2.5"
              >
                {phase === 'PAUSED' ? (
                  <Play className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            {phase !== 'IDLE' && (
              <button
                type="button"
                onClick={() => startGame()}
                aria-label={isAr ? 'العب مجدداً' : 'Restart'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-slate-950/80 text-slate-100 backdrop-blur-md transition hover:bg-slate-800 sm:w-auto sm:px-2.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}

            <DeepLinkShareButton
              lang={lang}
              gameId="brick_breaker"
              compact
              variant="hud"
              className="h-8 w-8"
            />

            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={isFullscreen}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={() => void fs.toggle()}
              variant="cyan"
              className="h-8 px-2"
            />

            {isFullscreen && (
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  if (phase === 'PLAYING') setPhase('PAUSED');
                  exitToGames?.();
                }}
                aria-label={isAr ? 'خروج' : 'Exit'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/45 bg-rose-500/25 text-rose-100 backdrop-blur-md transition hover:bg-rose-500/40 sm:w-auto sm:px-2.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Active Combo / Power-Up Pills (Clean — zero overlapping text over bricks) */}
        {phase === 'PLAYING' &&
          (feverLeft > 0 ||
            combo >= 3 ||
            activeEffects.fireball > 0 ||
            activeEffects.laser > 0 ||
            activeEffects.magnet > 0 ||
            activeEffects.expand > 0) && (
            <div className="pointer-events-none absolute inset-x-2 top-11 z-20 flex flex-wrap justify-center gap-1.5 sm:inset-x-4 sm:top-12">
              {feverLeft > 0 && (
                <span className="animate-pulse rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-500/90 to-orange-600/90 px-3 py-0.5 text-[10px] font-black text-slate-950 shadow-lg shadow-amber-500/40 sm:text-[11px]">
                  {isAr ? `🔥 غضب ذهبي 2X (${feverLeft}ث)` : `🔥 GOLDEN FEVER 2X (${feverLeft}s)`}
                </span>
              )}
              {combo >= 3 && feverLeft === 0 && (
                <span className="rounded-full border border-amber-400/55 bg-slate-950/75 px-2.5 py-0.5 font-mono text-[10px] font-black text-amber-300 backdrop-blur-sm sm:text-[11px]">
                  COMBO x{combo}
                </span>
              )}
              {activeEffects.fireball > 0 && (
                <span className="rounded-full border border-orange-400/60 bg-orange-950/80 px-2.5 py-0.5 text-[10px] font-bold text-orange-200 backdrop-blur-sm sm:text-[11px]">
                  🔥 {isAr ? 'نارية' : 'Fire'} {activeEffects.fireball}s
                </span>
              )}
              {activeEffects.laser > 0 && (
                <span className="rounded-full border border-rose-400/60 bg-rose-950/80 px-2.5 py-0.5 text-[10px] font-bold text-rose-200 backdrop-blur-sm sm:text-[11px]">
                  🔫 {isAr ? 'ليزر' : 'Laser'} {activeEffects.laser}s
                </span>
              )}
              {activeEffects.magnet > 0 && (
                <span className="rounded-full border border-sky-400/60 bg-[#151F32]/90 px-2.5 py-0.5 text-[10px] font-bold text-sky-200 backdrop-blur-sm sm:text-[11px]">
                  🧲 {isAr ? 'مغناطيس' : 'Magnet'} {activeEffects.magnet}s
                </span>
              )}
              {activeEffects.expand > 0 && (
                <span className="rounded-full border border-emerald-400/60 bg-emerald-950/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 backdrop-blur-sm sm:text-[11px]">
                  ↔️ {isAr ? 'توسيع' : 'Wide'} {activeEffects.expand}s
                </span>
              )}
            </div>
          )}

        {/* Aiming Prompt in lower open area before launch */}
        {phase === 'PLAYING' && hasStuckBall && !stageBanner && (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center px-4">
            <span className="rounded-full border border-cyan-400/45 bg-slate-950/65 px-4 py-1 text-xs font-bold text-cyan-200 backdrop-blur-sm">
              {isAr ? 'اسحب في النصف السفلي للتحريك واضغط للإطلاق' : 'Drag lower half to move & release to launch'}
            </span>
          </div>
        )}

        {/* Transparent 1.5s Stage & Objective Toast (auto-fades cleanly without blocking bricks) */}
        {phase === 'PLAYING' && stageBanner && (
          <div className="pointer-events-none absolute inset-x-0 bottom-28 z-25 flex justify-center px-4">
            <div className="rounded-2xl border border-cyan-300/35 bg-[#050C22]/55 px-5 py-2.5 text-center backdrop-blur-sm">
              <p className="text-lg font-black tracking-tight text-white/95 sm:text-xl">
                {stageBanner.title}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-amber-200/90 sm:text-xs">
                {stageBanner.sub}
              </p>
            </div>
          </div>
        )}

        {/* IDLE Start Overlay with Free Skins Drawer & Mode Switcher */}
        {phase === 'IDLE' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#0B1120]/90 p-3 backdrop-blur-sm sm:p-5">
            <div className="w-full max-w-lg space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-4 text-center shadow-2xl sm:p-6">
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-0.5 text-[11px] font-extrabold text-cyan-200">
                    <Sparkles className="h-3 w-3" />
                    <span>{currentSkin.nameAr}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-amber-200">
                    ⭐ {starsWallet}
                  </span>
                </div>
                <h3 className="text-lg font-black text-white sm:text-2xl">
                  {isAr ? 'تحطيم المكعبات النيون AAA' : 'Neon Cyber Breaker AAA'}
                </h3>
                <p className="text-xs text-slate-300">
                  {isAr
                    ? '150 مرحلة متدرجة، 30 زعيم مفاعل، وضع الغضب الذهبي 2X، وبقاء لا نهائي!'
                    : '150 progressive stages, 30 Boss Cores, 2X Golden Fever & Endless Survival!'}
                </p>
              </div>

              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPlayMode('stages');
                    loadStage(initialStage, 0, 3, 'stages');
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl border px-2.5 py-2.5 text-xs font-extrabold transition ${
                    playMode === 'stages'
                      ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-md shadow-cyan-500/20'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{isAr ? 'المراحل الاحترافية (150 مرحلة)' : 'Pro Stages (150 Levels)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlayMode('survival');
                    loadStage(1, 0, 3, 'survival');
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl border px-2.5 py-2.5 text-xs font-extrabold transition ${
                    playMode === 'survival'
                      ? 'border-orange-400 bg-orange-500/20 text-white shadow-md shadow-orange-500/20'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{isAr ? 'وضع البقاء اللانهائي 🔥' : 'Endless Survival 🔥'}</span>
                </button>
              </div>

              {/* Free Skins Drawer (Unlocked via Golden Stars) */}
              <div className="space-y-2 rounded-2xl border border-[#1E293B] bg-[#0B1120]/80 p-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Palette className="h-3.5 w-3.5 text-amber-300" />
                    <span>{isAr ? 'سمات الحلبة المجانية (بالنجوم ⭐)' : 'Free Arena Themes (Stars ⭐)'}</span>
                  </span>
                  <span className="text-amber-300">⭐ {starsWallet}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {BREAKER_SKINS.map((sk) => {
                    const isUnlocked = unlockedSkins.includes(sk.id);
                    const isActive = activeSkinId === sk.id;
                    const canBuy = !isUnlocked && starsWallet >= sk.cost;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => handleSelectOrUnlockSkin(sk)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[10px] font-bold transition ${
                          isActive
                            ? 'border-amber-300 bg-amber-500/20 text-white ring-1 ring-amber-300/60'
                            : isUnlocked
                            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                            : canBuy
                            ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                            : 'border-white/5 bg-slate-900/70 text-slate-500'
                        }`}
                      >
                        <span className={`h-3.5 w-full rounded-full bg-gradient-to-r ${sk.swatch}`} />
                        <span className="truncate max-w-full">{isAr ? sk.nameAr : sk.nameEn}</span>
                        <span className="inline-flex items-center gap-0.5 text-[9px]">
                          {isActive ? (
                            isAr ? 'مُفعّل ✓' : 'Active ✓'
                          ) : isUnlocked ? (
                            isAr ? 'اختيار' : 'Select'
                          ) : (
                            <>
                              <Lock className="h-2.5 w-2.5" />
                              <span>{sk.cost} ⭐</span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hardcore Mode Toggle ('تحدي المحترفين 🔥') */}
              <button
                type="button"
                onClick={() => {
                  const nextH = !isHardcore;
                  setIsHardcore(nextH);
                  isHardcoreRef.current = nextH;
                  sfxPowerUp(localMuted);
                }}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
                  isHardcore
                    ? 'border-rose-500 bg-rose-500/20 text-rose-200 shadow-md shadow-rose-500/25 ring-1 ring-rose-500/50'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame className={`h-4 w-4 ${isHardcore ? 'text-rose-400 animate-bounce' : 'text-slate-400'}`} />
                  <span>{isAr ? 'تحدي المحترفين 🔥 (Hardcore Mode)' : 'Hardcore Mode 🔥'}</span>
                </span>
                <span className="font-mono text-[11px]">
                  {isHardcore ? (isAr ? 'مُفعّل ✓' : 'Active ✓') : (isAr ? 'عادي' : 'Standard')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => startGame(playMode)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-6 text-sm font-black text-[#0B1120] shadow-xl shadow-[#F59E0B]/20 transition hover:bg-[#FBBF24] active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {playMode === 'survival'
                    ? isAr
                      ? 'ابدأ وضع البقاء 🔥'
                      : 'Start Endless Survival 🔥'
                    : isAr
                    ? `ابدأ المرحلة ${stage} بملء الشاشة`
                    : `Launch Stage ${stage} Fullscreen`}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* PAUSE Overlay */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-md">
            <div className="w-full max-w-xs space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-6 shadow-2xl">
              <p className="text-xl font-black text-white">
                {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}
              </p>
              <p className="text-xs text-slate-400">
                {isAr
                  ? `المرحلة ${stage}/150 · المتبقي ${bricksLeft} مكعب`
                  : `Stage ${stage}/150 · ${bricksLeft} bricks left`}
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setPhase('PLAYING')}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-5 text-sm font-extrabold text-[#0B1120] hover:bg-[#FBBF24]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'استئناف اللعب' : 'Resume Game'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'العب مجدداً' : 'Restart'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY Summary Card */}
        {phase === 'WON' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#031A16]/90 p-5 text-center backdrop-blur-md">
            <div className="w-full max-w-md space-y-4 rounded-3xl border border-emerald-400/45 bg-[#071E26]/95 p-6 shadow-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-200">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {isAr ? `نصر ساحق! اجتزت المرحلة ${stage}/150` : `Victory! Stage ${stage}/150 Cleared`}
                </span>
              </span>
              <h3 className="text-2xl font-black text-white">
                {isAr ? `نتيجتك: ${score} نقطة` : `Final Score: ${score}`}
              </h3>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 text-sm font-black text-slate-950 shadow-lg"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyChallenge}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-4 text-xs font-extrabold text-amber-100 transition hover:bg-amber-500/30"
                >
                  {copiedChallenge ? (
                    <Check className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Trophy className="h-4 w-4 text-amber-300" />
                  )}
                  <span>
                    {copiedChallenge
                      ? isAr
                        ? 'تم النسخ ✅'
                        : 'Copied ✅'
                      : isAr
                      ? 'تحدَّ أصدقاءك (نسخ النتيجة والرابط)'
                      : 'Challenge Friends (Copy Score & Link)'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER Viral Challenge Card */}
        {phase === 'GAMEOVER' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#08071A]/90 p-5 text-center backdrop-blur-md">
            <div className="w-full max-w-md space-y-4 rounded-3xl border border-cyan-400/35 bg-[#0B142C]/95 p-6 shadow-2xl">
              {isNewBest && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/55 bg-amber-500/20 px-3 py-0.5 text-xs font-extrabold text-amber-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isAr ? 'رقم قياسي جديد! 🏆' : 'New High Score! 🏆'}</span>
                </span>
              )}

              <h3 className="text-2xl font-black text-white">
                {isAr ? `انتهت الجولة — نتيجتك ${score}` : `Game Over — ${score} pts`}
              </h3>

              <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-700/60 bg-slate-900/80 px-4 py-2.5 text-xs sm:text-sm">
                <span className="text-cyan-300">
                  {playMode === 'survival'
                    ? isAr
                      ? 'البقاء 🔥'
                      : 'Survival'
                    : isAr
                    ? `المرحلة ${stage}/150`
                    : `Stage ${stage}/150`}
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-300">
                  {isAr ? 'أعلى نتيجة:' : 'Best:'}{' '}
                  <strong className="font-mono text-white">{displayBest}</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300">⭐ {starsWallet}</span>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-amber-300 px-5 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyChallenge}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-4 text-xs font-extrabold text-amber-100 transition hover:bg-amber-500/30 sm:text-sm"
                >
                  {copiedChallenge ? (
                    <Check className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Trophy className="h-4 w-4 text-amber-300" />
                  )}
                  <span>
                    {copiedChallenge
                      ? isAr
                        ? 'تم النسخ ✅'
                        : 'Copied ✅'
                      : isAr
                      ? 'تحدَّ أصدقاءك (نسخ النتيجة والرابط)'
                      : 'Challenge Friends (Copy Score & Link)'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {!isFullscreen && (
        <ArcadeShareBanner
          lang={lang}
          gameTitleAr="تحطيم المكعبات النيون"
          gameTitleEn="Neon Brick Breaker"
          score={score}
          bestScore={displayBest}
          isNewBest={isNewBest}
        />
      )}
    </div>
  );
}
