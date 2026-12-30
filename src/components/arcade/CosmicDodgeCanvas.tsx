import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Flame,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type {Language} from '../../types';
import {
  playArcadeHit,
  playArcadeLaser,
  playArcadeStar,
  playStageCompleteFanfare,
} from '../../utils/academyAudio';
import {createSeededRandom, getSurvivalSeconds} from '../campaign/campaignTypes';
import {FullscreenGameShell} from '../campaign/FullscreenGameShell';
import {
  createShakeState,
  drawParticles,
  getActiveSkin,
  getBiomePalette,
  spawnBurst,
  triggerShake,
  updateParticles,
  updateShake,
} from '../campaign/gameJuice';
import type {JuiceParticle} from '../campaign/gameJuice';
import {ArcadeShareBanner} from './ArcadeShareBanner';
import type {ArcadePhase} from './arcadeTypes';

interface CosmicDodgeCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  campaignLevel?: number;
  bestScore: number;
  muted: boolean;
  onGameOver: (score: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

const W = 720;
const H = 430;
const SHIP_W = 38;
const SHIP_H = 42;
const SHIP_HIT_R = 13;
const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05;
const MAX_SUBSTEPS = 4;
const MAX_SHIELDS = 4;
const MAX_SPARKS = 80;
const MAX_RINGS = 18;
const MAX_CALLOUTS = 14;
const TWIN_DURATION = 9.0;
const MAGNET_DURATION = 10.0;
const BARRIER_DURATION = 3.5;

type PowerUpKind = 'shield' | 'twin' | 'magnet';
type AsteroidTier = 'small' | 'medium' | 'large';

interface LaserBolt {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  twin: boolean;
}

interface Asteroid {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  r: number;
  vy: number;
  vx: number;
  hp: number;
  maxHp: number;
  tier: AsteroidTier;
  angle: number;
  spin: number;
  hitFlash: number;
  verts: number[]; // pre-generated normalized radii per vertex
  craters: Array<{ox: number; oy: number; cr: number}>;
  baseColor: string;
  rimColor: string;
}

interface PowerUp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: PowerUpKind;
  phase: number;
  life: number;
}

interface StarCrystal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface BgStar {
  x: number;
  y: number;
  layer: 0 | 1 | 2; // 0 = far, 1 = mid, 2 = near
  size: number;
  speed: number;
  twinklePhase: number;
  alpha: number;
}

interface StreakInfo {
  mult: 1 | 2 | 3 | 4;
  isFever: boolean;
  color: string;
  labelAr: string;
  labelEn: string;
}

function getStreakInfo(combo: number): StreakInfo {
  if (combo >= 14) {
    return {
      mult: 4,
      isFever: true,
      color: '#FACC15',
      labelAr: 'احتراق خارق x4',
      labelEn: 'OVERDRIVE x4',
    };
  }
  if (combo >= 8) {
    return {
      mult: 3,
      isFever: true,
      color: '#FB923C',
      labelAr: 'سلسلة نارية x3',
      labelEn: 'BLAZE x3',
    };
  }
  if (combo >= 4) {
    return {
      mult: 2,
      isFever: true,
      color: '#38BDF8',
      labelAr: 'كومبو x2',
      labelEn: 'COMBO x2',
    };
  }
  return {
    mult: 1,
    isFever: false,
    color: '#94A3B8',
    labelAr: '',
    labelEn: '',
  };
}

/** Exact squared distance from point (px, py) to line segment (ax, ay)-(bx, by). */
function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

/** Swept circle-vs-circle test using relative linear motion over one step. */
function sweptCircleHit(
  ax0: number,
  ay0: number,
  ax1: number,
  ay1: number,
  bx0: number,
  by0: number,
  bx1: number,
  by1: number,
  combinedR: number
): boolean {
  // Relative position of B with respect to A: P0 -> P1
  const px0 = bx0 - ax0;
  const py0 = by0 - ay0;
  const px1 = bx1 - ax1;
  const py1 = by1 - ay1;
  return pointToSegmentDistSq(0, 0, px0, py0, px1, py1) <= combinedR * combinedR;
}

function createStarfield(): BgStar[] {
  const stars: BgStar[] = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 105; i++) {
    const layer: 0 | 1 | 2 = i < 55 ? 0 : i < 88 ? 1 : 2;
    stars.push({
      x: rand() * W,
      y: rand() * H,
      layer,
      size: layer === 0 ? 1.0 + rand() * 0.7 : layer === 1 ? 1.5 + rand() * 1.0 : 2.1 + rand() * 1.1,
      speed: layer === 0 ? 22 + rand() * 14 : layer === 1 ? 58 + rand() * 28 : 135 + rand() * 50,
      twinklePhase: rand() * Math.PI * 2,
      alpha: layer === 0 ? 0.35 + rand() * 0.25 : layer === 1 ? 0.55 + rand() * 0.3 : 0.75 + rand() * 0.25,
    });
  }
  return stars;
}

