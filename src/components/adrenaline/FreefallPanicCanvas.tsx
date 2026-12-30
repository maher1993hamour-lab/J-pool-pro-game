import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  Check,
  Flag,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {Language} from '../../types';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../../hooks/useStudioMode';
import {useUnifiedFullscreen} from '../../hooks/useUnifiedFullscreen';
import {createSeededRandom, getSurvivalSeconds, TOTAL_CAMPAIGN_LEVELS} from '../campaign/campaignTypes';
import {useGameExit} from '../campaign/GameExitContext';
import {
  createShakeState,
  spawnBurst,
  triggerShake,
  updateParticles,
  updateShake,
} from '../campaign/gameJuice';
import type {JuiceParticle, ShakeState} from '../campaign/gameJuice';
import {copyTextToClipboard, showAppToast} from '../../utils/clipboardToast';
import {buildDirectInviteUrl} from '../../utils/deepLinks';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {StudioModeButton} from '../common/StudioModeButton';
import {UnifiedFullscreenButton} from '../common/UnifiedFullscreenButton';
import type {AdrenalinePhase} from './adrenalineTypes';
import {drawRoundedBox} from './adrenalineTypes';
import {
  getFreefallAudioCtx,
  playCheckpointRescueSound,
  playCheckpointSavedSound,
  playCrashBoingBonk,
  playHideBonusChime,
  playLaserLockWarning,
  playLaunchWhoosh,
  playNearMissGasp,
  playPanicScream,
  playReliefSigh,
  playShieldBreakSound,
  playShieldPickupSound,
  playStormAlert,
  stopEngineHum,
  updateEngineHum,
} from './freefallAudio';

interface FreefallPanicCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  campaignLevel?: number;
  bestScore: number; // max depth in meters
  muted: boolean;
  onToggleMute?: () => void;
  onGameOver: (meters: number, score: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

const WORLD_W = 400;
const WORLD_H = 710;
const WALL_W = 42;
const PLAY_LEFT = WALL_W;
const PLAY_RIGHT = WORLD_W - WALL_W;
const PLAYER_Y = 192;
const PLAYER_R = 19;
// 15% smaller player hitbox to prevent unfair edge-grazing losses
const PLAYER_HITBOX_SCALE = 0.85;
const PLAYER_CIRCLE_HIT_R = (PLAYER_R - 3) * PLAYER_HITBOX_SCALE;
const PLAYER_SPIKE_HIT_R = (PLAYER_R - 4) * PLAYER_HITBOX_SCALE;

function getStageSpeedFactor(
  mode: 'campaign' | 'endless',
  campaignLevel: number,
  elapsed: number
): number {
  if (mode === 'campaign') {
    if (campaignLevel <= 1) return 0.7; // Stage 1: 30% slower
    if (campaignLevel === 2) return 0.7 * 1.15; // Stage 2: +15% over new Stage 1
    // Stage 3+: +8% per stage cleanly, tapering gently past Stage 10 so Stage 150 stays playable
    const stepsAbove2 = campaignLevel - 2;
    if (stepsAbove2 <= 8) {
      return 0.805 * Math.pow(1.08, stepsAbove2);
    }
    const baseAt10 = 0.805 * Math.pow(1.08, 8);
    return baseAt10 + 0.45 * (1 - Math.exp(-(stepsAbove2 - 8) / 36));
  }
  if (elapsed < 20) return 0.7;
  if (elapsed < 42) return 0.7 * 1.15;
  const endlessStage = (elapsed - 42) / 22;
  if (endlessStage <= 8) {
    return 0.805 * Math.pow(1.08, endlessStage);
  }
  const baseAt10 = 0.805 * Math.pow(1.08, 8);
  return baseAt10 + 0.45 * (1 - Math.exp(-(endlessStage - 8) / 14));
}

type FaceMood = 'scream' | 'nearmiss' | 'relieved' | 'dizzy';
type ObstacleKind = 'spike' | 'saw' | 'fireball' | 'bird';

interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  r: number;
  w: number;
  h: number;
  vx: number;
  vyExtra: number;
  spin: number;
  phase: number;
  side?: 'left' | 'right';
  nearMissed: boolean;
  deflected: boolean;
  telegraphTimer?: number;
  telegraphTriggered?: boolean;
}

interface HideAlcove {
  id: number;
  side: 'left' | 'right';
  y: number;
  h: number;
  entered: boolean;
  holdElapsed: number;
  maxHold: number;
  forStorm: boolean;
}

interface SpeedLine {
  x: number;
  y: number;
  len: number;
  speedMul: number;
  width: number;
  color: string;
  alpha: number;
}

interface SweatDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
}

interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
  scale: number;
}

interface ShieldPickup {
  id: number;
  x: number;
  y: number;
  r: number;
  bobPhase: number;
  collected: boolean;
}

interface CheckpointGate {
  id: number;
  y: number;
  activated: boolean;
}

interface FinishConfetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TrailNode {
  x: number;
  y: number;
  tilt: number;
  life: number;
  maxLife: number;
  gold: boolean;
}

interface ShockwaveRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  alpha: number;
  width: number;
}

interface SparkStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

interface GameSimState {
  px: number;
  vx: number;
  tilt: number;
  depthMeters: number;
  score: number;
  multiplier: number;
  nearMissCount: number;
  hideCount: number;
  elapsed: number;
  fallSpeed: number;
  bgOffset: number;
  faceMood: FaceMood;
  nearMissTimer: number;
  nearMissGlow: number;
  nearMissCombo: number;
  nearMissComboTimer: number;
  slowMoTimer: number;
  warningFlash: number;
  isHiding: boolean;
  activeAlcoveId: number | null;
  hasShield: boolean;
  shieldInvulnTimer: number;
  lastShieldPhase: number;
  shieldPickups: ShieldPickup[];
  hasCheckpointRescue: boolean;
  lastCheckpointPhase: number;
  checkpointGates: CheckpointGate[];
  finishPortalSpawned: boolean;
  finishPortalY: number;
  finishPortalCrossed: boolean;
  finishCelebrationTimer: number;
  finishFlash: number;
  confetti: FinishConfetti[];
  stormCooldown: number;
  stormWarningTimer: number;
  stormActiveTimer: number;
  stormSafeSide: 'left' | 'right';
  nextSpawnTimer: number;
  nextAlcoveTimer: number;
  obstacles: Obstacle[];
  alcoves: HideAlcove[];
  speedLines: SpeedLine[];
  sweatDrops: SweatDrop[];
  particles: JuiceParticle[];
  trail: TrailNode[];
  trailSpawnAcc: number;
  shockwaves: ShockwaveRing[];
  sparkStreaks: SparkStreak[];
  floatingLabels: FloatingLabel[];
  shake: ShakeState;
  shakeOx: number;
  shakeOy: number;
  hudTick: number;
  screamCooldown: number;
  dizzyPhase: number;
  wipePhase: number;
  crashHazardKind: ObstacleKind | null;
}

const NEON_STREAK_COLORS = ['#22D3EE', '#A855F7', '#F43F5E', '#38BDF8', '#C084FC'];

function makeSpeedLines(): SpeedLine[] {
  return Array.from({length: 40}, (_, i) => {
    const band = i % 5;
    let x: number;
    if (band < 2) {
      x = WALL_W + 4 + Math.random() * 52;
    } else if (band < 4) {
      x = WORLD_W - WALL_W - 4 - Math.random() * 52;
    } else {
      x = PLAY_LEFT + 60 + Math.random() * (PLAY_RIGHT - PLAY_LEFT - 120);
    }
    return {
      x,
      y: Math.random() * WORLD_H,
      len: band === 4 ? 50 + Math.random() * 90 : 42 + Math.random() * 88,
      speedMul: 1.55 + Math.random() * 1.25,
      width: band === 4 ? 1 : 1.3 + Math.random() * 2,
      color: NEON_STREAK_COLORS[i % NEON_STREAK_COLORS.length],
      alpha: band === 4 ? 0.14 + Math.random() * 0.18 : 0.34 + Math.random() * 0.56,
    };
  });
}

