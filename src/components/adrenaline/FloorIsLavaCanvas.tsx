import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  Coins,
  Flame,
  Magnet,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Share2,
  Shield,
  Snowflake,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type {Language} from '../../types';
import {playStageCompleteFanfare} from '../../utils/academyAudio';
import {createSeededRandom, getSurvivalSeconds, TOTAL_CAMPAIGN_LEVELS} from '../campaign/campaignTypes';
import {useGameExit} from '../campaign/GameExitContext';
import {useUnifiedFullscreen} from '../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../common/UnifiedFullscreenButton';
import {
  createShakeState,
  getBiomePalette,
  spawnBurst,
  triggerShake,
  updateParticles,
} from '../campaign/gameJuice';
import type {JuiceParticle} from '../campaign/gameJuice';
import type {AdrenalinePhase} from './adrenalineTypes';
import {PLAYER_R, renderLavaScene, SHAFT_W} from './lavaRenderer';
import type {RenderViewport} from './lavaRenderer';
import {
  getLavaAudioCtx,
  getLavaSkinById,
  LAVA_HERO_SKINS,
  loadSavedLavaSkin,
  saveLavaSkin,
  sfxBounce,
  sfxCoin,
  sfxCombo10Activate,
  sfxCrumble,
  sfxGameOver,
  sfxIceBounce,
  sfxJetpackTick,
  sfxPowerUp,
  sfxShieldSave,
  sfxSuperBoost,
} from './lavaTypes';
import type {
  CoinItem,
  CrumblePiece,
  Ember,
  FloatingText,
  LavaBubble,
  LavaSkinId,
  ObstacleItem,
  Platform,
  PlatformKind,
  PowerUpItem,
  ScarfNode,
  TrailPoint,
} from './lavaTypes';