function makeAsteroid(
  rng: () => number,
  wave: number,
  difficulty: number,
  isRush: boolean
): Asteroid {
  const largeChance = Math.min(0.36, 0.16 + difficulty * 0.12 + wave * 0.018);
  const mediumChance = 0.42;
  const roll = rng();
  const tier: AsteroidTier = isRush
    ? roll < 0.18
      ? 'large'
      : roll < 0.52
        ? 'medium'
        : 'small'
    : roll < largeChance
      ? 'large'
      : roll < largeChance + mediumChance
        ? 'medium'
        : 'small';

  const r =
    tier === 'large'
      ? 28 + rng() * 9
      : tier === 'medium'
        ? 18 + rng() * 6
        : 11 + rng() * 4.5;

  const maxHp = tier === 'large' ? (wave >= 4 ? 4 : 3) : tier === 'medium' ? 2 : 1;
  const sideCount = tier === 'large' ? 10 : tier === 'medium' ? 8 : 7;
  const verts: number[] = [];
  for (let i = 0; i < sideCount; i++) {
    verts.push(0.78 + rng() * 0.28);
  }

  const craterCount = tier === 'large' ? 3 : tier === 'medium' ? 2 : 1;
  const craters: Array<{ox: number; oy: number; cr: number}> = [];
  for (let i = 0; i < craterCount; i++) {
    const ca = rng() * Math.PI * 2;
    const cd = rng() * 0.42;
    craters.push({
      ox: Math.cos(ca) * cd,
      oy: Math.sin(ca) * cd,
      cr: 0.14 + rng() * 0.12,
    });
  }

  const baseColor =
    tier === 'large' ? '#4C1D3D' : tier === 'medium' ? '#2E2554' : '#24344D';
  const rimColor =
    tier === 'large' ? '#FB7185' : tier === 'medium' ? '#A78BFA' : '#38BDF8';

  const baseVy =
    tier === 'large'
      ? 88 + difficulty * 60 + wave * 11
      : tier === 'medium'
        ? 135 + difficulty * 88 + wave * 15
        : 175 + difficulty * 115 + wave * 18;

  const vy = (baseVy + rng() * 42) * (isRush ? 1.18 : 1);
  const vx = (rng() - 0.5) * (46 + difficulty * 55 + wave * 8);
  const x = r + 14 + rng() * (W - (r + 14) * 2);
  const y = -r - 16;

  return {
    x,
    y,
    prevX: x,
    prevY: y,
    r,
    vy,
    vx,
    hp: maxHp,
    maxHp,
    tier,
    angle: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * (tier === 'large' ? 1.6 : tier === 'medium' ? 2.6 : 4.2),
    hitFlash: 0,
    verts,
    craters,
    baseColor,
    rimColor,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function CosmicDodgeCanvas({
  lang,
  mode = 'campaign',
  campaignLevel = 1,
  bestScore,
  muted,
  onGameOver,
  onCampaignWin,
}: CosmicDodgeCanvasProps) {
  const isAr = lang === 'ar';
  const targetSeconds = mode === 'campaign' ? getSurvivalSeconds(campaignLevel) : 0;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasSizeRef = useRef({cssW: W, cssH: H, dpr: 1});
  const starsRef = useRef<BgStar[]>(createStarfield());

  const [phase, setPhase] = useState<ArcadePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [wave, setWave] = useState(1);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [destroyed, setDestroyed] = useState(0);
  const [shields, setShields] = useState(3);
  const [twinTime, setTwinTime] = useState(0);
  const [magnetTime, setMagnetTime] = useState(0);
  const [barrierTime, setBarrierTime] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const phaseRef = useRef<ArcadePhase>('IDLE');
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const isArRef = useRef(isAr);
  isArRef.current = isAr;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;
  const rngRef = useRef<() => number>(createSeededRandom(campaignLevel, 606));

  const keysRef = useRef({left: false, right: false, up: false, down: false});
  const pointerRef = useRef<{
    active: boolean;
    pointerId: number | null;
    pointerType: string;
    startClientX: number;
    startClientY: number;
    startShipX: number;
    startShipY: number;
    targetX: number;
    targetY: number;
  }>({
    active: false,
    pointerId: null,
    pointerType: 'mouse',
    startClientX: 0,
    startClientY: 0,
    startShipX: W / 2,
    startShipY: H - 72,
    targetX: W / 2,
    targetY: H - 72,
  });

  const stateRef = useRef({
    shipX: W / 2,
    shipY: H - 72,
    prevShipX: W / 2,
    prevShipY: H - 72,
    shipVx: 0,
    shipVy: 0,
    shipTilt: 0,
    muzzleFlash: 0,
    lasers: [] as LaserBolt[],
    asteroids: [] as Asteroid[],
    powerUps: [] as PowerUp[],
    crystals: [] as StarCrystal[],
    sparks: [] as Spark[],
    rings: [] as ShockRing[],
    callouts: [] as FloatingCallout[],
    particles: [] as JuiceParticle[],
    shake: createShakeState(),
    shakeOX: 0,
    shakeOY: 0,
    hitstop: 0,
    screenFlash: 0,
    screenFlashColor: '#38BDF8',
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    fireTimer: 0.14,
    spawnTimer: 0.45,
    powerUpTimer: 7.5,
    rushTimer: 0,
    nextRushAt: 18,
    elapsed: 0,
    score: 0,
    destroyed: 0,
    wave: 1,
    shields: 3,
    invulnTimer: 0,
    twinTimer: 0,
    magnetTimer: 0,
    barrierTimer: 0,
    hudTick: 0,
  });

  const clearInputs = useCallback(() => {
    keysRef.current.left = false;
    keysRef.current.right = false;
    keysRef.current.up = false;
    keysRef.current.down = false;
    pointerRef.current.active = false;
    pointerRef.current.pointerId = null;
  }, []);

  const resetWorld = useCallback(() => {
    rngRef.current = createSeededRandom(mode === 'campaign' ? campaignLevel : 888, 606);
    clearInputs();
    stateRef.current = {
      shipX: W / 2,
      shipY: H - 72,
      prevShipX: W / 2,
      prevShipY: H - 72,
      shipVx: 0,
      shipVy: 0,
      shipTilt: 0,
      muzzleFlash: 0,
      lasers: [],
      asteroids: [],
      powerUps: [],
      crystals: [],
      sparks: [],
      rings: [],
      callouts: [],
      particles: [],
      shake: createShakeState(),
      shakeOX: 0,
      shakeOY: 0,
      hitstop: 0,
      screenFlash: 0,
      screenFlashColor: '#38BDF8',
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      fireTimer: 0.12,
      spawnTimer: 0.42,
      powerUpTimer: 6.8,
      rushTimer: 0,
      nextRushAt: 18,
      elapsed: 0,
      score: 0,
      destroyed: 0,
      wave: 1,
      shields: 3,
      invulnTimer: 0,
      twinTimer: 0,
      magnetTimer: 0,
      barrierTimer: 0,
      hudTick: 0,
    };
    setScore(0);
    setElapsedSec(0);
    setWave(1);
    setCombo(0);
    setMaxCombo(0);
    setDestroyed(0);
    setShields(3);
    setTwinTime(0);
    setMagnetTime(0);
    setBarrierTime(0);
    setIsNewBest(false);
  }, [campaignLevel, clearInputs, mode]);

  const addSparks = (
    x: number,
    y: number,
    color: string,
    count: number,
    minSpeed: number,
    maxSpeed: number
  ) => {
    const sparks = stateRef.current.sparks;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = minSpeed + Math.random() * (maxSpeed - minSpeed);
      const maxLife = 0.22 + Math.random() * 0.28;
      sparks.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: maxLife,
        maxLife,
        color: i % 3 === 0 ? '#FFFFFF' : color,
        size: 1.6 + Math.random() * 1.8,
      });
    }
    if (sparks.length > MAX_SPARKS) {
      sparks.splice(0, sparks.length - MAX_SPARKS);
    }
  };

  const addRing = (x: number, y: number, r: number, maxR: number, color: string, lineWidth = 3) => {
    const rings = stateRef.current.rings;
    rings.push({x, y, r, maxR, life: 0.34, maxLife: 0.34, color, lineWidth});
    if (rings.length > MAX_RINGS) rings.shift();
  };

  const addCallout = (x: number, y: number, text: string, color: string, scale = 1) => {
    const callouts = stateRef.current.callouts;
    callouts.push({
      x: Math.max(48, Math.min(W - 48, x)),
      y: Math.max(32, Math.min(H - 28, y)),
      vy: -52,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      scale,
    });
    if (callouts.length > MAX_CALLOUTS) callouts.shift();
  };

  // Sync canvas backing resolution with DPR cap (max 2) + ResizeObserver
  const syncCanvasResolution = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(120, Math.round(rect.width));
    const cssH = Math.max(120, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    canvasSizeRef.current = {cssW, cssH, dpr};
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = stateRef.current;
    const palette = getBiomePalette(campaignLevel + Math.floor((s.wave - 1) * 3));
    const skin = getActiveSkin();
    const streak = getStreakInfo(s.combo);

    const sx = canvas.width / W;
    const sy = canvas.height / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);

    ctx.save();
    if (s.shakeOX !== 0 || s.shakeOY !== 0) {
      ctx.translate(s.shakeOX, s.shakeOY);
    }

    // 1. Deep multi-layer space background (zero shadowBlur!)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#020513');
    bgGrad.addColorStop(0.55, palette.midColor);
    bgGrad.addColorStop(1, '#050819');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-24, -24, W + 48, H + 48);

    // Nebula cloud glow 1 (upper left)
    const n1x = W * 0.22 + Math.sin(s.elapsed * 0.25) * 35;
    const n1y = H * 0.26 + Math.cos(s.elapsed * 0.22) * 18;
    const neb1 = ctx.createRadialGradient(n1x, n1y, 10, n1x, n1y, 260);
    neb1.addColorStop(0, s.rushTimer > 0 ? 'rgba(244, 63, 94, 0.20)' : 'rgba(56, 189, 248, 0.16)');
    neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, W, H);

    // Nebula cloud glow 2 (lower right)
    const n2x = W * 0.78 + Math.cos(s.elapsed * 0.28) * 30;
    const n2y = H * 0.72 + Math.sin(s.elapsed * 0.2) * 20;
    const neb2 = ctx.createRadialGradient(n2x, n2y, 10, n2x, n2y, 250);
    neb2.addColorStop(0, 'rgba(168, 85, 247, 0.18)');
    neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, W, H);

    // Subtle distant planet rim for deep horizon feel
    const planetY = H + 215 + Math.sin(s.elapsed * 0.12) * 4;
    const planetGrad = ctx.createRadialGradient(W * 0.5, planetY - 120, 40, W * 0.5, planetY, 340);
    planetGrad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    planetGrad.addColorStop(0.58, 'rgba(30, 41, 89, 0.35)');
    planetGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.9)');
    planetGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = planetGrad;
    ctx.beginPath();
    ctx.arc(W * 0.5, planetY, 340, Math.PI, Math.PI * 2);
    ctx.fill();

    // 2. Parallax 3-layer starfield with speed streaks
    const warpMult = streak.isFever ? 1.55 : s.rushTimer > 0 ? 1.4 : 1;
    for (const st of starsRef.current) {
      const twinkle = 0.7 + 0.3 * Math.sin(s.elapsed * (st.layer + 1.5) + st.twinklePhase);
      ctx.globalAlpha = st.alpha * twinkle;
      if (st.layer === 2 && (streak.isFever || s.rushTimer > 0)) {
        ctx.strokeStyle = streak.isFever ? '#E0F2FE' : '#FDE68A';
        ctx.lineWidth = st.size * 0.75;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x, st.y - (8 + warpMult * 7));
        ctx.stroke();
      } else {
        ctx.fillStyle = st.layer === 0 ? '#CBD5E1' : st.layer === 1 ? '#E0F2FE' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 3. Magnet field ring around ship (drawn behind entities)
    if (s.magnetTimer > 0) {
      const pulse = (s.elapsed * 2.2) % 1;
      const rad = 36 + pulse * 105;
      ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - pulse) * 0.42})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(s.shipX, s.shipY, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Bonus star crystals
    for (const cr of s.crystals) {
      ctx.save();
      ctx.translate(cr.x, cr.y);
      ctx.rotate(cr.rot);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, cr.r * 1.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(0, -cr.r);
      ctx.lineTo(cr.r * 0.72, 0);
      ctx.lineTo(0, cr.r);
      ctx.lineTo(-cr.r * 0.72, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.moveTo(0, -cr.r * 0.55);
      ctx.lineTo(cr.r * 0.35, 0);
      ctx.lineTo(0, cr.r * 0.55);
      ctx.lineTo(-cr.r * 0.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Power-Up capsules
    for (const pu of s.powerUps) {
      const bob = Math.sin(s.elapsed * 5 + pu.phase) * 3;
      const py = pu.y + bob;
      const mainCol =
        pu.kind === 'shield' ? '#38BDF8' : pu.kind === 'twin' ? '#FACC15' : '#2DD4BF';
      const bgCol =
        pu.kind === 'shield'
          ? 'rgba(56, 189, 248, 0.25)'
          : pu.kind === 'twin'
            ? 'rgba(250, 204, 21, 0.26)'
            : 'rgba(45, 212, 191, 0.25)';

      ctx.save();
      ctx.translate(pu.x, py);

      // Outer pulsing halo
      const haloR = pu.r * (1.45 + Math.sin(s.elapsed * 6 + pu.phase) * 0.14);
      ctx.fillStyle = bgCol;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Hex badge
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const hx = Math.cos(ang) * pu.r;
        const hy = Math.sin(ang) * pu.r;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Distinct vector icon
      ctx.fillStyle = mainCol;
      ctx.strokeStyle = mainCol;
      if (pu.kind === 'shield') {
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(6.5, -4);
        ctx.lineTo(5.5, 2.5);
        ctx.lineTo(0, 7.5);
        ctx.lineTo(-5.5, 2.5);
        ctx.lineTo(-6.5, -4);
        ctx.closePath();
        ctx.fill();
      } else if (pu.kind === 'twin') {
        ctx.fillRect(-5.5, -7, 3.2, 14);
        ctx.fillRect(2.3, -7, 3.2, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-4.6, -6, 1.4, 11);
        ctx.fillRect(3.2, -6, 1.4, 11);
      } else {
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -1, 5.5, Math.PI, 0, false);
        ctx.lineTo(5.5, 6);
        ctx.moveTo(-5.5, -1);
        ctx.lineTo(-5.5, 6);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-6.8, 4.2, 2.6, 2.5);
        ctx.fillRect(4.2, 4.2, 2.6, 2.5);
      }

      ctx.restore();
    }

    // 6. Lasers (glow capsule + hot white core)
    for (const l of s.lasers) {
      const glow = l.twin ? 'rgba(250, 204, 21, 0.36)' : 'rgba(56, 189, 248, 0.36)';
      const body = streak.isFever ? '#FACC15' : l.twin ? '#FDE047' : skin.primary;
      ctx.fillStyle = glow;
      ctx.fillRect(l.x - 5, l.y - 18, 10, 22);
      ctx.fillStyle = body;
      ctx.fillRect(l.x - 2.3, l.y - 15, 4.6, 17);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(l.x - 1, l.y - 13, 2, 12);
    }

    // 7. Asteroids (varied jagged polygons, craters, rim shading, armor crack + HP bar)
    for (const a of s.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);

      // Soft ambient threat halo for large asteroids (zero shadowBlur!)
      if (a.tier === 'large') {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, a.r * 1.32, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.rotate(a.angle);

      // Polygon shape
      ctx.beginPath();
      const count = a.verts.length;
      for (let i = 0; i < count; i++) {
        const ang = (i * Math.PI * 2) / count;
        const rad = a.r * a.verts[i];
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      // Lit rock gradient
      if (a.hitFlash > 0) {
        ctx.fillStyle = '#FFFFFF';
      } else {
        const rGrad = ctx.createRadialGradient(-a.r * 0.3, -a.r * 0.3, 2, 0, 0, a.r * 1.05);
        rGrad.addColorStop(0, a.rimColor);
        rGrad.addColorStop(0.32, a.baseColor);
        rGrad.addColorStop(1, '#0B1021');
        ctx.fillStyle = rGrad;
      }
      ctx.fill();

      ctx.strokeStyle = a.hitFlash > 0 ? '#FFFFFF' : a.rimColor;
      ctx.lineWidth = a.tier === 'large' ? 2.2 : 1.5;
      ctx.stroke();

      // Craters for depth
      if (a.hitFlash <= 0) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        for (const cr of a.craters) {
          ctx.beginPath();
          ctx.arc(cr.ox * a.r, cr.oy * a.r, cr.cr * a.r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Glowing fracture cracks when damaged
        if (a.hp < a.maxHp) {
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-a.r * 0.42, -a.r * 0.15);
          ctx.lineTo(-a.r * 0.05, a.r * 0.08);
          ctx.lineTo(a.r * 0.35, -a.r * 0.18);
          if (a.hp <= a.maxHp - 2) {
            ctx.moveTo(-a.r * 0.05, a.r * 0.08);
            ctx.lineTo(a.r * 0.18, a.r * 0.45);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      // Clear mini HP bar for multi-HP asteroids when damaged or large
      if (a.maxHp > 1 && (a.tier === 'large' || a.hp < a.maxHp)) {
        const bw = Math.max(28, a.r * 1.4);
        const bh = 4.5;
        const bx = -bw / 2;
        const by = -a.r - 12;
        const ratio = Math.max(0, a.hp / a.maxHp);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
        drawRoundedRect(ctx, bx - 1, by - 1, bw + 2, bh + 2, 3);
        ctx.fill();
        ctx.fillStyle = ratio > 0.5 ? '#34D399' : ratio > 0.25 ? '#FACC15' : '#FB7185';
        drawRoundedRect(ctx, bx, by, Math.max(3, bw * ratio), bh, 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // 8. Shockwave rings
    for (const rg of s.rings) {
      const t = Math.max(0, rg.life / rg.maxLife);
      ctx.globalAlpha = t * 0.85;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1, rg.lineWidth * t);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 9. Spacecraft (detailed sleek fighter with banking, dual thrusters & glow)
    const blinkSkip = s.invulnTimer > 0 && Math.floor(s.invulnTimer * 18) % 2 === 1;
    if (!blinkSkip) {
      ctx.save();
      ctx.translate(s.shipX, s.shipY);
      ctx.rotate(s.shipTilt);

      // Thruster plasma glow halo (dual engines)
      const thrustBoost = Math.max(0, -s.shipVy / 320);
      const flameLen = 13 + Math.sin(s.elapsed * 42) * 3.8 + thrustBoost * 8 + (streak.isFever ? 5 : 0);
      const flameColor = streak.isFever ? '#FACC15' : '#38BDF8';
      const flameInner = '#FFFFFF';

      for (const ex of [-9, 9]) {
        ctx.fillStyle = streak.isFever ? 'rgba(250, 204, 21, 0.26)' : 'rgba(56, 189, 248, 0.26)';
        ctx.beginPath();
        ctx.arc(ex, SHIP_H / 2 - 4, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = flameColor;
        ctx.beginPath();
        ctx.moveTo(ex - 4.5, SHIP_H / 2 - 5);
        ctx.lineTo(ex + 4.5, SHIP_H / 2 - 5);
        ctx.lineTo(ex, SHIP_H / 2 + flameLen);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = flameInner;
        ctx.beginPath();
        ctx.moveTo(ex - 2, SHIP_H / 2 - 5);
        ctx.lineTo(ex + 2, SHIP_H / 2 - 5);
        ctx.lineTo(ex, SHIP_H / 2 + flameLen * 0.58);
        ctx.closePath();
        ctx.fill();
      }

      // Twin wing cannons
      ctx.fillStyle = s.twinTimer > 0 ? '#FACC15' : '#64748B';
      ctx.fillRect(-17, -2, 3.8, 12);
      ctx.fillRect(13.2, -2, 3.8, 12);

      // Muzzle flashes
      if (s.muzzleFlash > 0) {
        const mfAlpha = Math.min(1, s.muzzleFlash * 12);
        ctx.globalAlpha = mfAlpha;
        ctx.fillStyle = s.twinTimer > 0 ? '#FEF08A' : '#E0F2FE';
        if (s.twinTimer > 0) {
          ctx.beginPath();
          ctx.arc(-15, -5, 5.5, 0, Math.PI * 2);
          ctx.arc(15, -5, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, -SHIP_H / 2 - 4, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Outer swept wings
      const wingGrad = ctx.createLinearGradient(-SHIP_W / 2, 0, SHIP_W / 2, 0);
      wingGrad.addColorStop(0, '#0F172A');
      wingGrad.addColorStop(0.5, skin.primary);
      wingGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.moveTo(0, -SHIP_H / 2 - 2);
      ctx.lineTo(10, -2);
      ctx.lineTo(SHIP_W / 2 + 4, SHIP_H / 2 - 6);
      ctx.lineTo(SHIP_W / 2 - 4, SHIP_H / 2 + 1);
      ctx.lineTo(8, SHIP_H / 2 - 7);
      ctx.lineTo(-8, SHIP_H / 2 - 7);
      ctx.lineTo(-SHIP_W / 2 + 4, SHIP_H / 2 + 1);
      ctx.lineTo(-SHIP_W / 2 - 4, SHIP_H / 2 - 6);
      ctx.lineTo(-10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = streak.isFever ? '#FDE047' : 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Inner metallic hull
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(0, -SHIP_H / 2 + 1);
      ctx.lineTo(8, 2);
      ctx.lineTo(6, SHIP_H / 2 - 7);
      ctx.lineTo(-6, SHIP_H / 2 - 7);
      ctx.lineTo(-8, 2);
      ctx.closePath();
      ctx.fill();

      // Cockpit glass canopy
      const canopyGrad = ctx.createLinearGradient(-4, -10, 4, 4);
      canopyGrad.addColorStop(0, '#E0F2FE');
      canopyGrad.addColorStop(0.45, '#0EA5E9');
      canopyGrad.addColorStop(1, '#082F49');
      ctx.fillStyle = canopyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -3, 4.8, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.ellipse(-1.4, -6.2, 1.4, 3.6, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // Active energy barrier bubble
      if (s.barrierTimer > 0 || s.invulnTimer > 0) {
        const bPulse = 0.7 + 0.3 * Math.sin(s.elapsed * 12);
        const shieldColor = s.barrierTimer > 0 ? 'rgba(56, 189, 248,' : 'rgba(251, 113, 133,';
        ctx.strokeStyle = `${shieldColor}${0.82 * bPulse})`;
        ctx.fillStyle = `${shieldColor}${0.14 * bPulse})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    // 10. Particles & hot directional spark streaks (ACTIVE sparks system!)
    drawParticles(ctx, s.particles);

    if (s.sparks.length > 0) {
      ctx.lineCap = 'round';
      for (const sp of s.sparks) {
        const a = Math.max(0, sp.life / sp.maxLife);
        ctx.globalAlpha = a;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = sp.size * (0.5 + a * 0.6);
        ctx.beginPath();
        ctx.moveTo(sp.prevX, sp.prevY);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 11. Floating callouts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of s.callouts) {
      const a = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
      ctx.globalAlpha = a;
      const fs = Math.round(14 * c.scale);
      ctx.font = `900 ${fs}px system-ui, -apple-system, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.globalAlpha = 1;

    // 12. Subtle impact flash
    if (s.screenFlash > 0.01) {
      ctx.fillStyle = s.screenFlashColor;
      ctx.globalAlpha = s.screenFlash;
      ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }, [campaignLevel]);

  // ResizeObserver & initial DPR sync
  useEffect(() => {
    const el = hostRef.current;
    syncCanvasResolution();
    drawFrame();
    if (!el) return;

    const ro = new ResizeObserver(() => {
      syncCanvasResolution();
      drawFrame();
    });
    ro.observe(el);
    window.addEventListener('resize', syncCanvasResolution);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncCanvasResolution);
    };
  }, [drawFrame, isFullscreen, syncCanvasResolution]);

  const startGame = useCallback(() => {
    resetWorld();
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [resetWorld]);

  // Pointer controls:
  // - Touch: relative drag offset so your finger NEVER hides the ship!
  // - Mouse: ONLY moves ship while primary button is held down (no hover drift!).
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (phaseRef.current !== 'PLAYING') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      e.currentTarget.setPointerCapture?.(e.pointerId);
      const s = stateRef.current;
      const p = pointerRef.current;
      p.active = true;
      p.pointerId = e.pointerId;
      p.pointerType = e.pointerType;
      p.startClientX = e.clientX;
      p.startClientY = e.clientY;
      p.startShipX = s.shipX;
      p.startShipY = s.shipY;
      p.targetX = s.shipX;
      p.targetY = s.shipY;
    },
    []
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerRef.current;
    if (!p.active || p.pointerId !== e.pointerId || phaseRef.current !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const gain = p.pointerType === 'touch' ? 1.18 : 1.0;
    const dx = ((e.clientX - p.startClientX) * W * gain) / rect.width;
    const dy = ((e.clientY - p.startClientY) * H * gain) / rect.height;

    p.targetX = Math.max(SHIP_W / 2 + 8, Math.min(W - SHIP_W / 2 - 8, p.startShipX + dx));
    p.targetY = Math.max(46, Math.min(H - SHIP_H / 2 - 12, p.startShipY + dy));
  }, []);

  const endPointerDrag = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerRef.current.pointerId === e.pointerId) {
      pointerRef.current.active = false;
      pointerRef.current.pointerId = null;
    }
  }, []);

  // Keyboard, blur & visibilitychange cleanup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        keysRef.current.up = true;
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keysRef.current.down = true;
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      } else if (e.code === 'KeyP') {
        if (phaseRef.current === 'PLAYING') {
          clearInputs();
          setPhase('PAUSED');
        } else if (phaseRef.current === 'PAUSED') {
          setPhase('PLAYING');
        }
      } else if (e.code === 'Escape' && isFullscreen) {
        clearInputs();
        setIsFullscreen(false);
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
    };

    const onBlur = () => {
      clearInputs();
      if (phaseRef.current === 'PLAYING') {
        setPhase('PAUSED');
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        clearInputs();
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clearInputs, isFullscreen]);

  // Fixed-Timestep Simulation Loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let finished = false;

    const spawnPowerUp = (x: number, y: number, rng: () => number) => {
      const s = stateRef.current;
      const roll = rng();
      const kind: PowerUpKind =
        roll < 0.34 ? 'twin' : roll < 0.67 ? 'magnet' : 'shield';
      s.powerUps.push({
        x: Math.max(30, Math.min(W - 30, x)),
        y,
        vx: (rng() - 0.5) * 24,
        vy: 88,
        r: 14,
        kind,
        phase: rng() * Math.PI * 2,
        life: 12,
      });
    };

    const stepPhysics = (dt: number) => {
      const s = stateRef.current;
      const rng = rngRef.current;

      // Shake & flash decay ALWAYS run in fixed physics time
      const sh = updateShake(s.shake, dt);
      s.shakeOX = sh.ox;
      s.shakeOY = sh.oy;
      s.screenFlash = Math.max(0, s.screenFlash - dt * 1.9);
      s.muzzleFlash = Math.max(0, s.muzzleFlash - dt);

      // Update starfield parallax even during brief hitstop
      const streakNow = getStreakInfo(s.combo);
      const starSpeedScale = streakNow.isFever ? 1.55 : s.rushTimer > 0 ? 1.38 : 1;
      for (const st of starsRef.current) {
        st.y += st.speed * starSpeedScale * dt;
        if (st.y > H + 12) {
          st.y = -10;
          st.x = Math.random() * W;
        }
      }

      if (s.hitstop > 0) {
        s.hitstop = Math.max(0, s.hitstop - dt);
        return;
      }

      s.elapsed += dt;
      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      if (s.twinTimer > 0) s.twinTimer = Math.max(0, s.twinTimer - dt);
      if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - dt);
      if (s.barrierTimer > 0) s.barrierTimer = Math.max(0, s.barrierTimer - dt);
      if (s.rushTimer > 0) s.rushTimer = Math.max(0, s.rushTimer - dt);

      if (s.combo > 0) {
        s.comboTimer -= dt;
        if (s.comboTimer <= 0) {
          s.combo = 0;
          s.comboTimer = 0;
        }
      }

      // Periodic Meteor Rush mini-event
      if (s.elapsed >= s.nextRushAt) {
        s.rushTimer = 5.5;
        s.nextRushAt = s.elapsed + 24;
        addCallout(
          W / 2,
          82,
          isArRef.current ? 'عاصفة نيازك!' : 'METEOR RUSH!',
          '#FB7185',
          1.35
        );
      }

      updateParticles(s.particles, dt);

      // Move ship cleanly (normalized keyboard vector OR smooth relative pointer drag)
      s.prevShipX = s.shipX;
      s.prevShipY = s.shipY;

      const shipSpeed = 395;
      let moveX = 0;
      let moveY = 0;
      if (keysRef.current.left) moveX -= 1;
      if (keysRef.current.right) moveX += 1;
      if (keysRef.current.up) moveY -= 1;
      if (keysRef.current.down) moveY += 1;

      if (moveX !== 0 || moveY !== 0) {
        const inv = 1 / Math.hypot(moveX, moveY); // Normalized diagonal velocity!
        const targetVx = moveX * inv * shipSpeed;
        const targetVy = moveY * inv * shipSpeed;
        const blend = Math.min(1, dt * 16);
        s.shipVx += (targetVx - s.shipVx) * blend;
        s.shipVy += (targetVy - s.shipVy) * blend;
        s.shipX += s.shipVx * dt;
        s.shipY += s.shipVy * dt;
        pointerRef.current.targetX = s.shipX;
        pointerRef.current.targetY = s.shipY;
      } else if (pointerRef.current.active) {
        const dx = pointerRef.current.targetX - s.shipX;
        const dy = pointerRef.current.targetY - s.shipY;
        const follow = Math.min(1, dt * 20);
        const maxStep = 640 * dt;
        let stepX = dx * follow;
        let stepY = dy * follow;
        const stepLen = Math.hypot(stepX, stepY);
        if (stepLen > maxStep) {
          stepX = (stepX / stepLen) * maxStep;
          stepY = (stepY / stepLen) * maxStep;
        }
        s.shipX += stepX;
        s.shipY += stepY;
        s.shipVx = stepX / dt;
        s.shipVy = stepY / dt;
      } else {
        const damp = Math.exp(-14 * dt);
        s.shipVx *= damp;
        s.shipVy *= damp;
        s.shipX += s.shipVx * dt;
        s.shipY += s.shipVy * dt;
      }

      s.shipX = Math.max(SHIP_W / 2 + 8, Math.min(W - SHIP_W / 2 - 8, s.shipX));
      s.shipY = Math.max(46, Math.min(H - SHIP_H / 2 - 12, s.shipY));

      const targetTilt = Math.max(-0.28, Math.min(0.28, s.shipVx / 1150));
      s.shipTilt += (targetTilt - s.shipTilt) * Math.min(1, dt * 14);

      const difficulty = Math.min(1, (campaignLevel - 1) / 149);

      // Auto-fire (Single or Twin Laser)
      s.fireTimer -= dt;
      if (s.fireTimer <= 0) {
        const twin = s.twinTimer > 0;
        const speed = -620;
        if (twin) {
          s.lasers.push(
            {x: s.shipX - 13, y: s.shipY - 12, prevX: s.shipX - 13, prevY: s.shipY - 12, vx: 0, vy: speed, twin: true},
            {x: s.shipX + 13, y: s.shipY - 12, prevX: s.shipX + 13, prevY: s.shipY - 12, vx: 0, vy: speed, twin: true}
          );
          s.fireTimer = Math.max(0.11, 0.165 - s.wave * 0.006);
        } else {
          s.lasers.push({
            x: s.shipX,
            y: s.shipY - SHIP_H / 2,
            prevX: s.shipX,
            prevY: s.shipY - SHIP_H / 2,
            vx: 0,
            vy: speed,
            twin: false,
          });
          s.fireTimer = Math.max(0.12, 0.19 - s.wave * 0.007);
        }
        s.muzzleFlash = 0.06;
        playArcadeLaser(mutedRef.current);
      }

      // Spawn asteroids
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.asteroids.push(makeAsteroid(rng, s.wave, difficulty, s.rushTimer > 0));
        const baseInterval = Math.max(0.19, 0.66 - difficulty * 0.24 - s.wave * 0.032);
        s.spawnTimer = s.rushTimer > 0 ? baseInterval * 0.68 : baseInterval;
      }

      // Periodic power-up drop
      s.powerUpTimer -= dt;
      if (s.powerUpTimer <= 0) {
        spawnPowerUp(48 + rng() * (W - 96), -20, rng);
        s.powerUpTimer = 9.5 + rng() * 5.0;
      }

      // Move lasers
      for (const l of s.lasers) {
        l.prevX = l.x;
        l.prevY = l.y;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
      }

      // Move asteroids + Swept Laser Collision
      for (const a of s.asteroids) {
        a.prevX = a.x;
        a.prevY = a.y;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.angle += a.spin * dt;
        if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - dt);

        if (a.x < a.r + 4) {
          a.x = a.r + 4;
          a.vx = Math.abs(a.vx);
        } else if (a.x > W - a.r - 4) {
          a.x = W - a.r - 4;
          a.vx = -Math.abs(a.vx);
        }

        // Laser swept segment vs asteroid circle
        for (let li = s.lasers.length - 1; li >= 0; li--) {
          const l = s.lasers[li];
          const hitR = a.r + 5.5;
          if (pointToSegmentDistSq(a.x, a.y, l.prevX, l.prevY, l.x, l.y) <= hitR * hitR) {
            s.lasers.splice(li, 1);
            a.hp -= 1;
            a.hitFlash = 0.085;
            addSparks(l.x, l.y, a.rimColor, 6, 90, 220);

            if (a.hp <= 0) {
              s.destroyed += 1;
              s.combo += 1;
              s.comboTimer = 2.6;
              if (s.combo > s.maxCombo) s.maxCombo = s.combo;

              const stInfo = getStreakInfo(s.combo);
              const basePts = a.tier === 'large' ? 45 : a.tier === 'medium' ? 25 : 15;
              const gained = (basePts + s.wave * 4) * stInfo.mult;
              s.score += gained;

              // Streak milestone reward moments
              if (s.combo === 4 || s.combo === 8 || s.combo === 14) {
                const bonus = s.combo === 14 ? 120 : s.combo === 8 ? 60 : 30;
                s.score += bonus;
                addCallout(
                  a.x,
                  a.y - 18,
                  `${isArRef.current ? stInfo.labelAr : stInfo.labelEn} +${bonus}!`,
                  stInfo.color,
                  1.22
                );
                addRing(a.x, a.y, a.r * 0.6, a.r * 2.9, stInfo.color, 3.5);
              } else {
                addCallout(a.x, a.y - 10, `+${gained}`, stInfo.isFever ? stInfo.color : '#E0F2FE', a.tier === 'large' ? 1.15 : 0.92);
              }

              // Drops from large / medium asteroids
              if (a.tier === 'large') {
                s.hitstop = 0.028;
                triggerShake(s.shake, 7.5);
                addRing(a.x, a.y, a.r * 0.5, a.r * 2.3, '#FB7185', 3.5);
                addSparks(a.x, a.y, '#FDE047', 16, 110, 310);
                spawnBurst(s.particles, a.x, a.y, a.rimColor, 18, 250, 'star', 0);
                for (let ci = 0; ci < 2; ci++) {
                  s.crystals.push({
                    x: a.x + (ci === 0 ? -8 : 8),
                    y: a.y,
                    vx: (rng() - 0.5) * 90,
                    vy: 50 + rng() * 35,
                    r: 8,
                    rot: rng() * Math.PI,
                    life: 9,
                  });
                }
                if (rng() < 0.24) {
                  spawnPowerUp(a.x, a.y, rng);
                }
              } else {
                triggerShake(s.shake, a.tier === 'medium' ? 4.2 : 2.6);
                addRing(a.x, a.y, a.r * 0.4, a.r * 1.9, a.rimColor, 2.5);
                addSparks(a.x, a.y, a.rimColor, 9, 85, 220);
                spawnBurst(s.particles, a.x, a.y, a.rimColor, 10, 200, 'spark', 0);
                if (a.tier === 'medium' && rng() < 0.35) {
                  s.crystals.push({
                    x: a.x,
                    y: a.y,
                    vx: (rng() - 0.5) * 60,
                    vy: 60 + rng() * 30,
                    r: 7,
                    rot: rng() * Math.PI,
                    life: 8.5,
                  });
                }
              }

              // Escalate wave every 12 asteroids
              const nextWave = 1 + Math.floor(s.destroyed / 12);
              if (nextWave > s.wave) {
                s.wave = nextWave;
                addCallout(
                  W / 2,
                  H * 0.24,
                  isArRef.current ? `الموجة ${nextWave}!` : `WAVE ${nextWave}!`,
                  '#38BDF8',
                  1.42
                );
                addRing(s.shipX, s.shipY, 24, 150, '#38BDF8', 2.8);
              }
              playArcadeStar(mutedRef.current);
            } else {
              // Armor hit feedback
              triggerShake(s.shake, 1.8);
              playArcadeHit(mutedRef.current);
            }
            break;
          }
        }

        // Ship vs asteroid swept collision
        if (a.hp > 0 && s.invulnTimer <= 0 && s.barrierTimer <= 0) {
          if (
            sweptCircleHit(
              s.prevShipX,
              s.prevShipY,
              s.shipX,
              s.shipY,
              a.prevX,
              a.prevY,
              a.x,
              a.y,
              a.r * 0.88 + SHIP_HIT_R
            )
          ) {
            a.hp = 0;
            s.shields -= 1;
            s.combo = 0;
            s.comboTimer = 0;
            s.invulnTimer = 1.35;
            s.hitstop = 0.042;
            s.screenFlash = 0.24;
            s.screenFlashColor = '#FB7185';
            triggerShake(s.shake, 13);
            addRing(s.shipX, s.shipY, 16, 86, '#FB7185', 4);
            addSparks(s.shipX, s.shipY, '#FB7185', 18, 120, 320);
            spawnBurst(s.particles, s.shipX, s.shipY, '#FB7185', 22, 260, 'spark', 0);
            playArcadeHit(mutedRef.current);

            if (s.shields <= 0) {
              s.shakeOX = 0;
              s.shakeOY = 0;
              syncHudSnapshot();
              drawFrame();
              const newRecord = onGameOverRef.current(s.score);
              setIsNewBest(newRecord);
              clearInputs();
              setIsFullscreen(false);
              setPhase('GAMEOVER');
              finished = true;
              return;
            }
          }
        } else if (a.hp > 0 && s.barrierTimer > 0) {
          // Energy barrier shatters asteroids on contact!
          if (
            sweptCircleHit(
              s.prevShipX,
              s.prevShipY,
              s.shipX,
              s.shipY,
              a.prevX,
              a.prevY,
              a.x,
              a.y,
              a.r * 0.9 + 27
            )
          ) {
            a.hp = 0;
            s.destroyed += 1;
            s.score += 30;
            triggerShake(s.shake, 4.5);
            addRing(a.x, a.y, a.r * 0.5, a.r * 2.1, '#38BDF8', 3);
            addSparks(a.x, a.y, '#38BDF8', 12, 95, 250);
            playArcadeStar(mutedRef.current);
          }
        }
      }

      // Filter off-screen / destroyed objects cleanly
      s.lasers = s.lasers.filter((l) => l.y > -24);
      s.asteroids = s.asteroids.filter((a) => a.hp > 0 && a.y < H + a.r + 24);

      // Move & collect Power-Ups (with magnet attraction!)
      for (let i = s.powerUps.length - 1; i >= 0; i--) {
        const pu = s.powerUps[i];
        pu.life -= dt;
        const dx = s.shipX - pu.x;
        const dy = s.shipY - pu.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (s.magnetTimer > 0 && dist < 240) {
          const pull = 360 * dt;
          pu.x += (dx / dist) * pull;
          pu.y += (dy / dist) * pull;
        } else {
          pu.x += pu.vx * dt;
          pu.y += pu.vy * dt;
        }

        if (dist <= pu.r + SHIP_HIT_R + 10) {
          if (pu.kind === 'shield') {
            if (s.shields < MAX_SHIELDS) {
              s.shields += 1;
              addCallout(pu.x, pu.y - 10, isArRef.current ? '+1 درع!' : '+1 SHIELD!', '#38BDF8', 1.15);
            } else {
              s.barrierTimer = Math.max(s.barrierTimer, BARRIER_DURATION);
              addCallout(pu.x, pu.y - 10, isArRef.current ? 'حاجز طاقة!' : 'ENERGY BARRIER!', '#38BDF8', 1.15);
            }
          } else if (pu.kind === 'twin') {
            s.twinTimer = Math.max(s.twinTimer, TWIN_DURATION);
            addCallout(pu.x, pu.y - 10, isArRef.current ? 'ليزر مزدوج!' : 'TWIN LASER!', '#FACC15', 1.18);
          } else {
            s.magnetTimer = Math.max(s.magnetTimer, MAGNET_DURATION);
            addCallout(pu.x, pu.y - 10, isArRef.current ? 'مغناطيس فعّال!' : 'MAGNET ON!', '#2DD4BF', 1.18);
          }
          s.screenFlash = 0.14;
          s.screenFlashColor = pu.kind === 'twin' ? '#FACC15' : pu.kind === 'magnet' ? '#2DD4BF' : '#38BDF8';
          addRing(pu.x, pu.y, 10, 62, s.screenFlashColor, 3);
          addSparks(pu.x, pu.y, s.screenFlashColor, 14, 100, 240);
          playArcadeStar(mutedRef.current);
          s.powerUps.splice(i, 1);
          continue;
        }

        if (pu.life <= 0 || pu.y > H + 30) {
          s.powerUps.splice(i, 1);
        }
      }

      // Move & collect Star Crystals (magnet pull stronger!)
      for (let i = s.crystals.length - 1; i >= 0; i--) {
        const cr = s.crystals[i];
        cr.life -= dt;
        cr.rot += 3.2 * dt;
        const dx = s.shipX - cr.x;
        const dy = s.shipY - cr.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pullRadius = s.magnetTimer > 0 ? 280 : 62;
        if (dist < pullRadius) {
          const pullSpeed = s.magnetTimer > 0 ? 440 : 190;
          cr.x += (dx / dist) * pullSpeed * dt;
          cr.y += (dy / dist) * pullSpeed * dt;
        } else {
          cr.x += cr.vx * dt;
          cr.y += cr.vy * dt;
          cr.vx *= Math.exp(-1.5 * dt);
        }

        if (dist <= cr.r + SHIP_HIT_R + 8) {
          const bonus = 25 * getStreakInfo(s.combo).mult;
          s.score += bonus;
          addCallout(cr.x, cr.y - 8, `+${bonus}`, '#FDE047', 0.92);
          addSparks(cr.x, cr.y, '#FACC15', 7, 70, 175);
          playArcadeStar(mutedRef.current);
          s.crystals.splice(i, 1);
          continue;
        }
        if (cr.life <= 0 || cr.y > H + 28) {
          s.crystals.splice(i, 1);
        }
      }

      // Update active sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.prevX = sp.x;
        sp.prevY = sp.y;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.exp(-2.8 * dt);
        sp.vy *= Math.exp(-2.8 * dt);
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      // Update shockwave rings
      for (let i = s.rings.length - 1; i >= 0; i--) {
        const rg = s.rings[i];
        rg.life -= dt;
        const p = 1 - Math.max(0, rg.life / rg.maxLife);
        rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 11 + p * 0.04);
        if (rg.life <= 0) s.rings.splice(i, 1);
      }

      // Update floating callouts
      for (let i = s.callouts.length - 1; i >= 0; i--) {
        const c = s.callouts[i];
        c.y += c.vy * dt;
        c.vy *= Math.exp(-2.2 * dt);
        c.life -= dt;
        if (c.life <= 0) s.callouts.splice(i, 1);
      }

      // Campaign win check
      if (mode === 'campaign' && s.elapsed >= targetSeconds) {
        playStageCompleteFanfare(mutedRef.current);
        const newRecord = onGameOverRef.current(s.score);
        setIsNewBest(newRecord);
        syncHudSnapshot();
        clearInputs();
        setElapsedSec(targetSeconds);
        setIsFullscreen(false);
        onCampaignWinRef.current?.(campaignLevel);
        setPhase('WON');
        finished = true;
      }
    };

    const syncHudSnapshot = () => {
      const s = stateRef.current;
      setScore(s.score);
      setElapsedSec(s.elapsed);
      setWave(s.wave);
      setCombo(s.combo);
      setMaxCombo(s.maxCombo);
      setDestroyed(s.destroyed);
      setShields(s.shields);
      setTwinTime(s.twinTimer);
      setMagnetTime(s.magnetTimer);
      setBarrierTime(s.barrierTimer);
    };

    const loop = (now: number) => {
      const frameDt = Math.min(MAX_FRAME_DT, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      accumulator += frameDt;

      let steps = 0;
      while (accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
        stepPhysics(FIXED_DT);
        if (finished) return;
        accumulator -= FIXED_DT;
        steps += 1;
      }
      if (steps >= MAX_SUBSTEPS) {
        accumulator = 0; // avoid spiral of death on slow devices
      }

      stateRef.current.hudTick += frameDt;
      if (stateRef.current.hudTick >= 0.08) {
        stateRef.current.hudTick = 0;
        syncHudSnapshot();
      }

      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [campaignLevel, clearInputs, drawFrame, mode, phase, targetSeconds]);

  const timeLeft = Math.max(0, targetSeconds - elapsedSec);
  const progressPct =
    mode === 'campaign'
      ? Math.min(100, Math.round((elapsedSec / Math.max(1, targetSeconds)) * 100))
      : undefined;
  const streakInfo = getStreakInfo(combo);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-4">
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/45 bg-[#070D1F]/90 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs sm:gap-4 sm:text-sm">
            {mode === 'campaign' ? (
              <div className="font-bold text-purple-300 tabular-nums">
                {isAr
                  ? `المتبقي: ${timeLeft.toFixed(1)}ث / ${targetSeconds}ث`
                  : `Left: ${timeLeft.toFixed(1)}s / ${targetSeconds}s`}
              </div>
            ) : (
              <div>
                <span className="text-[#9FB0C9]">{isAr ? 'النقاط:' : 'Score:'} </span>
                <strong className="font-mono text-base tabular-nums text-[#F8FAFC]">{score}</strong>
              </div>
            )}

            <div className="text-sky-300 tabular-nums">
              <span className="text-[#9FB0C9]">{isAr ? 'الموجة:' : 'Wave:'} </span>
              <strong className="font-mono">{wave}</strong>
            </div>

            <div className="flex items-center gap-1 text-[#38BDF8]" aria-label={isAr ? 'الدروع' : 'Shields'}>
              {Array.from({length: Math.max(3, shields)}).map((_, idx) => (
                <Shield
                  key={idx}
                  className={`h-3.5 w-3.5 ${
                    idx < shields ? 'fill-[#38BDF8] text-[#38BDF8]' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>

            {streakInfo.isFever && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[11px] font-black text-amber-300"
              >
                <Flame className="h-3 w-3" />
                <span>x{streakInfo.mult}</span>
              </span>
            )}

            <div className="text-[#E6B35A]">
              <span className="text-[#9FB0C9]">{isAr ? 'الأفضل:' : 'Best:'} </span>
              <strong className="font-mono tabular-nums">{Math.max(bestScore, score)}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {phase === 'PLAYING' && (
              <button
                type="button"
                onClick={() => {
                  clearInputs();
                  setPhase('PAUSED');
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/50 bg-[#0B142C] px-3 text-xs font-semibold text-[#CBD5E1] transition-colors hover:text-white"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>{isAr ? 'إيقاف' : 'Pause'}</span>
              </button>
            )}
            {phase === 'PAUSED' && (
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#38BDF8] px-3 text-xs font-bold text-[#070D1F]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{isAr ? 'استئناف' : 'Resume'}</span>
              </button>
            )}
            {phase !== 'IDLE' && (
              <button
                type="button"
                onClick={startGame}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/50 bg-[#0B142C] px-3 text-xs font-semibold text-[#CBD5E1] transition-colors hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isAr ? 'إعادة' : 'Restart'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      <FullscreenGameShell
        lang={lang}
        gameId="cosmic_dodge"
        isFullscreen={isFullscreen}
        title={
          isAr
            ? `حارس الفضاء — المرحلة ${campaignLevel}`
            : `Cosmic Dodge — Level ${campaignLevel}`
        }
        badgeText={
          mode === 'campaign'
            ? `${timeLeft.toFixed(1)}s · W${wave}`
            : `${isAr ? 'موجة' : 'Wave'} ${wave} · ${score}`
        }
        progressPct={progressPct}
        progressLabel={mode === 'campaign' ? `${Math.ceil(timeLeft)}s` : undefined}
        feverCombo={combo}
        accentClass="from-[#F59E0B] via-sky-400 to-cyan-300"
        onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        onExitFullscreen={() => {
          clearInputs();
          setIsFullscreen(false);
          if (phase === 'PLAYING') setPhase('PAUSED');
        }}
        onRestart={startGame}
      >
        <div
          ref={hostRef}
          className={`relative overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1120] shadow-2xl shadow-black/60 ${
            isFullscreen ? 'flex min-h-0 flex-1 items-center justify-center p-1 sm:p-2' : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endPointerDrag}
            onPointerCancel={endPointerDrag}
            onLostPointerCapture={endPointerDrag}
            className={`block cursor-crosshair touch-none select-none ${
              isFullscreen
                ? 'aspect-[720/430] max-h-full max-w-full'
                : 'aspect-[720/430] w-full'
            }`}
          />

          {/* Compact active HUD bar during fullscreen gameplay */}
          {isFullscreen && phase === 'PLAYING' && (
            <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-full border border-slate-700/60 bg-slate-950/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                <span className="flex items-center gap-0.5 text-[#38BDF8]">
                  {Array.from({length: Math.max(3, shields)}).map((_, idx) => (
                    <Shield
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < shields ? 'fill-[#38BDF8] text-[#38BDF8]' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </span>
                <span className="text-slate-500">|</span>
                <span className="font-mono tabular-nums text-sky-200">
                  {isAr ? `موجة ${wave}` : `W${wave}`}
                </span>
                <span className="text-slate-500">|</span>
                <span className="font-mono tabular-nums text-amber-200">{score}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {twinTime > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                    <Zap className="h-3 w-3" />
                    {twinTime.toFixed(1)}s
                  </span>
                )}
                {magnetTime > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/60 bg-teal-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-teal-200">
                    <Magnet className="h-3 w-3" />
                    {magnetTime.toFixed(1)}s
                  </span>
                )}
                {barrierTime > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/60 bg-sky-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200">
                    <Shield className="h-3 w-3" />
                    {barrierTime.toFixed(1)}s
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    clearInputs();
                    setPhase('PAUSED');
                  }}
                  aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                  className="pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-600/70 bg-slate-950/75 text-slate-100 hover:bg-slate-800"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Start Overlay */}
          {phase === 'IDLE' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-sm">
              <p className="text-lg font-black tracking-tight text-white sm:text-2xl">
                {isAr
                  ? `حارس الفضاء — المرحلة ${campaignLevel}`
                  : `Cosmic Dodge — Level ${campaignLevel}`}
              </p>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-200 sm:text-sm">
                {mode === 'campaign'
                  ? isAr
                    ? `اصمد في حقل النيازك لمدة ${targetSeconds} ثانية ودمّر الكويكبات الكبيرة لرفع مضاعف النقاط!`
                    : `Survive the asteroid storm for ${targetSeconds} seconds and shatter armored titans for bonus combos!`
                  : isAr
                    ? 'اسحب بالإصبع أو الماوس (مع الضغط) أو استخدم الأسهم / WASD لمناورة المركبة وتدمير الكويكبات.'
                    : 'Drag with touch or mouse (hold button), or use Arrow keys / WASD to pilot and blast asteroids.'}
              </p>

              {/* Concise Power-Up Legend */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#1E293B] bg-[#151F32] px-2.5 py-1 text-sky-200">
                  <Shield className="h-3 w-3" />
                  {isAr ? 'درع حماية' : 'Shield'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#1E293B] bg-[#151F32] px-2.5 py-1 text-[#F59E0B]">
                  <Zap className="h-3 w-3" />
                  {isAr ? 'ليزر مزدوج' : 'Twin Laser'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#1E293B] bg-[#151F32] px-2.5 py-1 text-teal-200">
                  <Magnet className="h-3 w-3" />
                  {isAr ? 'مغناطيس' : 'Magnet'}
                </span>
              </div>

              <button
                type="button"
                onClick={startGame}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-7 text-sm font-black text-[#0B1120] shadow-lg shadow-[#F59E0B]/20 transition hover:bg-[#FBBF24] active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isAr ? 'ابدأ المهمة الآن' : 'Launch Mission'}</span>
              </button>
            </div>
          )}

          {/* Paused Overlay */}
          {phase === 'PAUSED' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0B1120]/90 p-4 text-center backdrop-blur-sm">
              <p className="text-xl font-black text-white">
                {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPhase('PLAYING')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-6 text-sm font-black text-[#0B1120] hover:bg-[#FBBF24]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'استئناف اللعب' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-5 text-sm font-bold text-slate-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة' : 'Restart'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Victory Overlay */}
          {phase === 'WON' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#041C14]/90 p-4 text-center backdrop-blur-sm">
              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-0.5 text-xs font-bold text-emerald-300">
                <Trophy className="h-3.5 w-3.5" />
                <span>
                  {isAr ? `اجتزت المرحلة ${campaignLevel}!` : `Level ${campaignLevel} Cleared!`}
                </span>
              </span>
              <p className="text-xl font-black text-white sm:text-2xl">
                {isAr ? `صمدت ${targetSeconds} ثانية كاملة!` : `Survived all ${targetSeconds} seconds!`}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'النقاط' : 'Score'}</div>
                  <div className="font-mono text-sm font-black text-emerald-300">{score}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'الأفضل' : 'Best'}</div>
                  <div className="font-mono text-sm font-black text-amber-300">
                    {Math.max(bestScore, score)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'تدمير' : 'Destroyed'}</div>
                  <div className="font-mono text-sm font-black text-sky-300">{destroyed}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-6 text-sm font-black text-slate-950 shadow-lg"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة المرحلة' : 'Replay Stage'}</span>
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {phase === 'GAMEOVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#020513]/88 p-4 text-center backdrop-blur-sm">
              {isNewBest && (
                <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isAr ? 'رقم قياسي جديد!' : 'New High Score!'}</span>
                </span>
              )}
              <p className="text-xl font-black text-white sm:text-2xl">
                {mode === 'campaign'
                  ? isAr
                    ? `نفدت الدروع! بقيت ${timeLeft.toFixed(1)} ثانية`
                    : `Shields Down! ${timeLeft.toFixed(1)}s left`
                  : isAr
                    ? 'انتهت المهمة!'
                    : 'Mission Over!'}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'النقاط' : 'Score'}</div>
                  <div className="font-mono text-sm font-black text-white">{score}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'الأفضل' : 'Best'}</div>
                  <div className="font-mono text-sm font-black text-amber-300">
                    {Math.max(bestScore, score)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'الموجة' : 'Wave'}</div>
                  <div className="font-mono text-sm font-black text-sky-300">{wave}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2">
                  <div className="text-slate-400">{isAr ? 'أعلى كومبو' : 'Max Combo'}</div>
                  <div className="font-mono text-sm font-black text-purple-300">{maxCombo}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={startGame}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#A78BFA] to-[#38BDF8] px-7 text-sm font-black text-[#070D1F] shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة اللعب' : 'Play Again'}</span>
              </button>
            </div>
          )}
        </div>
      </FullscreenGameShell>

      {!isFullscreen && (
        <ArcadeShareBanner
          lang={lang}
          gameTitleAr="حارس الفضاء السريع"
          gameTitleEn="Cosmic Dodge & Laser"
          score={score}
          bestScore={Math.max(bestScore, score)}
          isNewBest={isNewBest}
        />
      )}
    </div>
  );
}