function createInitialSimState(): GameSimState {
  return {
    px: WORLD_W / 2,
    vx: 0,
    tilt: 0,
    depthMeters: 0,
    score: 0,
    multiplier: 1,
    nearMissCount: 0,
    hideCount: 0,
    elapsed: 0,
    fallSpeed: 214,
    bgOffset: 0,
    faceMood: 'scream',
    nearMissTimer: 0,
    nearMissGlow: 0,
    nearMissCombo: 1,
    nearMissComboTimer: 0,
    slowMoTimer: 0,
    warningFlash: 0,
    isHiding: false,
    activeAlcoveId: null,
    hasShield: false,
    shieldInvulnTimer: 0,
    lastShieldPhase: 0,
    shieldPickups: [],
    hasCheckpointRescue: false,
    lastCheckpointPhase: 0,
    checkpointGates: [],
    finishPortalSpawned: false,
    finishPortalY: WORLD_H + 140,
    finishPortalCrossed: false,
    finishCelebrationTimer: 0,
    finishFlash: 0,
    confetti: [],
    stormCooldown: 9.5,
    stormWarningTimer: 0,
    stormActiveTimer: 0,
    stormSafeSide: 'right',
    nextSpawnTimer: 0.78,
    nextAlcoveTimer: 3.4,
    obstacles: [],
    alcoves: [],
    speedLines: makeSpeedLines(),
    sweatDrops: [],
    particles: [],
    trail: [],
    trailSpawnAcc: 0,
    shockwaves: [],
    sparkStreaks: [],
    floatingLabels: [],
    shake: createShakeState(),
    shakeOx: 0,
    shakeOy: 0,
    hudTick: 0,
    screamCooldown: 1.2,
    dizzyPhase: 0,
    wipePhase: 0,
    crashHazardKind: null,
  };
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = rot + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function FreefallPanicCanvas({
  lang,
  mode = 'endless',
  campaignLevel = 1,
  bestScore,
  muted,
  onToggleMute,
  onGameOver,
  onCampaignWin,
}: FreefallPanicCanvasProps) {
  const isAr = lang === 'ar';
  const targetSeconds = mode === 'campaign' ? getSurvivalSeconds(campaignLevel) : 0;
  const exitToGames = useGameExit();
  const {studioMode} = useStudioMode();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<AdrenalinePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fs = useUnifiedFullscreen({
    targetRef: stageRef,
    isFullscreen,
    exitOnEscape: false,
    onChange: setIsFullscreen,
  });

  const [meters, setMeters] = useState(0);
  const [score, setScore] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [nearMissComboHud, setNearMissComboHud] = useState(1);
  const [nearMisses, setNearMisses] = useState(0);
  const [hideBonuses, setHideBonuses] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [stormBanner, setStormBanner] = useState<'none' | 'warning' | 'active'>('none');
  const [stormSide, setStormSide] = useState<'left' | 'right'>('right');
  const [isHidingHud, setIsHidingHud] = useState(false);
  const [hasShieldHud, setHasShieldHud] = useState(false);
  const [hasCheckpointHud, setHasCheckpointHud] = useState(false);
  const [finishCrossedHud, setFinishCrossedHud] = useState(false);
  const [crashMsgIdx, setCrashMsgIdx] = useState(0);
  const [challengeCopied, setChallengeCopied] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;

  const simRef = useRef<GameSimState>(createInitialSimState());
  const rngRef = useRef<() => number>(createSeededRandom(campaignLevel, 42));
  const nextIdRef = useRef(1);

  const inputRef = useRef({
    moveLeft: false,
    moveRight: false,
    dragActive: false,
    dragLastClientX: null as number | null,
    keysPressed: {} as Record<string, boolean>,
  });

  const clearInputs = useCallback(() => {
    inputRef.current.moveLeft = false;
    inputRef.current.moveRight = false;
    inputRef.current.dragActive = false;
    inputRef.current.dragLastClientX = null;
    inputRef.current.keysPressed = {};
  }, []);

  const spawnAlcove = useCallback(
    (side: 'left' | 'right', y: number, forStorm: boolean): HideAlcove => ({
      id: nextIdRef.current++,
      side,
      y,
      h: forStorm ? 235 : 195,
      entered: false,
      holdElapsed: 0,
      maxHold: forStorm ? 2.15 : 1.35,
      forStorm,
    }),
    []
  );

  const spawnObstacle = useCallback(
    (
      kind: ObstacleKind,
      y: number,
      rng: () => number,
      speedScale: number,
      forcedSide?: 'left' | 'right',
      stageFactor = 0.7,
      existingObstacles: Obstacle[] = []
    ): Obstacle => {
      const id = nextIdRef.current++;
      const isStage1 = stageFactor <= 0.72;
      const isStage2 = !isStage1 && stageFactor <= 0.82;
      // Always guarantee a traversable safe corridor between traps across all 150 stages
      const minHorizGap = isStage1 ? 124 : isStage2 ? 110 : 96;
      const nearby = existingObstacles.filter((o) => Math.abs(o.y - y) < 250);

      const pickSpacedX = (radius: number, minX: number, maxX: number): number => {
        let bestX = minX + rng() * Math.max(10, maxX - minX);
        let bestClear = -Infinity;
        for (let attempt = 0; attempt < 12; attempt++) {
          const cand = minX + rng() * Math.max(10, maxX - minX);
          let minClear = Infinity;
          for (const prev of nearby) {
            let clear = Infinity;
            if (prev.kind === 'spike') {
              if (prev.side === 'left') {
                clear = cand - radius - (PLAY_LEFT + prev.w);
              } else {
                clear = PLAY_RIGHT - prev.w - (cand + radius);
              }
            } else {
              clear = Math.abs(cand - prev.x) - (radius + prev.r);
            }
            if (clear < minClear) minClear = clear;
          }
          if (minClear >= minHorizGap) return cand;
          if (minClear > bestClear) {
            bestClear = minClear;
            bestX = cand;
          }
        }
        return bestX;
      };

      if (kind === 'spike') {
        let side = forcedSide ?? (rng() < 0.5 ? 'left' : 'right');
        // Keep spike bar width capped so a clear horizontal corridor always remains open
        let w = isStage1
          ? 44 + Math.round(rng() * 34)
          : isStage2
            ? 50 + Math.round(rng() * 38)
            : Math.min(116, 56 + Math.round(rng() * 48));
        const nearbySpike = nearby.find((o) => o.kind === 'spike');
        if (nearbySpike && nearbySpike.side && nearbySpike.side !== side) {
          const maxAllowedW = Math.max(38, PLAY_RIGHT - PLAY_LEFT - nearbySpike.w - minHorizGap);
          if (w > maxAllowedW) {
            if (!forcedSide && rng() < 0.5) {
              side = nearbySpike.side;
            } else {
              w = maxAllowedW;
            }
          }
        }
        const h = 24;
        const x = side === 'left' ? PLAY_LEFT + w / 2 : PLAY_RIGHT - w / 2;
        return {
          id,
          kind,
          x,
          y,
          r: 14,
          w,
          h,
          vx: 0,
          vyExtra: 0,
          spin: 0,
          phase: rng() * Math.PI * 2,
          side,
          nearMissed: false,
          deflected: false,
        };
      }
      if (kind === 'saw') {
        const r = (isStage1 ? 19 : 21) + Math.round(rng() * 5);
        const x = pickSpacedX(r, PLAY_LEFT + r + 18, PLAY_RIGHT - r - 18);
        const moving = rng() < (isStage1 ? 0.42 : 0.55);
        const vxScale = isStage1 ? 0.65 : isStage2 ? 0.78 : 1;
        const vx = moving ? (rng() < 0.5 ? -1 : 1) * (80 + speedScale * 70) * vxScale : 0;
        return {
          id,
          kind,
          x,
          y,
          r,
          w: r * 2,
          h: r * 2,
          vx,
          vyExtra: 0,
          spin: rng() * Math.PI * 2,
          phase: rng() * Math.PI * 2,
          nearMissed: false,
          deflected: false,
        };
      }
      if (kind === 'fireball') {
        const r = 17 + Math.round(rng() * 5);
        const x = pickSpacedX(r, PLAY_LEFT + 28, PLAY_RIGHT - 28);
        return {
          id,
          kind,
          x,
          y: WORLD_H - 18,
          r,
          w: r * 2,
          h: r * 2,
          vx: 0,
          vyExtra: (125 + speedScale * 75) * Math.min(1.2, stageFactor + 0.15),
          spin: 0,
          phase: rng() * Math.PI * 2,
          nearMissed: false,
          deflected: false,
          telegraphTimer: 0.5,
          telegraphTriggered: false,
        };
      }
      // Angry Bird swooping horizontally across the shaft
      const fromLeft = rng() < 0.5;
      const r = 17;
      const vxScale = isStage1 ? 0.68 : isStage2 ? 0.8 : 1;
      const vx = (fromLeft ? 1 : -1) * (130 + speedScale * 80) * vxScale;
      const x = fromLeft ? PLAY_LEFT + 26 : PLAY_RIGHT - 26;
      return {
        id,
        kind: 'bird',
        x,
        y,
        r,
        w: 40,
        h: 30,
        vx,
        vyExtra: -15,
        spin: 0,
        phase: rng() * Math.PI * 2,
        nearMissed: false,
        deflected: false,
      };
    },
    []
  );

  const resetAndStart = useCallback(() => {
    getFreefallAudioCtx();
    clearInputs();
    const sim = createInitialSimState();
    const startFactor = getStageSpeedFactor(mode, campaignLevel, 0);
    sim.fallSpeed = 305 * startFactor;
    rngRef.current =
      mode === 'campaign'
        ? createSeededRandom(campaignLevel, 77)
        : createSeededRandom(Math.floor(Date.now() % 100000), 99);

    // Put one welcoming early Hide Zone + well-spaced starter obstacles so the player learns smoothly
    sim.alcoves.push(spawnAlcove('right', WORLD_H + 150, false));
    sim.obstacles.push(
      spawnObstacle('saw', WORLD_H + 55, rngRef.current, 0.08, undefined, startFactor, sim.obstacles)
    );
    sim.obstacles.push(
      spawnObstacle('spike', WORLD_H + 295, rngRef.current, 0.08, 'left', startFactor, sim.obstacles)
    );

    simRef.current = sim;
    setMeters(0);
    setScore(0);
    setMultiplier(1);
    setNearMissComboHud(1);
    setNearMisses(0);
    setHideBonuses(0);
    setElapsedSec(0);
    setIsNewBest(false);
    setStormBanner('none');
    setIsHidingHud(false);
    setHasShieldHud(false);
    setHasCheckpointHud(false);
    setFinishCrossedHud(false);
    setChallengeCopied(false);
    setPhase('PLAYING');
    playLaunchWhoosh(mutedRef.current, 0.72);
  }, [campaignLevel, clearInputs, mode, spawnAlcove, spawnObstacle]);

  const handleChallengeFriend = useCallback(() => {
    const url = buildDirectInviteUrl('freefall_panic');
    const message = isAr
      ? `تحدَّني في لعبة السقوط المرعب! 🔥 وصلت إلى عمق ${meters}م — هل يمكنك كسر رقمي؟\n${url}`
      : `Challenge me in Freefall Panic! 🔥 I reached ${meters}m depth — can you beat it?\n${url}`;
    void copyTextToClipboard(message).then(() => {
      setChallengeCopied(true);
      showAppToast(
        isAr
          ? 'تم نسخ رسالة التحدي والرابط! أرسلها لصديقك 🔥'
          : 'Challenge message & link copied! Send it to a friend 🔥',
        'success'
      );
      window.setTimeout(() => setChallengeCopied(false), 2200);
    });
  }, [isAr, meters]);

  const togglePause = useCallback(() => {
    clearInputs();
    setPhase((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
  }, [clearInputs]);

  // Draw entire portrait frame on Canvas
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width));
    const cssH = Math.max(360, Math.round(rect.height));
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const s = simRef.current;
    const sx = targetW / WORLD_W;
    const sy = targetH / WORLD_H;

    // Lock camera transform strictly to full tunnel (zero cumulative zoom/scale ever)
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.save();

    // Subtle micro screen shake strictly bounded so the craft never leaves view
    const clampedOx = Math.max(-3, Math.min(3, s.shakeOx));
    const clampedOy = Math.max(-3, Math.min(3, s.shakeOy));
    ctx.translate(clampedOx, clampedOy);

    // Depth-driven neon intensity (scales sharply as player drops deeper into the metallic abyss)
    const depthGlow = Math.min(1, s.depthMeters / 420);
    const stormActive = s.stormActiveTimer > 0;

    // 1. Dark Slate / Deep Space Vertical Tunnel Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    if (stormActive) {
      bgGrad.addColorStop(0, '#0E0518');
      bgGrad.addColorStop(0.5, '#1D0726');
      bgGrad.addColorStop(1, '#2D0A1E');
    } else {
      bgGrad.addColorStop(0, '#03060F');
      bgGrad.addColorStop(0.45, '#070C1B');
      bgGrad.addColorStop(1, depthGlow > 0.45 ? '#120A24' : '#0B1124');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-20, -20, WORLD_W + 40, WORLD_H + 40);

    // Ambient neon tunnel side washes intensifying with depth (cyan / violet / red)
    const leftWash = ctx.createLinearGradient(PLAY_LEFT, 0, PLAY_LEFT + 120, 0);
    leftWash.addColorStop(
      0,
      stormActive
        ? `rgba(244, 63, 94, ${0.18 + depthGlow * 0.14})`
        : `rgba(34, 211, 238, ${0.08 + depthGlow * 0.16})`
    );
    leftWash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftWash;
    ctx.fillRect(PLAY_LEFT, 0, 120, WORLD_H);

    const rightWash = ctx.createLinearGradient(PLAY_RIGHT, 0, PLAY_RIGHT - 120, 0);
    rightWash.addColorStop(
      0,
      stormActive
        ? `rgba(244, 63, 94, ${0.2 + depthGlow * 0.14})`
        : `rgba(168, 85, 247, ${0.09 + depthGlow * 0.18})`
    );
    rightWash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rightWash;
    ctx.fillRect(PLAY_RIGHT - 120, 0, 120, WORLD_H);

    // Subtle deep central perspective conduit lines
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.05 + depthGlow * 0.08})`;
    ctx.lineWidth = 1;
    for (const cx of [PLAY_LEFT + 68, WORLD_W / 2, PLAY_RIGHT - 68]) {
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, WORLD_H);
      ctx.stroke();
    }

    // 2. Parallax Metallic Tunnel Girders & Tech Bays (scrolling UP as player falls DOWN)
    const span = 128;
    const gridOffset = s.bgOffset % span;

    for (let y = -gridOffset - span; y < WORLD_H + span; y += span) {
      // Dark recessed steel wall panels
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(PLAY_LEFT + 18, y + 18, 66, 76);
      ctx.fillRect(WORLD_W / 2 - 36, y + 52, 72, 62);
      ctx.fillRect(PLAY_RIGHT - 84, y + 18, 66, 76);

      // Subtle glowing horizontal light bars inside recesses
      ctx.fillStyle = stormActive
        ? `rgba(244, 63, 94, ${0.14 + depthGlow * 0.14})`
        : `rgba(34, 211, 238, ${0.09 + depthGlow * 0.14})`;
      ctx.fillRect(PLAY_LEFT + 26, y + 30, 50, 2.5);
      ctx.fillRect(PLAY_RIGHT - 76, y + 30, 50, 2.5);

      ctx.fillStyle = `rgba(168, 85, 247, ${0.08 + depthGlow * 0.16})`;
      ctx.fillRect(WORLD_W / 2 - 26, y + 66, 52, 2.5);

      // Metallic crossbeam truss
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(PLAY_LEFT, y, PLAY_RIGHT - PLAY_LEFT, 8);
      ctx.strokeStyle = stormActive
        ? `rgba(244, 63, 94, ${0.26 + depthGlow * 0.2})`
        : `rgba(148, 163, 184, ${0.16 + depthGlow * 0.12})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(PLAY_LEFT, y + 4);
      ctx.lineTo(PLAY_RIGHT, y + 4);
      ctx.stroke();
    }

    // Crisp Depth Sector Floor Marks every 50m
    const pxPerMeter = 22;
    const startMeter = Math.floor((s.depthMeters * pxPerMeter - PLAYER_Y) / (50 * pxPerMeter)) * 50;
    ctx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let m = Math.max(50, startMeter); m <= s.depthMeters + 45; m += 50) {
      const markerY = PLAYER_Y + (m - s.depthMeters) * pxPerMeter;
      if (markerY > -30 && markerY < WORLD_H + 30) {
        ctx.fillStyle = stormActive
          ? 'rgba(251, 113, 133, 0.36)'
          : `rgba(34, 211, 238, ${0.24 + depthGlow * 0.18})`;
        ctx.fillText(`// ${m}M //`, WORLD_W / 2, markerY);
      }
    }

    // 3. Dynamic Cyberpunk Speed Lines (scaling sharply with speed & depth)
    const speedNorm = Math.min(1, Math.max(0, (s.fallSpeed - 240) / 460));
    for (const line of s.speedLines) {
      ctx.save();
      ctx.globalAlpha = line.alpha * (0.48 + speedNorm * 0.45 + depthGlow * 0.25);
      const lg = ctx.createLinearGradient(line.x, line.y, line.x, line.y + line.len);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, stormActive ? '#FB7185' : line.color);
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = line.width;
      ctx.beginPath();
      ctx.moveTo(line.x, line.y);
      ctx.lineTo(line.x, line.y + line.len * (0.75 + speedNorm * 0.85));
      ctx.stroke();
      ctx.restore();
    }

    // 4. Armored Metallic Side Bulkhead Walls (Left & Right)
    const wallGradL = ctx.createLinearGradient(0, 0, WALL_W, 0);
    wallGradL.addColorStop(0, '#050814');
    wallGradL.addColorStop(0.65, '#111827');
    wallGradL.addColorStop(1, '#1E293B');
    ctx.fillStyle = wallGradL;
    ctx.fillRect(0, 0, WALL_W, WORLD_H);

    const wallGradR = ctx.createLinearGradient(WORLD_W - WALL_W, 0, WORLD_W, 0);
    wallGradR.addColorStop(0, '#1E293B');
    wallGradR.addColorStop(0.35, '#111827');
    wallGradR.addColorStop(1, '#050814');
    ctx.fillStyle = wallGradR;
    ctx.fillRect(WORLD_W - WALL_W, 0, WALL_W, WORLD_H);

    // Repeating steel bulkhead ribs & neon slit indicators
    const ribStep = 64;
    const ribOffset = s.bgOffset % ribStep;
    for (let y = -ribOffset; y < WORLD_H + ribStep; y += ribStep) {
      // Steel seam lines
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillRect(0, y, WALL_W, 4);
      ctx.fillRect(WORLD_W - WALL_W, y, WALL_W, 4);

      // Vertical neon slit light bars (cyan left, violet right — shifts red during storm)
      const slitColorL = stormActive ? '#F43F5E' : depthGlow > 0.65 ? '#F43F5E' : '#22D3EE';
      const slitColorR = stormActive ? '#F43F5E' : '#A855F7';
      ctx.save();
      ctx.globalAlpha = 0.45 + depthGlow * 0.4;
      ctx.fillStyle = slitColorL;
      ctx.fillRect(WALL_W - 13, y + 14, 4, 28);
      ctx.fillStyle = slitColorR;
      ctx.fillRect(WORLD_W - WALL_W + 9, y + 14, 4, 28);
      ctx.restore();

      // Subtle dark bolt ticks
      ctx.fillStyle = '#334155';
      ctx.fillRect(9, y + 26, 8, 3);
      ctx.fillRect(WORLD_W - 17, y + 26, 8, 3);
    }

    // Inner glowing neon guide rails (sharp outer glow + crisp core)
    const railColorL = stormActive ? '#F43F5E' : '#22D3EE';
    const railColorR = stormActive ? '#F43F5E' : depthGlow > 0.5 ? '#EC4899' : '#A855F7';
    ctx.save();
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.25 + depthGlow * 0.2;
    ctx.strokeStyle = railColorL;
    ctx.beginPath();
    ctx.moveTo(PLAY_LEFT, 0);
    ctx.lineTo(PLAY_LEFT, WORLD_H);
    ctx.stroke();
    ctx.strokeStyle = railColorR;
    ctx.beginPath();
    ctx.moveTo(PLAY_RIGHT, 0);
    ctx.lineTo(PLAY_RIGHT, WORLD_H);
    ctx.stroke();
    ctx.restore();

    ctx.lineWidth = 2.4;
    ctx.strokeStyle = railColorL;
    ctx.beginPath();
    ctx.moveTo(PLAY_LEFT, 0);
    ctx.lineTo(PLAY_LEFT, WORLD_H);
    ctx.stroke();
    ctx.strokeStyle = railColorR;
    ctx.beginPath();
    ctx.moveTo(PLAY_RIGHT, 0);
    ctx.lineTo(PLAY_RIGHT, WORLD_H);
    ctx.stroke();

    // 5. Stealth Pod Safe Zones (Recessed Cyberpunk Armored Alcoves)
    for (const alc of s.alcoves) {
      const isLeft = alc.side === 'left';
      const alcW = WALL_W + 10;
      const alcX = isLeft ? 4 : WORLD_W - alcW - 4;
      const isPlayerInside = s.isHiding && s.activeAlcoveId === alc.id;

      ctx.save();
      drawRoundedBox(ctx, alcX, alc.y, alcW, alc.h, 10);
      const alcGrad = ctx.createLinearGradient(alcX, alc.y, alcX + alcW, alc.y);
      alcGrad.addColorStop(0, '#021C1A');
      alcGrad.addColorStop(1, '#064E3B');
      ctx.fillStyle = alcGrad;
      ctx.fill();

      ctx.lineWidth = isPlayerInside ? 3 : 1.8;
      ctx.strokeStyle = isPlayerInside ? '#6EE7B7' : '#10B981';
      ctx.stroke();

      // Armored energy deflector roof cap
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.6;
      const roofX = isLeft ? alcX : alcX - 10;
      drawRoundedBox(ctx, roofX, alc.y - 4, alcW + 10, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Holographic emerald energy field gate
      const mouthX = isLeft ? PLAY_LEFT : PLAY_RIGHT;
      ctx.strokeStyle = isPlayerInside ? 'rgba(110, 231, 183, 0.95)' : 'rgba(52, 211, 153, 0.6)';
      ctx.lineWidth = isPlayerInside ? 3.5 : 2.2;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(mouthX, alc.y + 8);
      ctx.lineTo(mouthX, alc.y + alc.h - 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // Clean futuristic stealth label
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '900 10px ui-monospace, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isAr ? 'آمن' : 'SAFE', alcX + alcW / 2, alc.y + 24);
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.moveTo(alcX + alcW / 2, alc.y + 30);
      ctx.lineTo(alcX + alcW / 2 + 8, alc.y + 34);
      ctx.lineTo(alcX + alcW / 2 + 6, alc.y + 44);
      ctx.lineTo(alcX + alcW / 2, alc.y + 48);
      ctx.lineTo(alcX + alcW / 2 - 6, alc.y + 44);
      ctx.lineTo(alcX + alcW / 2 - 8, alc.y + 34);
      ctx.closePath();
      ctx.fill();

      // Energy shield hold bar when inside
      if (isPlayerInside) {
        const remRatio = Math.max(0, 1 - alc.holdElapsed / alc.maxHold);
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(alcX + 7, alc.y + alc.h - 16, alcW - 14, 5);
        ctx.fillStyle = '#6EE7B7';
        ctx.fillRect(alcX + 7, alc.y + alc.h - 16, (alcW - 14) * remRatio, 5);
      }
      ctx.restore();
    }

    // 6. Cyberpunk Sci-Fi Hazards (Red Laser Beams, Spinning Laser Blades, Plasma Mines, Interceptor Drones)
    for (const o of s.obstacles) {
      ctx.save();
      if (o.kind === 'spike') {
        // Sharp glowing red laser emitter beam projecting from wall
        const isLeft = o.side === 'left';
        const baseX = isLeft ? PLAY_LEFT : PLAY_RIGHT;
        const tipX = isLeft ? baseX + o.w : baseX - o.w;
        const dir = isLeft ? 1 : -1;
        const flicker = 0.88 + Math.sin(s.elapsed * 38 + o.phase) * 0.12;

        // Outer soft red bloom beam
        ctx.fillStyle = `rgba(244, 63, 94, ${0.26 * flicker})`;
        const beamX = isLeft ? baseX : tipX;
        ctx.fillRect(beamX, o.y - 16, o.w, 32);

        // Sharp laser blade body with pointed energy tip
        ctx.fillStyle = `rgba(225, 29, 72, ${0.95 * flicker})`;
        ctx.beginPath();
        ctx.moveTo(baseX, o.y - 8);
        ctx.lineTo(tipX - dir * 10, o.y - 6.5);
        ctx.lineTo(tipX, o.y);
        ctx.lineTo(tipX - dir * 10, o.y + 6.5);
        ctx.lineTo(baseX, o.y + 8);
        ctx.closePath();
        ctx.fill();

        // Crisp electric diamond serrations along laser edges
        ctx.fillStyle = '#FDA4AF';
        const nodes = Math.max(2, Math.floor(o.w / 24));
        for (let i = 1; i <= nodes; i++) {
          const nx = baseX + dir * ((o.w - 10) * (i / (nodes + 1)));
          ctx.beginPath();
          ctx.moveTo(nx - 4, o.y - 7);
          ctx.lineTo(nx, o.y - 13);
          ctx.lineTo(nx + 4, o.y - 7);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(nx - 4, o.y + 7);
          ctx.lineTo(nx, o.y + 13);
          ctx.lineTo(nx + 4, o.y + 7);
          ctx.closePath();
          ctx.fill();
        }

        // Blinding white-hot core laser ray
        ctx.strokeStyle = '#FFF1F2';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(baseX, o.y);
        ctx.lineTo(tipX - dir * 2, o.y);
        ctx.stroke();

        // Armored metallic emitter turret anchored into wall
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2;
        drawRoundedBox(ctx, isLeft ? baseX - 6 : baseX - 8, o.y - 15, 14, 30, 4);
        ctx.fill();
        ctx.stroke();

        // Bright emitter lens spark
        ctx.fillStyle = '#FFE4E6';
        ctx.beginPath();
        ctx.arc(baseX + dir * 2, o.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'saw') {
        // Spinning Laser Plasma Blade
        ctx.translate(o.x, o.y);

        // Outer neon plasma danger aura
        const sawGlow = ctx.createRadialGradient(0, 0, o.r * 0.3, 0, 0, o.r + 12);
        sawGlow.addColorStop(0, 'rgba(244, 63, 94, 0.38)');
        sawGlow.addColorStop(0.65, 'rgba(168, 85, 247, 0.22)');
        sawGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = sawGlow;
        ctx.beginPath();
        ctx.arc(0, 0, o.r + 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(o.spin);

        // 4 razor-sharp curved laser scythe blades
        const blades = 4;
        for (let i = 0; i < blades; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / blades);
          // Glowing crimson outer blade arc
          ctx.fillStyle = '#F43F5E';
          ctx.beginPath();
          ctx.moveTo(o.r * 0.3, -4);
          ctx.quadraticCurveTo(o.r * 0.85, -o.r * 0.58, o.r + 5, -2);
          ctx.quadraticCurveTo(o.r * 0.72, 2, o.r * 0.3, 4);
          ctx.closePath();
          ctx.fill();

          // White-hot plasma cutting edge
          ctx.strokeStyle = '#FFE4E6';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(o.r * 0.4, -3);
          ctx.quadraticCurveTo(o.r * 0.82, -o.r * 0.46, o.r + 4, -2);
          ctx.stroke();
          ctx.restore();
        }

        // Sharp laser containment ring
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, o.r - 1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Dark titanium reactor core
        ctx.fillStyle = '#0B1120';
        ctx.strokeStyle = '#E879F9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, o.r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // White-hot glowing center iris
        ctx.fillStyle = '#FEF2F2';
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'fireball') {
        const isTelegraphing = (o.telegraphTimer ?? 0) > 0;
        if (isTelegraphing) {
          // 0.5s dashed red laser warning line shooting upward along launch lane
          const tRatio = Math.max(0, Math.min(1, (o.telegraphTimer ?? 0) / 0.5));
          const blink = 0.55 + 0.45 * Math.sin(s.elapsed * 44);
          ctx.save();
          // Outer soft red warning corridor glow
          const warnGrad = ctx.createLinearGradient(o.x - 16, 0, o.x + 16, 0);
          warnGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
          warnGrad.addColorStop(0.5, `rgba(244, 63, 94, ${0.22 * blink})`);
          warnGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = warnGrad;
          ctx.fillRect(o.x - 16, 0, 32, o.y - 8);

          // Crisp dashed red laser sight line
          ctx.strokeStyle = `rgba(255, 68, 92, ${0.78 + 0.22 * blink})`;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([11, 8]);
          ctx.lineDashOffset = s.elapsed * 120;
          ctx.beginPath();
          ctx.moveTo(o.x, o.y - 14);
          ctx.lineTo(o.x, 0);
          ctx.stroke();
          ctx.setLineDash([]);

          // White-hot core laser filament as launch approaches
          if (tRatio < 0.45) {
            ctx.strokeStyle = `rgba(255, 228, 230, ${0.85 * blink})`;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([11, 8]);
            ctx.lineDashOffset = s.elapsed * 120;
            ctx.beginPath();
            ctx.moveTo(o.x, o.y - 14);
            ctx.lineTo(o.x, 0);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Pulsing target ring & warning chevron arrow at bottom edge
          ctx.translate(o.x, WORLD_H - 18);
          ctx.fillStyle = `rgba(244, 63, 94, ${0.95 * blink})`;
          ctx.strokeStyle = '#FFF1F2';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, -22 - (1 - tRatio) * 5);
          ctx.lineTo(13, 2);
          ctx.lineTo(5, -2);
          ctx.lineTo(5, 10);
          ctx.lineTo(-5, 10);
          ctx.lineTo(-5, -2);
          ctx.lineTo(-13, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.restore();
          continue;
        }

        // Launched upward Crimson Arrow / Scorching Plasma Missile
        ctx.translate(o.x, o.y);

        // Long fiery crimson plasma exhaust trail downward
        const wakeGrad = ctx.createLinearGradient(0, 0, 0, o.r * 3.1);
        wakeGrad.addColorStop(0, '#FFF1F2');
        wakeGrad.addColorStop(0.28, '#F97316');
        wakeGrad.addColorStop(0.62, 'rgba(244, 63, 94, 0.5)');
        wakeGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = wakeGrad;
        ctx.beginPath();
        ctx.moveTo(-o.r * 0.65, 2);
        ctx.quadraticCurveTo(0, o.r * 3.2, o.r * 0.65, 2);
        ctx.closePath();
        ctx.fill();

        // Sharp upward red arrow head silhouette
        ctx.fillStyle = '#E11D48';
        ctx.strokeStyle = '#FFE4E6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -o.r - 9);
        ctx.lineTo(o.r * 0.92, o.r * 0.55);
        ctx.lineTo(0, o.r * 0.15);
        ctx.lineTo(-o.r * 0.92, o.r * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Core plasma node
        const corePulse = 0.8 + Math.sin(s.elapsed * 22 + o.phase) * 0.2;
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(0, -2, o.r * 0.34 * corePulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      } else if (o.kind === 'bird') {
        // Hostile Cyber Interceptor Laser Drone
        const dir = o.vx >= 0 ? 1 : -1;
        const hover = Math.sin(s.elapsed * 20 + o.phase) * 2;
        ctx.translate(o.x, o.y + hover);
        ctx.scale(dir, 1);

        // Glowing crimson plasma thruster trail
        const thrGrad = ctx.createLinearGradient(-44, 0, -10, 0);
        thrGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
        thrGrad.addColorStop(0.6, 'rgba(244, 63, 94, 0.55)');
        thrGrad.addColorStop(1, '#FFE4E6');
        ctx.fillStyle = thrGrad;
        ctx.beginPath();
        ctx.moveTo(-12, -5);
        ctx.lineTo(-42 - Math.random() * 6, 0);
        ctx.lineTo(-12, 5);
        ctx.closePath();
        ctx.fill();

        // Swept stealth interceptor chassis
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(22, 0); // Razor nose
        ctx.lineTo(4, -10);
        ctx.lineTo(-16, -13); // Upper swept fin
        ctx.lineTo(-10, -4);
        ctx.lineTo(-16, 0);
        ctx.lineTo(-10, 4);
        ctx.lineTo(-16, 13); // Lower swept fin
        ctx.lineTo(4, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Neon purple/cyan armor accent trim
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-6, -6);
        ctx.moveTo(14, 0);
        ctx.lineTo(-6, 6);
        ctx.stroke();

        // Glowing crimson AI scanner eye
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.ellipse(9, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF1F2';
        ctx.beginPath();
        ctx.arc(11, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6.4. Checkpoint / Rescue Portal Gates (Every 2 Stages)
    for (const cp of s.checkpointGates) {
      ctx.save();
      const beamAlpha = cp.activated ? 0.25 : 0.85;
      const grad = ctx.createLinearGradient(PLAY_LEFT, cp.y, PLAY_RIGHT, cp.y);
      grad.addColorStop(0, `rgba(16, 185, 129, ${beamAlpha})`);
      grad.addColorStop(0.5, `rgba(34, 211, 238, ${beamAlpha})`);
      grad.addColorStop(1, `rgba(16, 185, 129, ${beamAlpha})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = cp.activated ? 2.2 : 3.6;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(PLAY_LEFT, cp.y);
      ctx.lineTo(PLAY_RIGHT, cp.y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!cp.activated) {
        ctx.fillStyle = 'rgba(4, 24, 34, 0.92)';
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1.6;
        drawRoundedBox(ctx, WORLD_W / 2 - 68, cp.y - 13, 136, 24, 12);
        ctx.fill();
        ctx.stroke();

        ctx.font = '900 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6EE7B7';
        ctx.fillText(isAr ? '🚩 نقطة تفتيش وإنقاذ' : '🚩 CHECKPOINT RESCUE', WORLD_W / 2, cp.y + 3);
      }
      ctx.restore();
    }

    // 6.45. Glowing Green & Gold Stage Finish Portal Gate
    if (s.finishPortalSpawned) {
      ctx.save();
      const fy = s.finishPortalY;
      const gateH = 56;
      const pulse = 0.85 + Math.sin(s.elapsed * 10) * 0.15;

      const portalGrad = ctx.createLinearGradient(0, fy - gateH / 2, 0, fy + gateH / 2);
      portalGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
      portalGrad.addColorStop(0.22, `rgba(52, 211, 153, ${0.42 * pulse})`);
      portalGrad.addColorStop(0.5, `rgba(250, 204, 21, ${0.62 * pulse})`);
      portalGrad.addColorStop(0.78, `rgba(52, 211, 153, ${0.42 * pulse})`);
      portalGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = portalGrad;
      ctx.fillRect(PLAY_LEFT, fy - gateH / 2, PLAY_RIGHT - PLAY_LEFT, gateH);

      for (let rx = PLAY_LEFT + 18; rx < PLAY_RIGHT - 10; rx += 32) {
        const rayAlpha = (0.2 + 0.25 * Math.sin(s.elapsed * 8 + rx)) * pulse;
        ctx.fillStyle = `rgba(253, 224, 71, ${rayAlpha})`;
        ctx.fillRect(rx, fy - 42, 6, 84);
      }

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(PLAY_LEFT, fy - 18);
      ctx.lineTo(PLAY_RIGHT, fy - 18);
      ctx.moveTo(PLAY_LEFT, fy + 18);
      ctx.lineTo(PLAY_RIGHT, fy + 18);
      ctx.stroke();

      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -s.elapsed * 65;
      ctx.beginPath();
      ctx.moveTo(PLAY_LEFT, fy);
      ctx.lineTo(PLAY_RIGHT, fy);
      ctx.stroke();
      ctx.setLineDash([]);

      [PLAY_LEFT - 10, PLAY_RIGHT - 4].forEach((pxPylon) => {
        ctx.fillStyle = '#065F46';
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.4;
        drawRoundedBox(ctx, pxPylon, fy - 24, 14, 48, 6);
        ctx.fill();
        ctx.stroke();
      });

      const pillW = 210;
      const pillH = 30;
      ctx.fillStyle = 'rgba(4, 47, 46, 0.94)';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.6;
      drawRoundedBox(ctx, WORLD_W / 2 - pillW / 2, fy - pillH / 2, pillW, pillH, 15);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(isAr ? 'نهاية المرحلة 🏁 (FINISH)' : 'STAGE FINISH 🏁', WORLD_W / 2, fy + 4.5);
      ctx.restore();
    }

    // 6.5. Collectible Free Shield Gift (Stage 2 + Every Odd Stage)
    for (const sp of s.shieldPickups) {
      if (sp.collected) continue;
      ctx.save();
      const bobY = sp.y + Math.sin(sp.bobPhase) * 4;
      ctx.translate(sp.x, bobY);

      const pulse = 1 + Math.sin(sp.bobPhase * 1.5) * 0.1;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, (sp.r + 14) * pulse);
      aura.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
      aura.addColorStop(0.6, 'rgba(168, 85, 247, 0.24)');
      aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, (sp.r + 14) * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(s.elapsed * 2.4);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, sp.r + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#082F49';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(13, -10);
      ctx.quadraticCurveTo(13, 5, 0, 16);
      ctx.quadraticCurveTo(-13, 5, -13, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      drawFivePointStar(ctx, 0, -1, 6.2, 2.8, -Math.PI / 2);
      ctx.fill();

      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
      ctx.lineWidth = 3;
      const giftLabel = isAr ? 'درع طاقة!' : 'ENERGY SHIELD';
      ctx.strokeText(giftLabel, 0, sp.r + 16);
      ctx.fillStyle = '#67E8F9';
      ctx.fillText(giftLabel, 0, sp.r + 16);

      ctx.restore();
    }

    // 6.8. Luminous Light Trail Effect behind descending Energy Capsule
    if (s.trail.length > 1 && s.faceMood !== 'dizzy') {
      ctx.save();
      for (let i = 0; i < s.trail.length; i++) {
        const node = s.trail[i];
        const ratio = Math.max(0, node.life / node.maxLife);
        const w = 18 * ratio;
        ctx.save();
        ctx.translate(node.x, node.y);
        ctx.rotate(node.tilt);
        ctx.globalAlpha = ratio * 0.42;
        ctx.fillStyle = node.gold
          ? '#FACC15'
          : s.isHiding
            ? '#34D399'
            : i % 2 === 0
              ? '#22D3EE'
              : '#A855F7';
        ctx.beginPath();
        ctx.ellipse(0, -4, w * 0.68, w * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Crisp bright central energy ribbon streak
      ctx.beginPath();
      for (let i = 0; i < s.trail.length; i++) {
        const n = s.trail[i];
        if (i === 0) ctx.moveTo(n.x, n.y - 6);
        else ctx.lineTo(n.x, n.y - 6);
      }
      ctx.lineTo(s.px, PLAYER_Y - 12);
      ctx.strokeStyle = s.nearMissGlow > 0.15 ? 'rgba(250, 204, 21, 0.85)' : 'rgba(103, 232, 249, 0.72)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 7. Futuristic Energy Capsule / Neon Shield Drone Player
    ctx.save();
    if (s.shieldInvulnTimer > 0 && Math.floor(s.shieldInvulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }
    ctx.translate(s.px, PLAYER_Y);
    const isDestroyed = s.faceMood === 'dizzy';
    const bodyTilt = isDestroyed ? Math.sin(s.dizzyPhase * 2.5) * 0.18 + 0.14 : s.tilt;
    ctx.rotate(bodyTilt);

    // Fast golden glow surge on close dodge ("مراوغة خطيرة!")
    if (s.nearMissGlow > 0.02) {
      ctx.save();
      const gRad = PLAYER_R + 28 + (1 - s.nearMissGlow) * 18;
      const gAura = ctx.createRadialGradient(0, 0, 6, 0, 0, gRad);
      gAura.addColorStop(0, `rgba(254, 240, 138, ${0.65 * s.nearMissGlow})`);
      gAura.addColorStop(0.55, `rgba(250, 204, 21, ${0.32 * s.nearMissGlow})`);
      gAura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = gAura;
      ctx.beginPath();
      ctx.arc(0, 0, gRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active protective cyan-violet Energy Shield dome
    if (s.hasShield) {
      ctx.save();
      const shPulse = 1 + Math.sin(s.elapsed * 7) * 0.04;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, (PLAYER_R + 15) * shPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(-s.elapsed * 2.8);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 1.9;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, (PLAYER_R + 19) * shPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Stealth emerald cloak bubble when inside Safe Pod
    if (s.isHiding) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.strokeStyle = '#6EE7B7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_R + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const accentColor = isDestroyed
      ? '#F43F5E'
      : s.nearMissGlow > 0.15
        ? '#FACC15'
        : s.isHiding
          ? '#34D399'
          : '#22D3EE';
    const secondaryGlow = isDestroyed
      ? '#FB7185'
      : s.nearMissGlow > 0.15
        ? '#FEF08A'
        : '#A855F7';

    // Ambient halo behind capsule
    const capHalo = ctx.createRadialGradient(0, 0, 4, 0, 0, PLAYER_R + 14);
    capHalo.addColorStop(0, isDestroyed ? 'rgba(244,63,94,0.45)' : s.nearMissGlow > 0.15 ? 'rgba(250,204,21,0.55)' : 'rgba(34,211,238,0.4)');
    capHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = capHalo;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R + 14, 0, Math.PI * 2);
    ctx.fill();

    // Upward thruster plasma plume shooting above capsule during descent
    if (!isDestroyed) {
      const plumeLen = (s.isHiding ? 16 : 30) + Math.sin(s.elapsed * 42) * 7 + speedNorm * 14;
      const plumeGrad = ctx.createLinearGradient(0, -14, 0, -14 - plumeLen);
      plumeGrad.addColorStop(0, '#FFFFFF');
      plumeGrad.addColorStop(0.32, accentColor);
      plumeGrad.addColorStop(0.7, secondaryGlow);
      plumeGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = plumeGrad;
      ctx.beginPath();
      ctx.moveTo(-7.5, -14);
      ctx.lineTo(0, -14 - plumeLen);
      ctx.lineTo(7.5, -14);
      ctx.closePath();
      ctx.fill();

      // Side micro-thruster jets
      for (const sxJet of [-12, 12]) {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.moveTo(sxJet - 2.5, -8);
        ctx.lineTo(sxJet, -8 - plumeLen * 0.48);
        ctx.lineTo(sxJet + 2.5, -8);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Sleek angled aerodynamic wing fins
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    // Left wing
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-22, -13);
    ctx.lineTo(-19, 3);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right wing
    ctx.beginPath();
    ctx.moveTo(9, -4);
    ctx.lineTo(22, -13);
    ctx.lineTo(19, 3);
    ctx.lineTo(9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main futuristic energy capsule hull (pointed downward into the dive)
    const hullGrad = ctx.createLinearGradient(-13, -16, 13, 22);
    hullGrad.addColorStop(0, '#1E293B');
    hullGrad.addColorStop(0.5, '#0F172A');
    hullGrad.addColorStop(1, '#020617');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 23); // Aerodynamic dive nose cone
    ctx.quadraticCurveTo(14, 12, 12, -8);
    ctx.lineTo(7, -17);
    ctx.lineTo(-7, -17);
    ctx.lineTo(-12, -8);
    ctx.quadraticCurveTo(-14, 12, 0, 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing sleek neon armor chevron lines
    ctx.strokeStyle = secondaryGlow;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(0, -5);
    ctx.lineTo(6, -12);
    ctx.stroke();

    // Central plasma energy core visor
    const coreGrad = ctx.createRadialGradient(0, 5, 1, 0, 5, 9);
    coreGrad.addColorStop(0, '#FFFFFF');
    coreGrad.addColorStop(0.45, accentColor);
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(0, 5, 6.2, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sharp metallic visor frame highlight
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 5, 4.8, 7.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Destroyed fracture EMP arcs when breached
    if (isDestroyed) {
      ctx.strokeStyle = '#FFE4E6';
      ctx.lineWidth = 1.8;
      const flickerA = s.dizzyPhase * 12;
      for (let i = 0; i < 3; i++) {
        const ang = flickerA + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 4, Math.sin(ang) * 4);
        ctx.lineTo(Math.cos(ang + 0.3) * 14, Math.sin(ang + 0.3) * 14);
        ctx.lineTo(Math.cos(ang - 0.15) * 23, Math.sin(ang - 0.15) * 23);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 8. High-Speed Slipstream Plasma Sparks (flying off capsule on near-miss)
    for (const drop of s.sweatDrops) {
      const alpha = Math.max(0, drop.life / drop.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FACC15';
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(drop.x, drop.y, drop.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8.5. Shockwave Rings (impact & close-dodge energy pulse)
    for (const sw of s.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.width;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8.6. Directional Scattering Light Sparks
    for (const sp of s.sparkStreaks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      const speed = Math.hypot(sp.vx, sp.vy) || 1;
      const dx = (sp.vx / speed) * sp.len;
      const dy = (sp.vy / speed) * sp.len;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = sp.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - dx, sp.y - dy);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Juice Particles & Sparks
    for (const p of s.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9.5. Finish Celebration Confetti Ribbons
    for (const c of s.confetti) {
      const alpha = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // 10. Floating Feedback Texts ("مراوغة خطيرة! ⚡ +75", "آمن! x2")
    for (const ft of s.floatingLabels) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.font = `900 ${Math.round(14 * ft.scale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(2,6,23,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 11. Subtle Crimson Danger Rim Flash or Golden Dodge Flash
    if (s.nearMissGlow > 0.04) {
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${s.nearMissGlow * 0.65})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    } else if (s.warningFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(244, 63, 94, ${s.warningFlash * 0.65})`;
      ctx.lineWidth = 12;
      ctx.strokeRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }

    // 12. Golden-Emerald Finish Flash on Crossing Portal
    if (s.finishFlash > 0) {
      ctx.save();
      const flashGrad = ctx.createRadialGradient(s.px, PLAYER_Y, 10, s.px, PLAYER_Y, WORLD_H * 0.8);
      flashGrad.addColorStop(0, `rgba(254, 240, 138, ${s.finishFlash * 0.65})`);
      flashGrad.addColorStop(0.5, `rgba(52, 211, 153, ${s.finishFlash * 0.35})`);
      flashGrad.addColorStop(1, `rgba(250, 204, 21, ${s.finishFlash * 0.15})`);
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }

    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }, [isAr]);

  // Draw initial idle background scene once mounted
  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  // Global keyboard & pointer cleanup listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      inputRef.current.keysPressed[e.code] = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.moveLeft = true;
        inputRef.current.dragActive = false;
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.moveRight = true;
        inputRef.current.dragActive = false;
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (phaseRef.current === 'IDLE' || phaseRef.current === 'GAMEOVER') {
          e.preventDefault();
          resetAndStart();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      delete inputRef.current.keysPressed[e.code];
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.moveLeft = Boolean(
          inputRef.current.keysPressed.ArrowLeft || inputRef.current.keysPressed.KeyA
        );
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.moveRight = Boolean(
          inputRef.current.keysPressed.ArrowRight || inputRef.current.keysPressed.KeyD
        );
      }
    };

    const onGlobalRelease = () => {
      inputRef.current.dragActive = false;
      inputRef.current.dragLastClientX = null;
    };

    const onVisibility = () => {
      if (document.hidden && phaseRef.current === 'PLAYING') {
        clearInputs();
        setPhase('PAUSED');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalRelease);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalRelease);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clearInputs, resetAndStart, togglePause]);

  // Keep damaged EMP arcs, shockwaves & scattering sparks animating cleanly on Game Over
  useEffect(() => {
    if (phase !== 'GAMEOVER') return;
    let rafId = 0;
    let last = performance.now();
    const tickDizzy = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.dizzyPhase += dt;
      for (const sw of s.shockwaves) {
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5) + 40 * dt;
        sw.alpha -= dt * 2.2;
      }
      s.shockwaves = s.shockwaves.filter((sw) => sw.alpha > 0);
      for (const sp of s.sparkStreaks) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.2, dt);
        sp.vy *= Math.pow(0.2, dt);
        sp.life -= dt;
      }
      s.sparkStreaks = s.sparkStreaks.filter((sp) => sp.life > 0);
      updateParticles(s.particles, dt);
      const {ox, oy} = updateShake(s.shake, dt);
      s.shakeOx = ox;
      s.shakeOy = oy;
      drawFrame();
      rafId = window.requestAnimationFrame(tickDizzy);
    };
    rafId = window.requestAnimationFrame(tickDizzy);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, drawFrame]);

  // Main 60FPS Game Loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const triggerCollision = (kind: ObstacleKind) => {
      const s = simRef.current;
      clearInputs();
      s.faceMood = 'dizzy';
      s.crashHazardKind = kind;
      stopEngineHum();
      triggerShake(s.shake, 3);
      spawnBurst(s.particles, s.px, PLAYER_Y, '#F43F5E', 24, 290, 'spark', 320);
      spawnBurst(s.particles, s.px, PLAYER_Y, '#22D3EE', 18, 260, 'spark', 280);
      spawnBurst(s.particles, s.px, PLAYER_Y, '#FACC15', 14, 220, 'star', 240);
      s.shockwaves.push(
        {x: s.px, y: PLAYER_Y, r: 10, maxR: 118, color: '#F43F5E', alpha: 0.95, width: 4.5},
        {x: s.px, y: PLAYER_Y, r: 6, maxR: 82, color: '#22D3EE', alpha: 0.9, width: 2.5}
      );
      const sparkPalette = ['#FFE4E6', '#F43F5E', '#FACC15', '#22D3EE', '#E879F9'];
      for (let i = 0; i < 26; i++) {
        const ang = (i * Math.PI * 2) / 26 + (Math.random() - 0.5) * 0.25;
        const spd = 190 + Math.random() * 290;
        s.sparkStreaks.push({
          x: s.px,
          y: PLAYER_Y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          len: 10 + Math.random() * 14,
          color: sparkPalette[i % sparkPalette.length],
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          width: 1.8 + Math.random() * 1.4,
        });
      }
      playCrashBoingBonk(mutedRef.current);

      const finalMeters = Math.floor(s.depthMeters);
      const finalScore = Math.floor(s.score);
      setMeters(finalMeters);
      setScore(finalScore);
      setMultiplier(s.multiplier);
      setNearMisses(s.nearMissCount);
      setHideBonuses(s.hideCount);
      setStormBanner('none');
      setIsHidingHud(false);
      setCrashMsgIdx((prev) => (prev + 1) % 2);

      const record = onGameOverRef.current(finalMeters, finalScore);
      setIsNewBest(record);
      setPhase('GAMEOVER');
    };

    const loop = (now: number) => {
      const rawDt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      const s = simRef.current;
      // Camera remains 100% locked with zero zoom/scale; only tiny micro-slowdown ignored for shake
      s.slowMoTimer = 0;
      const dt = rawDt;

      const inp = inputRef.current;
      const rng = rngRef.current;
      const lvlDifficulty = mode === 'campaign' ? (campaignLevel - 1) / (TOTAL_CAMPAIGN_LEVELS - 1) : 0;

      s.elapsed += dt;
      s.warningFlash = Math.max(0, s.warningFlash - rawDt * 2.4);
      s.nearMissTimer = Math.max(0, s.nearMissTimer - rawDt);
      s.nearMissGlow = Math.max(0, s.nearMissGlow - rawDt * 2.5);
      if (s.nearMissComboTimer > 0) {
        s.nearMissComboTimer = Math.max(0, s.nearMissComboTimer - rawDt);
        if (s.nearMissComboTimer === 0 && s.nearMissCombo > 1) {
          s.nearMissCombo = 1;
        }
      }
      s.shieldInvulnTimer = Math.max(0, s.shieldInvulnTimer - rawDt);
      s.wipePhase += dt;

      // Smooth, fair fall speed progression:
      // Stage 1 is 30% slower (0.70x); Stage 2 is only +15% faster than new Stage 1 (0.805x)
      const stageFactor = getStageSpeedFactor(mode, campaignLevel, s.elapsed);
      const rawBaseSpeed = 305 + Math.min(390, s.elapsed * 9.5);
      const baseSpeed = rawBaseSpeed * stageFactor;
      const stormBoost = s.stormActiveTimer > 0 ? 155 * Math.min(1.15, stageFactor) : 0;
      s.fallSpeed = baseSpeed + stormBoost;

      // Horizontal keyboard/button steering
      const steerAccel = 1850;
      if (inp.moveLeft && !inp.moveRight) {
        s.vx = Math.max(-440, s.vx - steerAccel * dt);
      } else if (inp.moveRight && !inp.moveLeft) {
        s.vx = Math.min(440, s.vx + steerAccel * dt);
      } else if (!inp.dragActive) {
        s.vx *= Math.pow(0.002, dt);
      }
      s.px += s.vx * dt;

      // Smooth bank tilt matching steering velocity
      const targetTilt = Math.max(-0.34, Math.min(0.34, s.vx / 620));
      s.tilt += (targetTilt - s.tilt) * Math.min(1, dt * 14);

      // Check Hide Zone alcove overlap & hover-shelter physics
      let matchedAlcove: HideAlcove | null = null;
      for (const alc of s.alcoves) {
        const yInside = PLAYER_Y >= alc.y + 8 && PLAYER_Y <= alc.y + alc.h - 10;
        const xInside =
          alc.side === 'left' ? s.px <= PLAY_LEFT + 18 : s.px >= PLAY_RIGHT - 18;
        if (yInside && xInside && alc.holdElapsed < alc.maxHold) {
          matchedAlcove = alc;
          break;
        }
      }

      if (matchedAlcove) {
        const justEntered = s.activeAlcoveId !== matchedAlcove.id;
        s.isHiding = true;
        s.activeAlcoveId = matchedAlcove.id;
        matchedAlcove.holdElapsed += dt;

        // Clamp safely inside the recessed balcony cavity
        const pocketX = matchedAlcove.side === 'left' ? 27 : WORLD_W - 27;
        if (!inp.dragActive && !inp.moveLeft && !inp.moveRight) {
          s.px += (pocketX - s.px) * Math.min(1, dt * 11);
        }
        s.px = Math.max(24, Math.min(WORLD_W - 24, s.px));

        if (!matchedAlcove.entered) {
          matchedAlcove.entered = true;
          s.hideCount += 1;
          s.multiplier = Math.min(8, s.multiplier + 1);
          const bonusPts = 150 * s.multiplier;
          s.score += bonusPts;
          playReliefSigh(mutedRef.current);
          playHideBonusChime(mutedRef.current, s.multiplier);
          spawnBurst(s.particles, s.px, PLAYER_Y, '#6EE7B7', 16, 175, 'star', 100);
          s.floatingLabels.push({
            x: matchedAlcove.side === 'left' ? 92 : WORLD_W - 92,
            y: PLAYER_Y - 24,
            text: isAr ? `مخبأ! +${bonusPts} (x${s.multiplier})` : `SAFE! +${bonusPts} (x${s.multiplier})`,
            color: '#6EE7B7',
            alpha: 1,
            vy: -42,
            scale: 1.05,
          });
        } else if (justEntered) {
          playReliefSigh(mutedRef.current);
        }
      } else {
        s.isHiding = false;
        s.activeAlcoveId = null;
        // Normal shaft walls clamp
        if (s.px < PLAY_LEFT + PLAYER_R) {
          s.px = PLAY_LEFT + PLAYER_R;
          if (s.vx < 0) s.vx = 0;
        } else if (s.px > PLAY_RIGHT - PLAYER_R) {
          s.px = PLAY_RIGHT - PLAYER_R;
          if (s.vx > 0) s.vx = 0;
        }
      }

      // World scroll slows down nicely while anchored in Stealth Pod while storm whizzes past!
      const shaftScroll = s.isHiding ? s.fallSpeed * 0.14 : s.fallSpeed;
      s.bgOffset += shaftScroll * dt;
      s.depthMeters += (shaftScroll / 22) * dt;
      s.score += (shaftScroll / 22) * 2.2 * s.multiplier * dt;

      // Update glowing capsule descent Trail Effect
      for (const tn of s.trail) {
        tn.y -= Math.max(115, shaftScroll * 0.56) * dt;
        tn.life -= dt;
      }
      s.trail = s.trail.filter((tn) => tn.life > 0 && tn.y > -60);
      s.trailSpawnAcc += dt;
      if (s.trailSpawnAcc >= 0.022 && s.faceMood !== 'dizzy') {
        s.trailSpawnAcc = 0;
        s.trail.push({
          x: s.px,
          y: PLAYER_Y - 12,
          tilt: s.tilt,
          life: 0.28,
          maxLife: 0.28,
          gold: s.nearMissGlow > 0.15,
        });
        if (s.trail.length > 16) s.trail.shift();
      }

      // Update Speed Lines
      for (const line of s.speedLines) {
        line.y -= s.fallSpeed * line.speedMul * dt;
        if (line.y + line.len < -20) {
          line.y = WORLD_H + Math.random() * 60;
          const rand = Math.random();
          if (rand < 0.42) {
            line.x = PLAY_LEFT + 4 + Math.random() * 52;
          } else if (rand < 0.84) {
            line.x = PLAY_RIGHT - 4 - Math.random() * 52;
          } else {
            line.x = PLAY_LEFT + 60 + Math.random() * (PLAY_RIGHT - PLAY_LEFT - 120);
          }
        }
      }

      // Update Hide Alcoves (anchored alcoves hold smoothly while player is inside!)
      for (const alc of s.alcoves) {
        const alcSpeed = s.isHiding && s.activeAlcoveId === alc.id ? s.fallSpeed * 0.08 : shaftScroll;
        alc.y -= alcSpeed * dt;
      }
      s.alcoves = s.alcoves.filter((a) => a.y + a.h > -60);

      // Periodic Hide Zone & Obstacle Storm Orchestration
      s.stormCooldown -= dt;
      if (s.stormCooldown <= 0 && s.stormWarningTimer <= 0 && s.stormActiveTimer <= 0) {
        const safeSide: 'left' | 'right' = rng() < 0.5 ? 'left' : 'right';
        s.stormSafeSide = safeSide;
        s.stormWarningTimer = 1.25;
        s.alcoves.push(spawnAlcove(safeSide, WORLD_H + 35, true));
        playStormAlert(mutedRef.current);
        setStormSide(safeSide);
        setStormBanner('warning');
      }

      if (s.stormWarningTimer > 0) {
        s.stormWarningTimer -= dt;
        if (s.stormWarningTimer <= 0) {
          s.stormActiveTimer = 2.65;
          setStormBanner('active');
          playPanicScream(mutedRef.current, 0.92, true);
        }
      } else if (s.stormActiveTimer > 0) {
        s.stormActiveTimer -= dt;
        if (s.stormActiveTimer <= 0) {
          s.stormCooldown = Math.max(7.5, 13.5 - lvlDifficulty * 4);
          setStormBanner('none');
        }
      }

      // Regular Hide Alcoves outside storms
      s.nextAlcoveTimer -= dt;
      if (s.nextAlcoveTimer <= 0 && s.stormWarningTimer <= 0 && s.stormActiveTimer <= 0) {
        const side: 'left' | 'right' = rng() < 0.5 ? 'left' : 'right';
        s.alcoves.push(spawnAlcove(side, WORLD_H + 40, false));
        s.nextAlcoveTimer = 4.5 + rng() * 2.5;
      }

      // Spawn Free Shield Gift in Stage 2 AND every odd stage (1, 3, 5, 7, ...)
      const endlessPhaseIndex = Math.floor(s.elapsed / 22) + 1;
      const shouldSpawnShieldNow =
        mode === 'campaign'
          ? (campaignLevel === 2 || campaignLevel % 2 === 1) &&
            s.lastShieldPhase < 1 &&
            s.elapsed >= targetSeconds * 0.4
          : (endlessPhaseIndex === 2 || endlessPhaseIndex % 2 === 1) &&
            s.lastShieldPhase < endlessPhaseIndex &&
            (s.elapsed % 22) >= 8.5;
      if (shouldSpawnShieldNow) {
        s.lastShieldPhase = mode === 'campaign' ? 1 : endlessPhaseIndex;
        let shieldX = WORLD_W / 2 + (rng() - 0.5) * 56;
        const nearBottom = s.obstacles.filter((o) => o.y > WORLD_H - 140);
        for (let attempt = 0; attempt < 6; attempt++) {
          const cand = PLAY_LEFT + 60 + rng() * (PLAY_RIGHT - PLAY_LEFT - 120);
          const clear = nearBottom.every((o) => Math.abs(o.x - cand) > o.r + 48);
          if (clear) {
            shieldX = cand;
            break;
          }
        }
        s.shieldPickups.push({
          id: nextIdRef.current++,
          x: shieldX,
          y: WORLD_H + 38,
          r: 22,
          bobPhase: 0,
          collected: false,
        });
        s.nextSpawnTimer = Math.max(s.nextSpawnTimer, 0.45);
      }

      // Spawn Checkpoint / Rescue Gate every 2 stages (even stages: 2, 4, 6, ... or every 44s in endless)
      const endlessCpIndex = Math.floor(s.elapsed / 44) + 1;
      const shouldSpawnCheckpoint =
        mode === 'campaign'
          ? campaignLevel % 2 === 0 &&
            s.lastCheckpointPhase < 1 &&
            s.elapsed >= targetSeconds * 0.48
          : s.elapsed >= 32 &&
            s.lastCheckpointPhase < endlessCpIndex &&
            (s.elapsed % 44) >= 32;
      if (shouldSpawnCheckpoint) {
        s.lastCheckpointPhase = mode === 'campaign' ? 1 : endlessCpIndex;
        s.checkpointGates.push({
          id: nextIdRef.current++,
          y: WORLD_H + 30,
          activated: false,
        });
      }

      // Update & Activate Checkpoint / Rescue Gates
      for (const cp of s.checkpointGates) {
        cp.y -= shaftScroll * dt;
        if (!cp.activated && cp.y <= PLAYER_Y + 8) {
          cp.activated = true;
          s.hasCheckpointRescue = true;
          setHasCheckpointHud(true);
          playCheckpointSavedSound(mutedRef.current);
          spawnBurst(s.particles, s.px, PLAYER_Y, '#34D399', 16, 200, 'star', 160);
          s.floatingLabels.push({
            x: WORLD_W / 2,
            y: PLAYER_Y - 38,
            text: isAr ? 'نقطة إنقاذ مفعّلة! 🚩' : 'CHECKPOINT SAVED! 🚩',
            color: '#6EE7B7',
            alpha: 1,
            vy: -42,
            scale: 1.06,
          });
        }
      }
      s.checkpointGates = s.checkpointGates.filter((cp) => cp.y > -60);

      // Update & Collect Shield Pickups
      for (const sp of s.shieldPickups) {
        sp.y -= shaftScroll * 0.94 * dt;
        sp.bobPhase += dt * 4.5;
        if (!sp.collected) {
          const d = Math.hypot(s.px - sp.x, PLAYER_Y - sp.y);
          if (d < PLAYER_R + sp.r + 12) {
            sp.collected = true;
            s.hasShield = true;
            setHasShieldHud(true);
            playShieldPickupSound(mutedRef.current);
            spawnBurst(s.particles, sp.x, sp.y, '#38BDF8', 18, 210, 'star', 180);
            spawnBurst(s.particles, sp.x, sp.y, '#FACC15', 10, 160, 'spark', 140);
            s.floatingLabels.push({
              x: Math.max(92, Math.min(WORLD_W - 92, sp.x)),
              y: PLAYER_Y - 36,
              text: isAr ? 'درع حماية مجاني! 🛡️' : 'FREE SHIELD! 🛡️',
              color: '#7DD3FC',
              alpha: 1,
              vy: -42,
              scale: 1.08,
            });
          }
        }
      }
      s.shieldPickups = s.shieldPickups.filter((sp) => !sp.collected && sp.y > -60);

      // Spawn Finish Portal Gate ~2 seconds before stage completion in Campaign mode
      if (mode === 'campaign' && !s.finishPortalSpawned && s.elapsed >= Math.max(2, targetSeconds - 2.05)) {
        s.finishPortalSpawned = true;
        s.finishPortalY = PLAYER_Y + Math.max(WORLD_H - PLAYER_Y + 45, s.fallSpeed * 1.95);
        // Clear any storm banner smoothly for the final finish stretch
        if (s.stormActiveTimer > 0) {
          s.stormActiveTimer = 0;
          setStormBanner('none');
        }
      }

      // Move Finish Portal upward & detect crossing through the portal
      if (s.finishPortalSpawned && !s.finishPortalCrossed) {
        const approachSpeed =
          s.elapsed >= targetSeconds
            ? Math.max(shaftScroll, s.fallSpeed * 1.35)
            : Math.max(shaftScroll, s.fallSpeed * 0.9);
        s.finishPortalY -= approachSpeed * dt;

        if (s.finishPortalY <= PLAYER_Y + 6) {
          s.finishPortalCrossed = true;
          s.finishCelebrationTimer = 0.65;
          s.finishFlash = 1;
          s.faceMood = 'relieved';
          setFinishCrossedHud(true);
          setElapsedSec(targetSeconds);
          clearInputs();
          playCheckpointRescueSound(mutedRef.current);
          triggerShake(s.shake, 7);
          spawnBurst(s.particles, s.px, PLAYER_Y, '#FACC15', 26, 260, 'star', 240);
          spawnBurst(s.particles, s.px, PLAYER_Y, '#34D399', 22, 230, 'spark', 200);

          const confettiColors = ['#FACC15', '#34D399', '#38BDF8', '#F472B6', '#FDE047', '#FFFFFF'];
          for (let cIdx = 0; cIdx < 36; cIdx++) {
            const angle = -Math.PI + Math.random() * Math.PI * 2;
            const spd = 95 + Math.random() * 240;
            s.confetti.push({
              x: s.px + (Math.random() - 0.5) * 140,
              y: PLAYER_Y + (Math.random() - 0.5) * 30,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd - 90,
              w: 6 + Math.random() * 5,
              h: 4 + Math.random() * 4,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 14,
              color: confettiColors[cIdx % confettiColors.length],
              life: 0.8 + Math.random() * 0.4,
              maxLife: 1.2,
            });
          }

          s.floatingLabels.push({
            x: WORLD_W / 2,
            y: PLAYER_Y - 42,
            text: isAr ? 'نهاية المرحلة! 🏁🎉' : 'STAGE CLEAR! 🏁🎉',
            color: '#FEF08A',
            alpha: 1,
            vy: -38,
            scale: 1.18,
          });
        }
      } else if (s.finishPortalCrossed) {
        s.finishPortalY -= shaftScroll * dt;
      }

      // Obstacle Spawning (guaranteed safe corridor & vertical spacing across all stages)
      const nearFinishStopSpawning = mode === 'campaign' && s.elapsed >= Math.max(2, targetSeconds - 1.75);
      s.nextSpawnTimer -= dt;
      if (s.nextSpawnTimer <= 0 && !nearFinishStopSpawning && !s.finishPortalCrossed) {
        const speedNorm = Math.min(1, Math.max(0, (s.fallSpeed - 210) / 450));
        const isStage1 = stageFactor <= 0.72;
        const isStage2 = !isStage1 && stageFactor <= 0.82;
        if (s.stormActiveTimer > 0) {
          // Dense fast central barrage leaving Hide Zone side safe!
          const roll = rng();
          const kind: ObstacleKind = roll < 0.35 ? 'fireball' : roll < 0.7 ? 'saw' : 'bird';
          const obs = spawnObstacle(kind, WORLD_H + 35, rng, speedNorm, undefined, stageFactor, s.obstacles);
          const safeMargin = isStage1 ? 98 : isStage2 ? 92 : 86;
          // Push storm hazards into the center/opposite lane so Hide Alcove feels heroically safe
          if (s.stormSafeSide === 'left') {
            obs.x = Math.max(PLAY_LEFT + safeMargin, obs.x);
          } else {
            obs.x = Math.min(PLAY_RIGHT - safeMargin, obs.x);
          }
          s.obstacles.push(obs);
          s.nextSpawnTimer = Math.max(0.24, (isStage1 ? 105 : isStage2 ? 98 : 88) / Math.max(240, s.fallSpeed));
        } else {
          const kinds: ObstacleKind[] = isStage1
            ? ['spike', 'saw', 'fireball', 'spike', 'saw', 'bird']
            : ['spike', 'saw', 'fireball', 'bird'];
          const pick = kinds[Math.floor(rng() * kinds.length)];
          s.obstacles.push(
            spawnObstacle(pick, WORLD_H + 40, rng, speedNorm, undefined, stageFactor, s.obstacles)
          );
          const minVertDist = isStage1 ? 245 : isStage2 ? 230 : 205;
          s.nextSpawnTimer = Math.max(0.32, minVertDist / Math.max(210, s.fallSpeed));
        }
      }

      // Update Obstacles & Check Collisions / Near Misses
      let closestDist = 999;
      for (const o of s.obstacles) {
        if (o.kind === 'fireball' && (o.telegraphTimer ?? 0) > 0) {
          if (!o.telegraphTriggered) {
            o.telegraphTriggered = true;
            playLaserLockWarning(mutedRef.current);
          }
          o.telegraphTimer = Math.max(0, (o.telegraphTimer ?? 0) - rawDt);
          o.y = WORLD_H - 18;
          if (o.telegraphTimer <= 0) {
            playLaunchWhoosh(mutedRef.current, 0.85);
          }
          continue;
        }
        o.y -= (s.fallSpeed + o.vyExtra) * dt;
        o.x += o.vx * dt;
        o.spin += dt * 11;

        if (o.kind === 'saw') {
          if (o.x - o.r < PLAY_LEFT + 6) {
            o.x = PLAY_LEFT + 6 + o.r;
            o.vx = Math.abs(o.vx);
          } else if (o.x + o.r > PLAY_RIGHT - 6) {
            o.x = PLAY_RIGHT - 6 - o.r;
            o.vx = -Math.abs(o.vx);
          }
        } else if (o.kind === 'bird') {
          if (o.x < PLAY_LEFT + 18) {
            o.x = PLAY_LEFT + 18;
            o.vx = Math.abs(o.vx);
          } else if (o.x > PLAY_RIGHT - 18) {
            o.x = PLAY_RIGHT - 18;
            o.vx = -Math.abs(o.vx);
          }
        }

        // Collision & Near-Miss calculation (15% smaller player hitbox)
        let hit = false;
        let edgeDist = 999;

        if (o.kind === 'spike') {
          const isLeft = o.side === 'left';
          const rx1 = isLeft ? PLAY_LEFT : PLAY_RIGHT - o.w;
          const rx2 = isLeft ? PLAY_LEFT + o.w : PLAY_RIGHT;
          const ry1 = o.y - 11;
          const ry2 = o.y + 11;
          const cx = Math.max(rx1, Math.min(s.px, rx2));
          const cy = Math.max(ry1, Math.min(PLAYER_Y, ry2));
          const dist = Math.hypot(s.px - cx, PLAYER_Y - cy);
          edgeDist = dist - PLAYER_SPIKE_HIT_R;
          hit = dist < PLAYER_SPIKE_HIT_R;
        } else {
          const dist = Math.hypot(s.px - o.x, PLAYER_Y - o.y);
          const safeHitR = PLAYER_CIRCLE_HIT_R + (o.r - 3.5);
          edgeDist = dist - safeHitR;
          hit = dist < safeHitR;
        }

        closestDist = Math.min(closestDist, edgeDist);

        if (s.isHiding || s.finishPortalCrossed) {
          // Player is safely shielded inside the Hide Zone or already crossed the Finish Portal!
          if (s.isHiding && !o.deflected && Math.hypot(s.px - o.x, PLAYER_Y - o.y) < 76) {
            o.deflected = true;
            s.score += 25 * s.multiplier;
            spawnBurst(s.particles, s.px + (s.px < WORLD_W / 2 ? 22 : -22), PLAYER_Y, '#34D399', 6, 120, 'spark', 100);
          }
          continue;
        }

        if (hit) {
          if (s.shieldInvulnTimer > 0) {
            continue;
          }
          if (s.hasShield) {
            s.hasShield = false;
            s.shieldInvulnTimer = 1.35;
            o.deflected = true;
            o.y = -200;
            setHasShieldHud(false);
            triggerShake(s.shake, 11);
            spawnBurst(s.particles, s.px, PLAYER_Y, '#38BDF8', 22, 260, 'star', 240);
            spawnBurst(s.particles, s.px, PLAYER_Y, '#FDE047', 14, 210, 'spark', 200);
            playShieldBreakSound(mutedRef.current);
            s.floatingLabels.push({
              x: Math.max(96, Math.min(WORLD_W - 96, s.px)),
              y: PLAYER_Y - 38,
              text: isAr ? 'حماك الدرع! نجوت 🛡️' : 'SHIELD SAVED YOU! 🛡️',
              color: '#7DD3FC',
              alpha: 1,
              vy: -46,
              scale: 1.08,
            });
            continue;
          }
          if (s.hasCheckpointRescue) {
            s.hasCheckpointRescue = false;
            s.shieldInvulnTimer = 1.65;
            for (const nearObs of s.obstacles) {
              if (Math.abs(nearObs.y - PLAYER_Y) < 155) {
                nearObs.deflected = true;
                nearObs.y = -220;
              }
            }
            setHasCheckpointHud(false);
            triggerShake(s.shake, 10);
            spawnBurst(s.particles, s.px, PLAYER_Y, '#34D399', 24, 260, 'star', 250);
            spawnBurst(s.particles, s.px, PLAYER_Y, '#FACC15', 16, 220, 'spark', 200);
            playCheckpointRescueSound(mutedRef.current);
            s.floatingLabels.push({
              x: WORLD_W / 2,
              y: PLAYER_Y - 40,
              text: isAr ? 'تم إنقاذك من نقطة التفتيش! 🚩' : 'CHECKPOINT RESCUE! 🚩',
              color: '#6EE7B7',
              alpha: 1,
              vy: -44,
              scale: 1.08,
            });
            continue;
          }
          triggerCollision(o.kind);
          return;
        }

        // Trigger exhilarating Close Dodge ("مراوغة خطيرة!") with Combo Multiplier & golden sparks (NO camera zoom!)
        if (!o.nearMissed && edgeDist < 24 && o.y < PLAYER_Y + 34 && o.y > PLAYER_Y - 34) {
          o.nearMissed = true;
          s.nearMissCount += 1;
          s.nearMissCombo = Math.min(8, s.nearMissCombo < 2 ? 2 : s.nearMissCombo + 1);
          s.nearMissComboTimer = 3.6;
          s.slowMoTimer = 0;
          const totalMult = Math.max(s.multiplier, s.nearMissCombo);
          const nearPts = 75 * totalMult;
          s.score += nearPts;
          s.nearMissTimer = 0.7;
          s.nearMissGlow = 1;
          // Crisp ultra-subtle micro-shake (<= 3px) returning instantly to zero
          triggerShake(s.shake, 2.8);
          playNearMissGasp(
            mutedRef.current,
            Math.min(1, (s.fallSpeed - 300) / 400),
            s.nearMissCombo
          );
          s.shockwaves.push({
            x: s.px,
            y: PLAYER_Y,
            r: 14,
            maxR: 72,
            color: '#FACC15',
            alpha: 0.92,
            width: 3,
          });
          // Golden spark burst & streaking sparks for cinematic close dodge
          spawnBurst(s.particles, s.px, PLAYER_Y, '#FACC15', 14, 240, 'star', 200);
          spawnBurst(s.particles, s.px, PLAYER_Y, '#FEF08A', 10, 200, 'spark', 180);
          for (let spIdx = 0; spIdx < 10; spIdx++) {
            const ang = (spIdx * Math.PI * 2) / 10 + (Math.random() - 0.5) * 0.3;
            const spd = 150 + Math.random() * 190;
            s.sparkStreaks.push({
              x: s.px,
              y: PLAYER_Y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              len: 9 + Math.random() * 10,
              color: spIdx % 2 === 0 ? '#FACC15' : '#FEF08A',
              life: 0.28 + Math.random() * 0.16,
              maxLife: 0.44,
              width: 2,
            });
          }
          for (let d = 0; d < 8; d++) {
            const side = d % 2 === 0 ? -1 : 1;
            s.sweatDrops.push({
              x: s.px + side * 14,
              y: PLAYER_Y,
              vx: side * (85 + Math.random() * 80),
              vy: -75 - Math.random() * 65,
              life: 0.42,
              maxLife: 0.42,
              r: 2.5 + Math.random() * 1.5,
            });
          }
          s.floatingLabels.push({
            x: Math.max(92, Math.min(WORLD_W - 92, s.px)),
            y: PLAYER_Y - 38,
            text: isAr
              ? `مراوغة x${s.nearMissCombo}! ⚡ +${nearPts}`
              : `DODGE x${s.nearMissCombo}! ⚡ +${nearPts}`,
            color: '#FDE047',
            alpha: 1,
            vy: -54,
            scale: 1.08,
          });
        }
      }

      s.obstacles = s.obstacles.filter((o) => o.y > -90);

      // Update Face Expression Mood
      if (s.isHiding || s.finishPortalCrossed) {
        s.faceMood = 'relieved';
      } else if (s.nearMissTimer > 0) {
        s.faceMood = 'nearmiss';
      } else {
        s.faceMood = 'scream';
      }

      // Smooth continuous deep-bass energy engine hum tracking fall velocity
      const humSpeedNorm = Math.min(1, Math.max(0, (s.fallSpeed - 240) / 440));
      updateEngineHum(
        mutedRef.current,
        !s.finishPortalCrossed,
        humSpeedNorm,
        s.isHiding
      );

      // Subtle low-end warp pulse near high speed or close danger
      s.screamCooldown -= dt;
      if (!s.isHiding && !s.finishPortalCrossed && s.screamCooldown <= 0) {
        const speedIntensity = Math.min(1, (s.fallSpeed - 290) / 420);
        const dangerBoost = closestDist < 65 ? 0.25 : 0;
        const pulseLevel = Math.min(1, speedIntensity * 0.65 + dangerBoost);
        playPanicScream(mutedRef.current, pulseLevel, false);
        s.screamCooldown = Math.max(2.6, 4.2 - speedIntensity * 1.4);
      }

      // Golden slipstream spark physics
      for (const drop of s.sweatDrops) {
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        drop.vy += 180 * dt;
        drop.life -= dt;
      }
      s.sweatDrops = s.sweatDrops.filter((d) => d.life > 0);

      // Shockwaves & directional spark streaks
      for (const sw of s.shockwaves) {
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 9) + 35 * dt;
        sw.alpha -= dt * 2.4;
      }
      s.shockwaves = s.shockwaves.filter((sw) => sw.alpha > 0);

      for (const sp of s.sparkStreaks) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
      }
      s.sparkStreaks = s.sparkStreaks.filter((sp) => sp.life > 0);

      // Confetti & Golden Flash physics
      s.finishFlash = Math.max(0, s.finishFlash - dt * 1.5);
      for (const c of s.confetti) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 320 * dt;
        c.rot += c.vrot * dt;
        c.life -= dt;
      }
      s.confetti = s.confetti.filter((c) => c.life > 0);

      // Floating labels physics
      for (const fl of s.floatingLabels) {
        fl.y += fl.vy * dt;
        fl.alpha -= dt * 1.15;
      }
      s.floatingLabels = s.floatingLabels.filter((f) => f.alpha > 0);

      // Screen shake (capped <= 3px, fast return to zero) & particles
      updateParticles(s.particles, dt);
      const {ox, oy} = updateShake(s.shake, rawDt);
      s.shakeOx = Math.max(-3, Math.min(3, ox));
      s.shakeOy = Math.max(-3, Math.min(3, oy));

      // Periodic HUD sync
      s.hudTick += dt;
      if (s.hudTick > 0.08) {
        s.hudTick = 0;
        setMeters(Math.floor(s.depthMeters));
        setScore(Math.floor(s.score));
        setMultiplier(s.multiplier);
        setNearMissComboHud(s.nearMissCombo);
        setNearMisses(s.nearMissCount);
        setHideBonuses(s.hideCount);
        setElapsedSec(s.finishPortalCrossed ? targetSeconds : Math.min(targetSeconds || s.elapsed, s.elapsed));
        setIsHidingHud(s.isHiding);
      }

      drawFrame();

      // Campaign survival victory check after Finish Portal crossing & short celebration
      if (mode === 'campaign' && s.finishPortalCrossed) {
        s.finishCelebrationTimer -= dt;
        if (s.finishCelebrationTimer <= 0) {
          clearInputs();
          const finalMeters = Math.floor(s.depthMeters);
          const finalScore = Math.floor(s.score);
          setMeters(finalMeters);
          setScore(finalScore);
          setElapsedSec(targetSeconds);
          onGameOverRef.current(finalMeters, finalScore);
          setIsFullscreen(false);
          onCampaignWinRef.current?.(campaignLevel);
          setPhase('WON');
          return;
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      stopEngineHum();
    };
  }, [phase, campaignLevel, mode, targetSeconds, isAr, clearInputs, drawFrame, spawnAlcove, spawnObstacle]);

  const timeLeft = Math.max(0, targetSeconds - elapsedSec);

  return (
    <div
      ref={stageRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        isFullscreen
          ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x flex items-center justify-center overflow-hidden bg-[#03060F] select-none'
          : 'mx-auto flex w-full items-center justify-center select-none'
      }
    >
      {/* Portrait 9:16 Vertical Stage — Cyberpunk Freefall Shaft */}
      <div
        className={`${
          isFullscreen
            ? 'relative aspect-[9/16] h-full max-h-[100dvh] w-auto max-w-full overflow-hidden border-x border-cyan-400/50 bg-[#04070F] shadow-[0_0_55px_rgba(34,211,238,0.22)]'
            : 'relative aspect-[9/16] w-full max-w-[410px] overflow-hidden rounded-3xl border-2 border-cyan-400/55 bg-[#04070F] shadow-[0_0_48px_rgba(34,211,238,0.22)]'
        } transition-all duration-300 ${studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''}`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (phase !== 'PLAYING') return;
            getFreefallAudioCtx();
            inputRef.current.dragActive = true;
            inputRef.current.dragLastClientX = e.clientX;
          }}
          onPointerMove={(e) => {
            if (phase !== 'PLAYING' || !inputRef.current.dragActive) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const prev = inputRef.current.dragLastClientX;
            inputRef.current.dragLastClientX = e.clientX;
            if (prev === null || rect.width <= 0) return;
            const scaleToWorld = WORLD_W / rect.width;
            const dxWorld = (e.clientX - prev) * scaleToWorld;
            simRef.current.px = Math.max(
              24,
              Math.min(WORLD_W - 24, simRef.current.px + dxWorld)
            );
            simRef.current.vx = Math.max(-460, Math.min(460, dxWorld * 52));
          }}
          onPointerUp={() => {
            inputRef.current.dragActive = false;
            inputRef.current.dragLastClientX = null;
          }}
          onPointerCancel={() => {
            inputRef.current.dragActive = false;
            inputRef.current.dragLastClientX = null;
          }}
          className="block h-full w-full cursor-ew-resize touch-none select-none"
        />

        {/* Compact Top Floating HUD */}
        <div className="pointer-events-none absolute inset-x-2 top-2.5 z-20 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {/* Telemetry Glass Pill */}
            <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-[#050A18]/80 px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-md">
              <span className="inline-flex items-center gap-1 font-mono text-cyan-300 tabular-nums">
                <ArrowDown className="h-3 w-3 text-cyan-300" />
                {meters}m
              </span>
              <span className="text-slate-400">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-amber-300 tabular-nums">
                <Trophy className="h-3 w-3" />
                {score}
              </span>
              {multiplier > 1 && (
                <span className="rounded-md bg-emerald-500/35 px-1.5 py-0.5 font-mono text-[10px] font-black text-emerald-200">
                  x{multiplier}
                </span>
              )}
              {hasShieldHud && phase === 'PLAYING' && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-sky-500/35 px-1.5 py-0.5 text-[10px] font-black text-sky-200">
                  <ShieldCheck className="h-3 w-3 text-sky-300" />
                  <span>{isAr ? 'درع' : 'Shield'}</span>
                </span>
              )}
              {hasCheckpointHud && phase === 'PLAYING' && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/35 px-1.5 py-0.5 text-[10px] font-black text-emerald-200">
                  <span>🚩</span>
                  <span>{isAr ? 'إنقاذ' : 'Save'}</span>
                </span>
              )}
              {bestScore > 0 && phase === 'IDLE' && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {isAr ? `الأفضل ${bestScore}m` : `Best ${bestScore}m`}
                  </span>
                </>
              )}
            </div>

            {/* Quick Action Buttons: During active fall show ONLY Pause to prevent accidental taps */}
            <div className="pointer-events-auto flex items-center gap-1">
              {phase !== 'PLAYING' && <StudioModeButton lang={lang} compact />}

              {phase !== 'PLAYING' && onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#050A18]/80 text-slate-100 backdrop-blur-md transition hover:border-cyan-300 active:scale-95"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                  )}
                </button>
              )}

              {(phase === 'PLAYING' || phase === 'PAUSED') && (
                <button
                  type="button"
                  onClick={togglePause}
                  aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#1E293B] bg-[#151F32]/90 text-amber-200 backdrop-blur-md transition hover:border-[#F59E0B]/50 active:scale-95"
                >
                  {phase === 'PAUSED' ? (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                </button>
              )}

              {phase !== 'PLAYING' && (
                <DeepLinkShareButton
                  lang={lang}
                  gameId="freefall_panic"
                  compact
                  variant="hud"
                  className="h-8 w-8"
                />
              )}

              {phase !== 'PLAYING' && (
                <UnifiedFullscreenButton
                  lang={lang}
                  isFullscreen={isFullscreen}
                  mode={fs.mode}
                  supportsNative={fs.supportsNative}
                  onClick={() => void fs.toggle()}
                  variant="floating"
                  compact
                  className="h-8 w-8"
                />
              )}

              {phase !== 'PLAYING' && isFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    clearInputs();
                    setIsFullscreen(false);
                    if (phase === 'IDLE') exitToGames?.();
                  }}
                  aria-label={isAr ? 'خروج' : 'Exit'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-400/50 bg-rose-500/25 text-rose-100 backdrop-blur-md transition hover:bg-rose-500/40 active:scale-95"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Glowing Near-Miss Combo Multiplier Counter (x2, x3, x4...) */}
          {phase === 'PLAYING' && nearMissComboHud >= 2 && (
            <div className="mx-auto flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-500/30 via-yellow-400/35 to-orange-500/30 px-3.5 py-0.5 text-xs font-black text-yellow-200 shadow-[0_0_22px_rgba(250,204,21,0.55)] backdrop-blur-md">
              <Zap className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" />
              <span className="font-mono tracking-wider tabular-nums">
                {isAr ? `كومبو x${nearMissComboHud}` : `COMBO x${nearMissComboHud}`}
              </span>
            </div>
          )}

          {/* Top Stage Progress Bar (0% to 100% with live player marker & finish flag) */}
          {mode === 'campaign' && phase === 'PLAYING' && (() => {
            const pct = finishCrossedHud
              ? 100
              : Math.min(99, Math.max(0, Math.round((elapsedSec / Math.max(1, targetSeconds)) * 100)));
            return (
              <div className="flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/75 px-2.5 py-1 shadow-md backdrop-blur-md">
                <span className="font-mono text-[10px] font-black text-amber-300 tabular-nums">
                  {pct}%
                </span>
                <div dir="ltr" className="relative flex h-2 flex-1 items-center rounded-full bg-slate-800/95">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      finishCrossedHud
                        ? 'bg-gradient-to-r from-emerald-400 via-yellow-300 to-amber-400'
                        : 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300'
                    }`}
                    style={{width: `${pct}%`}}
                  />
                  {/* Player Position Indicator */}
                  <span
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)] transition-all duration-150"
                    style={{left: `${pct}%`}}
                  />
                </div>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold tabular-nums ${
                    finishCrossedHud ? 'text-emerald-300' : 'text-cyan-200'
                  }`}
                >
                  <Flag className="h-3 w-3 text-amber-300" />
                  <span>{timeLeft.toFixed(1)}s</span>
                </span>
              </div>
            );
          })()}

          {/* Storm / Stealth Pod Alert Pill */}
          {phase === 'PLAYING' && isHidingHud && (
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-400/70 bg-emerald-950/85 px-3 py-1 text-[11px] font-black text-emerald-200 shadow-lg backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              <span>{isAr ? 'داخل كبسولة التمويه الآمنة ⚡' : 'STEALTH POD ACTIVE ⚡'}</span>
            </div>
          )}

          {phase === 'PLAYING' && !isHidingHud && stormBanner !== 'none' && (
            <div className="mx-auto inline-flex animate-pulse items-center gap-1.5 rounded-full border border-rose-500/80 bg-rose-950/90 px-3 py-1 text-[11px] font-black text-rose-100 shadow-lg backdrop-blur-md">
              <span>
                {stormBanner === 'warning'
                  ? isAr
                    ? `⚠️ عاصفة ليزر! المخبأ ${stormSide === 'left' ? '⬅️ يسار' : 'يمين ➡️'}`
                    : `⚠️ LASER STORM! SAFE ${stormSide === 'left' ? '⬅️ LEFT' : 'RIGHT ➡️'}`
                  : isAr
                    ? `🔥 هجوم مكثّف! ادخل المخبأ ${stormSide === 'left' ? '⬅️' : '➡️'}`
                    : `🔥 BARRAGE! DUCK INTO ${stormSide === 'left' ? '⬅️' : '➡️'}`}
              </span>
            </div>
          )}
        </div>

        {/* Start Overlay */}
        {phase === 'IDLE' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0B1120]/88 p-5 pt-14 text-center backdrop-blur-[2px]">
            <div className="w-full max-w-xs space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#0B1120] text-[#F59E0B] shadow-lg">
                <Zap className="h-7 w-7 fill-[#F59E0B]/20" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-black tracking-tight text-white">
                  {isAr ? 'السقوط المرعب' : 'Freefall Panic'}
                </h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  {isAr
                    ? 'قاد كبسولة الطاقة عبر النفق المظلم! راوغ شفرات الليزر الدوّارة، ألغام البلازما، وأشعة الليزر الحمراء — واحتمِ بكبسولات التمويه الآمنة ⚡'
                    : 'Pilot the energy capsule down the cyber shaft! Dodge spinning laser blades, plasma mines, and red laser beams — dive into stealth pods ⚡'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                <div className="rounded-xl border border-[#1E293B] bg-[#0B1120] px-2.5 py-2 text-slate-200">
                  {isAr ? '👆 اسحب في أي مكان للمراوغة' : '👆 Drag anywhere to dodge'}
                </div>
                <div className="rounded-xl border border-[#1E293B] bg-[#0B1120] px-2.5 py-2 text-amber-200">
                  {isAr ? '⚡ مراوغة خطيرة ×8' : '⚡ Close Dodge ×8'}
                </div>
              </div>

              {mode === 'campaign' && (campaignLevel === 2 || campaignLevel % 2 === 1) && (
                <div className="rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-[11px] font-extrabold text-sky-100">
                  {isAr
                    ? `🎁 هدية المرحلة ${campaignLevel}: درع طاقة مجاني في المنتصف 🛡️`
                    : `🎁 Stage ${campaignLevel}: Free Energy Shield mid-stage 🛡️`}
                </div>
              )}
              {mode === 'campaign' && campaignLevel % 2 === 0 && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-extrabold text-emerald-100">
                  {isAr
                    ? '🚩 نقطة تفتيش وإنقاذ تلقائية في منتصف المرحلة!'
                    : '🚩 Automatic Checkpoint Rescue mid-stage!'}
                </div>
              )}

              <button
                type="button"
                onClick={resetAndStart}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-base font-black text-[#0B1120] shadow-xl shadow-[#F59E0B]/25 transition active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>{isAr ? 'ابدأ الهبوط ⚡' : 'Initiate Freefall ⚡'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B1120]/88 p-4 text-center backdrop-blur-md">
            <div className="w-full max-w-[270px] space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
              <p className="text-lg font-black text-white">
                {isAr ? 'النظام متوقف مؤقتاً' : 'Drop Paused'}
              </p>
              <div className="flex justify-center gap-3 font-mono text-xs font-bold text-cyan-300">
                <span>{meters}m</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300">{score}</span>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120] transition active:scale-95"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'متابعة الهبوط' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetAndStart}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#0B1120] text-sm font-bold text-white transition hover:border-slate-600 active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة فورية' : 'Instant Replay'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage Cleared Overlay (Campaign) */}
        {phase === 'WON' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#041D14]/88 p-4 text-center backdrop-blur-md">
            <div className="w-full max-w-[290px] space-y-4 rounded-3xl border border-emerald-400/40 bg-[#062E20]/95 p-5 shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/20 text-emerald-300">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="text-lg font-black text-white">
                {isAr
                  ? `نجوت من السقوط — المرحلة ${campaignLevel}!`
                  : `Survived Stage ${campaignLevel}!`}
              </p>
              <p className="text-xs font-bold text-emerald-200">
                {isAr ? `العمق ${meters}م · النقاط ${score}` : `Depth ${meters}m · ${score} pts`}
              </p>
              <button
                type="button"
                onClick={resetAndStart}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة اللعب' : 'Play Again'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay — Cyberpunk Breach Failed + Challenge Friend Button */}
        {phase === 'GAMEOVER' && (
          <div className="absolute inset-x-3 bottom-4 z-30 flex flex-col items-center text-center">
            <div className="w-full space-y-3 rounded-3xl border border-rose-500/60 bg-[#060916]/94 p-4 shadow-[0_0_40px_rgba(244,63,94,0.28)] backdrop-blur-md">
              {isNewBest && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 text-[11px] font-black text-amber-300">
                  <Sparkles className="h-3 w-3" />
                  <span>{isAr ? 'رقم عمق قياسي جديد! ⚡' : 'New Depth Record! ⚡'}</span>
                </span>
              )}

              <div>
                <p className="text-lg font-black text-white">
                  {isAr
                    ? crashMsgIdx === 0
                      ? 'تم التدمير! 💥'
                      : 'فشل الاختراق! ⚡'
                    : crashMsgIdx === 0
                      ? 'OBLITERATED! 💥'
                      : 'BREACH FAILED! ⚡'}
                </p>
                <p className="text-[11px] text-slate-300">
                  {isAr
                    ? `أعلى عمق محفوظ: ${Math.max(bestScore, meters)}م`
                    : `Local Best Depth: ${Math.max(bestScore, meters)}m`}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-cyan-400/15 bg-slate-950/85 p-2 text-[11px]">
                <div>
                  <span className="block text-[10px] text-slate-400">{isAr ? 'العمق' : 'Depth'}</span>
                  <strong className="font-mono text-sm text-cyan-300">{meters}m</strong>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">{isAr ? 'النقاط' : 'Score'}</span>
                  <strong className="font-mono text-sm text-amber-300">{score}</strong>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">{isAr ? 'مخابئ/مراوغة' : 'Safe/Dodge'}</span>
                  <strong className="font-mono text-sm text-emerald-300">
                    {hideBonuses}/{nearMisses}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={resetAndStart}
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-[#F59E0B] px-3 text-xs font-black text-[#0B1120] shadow-xl shadow-amber-500/25 transition hover:bg-[#FBBF24] active:scale-95 sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>{isAr ? 'إعادة اللعب فوراً' : 'Instant Replay'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleChallengeFriend}
                  className={`inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-black shadow-lg transition active:scale-95 sm:text-sm ${
                    challengeCopied
                      ? 'border-emerald-400/75 bg-emerald-500/25 text-emerald-100'
                      : 'border-amber-400/60 bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-200 hover:border-amber-300 hover:brightness-110'
                  }`}
                >
                  {challengeCopied ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-300" />
                  ) : (
                    <Flame className="h-4 w-4 shrink-0 text-amber-300" />
                  )}
                  <span>
                    {challengeCopied
                      ? isAr
                        ? 'تم النسخ!'
                        : 'Copied!'
                      : isAr
                        ? 'تحدَّ صديقك 🔥'
                        : 'Challenge 🔥'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