interface FloorIsLavaCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  campaignLevel?: number;
  bestScore: number;
  muted: boolean;
  onGameOver: (meters: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

const GRAVITY = 1260;
const JUMP_VY = -620;
const BOOST_VY = -940;
const JETPACK_VY = -890;
const JETPACK_PLATFORMS = 20;
const MAGNET_DURATION = 10;
const FREEZE_DURATION = 5.0;
const START_Y = 0;
const SCARF_SEGMENTS = 7;

function createScarf(px: number, py: number): ScarfNode[] {
  return Array.from({length: SCARF_SEGMENTS}, (_, i) => ({
    x: px - i * 4,
    y: py + i * 3,
  }));
}

function createLavaBubbles(): LavaBubble[] {
  return Array.from({length: 16}, (_, i) => ({
    xNorm: ((i + 0.5) / 16) + (Math.random() - 0.5) * 0.04,
    r: 2 + Math.random() * 4,
    maxR: 7 + Math.random() * 9,
    speed: 6 + Math.random() * 10,
    phase: Math.random() * Math.PI * 2,
  }));
}

function createEmbers(): Ember[] {
  return Array.from({length: 28}, (_, i) => ({
    xNorm: ((i * 53) % 100) / 100,
    yNorm: ((i * 37) % 100) / 100,
    vy: 0.07 + (i % 5) * 0.032,
    vx: (Math.random() - 0.5) * 0.035,
    r: 1.4 + (i % 3) * 0.9,
    alpha: 0.45 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
  }));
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

function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

export function FloorIsLavaCanvas({
  lang,
  mode = 'campaign',
  campaignLevel = 1,
  bestScore,
  muted,
  onGameOver,
  onCampaignWin,
}: FloorIsLavaCanvasProps) {
  const isAr = lang === 'ar';
  const targetSeconds = mode === 'campaign' ? getSurvivalSeconds(campaignLevel) : 0;
  const exitToGames = useGameExit();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [selectedSkin, setSelectedSkin] = useState<LavaSkinId>(() => loadSavedLavaSkin());
  const selectedSkinRef = useRef<LavaSkinId>(selectedSkin);
  selectedSkinRef.current = selectedSkin;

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
  const [coinsCount, setCoinsCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [jetpackLeft, setJetpackLeft] = useState(0);
  const [hasShield, setHasShield] = useState(false);
  const [magnetLeft, setMagnetLeft] = useState(0);
  const [freezeLeft, setFreezeLeft] = useState(0);
  const [failReason, setFailReason] = useState<'lava' | 'obstacle'>('lava');
  const [copiedLink, setCopiedLink] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;
  const rngRef = useRef<() => number>(createSeededRandom(campaignLevel, 808));

  // Dynamic responsive viewport geometry (zero black bars across 9:16 mobile, iPad, desktop)
  const vpRef = useRef<RenderViewport>({
    logicW: SHAFT_W,
    logicH: 760,
    shaftLeft: 0,
  });
  const scaleRef = useRef<number>(1);
  const dprRef = useRef<number>(1);

  const inputRef = useRef({
    moveLeft: false,
    moveRight: false,
    keysPressed: {} as Record<string, boolean>,
    dragActive: false,
    dragLastClientX: null as number | null,
    dragVxSample: 0,
  });
  const nextPlatIdRef = useRef(1);

  const clearAllInputs = useCallback(() => {
    inputRef.current.moveLeft = false;
    inputRef.current.moveRight = false;
    inputRef.current.keysPressed = {};
    inputRef.current.dragActive = false;
    inputRef.current.dragLastClientX = null;
    inputRef.current.dragVxSample = 0;
  }, []);

  const makePlatform = useCallback(
    (
      y: number,
      rng: () => number,
      difficulty: number,
      approxMeters: number,
      forceSolid = false
    ): {
      platform: Platform;
      powerUp: PowerUpItem | null;
      coins: CoinItem[];
      obstacle: ObstacleItem | null;
    } => {
      const roll = rng();
      let kind: PlatformKind = 'solid';
      if (!forceSolid) {
        const moveRatio = Math.min(0.28, 0.12 + difficulty * 0.12 + approxMeters * 0.0012);
        const crumbleRatio = Math.min(0.28, 0.14 + difficulty * 0.1 + approxMeters * 0.001);
        const boostRatio = 0.1;
        if (roll < boostRatio) kind = 'boost';
        else if (roll < boostRatio + moveRatio) kind = 'moving';
        else if (roll < boostRatio + moveRatio + crumbleRatio) kind = 'crumble';
      }

      const pw =
        kind === 'boost'
          ? 88
          : kind === 'crumble'
          ? 92
          : Math.max(78, 106 - difficulty * 18);
      const px = 22 + rng() * Math.max(20, SHAFT_W - pw - 44);
      const speedBase = 68 + difficulty * 55 + Math.min(90, approxMeters * 0.55);
      const platform: Platform = {
        id: nextPlatIdRef.current++,
        x: px,
        y,
        w: pw,
        h: 16,
        kind,
        broken: false,
        vx: kind === 'moving' ? (rng() < 0.5 ? -1 : 1) * speedBase : 0,
        minX: 16,
        maxX: SHAFT_W - pw - 16,
        springCompress: 0,
        pulsePhase: rng() * Math.PI * 2,
      };

      let powerUp: PowerUpItem | null = null;
      if (!forceSolid && (kind === 'solid' || kind === 'moving') && approxMeters >= 2) {
        const pr = rng();
        if (pr < 0.036) {
          powerUp = {
            x: px + pw / 2,
            y: y - 20,
            kind: 'jetpack',
            collected: false,
            bobPhase: rng() * Math.PI * 2,
          };
        } else if (pr < 0.072) {
          powerUp = {
            x: px + pw / 2,
            y: y - 20,
            kind: 'shield',
            collected: false,
            bobPhase: rng() * Math.PI * 2,
          };
        } else if (pr < 0.106) {
          powerUp = {
            x: px + pw / 2,
            y: y - 20,
            kind: 'magnet',
            collected: false,
            bobPhase: rng() * Math.PI * 2,
          };
        } else if (pr < 0.142) {
          powerUp = {
            x: px + pw / 2,
            y: y - 20,
            kind: 'freeze',
            collected: false,
            bobPhase: rng() * Math.PI * 2,
          };
        }
      }

      const coins: CoinItem[] = [];
      if (!forceSolid && !powerUp && rng() < 0.45) {
        const count = rng() < 0.38 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          coins.push({
            x: px + pw / 2 + (i - (count - 1) / 2) * 24,
            y: y - 28 - Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 14,
            collected: false,
            phase: rng() * Math.PI * 2,
          });
        }
      }

      let obstacle: ObstacleItem | null = null;
      const obsChance = Math.min(0.22, 0.06 + difficulty * 0.1 + approxMeters * 0.0011);
      if (!forceSolid && approxMeters >= 12 && rng() < obsChance) {
        const ox = 52 + rng() * (SHAFT_W - 104);
        const obsSpeed = (rng() < 0.5 ? -1 : 1) * (55 + rng() * 55 + difficulty * 45);
        obstacle = {
          x: ox,
          y: y - 34,
          baseY: y - 34,
          r: 15,
          vx: obsSpeed,
          minX: 28,
          maxX: SHAFT_W - 28,
          phase: rng() * Math.PI * 2,
          destroyed: false,
        };
      }

      return {platform, powerUp, coins, obstacle};
    },
    []
  );

  const createInitialWorld = useCallback(
    (rng: () => number, diff: number) => {
      nextPlatIdRef.current = 1;
      const platforms: Platform[] = [
        {
          id: nextPlatIdRef.current++,
          x: SHAFT_W / 2 - 96,
          y: START_Y + 16,
          w: 192,
          h: 18,
          kind: 'solid',
          broken: false,
          vx: 0,
          minX: 16,
          maxX: SHAFT_W - 208,
          springCompress: 0,
          pulsePhase: 0,
        },
      ];
      const powerUps: PowerUpItem[] = [];
      const coins: CoinItem[] = [];
      const obstacles: ObstacleItem[] = [];

      let y = START_Y - 48;
      for (let i = 0; i < 20; i++) {
        const approxMeters = Math.max(0, Math.floor((START_Y - y) / 14));
        const res = makePlatform(y, rng, diff, approxMeters, i < 2);
        if (i === 4 && !res.powerUp && res.platform.kind !== 'crumble') {
          res.powerUp = {
            x: res.platform.x + res.platform.w / 2,
            y: res.platform.y - 20,
            kind: 'jetpack',
            collected: false,
            bobPhase: 0,
          };
        } else if (i === 8 && !res.powerUp && res.platform.kind !== 'crumble') {
          res.powerUp = {
            x: res.platform.x + res.platform.w / 2,
            y: res.platform.y - 20,
            kind: 'shield',
            collected: false,
            bobPhase: 1.5,
          };
        } else if (i === 13 && !res.powerUp && res.platform.kind !== 'crumble') {
          res.powerUp = {
            x: res.platform.x + res.platform.w / 2,
            y: res.platform.y - 20,
            kind: 'freeze',
            collected: false,
            bobPhase: 2.4,
          };
        }
        platforms.push(res.platform);
        if (res.powerUp) powerUps.push(res.powerUp);
        coins.push(...res.coins);
        if (res.obstacle) obstacles.push(res.obstacle);
        y -= 56 + rng() * 20;
      }

      return {platforms, powerUps, coins, obstacles};
    },
    [makePlatform]
  );

  const initialDiff = (campaignLevel - 1) / 149;
  const initWorldRef = useRef<ReturnType<typeof createInitialWorld> | null>(null);
  if (!initWorldRef.current) {
    initWorldRef.current = createInitialWorld(createSeededRandom(campaignLevel, 808), initialDiff);
  }

  const stateRef = useRef({
    px: SHAFT_W / 2,
    py: START_Y,
    vx: 0,
    vy: JUMP_VY,
    facing: 1,
    cameraY: -(760 - 135),
    lavaY: 108,
    lavaFreezeTimer: 0,
    elapsed: 0,
    platforms: initWorldRef.current.platforms,
    powerUps: initWorldRef.current.powerUps,
    coins: initWorldRef.current.coins,
    obstacles: initWorldRef.current.obstacles,
    crumblePieces: [] as CrumblePiece[],
    trail: [] as TrailPoint[],
    scarfNodes: createScarf(SHAFT_W / 2, START_Y),
    floatingTexts: [] as FloatingText[],
    embers: createEmbers(),
    lavaBubbles: createLavaBubbles(),
    highestY: START_Y,
    meters: 0,
    climbScore: 0,
    bonusScore: 0,
    coinsCount: 0,
    coinStreak: 0,
    coinStreakTimer: 0,
    wavePhase: 0,
    hudTick: 0,
    particles: [] as JuiceParticle[],
    shake: createShakeState(),
    scaleX: 1,
    scaleY: 1,
    combo: 0,
    comboWindowTimer: 0,
    blinkTimer: 2.2,
    blinkDuration: 0,
    jetpackPlatformsLeft: 0,
    jetpackPassedIds: new Set<number>(),
    jetpackSoundTimer: 0,
    hasShield: false,
    magnetTimer: 0,
    shieldFlash: 0,
    invulnTimer: 0,
  });

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = dprRef.current;
    const scale = scaleRef.current;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);

    const s = stateRef.current;
    const palette = getBiomePalette(campaignLevel);
    const skin = getLavaSkinById(selectedSkinRef.current);

    renderLavaScene(
      ctx,
      s,
      vpRef.current,
      palette,
      skin,
      phase === 'GAMEOVER',
      phase === 'WON'
    );
  }, [campaignLevel, phase]);

  // Responsive ResizeObserver: Guarantees 100% viewport coverage with zero letterboxing
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      const cw = Math.max(300, rect.width);
      const ch = Math.max(420, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      dprRef.current = dpr;

      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);

      if (cw <= 560) {
        // Portrait mobile / narrow 9:16: shaft spans 100% width, height dynamically fills 100%
        const scale = cw / SHAFT_W;
        scaleRef.current = scale;
        vpRef.current = {
          logicW: SHAFT_W,
          logicH: ch / scale,
          shaftLeft: 0,
        };
      } else {
        // Landscape tablet / desktop: tall balanced climb shaft centered inside volcanic cavern walls
        const targetH = Math.max(660, Math.min(820, ch));
        const scale = ch / targetH;
        const logicW = cw / scale;
        scaleRef.current = scale;
        vpRef.current = {
          logicW,
          logicH: targetH,
          shaftLeft: Math.max(0, (logicW - SHAFT_W) / 2),
        };
      }

      if (phase === 'IDLE') {
        stateRef.current.cameraY = -(vpRef.current.logicH - 135);
      }
      drawFrame();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [drawFrame, phase, isFullscreen]);

  const resetWorld = useCallback(() => {
    clearAllInputs();
    const rng = createSeededRandom(
      mode === 'campaign' ? campaignLevel : Math.floor(Date.now() % 99999) + 77,
      808
    );
    rngRef.current = rng;
    const diff = (campaignLevel - 1) / 149;
    const world = createInitialWorld(rng, diff);
    const logicH = vpRef.current.logicH || 760;

    stateRef.current = {
      px: SHAFT_W / 2,
      py: START_Y,
      vx: 0,
      vy: JUMP_VY,
      facing: 1,
      cameraY: -(logicH - 135),
      lavaY: 108,
      lavaFreezeTimer: 0,
      elapsed: 0,
      platforms: world.platforms,
      powerUps: world.powerUps,
      coins: world.coins,
      obstacles: world.obstacles,
      crumblePieces: [],
      trail: [],
      scarfNodes: createScarf(SHAFT_W / 2, START_Y),
      floatingTexts: [],
      embers: createEmbers(),
      lavaBubbles: createLavaBubbles(),
      highestY: START_Y,
      meters: 0,
      climbScore: 0,
      bonusScore: 0,
      coinsCount: 0,
      coinStreak: 0,
      coinStreakTimer: 0,
      wavePhase: 0,
      hudTick: 0,
      particles: [],
      shake: createShakeState(),
      scaleX: 1,
      scaleY: 1,
      combo: 0,
      comboWindowTimer: 0,
      blinkTimer: 2.0,
      blinkDuration: 0,
      jetpackPlatformsLeft: 0,
      jetpackPassedIds: new Set<number>(),
      jetpackSoundTimer: 0,
      hasShield: false,
      magnetTimer: 0,
      shieldFlash: 0,
      invulnTimer: 0,
    };
    setMeters(0);
    setScore(0);
    setCoinsCount(0);
    setCombo(0);
    setElapsedSec(0);
    setIsNewBest(false);
    setJetpackLeft(0);
    setHasShield(false);
    setMagnetLeft(0);
    setFreezeLeft(0);
    setFailReason('lava');
    setCopiedLink(false);
  }, [campaignLevel, mode, createInitialWorld, clearAllInputs]);

  useEffect(() => {
    drawFrame();
  }, [drawFrame, selectedSkin]);

  const handleSelectSkin = useCallback(
    (skinId: LavaSkinId) => {
      setSelectedSkin(skinId);
      selectedSkinRef.current = skinId;
      saveLavaSkin(skinId);
      drawFrame();
    },
    [drawFrame]
  );

  const startGame = useCallback(() => {
    getLavaAudioCtx();
    resetWorld();
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [resetWorld]);

  const togglePause = useCallback(() => {
    clearAllInputs();
    setPhase((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, [clearAllInputs]);

  const handleShareChallenge = useCallback(async () => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${base}/?portal=games&game=floor_lava`;
    const shareText = isAr
      ? `تحديت البركان في الهروب من الحمم ووصلت ${meters}م (${score} نقطة)! هل تستطيع هزيمتي؟`
      : `I climbed ${meters}m (${score} pts) in Volcano Lava Escape! Can you beat my climb?`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isAr ? 'الهروب من الحمم البركانية' : 'Volcano Lava Escape',
          text: shareText,
          url,
        });
        return;
      } catch {
        // fallback to copy below
      }
    }

    const ok = await copyTextSafe(`${shareText}\n${url}`);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  }, [isAr, meters, score]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      inputRef.current.keysPressed[e.code] = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.moveLeft = true;
        inputRef.current.dragActive = false;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.moveRight = true;
        inputRef.current.dragActive = false;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phase === 'PLAYING' || phase === 'PAUSED') {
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
    const onWindowBlur = () => clearAllInputs();
    const onGlobalPointerRelease = () => {
      inputRef.current.dragActive = false;
      inputRef.current.dragLastClientX = null;
    };
    const onVisibility = () => {
      if (document.hidden) {
        clearAllInputs();
        if (phase === 'PLAYING') setPhase('PAUSED');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('pointerup', onGlobalPointerRelease);
    window.addEventListener('pointercancel', onGlobalPointerRelease);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('pointerup', onGlobalPointerRelease);
      window.removeEventListener('pointercancel', onGlobalPointerRelease);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [phase, togglePause, clearAllInputs]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const triggerGameOver = (reason: 'lava' | 'obstacle') => {
      const s = stateRef.current;
      clearAllInputs();
      triggerShake(s.shake, 16);
      spawnBurst(
        s.particles,
        s.px,
        s.py - s.cameraY,
        '#EF4444',
        22,
        260,
        'spark',
        360
      );
      s.combo = 0;
      setCombo(0);
      setFailReason(reason);
      sfxGameOver(mutedRef.current);
      const finalScore = s.climbScore + s.bonusScore;
      setScore(finalScore);
      const newRecord = onGameOverRef.current(s.meters);
      setIsNewBest(newRecord);
      setPhase('GAMEOVER');
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;
      const inp = inputRef.current;
      const rng = rngRef.current;
      const vp = vpRef.current;
      const difficulty = (campaignLevel - 1) / (TOTAL_CAMPAIGN_LEVELS - 1);
      const skin = getLavaSkinById(selectedSkinRef.current);

      s.elapsed += dt;
      s.wavePhase += dt * 6.8;
      s.scaleX += (1 - s.scaleX) * Math.min(1, dt * 13);
      s.scaleY += (1 - s.scaleY) * Math.min(1, dt * 13);
      s.shieldFlash = Math.max(0, s.shieldFlash - dt * 2.5);
      s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      s.coinStreakTimer = Math.max(0, s.coinStreakTimer - dt);
      if (s.coinStreakTimer <= 0) s.coinStreak = 0;

      // Speed-Jump Combo cooldown if player stalls without bouncing
      if (s.comboWindowTimer > 0) {
        s.comboWindowTimer = Math.max(0, s.comboWindowTimer - dt);
        if (s.comboWindowTimer <= 0 && s.jetpackPlatformsLeft <= 0 && s.combo > 0) {
          s.combo = 0;
          setCombo(0);
        }
      }

      // Freeze Lava timer countdown
      if (s.lavaFreezeTimer > 0) {
        s.lavaFreezeTimer = Math.max(0, s.lavaFreezeTimer - dt);
      }

      // Blink timer
      if (s.blinkDuration > 0) {
        s.blinkDuration -= dt;
      } else {
        s.blinkTimer -= dt;
        if (s.blinkTimer <= 0) {
          s.blinkDuration = 0.14;
          s.blinkTimer = 2.4 + Math.random() * 1.6;
        }
      }

      if (s.magnetTimer > 0) {
        s.magnetTimer = Math.max(0, s.magnetTimer - dt);
      }

      updateParticles(s.particles, dt);

      // Unique skin-colored velocity trail (capped pool)
      const isJet = s.jetpackPlatformsLeft > 0;
      const isCombo10 = s.combo >= 10;
      const trailPalette = isJet
        ? ['#FDE047', '#FB923C']
        : isCombo10
        ? ['#FDE047', '#38BDF8']
        : skin.trailColors;

      s.trail.push({
        x: s.px + (isJet ? (Math.random() - 0.5) * 14 : 0),
        y: s.py + (isJet ? 18 : 6),
        alpha: isJet ? 0.85 : isCombo10 ? 0.72 : 0.44,
        size: isJet ? 7.5 + Math.random() * 3.5 : isCombo10 ? 8.2 : 6,
        color: Math.random() < 0.5 ? trailPalette[0] : trailPalette[1],
      });
      if (s.trail.length > 16) s.trail.shift();
      for (const tp of s.trail) {
        tp.alpha = Math.max(0, tp.alpha - dt * 2.8);
        tp.size = Math.max(1.5, tp.size - dt * 10);
      }

      for (const ft of s.floatingTexts) {
        ft.y += ft.vy * dt;
        ft.alpha = Math.max(0, ft.alpha - dt * 1.25);
      }
      s.floatingTexts = s.floatingTexts.filter((ft) => ft.alpha > 0);

      for (const cp of s.crumblePieces) {
        cp.x += cp.vx * dt;
        cp.y += cp.vy * dt;
        cp.vy += 880 * dt;
        cp.rot += cp.vrot * dt;
        cp.alpha = Math.max(0, cp.alpha - dt * 1.55);
      }
      s.crumblePieces = s.crumblePieces.filter((cp) => cp.alpha > 0);

      // Drifting glowing embers / frost snow
      for (const em of s.embers) {
        em.yNorm += (s.lavaFreezeTimer > 0 ? 0.055 : -em.vy) * dt;
        em.xNorm += (em.vx + Math.sin(s.elapsed * 2 + em.phase) * 0.015) * dt;
        if (em.yNorm < -0.02) {
          em.yNorm = 1.02;
          em.xNorm = Math.random();
        } else if (em.yNorm > 1.03) {
          em.yNorm = -0.02;
          em.xNorm = Math.random();
        }
        if (em.xNorm < -0.02) em.xNorm = 1.02;
        if (em.xNorm > 1.02) em.xNorm = -0.02;
      }

      // Bubbling magma domes (only bubble when NOT frozen!)
      if (s.lavaFreezeTimer <= 0) {
        for (const b of s.lavaBubbles) {
          b.r += b.speed * dt;
          if (b.r >= b.maxR) {
            const lavaScreenY = s.lavaY - s.cameraY;
            if (lavaScreenY < vp.logicH + 20) {
              spawnBurst(
                s.particles,
                b.xNorm * SHAFT_W,
                lavaScreenY - 4,
                '#FDE047',
                3,
                90,
                'circle',
                240
              );
            }
            b.r = 1.5;
            b.xNorm = 0.04 + Math.random() * 0.92;
            b.maxR = 6 + Math.random() * 10;
            b.speed = 6 + Math.random() * 10;
          }
        }
      }

      // Moving platforms & spring recoil
      for (const pl of s.platforms) {
        if (pl.kind === 'moving' && !pl.broken) {
          pl.x += pl.vx * dt;
          if (pl.x <= pl.minX) {
            pl.x = pl.minX;
            pl.vx = Math.abs(pl.vx);
          } else if (pl.x >= pl.maxX) {
            pl.x = pl.maxX;
            pl.vx = -Math.abs(pl.vx);
          }
        }
        if (pl.springCompress > 0) {
          pl.springCompress = Math.max(0, pl.springCompress - dt * 6);
        }
      }

      // Floating hazards
      for (const obs of s.obstacles) {
        if (obs.destroyed) continue;
        obs.x += obs.vx * dt;
        if (obs.x <= obs.minX) {
          obs.x = obs.minX;
          obs.vx = Math.abs(obs.vx);
        } else if (obs.x >= obs.maxX) {
          obs.x = obs.maxX;
          obs.vx = -Math.abs(obs.vx);
        }
        obs.y = obs.baseY + Math.sin(s.elapsed * 2.8 + obs.phase) * 8;
      }

      // Horizontal steering (Keyboard + ◀/▶ buttons + 1:1 finger-drag already applied directly in pointermove)
      const steerSpeed = 440;
      const prevPx = s.px;
      if (inp.moveLeft) s.px -= steerSpeed * dt;
      if (inp.moveRight) s.px += steerSpeed * dt;

      const rawVx = inp.dragActive
        ? inp.dragVxSample
        : (s.px - prevPx) / Math.max(0.008, dt);
      inp.dragVxSample *= Math.max(0, 1 - dt * 14);
      s.vx = s.vx * 0.4 + rawVx * 0.6;
      if (Math.abs(s.vx) > 25) {
        s.facing = s.vx > 0 ? 1 : -1;
      }

      // Wrap around climb shaft edges cleanly
      if (s.px < -PLAYER_R) {
        s.px = SHAFT_W + PLAYER_R;
        s.scarfNodes = createScarf(s.px, s.py);
      } else if (s.px > SHAFT_W + PLAYER_R) {
        s.px = -PLAYER_R;
        s.scarfNodes = createScarf(s.px, s.py);
      }

      // Vertical physics (Jetpack overrides gravity!)
      const prevPy = s.py;
      if (s.jetpackPlatformsLeft > 0) {
        s.vy = JETPACK_VY;
        s.py += s.vy * dt;
        s.scaleX = 0.86;
        s.scaleY = 1.2;
        s.jetpackSoundTimer -= dt;
        if (s.jetpackSoundTimer <= 0) {
          s.jetpackSoundTimer = 0.085;
          sfxJetpackTick(mutedRef.current);
        }
        for (const pl of s.platforms) {
          if (!s.jetpackPassedIds.has(pl.id) && s.py < pl.y) {
            s.jetpackPassedIds.add(pl.id);
            s.jetpackPlatformsLeft = Math.max(0, s.jetpackPlatformsLeft - 1);
            s.comboWindowTimer = 1.85;
            if (s.combo < 10) {
              s.combo += 1;
              if (s.combo >= 10) sfxCombo10Activate(mutedRef.current);
            }
          }
        }
        if (s.jetpackPlatformsLeft <= 0) {
          s.vy = -520;
          s.invulnTimer = 0.6;
          s.floatingTexts.push({
            x: s.px,
            y: s.py - 20,
            text: isAr ? 'انتهى الصاروخ!' : 'Jetpack Done!',
            color: '#FDE047',
            alpha: 1,
            vy: -45,
          });
        }
      } else {
        s.vy += GRAVITY * dt;
        s.py += s.vy * dt;
      }

      // Update flowing scarf ribbon
      const anchorX = s.px - s.facing * 4;
      const anchorY = s.py - 1;
      s.scarfNodes[0].x = anchorX;
      s.scarfNodes[0].y = anchorY;
      for (let i = 1; i < s.scarfNodes.length; i++) {
        const prev = s.scarfNodes[i - 1];
        const curr = s.scarfNodes[i];
        const flutter = Math.sin(s.elapsed * 16 + i * 0.9) * 1.4;
        curr.x += -s.facing * 18 * dt + flutter * 0.6;
        curr.y += (s.vy < 0 ? 55 : -10) * dt;
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const segLen = 5.6;
        if (dist > segLen) {
          curr.x = prev.x + (dx / dist) * segLen;
          curr.y = prev.y + (dy / dist) * segLen;
        }
      }

      // Continuous swept one-way platform landing check (prevents tunneling on fast falls)
      if (s.vy > 0 && s.jetpackPlatformsLeft <= 0) {
        const prevFootY = prevPy + PLAYER_R;
        const currFootY = s.py + PLAYER_R;
        for (const pl of s.platforms) {
          if (pl.broken) continue;
          const crossedTop = prevFootY <= pl.y + 12 && currFootY >= pl.y;
          const horizontalOverlap =
            s.px + PLAYER_R * 0.74 >= pl.x && s.px - PLAYER_R * 0.74 <= pl.x + pl.w;
          if (crossedTop && horizontalOverlap) {
            s.py = pl.y - PLAYER_R;
            const isBoost = pl.kind === 'boost';
            s.vy = isBoost ? BOOST_VY : JUMP_VY;
            s.scaleX = isBoost ? 0.64 : 1.3;
            s.scaleY = isBoost ? 1.42 : 0.72;
            pl.springCompress = 1;

            const prevCombo = s.combo;
            s.combo = s.comboWindowTimer > 0 ? s.combo + (isBoost ? 2 : 1) : isBoost ? 2 : 1;
            s.comboWindowTimer = isBoost ? 1.9 : 1.45;
            if (prevCombo < 10 && s.combo >= 10) {
              sfxCombo10Activate(mutedRef.current);
              s.bonusScore += 150;
              s.floatingTexts.push({
                x: s.px,
                y: s.py - 34,
                text: '⚡ COMBO x10!',
                color: '#FDE047',
                alpha: 1,
                vy: -65,
              });
            }
            setCombo(s.combo);

            const screenY = pl.y - s.cameraY;
            if (isBoost) {
              triggerShake(s.shake, 7);
              spawnBurst(s.particles, s.px, screenY, '#34D399', 20, 250, 'star', 200);
              sfxSuperBoost(mutedRef.current);
              s.floatingTexts.push({
                x: s.px,
                y: pl.y - 16,
                text: isAr ? 'قفزة زمردية!' : 'SPRING BOOST!',
                color: '#6EE7B7',
                alpha: 1,
                vy: -55,
              });
            } else if (pl.kind === 'crumble') {
              pl.broken = true;
              triggerShake(s.shake, 5.5);
              spawnBurst(s.particles, pl.x + pl.w / 2, screenY, '#FB923C', 16, 190, 'spark', 320);
              for (let k = 0; k < 4; k++) {
                const shardX = pl.x + (k + 0.5) * (pl.w / 4);
                s.crumblePieces.push({
                  x: shardX,
                  y: pl.y + pl.h / 2,
                  w: pl.w * 0.24,
                  h: pl.h * 0.9,
                  vx: (k - 1.5) * 58 + (Math.random() - 0.5) * 20,
                  vy: -75 - Math.random() * 45,
                  rot: 0,
                  vrot: (k - 1.5) * 3.8,
                  alpha: 1,
                });
              }
              sfxCrumble(mutedRef.current);
            } else if (pl.kind === 'moving') {
              spawnBurst(s.particles, s.px, screenY, '#FACC15', 10, 140, 'circle', 220);
              sfxBounce(mutedRef.current, s.combo);
            } else {
              spawnBurst(s.particles, s.px, screenY, '#34D399', 8, 120, 'circle', 220);
              sfxBounce(mutedRef.current, s.combo);
            }
            break;
          }
        }
      }

      // Power-ups collection
      for (const pu of s.powerUps) {
        if (pu.collected) continue;
        pu.bobPhase += dt * 4;
        const dx = s.px - pu.x;
        const dy = s.py - (pu.y + Math.sin(pu.bobPhase) * 5);
        if (dx * dx + dy * dy <= (PLAYER_R + 19) * (PLAYER_R + 19)) {
          pu.collected = true;
          sfxPowerUp(mutedRef.current, pu.kind);
          const screenY = pu.y - s.cameraY;
          if (pu.kind === 'jetpack') {
            s.jetpackPlatformsLeft = JETPACK_PLATFORMS;
            s.jetpackPassedIds = new Set<number>(
              s.platforms.filter((p) => p.y > s.py).map((p) => p.id)
            );
            s.bonusScore += 100;
            triggerShake(s.shake, 8);
            spawnBurst(s.particles, s.px, screenY, '#FB923C', 22, 260, 'star', 120);
            s.floatingTexts.push({
              x: s.px,
              y: s.py - 24,
              text: isAr ? '🚀 صاروخ +20 منصة!' : '🚀 JETPACK x20!',
              color: '#FDE047',
              alpha: 1,
              vy: -60,
            });
          } else if (pu.kind === 'shield') {
            s.hasShield = true;
            s.shieldFlash = 0.8;
            s.bonusScore += 60;
            spawnBurst(s.particles, s.px, screenY, '#38BDF8', 18, 220, 'circle', 80);
            s.floatingTexts.push({
              x: s.px,
              y: s.py - 24,
              text: isAr ? '🛡️ درع الحمم!' : '🛡️ LAVA SHIELD!',
              color: '#7DD3FC',
              alpha: 1,
              vy: -55,
            });
          } else if (pu.kind === 'freeze') {
            s.lavaFreezeTimer = FREEZE_DURATION;
            s.bonusScore += 120;
            triggerShake(s.shake, 6);
            spawnBurst(s.particles, s.px, screenY, '#7DD3FC', 24, 240, 'star', 90);
            s.floatingTexts.push({
              x: s.px,
              y: s.py - 26,
              text: isAr ? '❄️ تجميد الحمم 5ث!' : '❄️ LAVA FROZEN 5s!',
              color: '#BAE6FD',
              alpha: 1,
              vy: -60,
            });
          } else {
            s.magnetTimer = MAGNET_DURATION;
            s.bonusScore += 60;
            spawnBurst(s.particles, s.px, screenY, '#C084FC', 18, 220, 'star', 80);
            s.floatingTexts.push({
              x: s.px,
              y: s.py - 24,
              text: isAr ? '🧲 مغناطيس العملات!' : '🧲 MAGNET!',
              color: '#E9D5FF',
              alpha: 1,
              vy: -55,
            });
          }
        }
      }

      // Coins update & magnet attraction
      for (const cn of s.coins) {
        if (cn.collected) continue;
        cn.phase += dt * 4.5;
        const dx = s.px - cn.x;
        const dy = s.py - cn.y;
        const distSq = dx * dx + dy * dy;

        if (s.magnetTimer > 0 && distSq < 225 * 225 && distSq > 4) {
          const dist = Math.sqrt(distSq);
          const pull = 510 * dt;
          cn.x += (dx / dist) * pull;
          cn.y += (dy / dist) * pull;
        }

        if (distSq <= (PLAYER_R + 13) * (PLAYER_R + 13)) {
          cn.collected = true;
          s.coinsCount += 1;
          s.bonusScore += s.combo >= 10 ? 40 : 25;
          s.coinStreak += 1;
          s.coinStreakTimer = 1.4;
          spawnBurst(s.particles, cn.x, cn.y - s.cameraY, '#FACC15', 7, 130, 'star', 100);
          sfxCoin(mutedRef.current, s.coinStreak);
        }
      }

      // Obstacle collisions
      for (const obs of s.obstacles) {
        if (obs.destroyed) continue;
        const dx = s.px - obs.x;
        const dy = s.py - obs.y;
        const hitDist = PLAYER_R + obs.r - 4;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          if (s.jetpackPlatformsLeft > 0) {
            obs.destroyed = true;
            s.bonusScore += 75;
            triggerShake(s.shake, 6);
            spawnBurst(s.particles, obs.x, obs.y - s.cameraY, '#F97316', 18, 240, 'spark', 200);
            sfxCrumble(mutedRef.current);
            s.floatingTexts.push({
              x: obs.x,
              y: obs.y - 12,
              text: '+75 💥',
              color: '#FDE047',
              alpha: 1,
              vy: -55,
            });
          } else if (s.hasShield) {
            obs.destroyed = true;
            s.hasShield = false;
            s.shieldFlash = 1;
            s.invulnTimer = 0.8;
            s.vy = Math.min(s.vy, JUMP_VY);
            triggerShake(s.shake, 9);
            spawnBurst(s.particles, s.px, s.py - s.cameraY, '#38BDF8', 22, 260, 'star', 120);
            sfxShieldSave(mutedRef.current);
            s.floatingTexts.push({
              x: s.px,
              y: s.py - 20,
              text: isAr ? 'أنقذك الدرع!' : 'SHIELD SAVE!',
              color: '#7DD3FC',
              alpha: 1,
              vy: -60,
            });
          } else if (s.invulnTimer <= 0) {
            triggerGameOver('obstacle');
            return;
          }
        }
      }

      // Smooth vertical camera follow
      if (s.py - s.cameraY < vp.logicH * 0.42) {
        s.cameraY = s.py - vp.logicH * 0.42;
      }

      // Altitude & combo-weighted score tracking
      if (s.py < s.highestY) {
        s.highestY = s.py;
        const nextMeters = Math.max(0, Math.floor((START_Y - s.highestY) / 14));
        if (nextMeters > s.meters) {
          const gained = nextMeters - s.meters;
          s.climbScore += gained * (s.combo >= 10 ? 20 : 10);
          s.meters = nextMeters;
        }
      }

      // Rising molten magma (HALTS completely while Frozen!)
      if (s.lavaFreezeTimer <= 0) {
        const lavaSpeed = Math.min(185, 56 + difficulty * 52 + s.meters * 0.42);
        s.lavaY -= lavaSpeed * dt;
      }
      if (s.lavaY > s.cameraY + vp.logicH + 90) {
        s.lavaY = s.cameraY + vp.logicH + 90;
      }

      // Procedural generation above camera
      let minPlatY = s.platforms.reduce((min, p) => Math.min(min, p.y), s.cameraY);
      while (minPlatY > s.cameraY - 160) {
        minPlatY -= 56 + rng() * 22;
        const approxMeters = Math.max(0, Math.floor((START_Y - minPlatY) / 14));
        const res = makePlatform(minPlatY, rng, difficulty, approxMeters, false);
        s.platforms.push(res.platform);
        if (res.powerUp) s.powerUps.push(res.powerUp);
        s.coins.push(...res.coins);
        if (res.obstacle) s.obstacles.push(res.obstacle);
      }

      const cullY = s.cameraY + vp.logicH + 140;
      s.platforms = s.platforms.filter((p) => !p.broken && p.y < cullY);
      s.powerUps = s.powerUps.filter((pu) => !pu.collected && pu.y < cullY);
      s.coins = s.coins.filter((c) => !c.collected && c.y < cullY);
      s.obstacles = s.obstacles.filter((o) => !o.destroyed && o.y < cullY);

      s.hudTick += dt;
      if (s.hudTick > 0.08) {
        s.hudTick = 0;
        setElapsedSec(s.elapsed);
        setMeters(s.meters);
        setScore(s.climbScore + s.bonusScore);
        setCoinsCount(s.coinsCount);
        setJetpackLeft(s.jetpackPlatformsLeft);
        setHasShield(s.hasShield);
        setMagnetLeft(Math.ceil(s.magnetTimer));
        setFreezeLeft(Number(s.lavaFreezeTimer.toFixed(1)));
      }

      drawFrame();

      if (mode === 'campaign' && s.elapsed >= targetSeconds) {
        clearAllInputs();
        playStageCompleteFanfare(mutedRef.current);
        setElapsedSec(targetSeconds);
        setMeters(s.meters);
        setScore(s.climbScore + s.bonusScore);
        setIsFullscreen(false);
        onCampaignWinRef.current?.(campaignLevel);
        setPhase('WON');
        return;
      }

      // Lava / Frozen Ice contact handling
      if (s.py + PLAYER_R >= s.lavaY) {
        if (s.lavaFreezeTimer > 0) {
          // Solid safe glacial bounce off frozen blue ice!
          s.py = s.lavaY - PLAYER_R - 4;
          s.vy = BOOST_VY * 0.92;
          s.scaleX = 0.72;
          s.scaleY = 1.35;
          triggerShake(s.shake, 5);
          spawnBurst(s.particles, s.px, s.py - s.cameraY, '#BAE6FD', 18, 220, 'star', 160);
          sfxIceBounce(mutedRef.current);
          s.floatingTexts.push({
            x: s.px,
            y: s.py - 26,
            text: isAr ? '❄️ ارتداد جليدي!' : '❄️ ICE BOUNCE!',
            color: '#E0F2FE',
            alpha: 1,
            vy: -55,
          });
        } else if (s.hasShield || s.jetpackPlatformsLeft > 0) {
          if (s.hasShield && s.jetpackPlatformsLeft <= 0) {
            s.hasShield = false;
            s.shieldFlash = 1;
            setHasShield(false);
          }
          s.py = s.lavaY - PLAYER_R - 8;
          s.vy = BOOST_VY * 1.08;
          s.invulnTimer = 0.8;
          triggerShake(s.shake, 11);
          spawnBurst(s.particles, s.px, s.py - s.cameraY, '#38BDF8', 24, 290, 'star', 140);
          sfxShieldSave(mutedRef.current);
          s.floatingTexts.push({
            x: s.px,
            y: s.py - 28,
            text: isAr ? '🛡️ أنقذك الدرع!' : '🛡️ SHIELD SAVED YOU!',
            color: '#7DD3FC',
            alpha: 1,
            vy: -65,
          });
        } else {
          triggerGameOver('lava');
          return;
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, drawFrame, campaignLevel, mode, targetSeconds, makePlatform, isAr, clearAllInputs]);

  const timeLeft = Math.max(0, targetSeconds - elapsedSec);
  const progressPct =
    mode === 'campaign'
      ? Math.min(100, Math.round((elapsedSec / Math.max(1, targetSeconds)) * 100))
      : undefined;

  return (
    <div
      ref={stageRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        isFullscreen
          ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x overflow-hidden bg-[#06030C] select-none'
          : 'relative h-[74vh] min-h-[560px] w-full overflow-hidden rounded-2xl border border-orange-500/40 bg-[#06030C] shadow-2xl shadow-black/60 select-none'
      }
    >
      {/* 100% Edge-to-Edge Vertical Volcano Canvas (No Black Margins / No Bottom Chrome Bar) */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (phase !== 'PLAYING') return;
          getLavaAudioCtx();
          inputRef.current.dragActive = true;
          inputRef.current.dragLastClientX = e.clientX;
          inputRef.current.dragVxSample = 0;
        }}
        onPointerMove={(e) => {
          if (phase !== 'PLAYING' || !inputRef.current.dragActive) return;
          const prevX = inputRef.current.dragLastClientX;
          inputRef.current.dragLastClientX = e.clientX;
          if (prevX === null) return;
          const dxWorld = (e.clientX - prevX) / Math.max(0.25, scaleRef.current);
          stateRef.current.px += dxWorld;
          inputRef.current.dragVxSample = dxWorld * 55;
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

      {/* Sleek Floating Translucent Top HUD Over Canvas */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col gap-1.5 sm:inset-x-4 sm:top-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Live Telemetry Glass Pill */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-1.5 text-xs font-bold backdrop-blur-md">
            <span className="inline-flex items-center gap-1 text-orange-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span className="tabular-nums">
                {isAr
                  ? `المرحلة ${campaignLevel}/${TOTAL_CAMPAIGN_LEVELS}`
                  : `Stage ${campaignLevel}/${TOTAL_CAMPAIGN_LEVELS}`}
              </span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-emerald-300 tabular-nums">{meters}m</span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-sky-300 tabular-nums">
              <Trophy className="h-3 w-3" />
              {score}
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-yellow-300 tabular-nums">
              <Coins className="h-3 w-3" />
              {coinsCount}
            </span>
            {bestScore > 0 && phase === 'IDLE' && (
              <>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-amber-200 tabular-nums">
                  {isAr ? `الأفضل ${bestScore}m` : `Best ${bestScore}m`}
                </span>
              </>
            )}
          </div>

          {/* Active Buffs & Quick Actions */}
          <div className="flex items-center gap-1.5">
            {combo >= 10 && phase === 'PLAYING' && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-amber-300/75 bg-gradient-to-r from-amber-500/40 to-orange-500/40 px-2.5 py-1 text-[11px] font-black text-amber-100 backdrop-blur-md">
                <Zap className="h-3 w-3 fill-current" />
                <span>COMBO x10</span>
              </span>
            )}
            {freezeLeft > 0 && phase === 'PLAYING' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/70 bg-cyan-500/30 px-2.5 py-1 text-[11px] font-black text-cyan-100 backdrop-blur-md">
                <Snowflake className="h-3 w-3" />
                <span className="tabular-nums">{freezeLeft.toFixed(1)}s</span>
              </span>
            )}
            {jetpackLeft > 0 && phase === 'PLAYING' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/65 bg-orange-500/30 px-2.5 py-1 text-[11px] font-black text-orange-100 backdrop-blur-md">
                <Rocket className="h-3 w-3" />
                <span className="tabular-nums">{jetpackLeft}</span>
              </span>
            )}
            {hasShield && phase === 'PLAYING' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/65 bg-sky-500/30 px-2 py-1 text-[11px] font-black text-sky-100 backdrop-blur-md">
                <Shield className="h-3 w-3" />
              </span>
            )}
            {magnetLeft > 0 && phase === 'PLAYING' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/60 bg-[#151F32]/90 px-2 py-1 text-[11px] font-black text-amber-200 backdrop-blur-md">
                <Magnet className="h-3 w-3" />
                <span className="tabular-nums">{magnetLeft}s</span>
              </span>
            )}

            {(phase === 'PLAYING' || phase === 'PAUSED') && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/45 bg-slate-950/60 text-amber-200 backdrop-blur-md transition hover:bg-amber-500/25 active:scale-95"
              >
                {phase === 'PAUSED' ? (
                  <Play className="h-4 w-4 fill-current" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>
            )}

            <DeepLinkShareButton
              lang={lang}
              gameId="floor_lava"
              compact
              variant="hud"
              className="pointer-events-auto h-10 w-10"
            />

            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={isFullscreen}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={() => void fs.toggle()}
              variant="floating"
              compact
              className="pointer-events-auto h-10 w-10"
            />

            {isFullscreen && (
              <button
                type="button"
                onClick={() => {
                  clearAllInputs();
                  setIsFullscreen(false);
                  if (phase === 'PLAYING') setPhase('PAUSED');
                  if (phase === 'IDLE') exitToGames?.();
                }}
                aria-label={isAr ? 'خروج' : 'Exit'}
                className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/20 text-rose-200 backdrop-blur-md transition hover:bg-rose-500/35 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sleek Campaign Countdown Progress Strip */}
        {mode === 'campaign' && typeof progressPct === 'number' && phase === 'PLAYING' && (
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/55 px-2.5 py-1 backdrop-blur-md">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800/90">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  freezeLeft > 0
                    ? 'bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500'
                    : 'bg-gradient-to-r from-rose-500 via-orange-500 to-yellow-300'
                }`}
                style={{width: `${progressPct}%`}}
              />
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold text-amber-200 tabular-nums">
              {timeLeft.toFixed(1)}s
            </span>
          </div>
        )}
      </div>

      {/* Two Floating Translucent Glassmorphic Corner Controls (Zero Solid Bottom Bar!) */}
      {phase === 'PLAYING' && (
        <div
          className="pointer-events-none absolute inset-x-4 bottom-5 z-20 flex items-center justify-between"
          dir="ltr"
        >
          <button
            type="button"
            aria-label={isAr ? 'تحرك يسار' : 'Move Left'}
            onPointerDown={(e) => {
              e.stopPropagation();
              getLavaAudioCtx();
              inputRef.current.moveLeft = true;
              inputRef.current.dragActive = false;
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              inputRef.current.moveLeft = false;
            }}
            onPointerLeave={() => {
              inputRef.current.moveLeft = false;
            }}
            onPointerCancel={() => {
              inputRef.current.moveLeft = false;
            }}
            className="pointer-events-auto flex h-14 w-16 touch-none select-none items-center justify-center rounded-2xl border border-cyan-300/30 bg-slate-950/35 text-xl font-black text-white/90 shadow-lg shadow-black/30 backdrop-blur-md transition active:scale-95 active:border-amber-400/75 active:bg-orange-500/35 sm:h-16 sm:w-20"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label={isAr ? 'تحرك يمين' : 'Move Right'}
            onPointerDown={(e) => {
              e.stopPropagation();
              getLavaAudioCtx();
              inputRef.current.moveRight = true;
              inputRef.current.dragActive = false;
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              inputRef.current.moveRight = false;
            }}
            onPointerLeave={() => {
              inputRef.current.moveRight = false;
            }}
            onPointerCancel={() => {
              inputRef.current.moveRight = false;
            }}
            className="pointer-events-auto flex h-14 w-16 touch-none select-none items-center justify-center rounded-2xl border border-cyan-300/30 bg-slate-950/35 text-xl font-black text-white/90 shadow-lg shadow-black/30 backdrop-blur-md transition active:scale-95 active:border-amber-400/75 active:bg-orange-500/35 sm:h-16 sm:w-20"
          >
            ▶
          </button>
        </div>
      )}

      {/* Start Screen with Character Skins Shop (4 Selectable Heroes + Unique Trails) */}
      {phase === 'IDLE' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center overflow-y-auto bg-[#0B1120]/90 p-4 pt-16 text-center backdrop-blur-[2px]">
          <div className="w-full max-w-lg space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
            <div className="space-y-1.5">
              <p className="text-xl font-black tracking-tight text-white sm:text-2xl">
                {isAr
                  ? `الهروب من الحمم — المرحلة ${campaignLevel}`
                  : `Volcano Lava Escape — Stage ${campaignLevel}`}
              </p>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                {mode === 'campaign'
                  ? isAr
                    ? `اصمد ${targetSeconds}ث فوق البركان! اسحب بإصبعك يميناً ويساراً والتقط ❄️ تجميد الحمم و🚀 الصاروخ.`
                    : `Survive ${targetSeconds}s above molten lava! Drag 1:1 anywhere or tap corner arrows & grab ❄️ Freeze Lava!`
                  : isAr
                  ? 'تسلق البركان بلا توقف! اقفز سريعاً لتفعيل هالة COMBO x10 والتقط ❄️ تجميد الحمم.'
                  : 'Climb infinitely! Speed-bounce for COMBO x10 aura & grab ❄️ Freeze Lava crystals!'}
              </p>
            </div>

            {/* 4 Selectable Character Skins Shop */}
            <div className="space-y-2 text-start">
              <p className="text-center text-xs font-extrabold tracking-wide text-[#F59E0B]">
                {isAr ? 'اختر شخصيتك وذيلها المتوهج' : 'Choose Your Hero & Glowing Trail'}
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {LAVA_HERO_SKINS.map((sk) => {
                  const active = selectedSkin === sk.id;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => handleSelectSkin(sk.id)}
                      className={`group flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border p-2.5 text-center transition-all active:scale-95 ${
                        active
                          ? 'border-[#F59E0B] bg-[#0B1120] ring-1 ring-[#F59E0B]/40 shadow-lg'
                          : 'border-[#1E293B] bg-[#0B1120]/70 hover:border-[#F59E0B]/50'
                      }`}
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-lg shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${sk.trailColors[0]}33, ${sk.trailColors[1]}55)`,
                          border: `1.5px solid ${sk.primary}`,
                        }}
                      >
                        {sk.badgeEmoji}
                      </span>
                      <span className="text-xs font-extrabold text-white">
                        {isAr ? sk.nameAr : sk.nameEn}
                      </span>
                      <span className="line-clamp-1 text-[10px] font-medium text-slate-300">
                        {isAr ? sk.trailAr : sk.trailEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Platform & Power-up Legend */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
              <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                {isAr ? 'زمردي: نطّاط خارق' : 'Emerald: Super Spring'}
              </span>
              <span className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-2.5 py-1 text-amber-200">
                {isAr ? 'أوبسيديان: يتشقق' : 'Obsidian: Crumbles'}
              </span>
              <span className="rounded-lg border border-cyan-300/35 bg-cyan-500/15 px-2.5 py-1 text-cyan-100">
                {isAr ? '❄️ تجميد الحمم 5ث' : '❄️ Freeze Lava 5s'}
              </span>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-base font-extrabold text-[#0B1120] shadow-xl shadow-[#F59E0B]/25 transition active:scale-95"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>{isAr ? 'ابدأ التسلق الآن' : 'Start Climb Now'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Clean Glassmorphic Pause Overlay */}
      {phase === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B1120]/88 p-4 text-center backdrop-blur-md">
          <div className="w-full max-w-xs space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-6 shadow-2xl">
            <div className="space-y-1">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
                <Pause className="h-6 w-6" />
              </div>
              <p className="text-xl font-extrabold text-white">
                {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}
              </p>
              <p className="text-xs text-slate-400">
                {isAr ? 'تم تجميد الفيزياء والحمم — اضغط للمتابعة' : 'Physics paused — tap to resume'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-700/60 bg-slate-900/75 px-3 py-2 text-xs font-bold">
              <span className="font-mono text-emerald-300 tabular-nums">{meters}m</span>
              <span className="text-slate-600">·</span>
              <span className="font-mono text-sky-300 tabular-nums">{score}</span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-yellow-300 tabular-nums">
                <Coins className="h-3.5 w-3.5" />
                {coinsCount}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isAr ? 'استئناف اللعب' : 'Resume Game'}</span>
              </button>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-sm font-bold text-white transition hover:bg-white/20 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة فورية' : 'Instant Restart'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage Cleared Overlay */}
      {phase === 'WON' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#051C12]/88 p-4 text-center backdrop-blur-md">
          <div className="w-full max-w-sm space-y-4 rounded-3xl border border-emerald-400/35 bg-[#07261A]/90 p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/20 text-emerald-300">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="text-xl font-black text-white sm:text-2xl">
              {isAr
                ? `اجتزت المرحلة ${campaignLevel} / ${TOTAL_CAMPAIGN_LEVELS}!`
                : `Stage ${campaignLevel} / ${TOTAL_CAMPAIGN_LEVELS} Cleared!`}
            </p>
            <p className="text-sm font-bold text-emerald-200">
              {isAr
                ? `صمدت ${targetSeconds}ث · الارتفاع ${meters}م · النقاط ${score}`
                : `Survived ${targetSeconds}s · ${meters}m · ${score} pts`}
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareChallenge}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-5 text-sm font-bold text-amber-100 shadow-lg transition hover:bg-amber-500/30 active:scale-95"
              >
                {copiedLink ? <Check className="h-4 w-4 text-emerald-300" /> : <Share2 className="h-4 w-4" />}
                <span>
                  {copiedLink
                    ? isAr
                      ? 'تم النسخ!'
                      : 'Copied!'
                    : isAr
                    ? '🏆 تحدَّ أصدقاءك'
                    : '🏆 Challenge Friends'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay with 1-Tap Instant Restart & Challenge Share */}
      {phase === 'GAMEOVER' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0D0614]/88 p-4 text-center backdrop-blur-md">
          <div className="w-full max-w-sm space-y-4 rounded-3xl border border-rose-500/35 bg-[#15081D]/92 p-6 shadow-2xl">
            {isNewBest && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isAr ? 'رقم قياسي جديد!' : 'New Record!'}</span>
              </span>
            )}

            <p className="text-xl font-black text-white sm:text-2xl">
              {failReason === 'obstacle'
                ? isAr
                  ? 'اصطدمت بعائق بركاني! 💥'
                  : 'Hit a Magma Hazard! 💥'
                : mode === 'campaign'
                ? isAr
                  ? `ابتلعتك الحمم! بقيت ${timeLeft.toFixed(1)}ث`
                  : `Toasted! ${timeLeft.toFixed(1)}s left`
                : isAr
                ? `ابتلعتك الحمم! صعدت ${meters}م`
                : `Toasted! Climbed ${meters}m`}
            </p>

            <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-700/60 bg-slate-900/80 px-4 py-2.5 text-xs sm:text-sm">
              <span className="text-emerald-300">
                {isAr ? 'الارتفاع:' : 'Alt:'} <strong className="font-mono text-white">{meters}m</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-sky-300">
                {isAr ? 'النقاط:' : 'Score:'} <strong className="font-mono text-white">{score}</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-yellow-300">
                <strong className="font-mono text-white">{coinsCount}</strong> 🪙
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-6 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة فورية' : 'Instant Restart'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareChallenge}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-5 text-sm font-bold text-amber-100 shadow-lg transition hover:bg-amber-500/30 active:scale-95"
              >
                {copiedLink ? <Check className="h-4 w-4 text-emerald-300" /> : <Share2 className="h-4 w-4" />}
                <span>
                  {copiedLink
                    ? isAr
                      ? 'تم النسخ!'
                      : 'Copied!'
                    : isAr
                    ? '🏆 تحدَّ أصدقاءك'
                    : '🏆 Challenge Friends'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
