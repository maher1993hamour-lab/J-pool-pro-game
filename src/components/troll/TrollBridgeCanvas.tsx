import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Trophy,
} from 'lucide-react';
import type {Language} from '../../types';
import {
  playArcadeJump,
  playArcadeStar,
  playComicBoing,
  playDramaticFailBuzzer,
  playStageCompleteFanfare,
} from '../../utils/academyAudio';
import {
  createSeededRandom,
  getBridgeTiles,
} from '../campaign/campaignTypes';
import {FullscreenGameShell} from '../campaign/FullscreenGameShell';
import {useGameExit} from '../campaign/GameExitContext';
import {
  createShakeState,
  drawDynamicBackground,
  drawExpressiveHero,
  drawParticles,
  getActiveSkin,
  getBiomePalette,
  getFeverInfo,
  spawnBurst,
  triggerShake,
  updateParticles,
  updateShake,
} from '../campaign/gameJuice';
import type {HeroMood, JuiceParticle} from '../campaign/gameJuice';
import {TrollShareBanner} from './TrollShareBanner';
import {pickRandomTaunt} from './trollTypes';

interface TrollBridgeCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  level?: number;
  fails: number;
  wins: number;
  muted: boolean;
  onFail: () => void;
  onWin: (level?: number) => void;
  onEndlessOver?: (score: number) => void;
}

type BridgePhase = 'IDLE' | 'PLAYING' | 'PAUSED' | 'DEAD' | 'WON';

type TileKind = 'solid' | 'gap' | 'crumble' | 'moving' | 'spikes' | 'reverse';

interface BridgeTile {
  x: number;
  y: number;
  w: number;
  baseX: number;
  baseY: number;
  kind: TileKind;
  moveAmpX: number;
  moveAmpY: number;
  moveSpeed: number;
  phaseOffset: number;
  // Runtime mutable state
  dropped: boolean;
  dropTimer: number;
  spikePopped: boolean;
  spikeH: number;
}

interface FakeSignTrap {
  x: number;
  y: number;
  vy: number;
  triggered: boolean;
}

interface GeneratedBridge {
  tiles: BridgeTile[];
  signs: FakeSignTrap[];
  worldWidth: number;
  initialFlagX: number;
  tileCount: number;
}

const VIEW_W = 800;
const VIEW_H = 380;
const FLOOR_Y = 296;
const PLAYER_W = 28;
const PLAYER_H = 34;

function generateBridgeLevel(level: number): GeneratedBridge {
  const safeLevel = Math.max(1, Math.min(150, level));
  const rng = createSeededRandom(safeLevel, 101);
  const tileCount = getBridgeTiles(safeLevel); // 8 at L1 → 40 at L150
  const difficulty = (safeLevel - 1) / 149; // 0 → 1

  const tiles: BridgeTile[] = [];
  const signs: FakeSignTrap[] = [];
  let cursorX = 0;

  // Starting safe platform
  const startW = 170;
  tiles.push({
    x: cursorX,
    y: FLOOR_Y,
    w: startW,
    baseX: cursorX,
    baseY: FLOOR_Y,
    kind: 'solid',
    moveAmpX: 0,
    moveAmpY: 0,
    moveSpeed: 0,
    phaseOffset: 0,
    dropped: false,
    dropTimer: 0,
    spikePopped: false,
    spikeH: 0,
  });
  cursorX += startW;

  // Seeded interior tiles
  for (let i = 1; i < tileCount - 1; i++) {
    const r = rng();
    const isLastBeforeGoal = i === tileCount - 2;
    const prevKind = tiles[tiles.length - 1]?.kind ?? 'solid';

    // Determine tile width (slightly narrower as level increases, always fair)
    const baseW = Math.round(92 + rng() * 34 - difficulty * 16);
    const tileW = Math.max(76, baseW);

    let kind: TileKind = 'solid';
    if (isLastBeforeGoal) {
      kind = 'solid';
    } else if (prevKind === 'gap') {
      // Never place two consecutive gaps
      kind = r < 0.25 ? 'crumble' : r < 0.48 ? 'spikes' : 'solid';
    } else {
      const gapChance = 0.14 + difficulty * 0.1;
      const crumbleChance = 0.18 + difficulty * 0.08;
      const movingChance = safeLevel >= 2 ? 0.14 + difficulty * 0.12 : 0.06;
      const spikeChance = 0.2 + difficulty * 0.1;
      const reverseChance = safeLevel >= 5 ? 0.08 + difficulty * 0.08 : 0;

      if (r < gapChance) kind = 'gap';
      else if (r < gapChance + crumbleChance) kind = 'crumble';
      else if (r < gapChance + crumbleChance + movingChance) kind = 'moving';
      else if (r < gapChance + crumbleChance + movingChance + spikeChance) kind = 'spikes';
      else if (r < gapChance + crumbleChance + movingChance + spikeChance + reverseChance)
        kind = 'reverse';
      else kind = 'solid';
    }

    if (kind === 'gap') {
      // Humanly jumpable gap (max reach ≈ 185px)
      const gapW = Math.round(68 + rng() * 32 + difficulty * 16);
      tiles.push({
        x: cursorX,
        y: FLOOR_Y + 999,
        w: gapW,
        baseX: cursorX,
        baseY: FLOOR_Y + 999,
        kind: 'gap',
        moveAmpX: 0,
        moveAmpY: 0,
        moveSpeed: 0,
        phaseOffset: 0,
        dropped: true,
        dropTimer: 0,
        spikePopped: false,
        spikeH: 0,
      });
      cursorX += gapW;
    } else {
      const verticalDelta =
        kind === 'moving' ? Math.round((rng() - 0.5) * 34) : Math.round((rng() - 0.5) * 16);
      const yPos = Math.max(FLOOR_Y - 56, Math.min(FLOOR_Y + 12, FLOOR_Y + verticalDelta));
      const ampX = kind === 'moving' ? Math.round(14 + rng() * 14) : 0;
      const ampY = kind === 'moving' ? Math.round(12 + rng() * 24) : 0;

      tiles.push({
        x: cursorX,
        y: yPos,
        w: tileW,
        baseX: cursorX,
        baseY: yPos,
        kind,
        moveAmpX: ampX,
        moveAmpY: ampY,
        moveSpeed: 1.5 + rng() * (1.2 + difficulty * 1.4),
        phaseOffset: rng() * Math.PI * 2,
        dropped: false,
        dropTimer: 0,
        spikePopped: false,
        spikeH: 0,
      });

      // Occasional falling fake "FREE WIN!" sign trap over solid tiles
      if (kind === 'solid' && i >= 2 && rng() < 0.28 + difficulty * 0.14) {
        signs.push({
          x: cursorX + tileW / 2 - 42,
          y: 48,
          vy: 0,
          triggered: false,
        });
      }

      cursorX += tileW + (kind === 'moving' ? 18 : 6);
    }
  }

  // Final Goal Platform
  const goalW = 240;
  tiles.push({
    x: cursorX,
    y: FLOOR_Y,
    w: goalW,
    baseX: cursorX,
    baseY: FLOOR_Y,
    kind: 'solid',
    moveAmpX: 0,
    moveAmpY: 0,
    moveSpeed: 0,
    phaseOffset: 0,
    dropped: false,
    dropTimer: 0,
    spikePopped: false,
    spikeH: 0,
  });

  const worldWidth = cursorX + goalW;
  const initialFlagX = cursorX + 120;

  return {tiles, signs, worldWidth, initialFlagX, tileCount};
}

export function TrollBridgeCanvas({
  lang,
  mode = 'campaign',
  level = 1,
  fails,
  wins,
  muted,
  onFail,
  onWin,
  onEndlessOver,
}: TrollBridgeCanvasProps) {
  const isAr = lang === 'ar';
  const exitToGames = useGameExit();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<BridgePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [isInverted, setIsInverted] = useState(false);
  const [combo, setCombo] = useState(0);
  const [endlessLoop, setEndlessLoop] = useState(1);
  const [endlessDist, setEndlessDist] = useState(0);
  const [deathCause, setDeathCause] = useState('');
  const [taunt, setTaunt] = useState(() =>
    isAr
      ? `المرحلة ${level}: جسر فريد من ${getBridgeTiles(level)} بلاطة... استعد للمفاجآت! 😈`
      : `Level ${level}: Unique ${getBridgeTiles(level)}-tile bridge... stay sharp! 😈`
  );

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  const onEndlessOverRef = useRef(onEndlessOver);
  onEndlessOverRef.current = onEndlessOver;

  const activeSeedLevel = mode === 'campaign' ? level : endlessLoop * 7 + 3;
  const bridgeMeta = useMemo(() => generateBridgeLevel(activeSeedLevel), [activeSeedLevel]);

  const worldRef = useRef<GeneratedBridge>(generateBridgeLevel(activeSeedLevel));
  const inputRef = useRef({left: false, right: false, jump: false});
  const totalDistRef = useRef(0);
  const elapsedRef = useRef(0);
  const dprRef = useRef(1);
  const shakeOffsetRef = useRef({ox: 0, oy: 0});

  const juiceRef = useRef({
    particles: [] as JuiceParticle[],
    shake: createShakeState(),
    scaleX: 1,
    scaleY: 1,
    wasGrounded: true,
    lookX: 1,
    moodOverride: '' as '' | HeroMood,
    moodTimer: 0,
    passedTiles: 0,
    combo: 0,
  });

  const playerRef = useRef({
    px: 46,
    py: FLOOR_Y - PLAYER_H,
    vx: 0,
    vy: 0,
    grounded: true,
    cameraX: 0,
    flagX: bridgeMeta.initialFlagX,
    flagFled: false,
    flagBannerText: '',
    inverted: false,
  });

  const resetWorld = useCallback((seedLvl: number) => {
    const gen = generateBridgeLevel(seedLvl);
    worldRef.current = gen;
    elapsedRef.current = 0;
    juiceRef.current = {
      particles: [],
      shake: createShakeState(),
      scaleX: 1,
      scaleY: 1,
      wasGrounded: true,
      lookX: 1,
      moodOverride: '',
      moodTimer: 0,
      passedTiles: 0,
      combo: 0,
    };
    playerRef.current = {
      px: 46,
      py: FLOOR_Y - PLAYER_H,
      vx: 0,
      vy: 0,
      grounded: true,
      cameraX: 0,
      flagX: gen.initialFlagX,
      flagFled: false,
      flagBannerText: '',
      inverted: false,
    };
    inputRef.current = {left: false, right: false, jump: false};
    setProgressPct(0);
    setIsInverted(false);
    setCombo(0);
  }, []);

  // Reset cleanly when level or mode changes
  useEffect(() => {
    totalDistRef.current = 0;
    setEndlessLoop(1);
    setEndlessDist(0);
    resetWorld(mode === 'campaign' ? level : 10);
    setPhase('IDLE');
    setDeathCause('');
    setTaunt(
      mode === 'campaign'
        ? isAr
          ? `المرحلة ${level}: جسر فريد من ${getBridgeTiles(level)} بلاطة... استعد للمفاجآت! 😈`
          : `Level ${level}: Unique ${getBridgeTiles(level)}-tile bridge... stay sharp! 😈`
        : isAr
        ? 'الوضع اللانهائي: اعبر أكبر عدد من الجسور المتتالية! 🔥'
        : 'Endless Run: Cross as many procedural bridges as you can! 🔥'
    );
  }, [level, mode, resetWorld, isAr]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dprRef.current = dpr;
      const bw = Math.round(VIEW_W * dpr);
      const bh = Math.round(VIEW_H * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gen = worldRef.current;
    const p = playerRef.current;
    const j = juiceRef.current;
    const camX = p.cameraX;
    const palette = getBiomePalette(activeSeedLevel);
    const skin = getActiveSkin();
    const fever = getFeverInfo(j.combo);
    const dpr = dprRef.current;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    const shakeOff = shakeOffsetRef.current;
    if (shakeOff.ox !== 0 || shakeOff.oy !== 0) {
      ctx.translate(shakeOff.ox, shakeOff.oy);
    }

    // Dynamic biome parallax background (shifts every 15 levels)
    drawDynamicBackground(ctx, VIEW_W, VIEW_H, palette, elapsedRef.current, camX, 'horizontal');

    // Abyss below
    ctx.fillStyle = 'rgba(5, 3, 12, 0.85)';
    ctx.fillRect(-20, FLOOR_Y + 40, VIEW_W + 40, VIEW_H - FLOOR_Y);

    ctx.save();
    ctx.translate(-camX, 0);

    // Draw bridge tiles
    for (const tile of gen.tiles) {
      if (tile.kind === 'gap') continue;
      if (tile.x + tile.w < camX - 80 || tile.x > camX + VIEW_W + 80) continue;

      if (tile.kind === 'reverse') {
        // Inversion zone glow
        ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
        ctx.fillRect(tile.x, 20, tile.w, tile.y - 20);
        ctx.fillStyle = '#FB7185';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isAr ? '⟲ عكس!' : '⟲ REV!', tile.x + tile.w / 2, tile.y - 42);
      }

      // Tile body
      let bodyColor = '#334155';
      let topColor = '#38BDF8';
      if (tile.kind === 'crumble') {
        bodyColor = tile.dropped ? '#F59E0B' : '#475569';
        topColor = tile.dropped ? '#FDE047' : '#FBBF24';
      } else if (tile.kind === 'moving') {
        bodyColor = '#1E3A8A';
        topColor = '#60A5FA';
      } else if (tile.kind === 'reverse') {
        bodyColor = '#4C0519';
        topColor = '#FB7185';
      } else if (tile.kind === 'spikes') {
        bodyColor = '#3F274A';
        topColor = '#F472B6';
      }

      // Tile body with depth shadow & crisp beveled deck
      ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.fillRect(tile.x + 2, tile.y + 4, tile.w, 24);
      ctx.fillStyle = bodyColor;
      ctx.fillRect(tile.x, tile.y, tile.w, 24);
      ctx.fillStyle = topColor;
      ctx.fillRect(tile.x, tile.y, tile.w, 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.fillRect(tile.x, tile.y, tile.w, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(tile.x, tile.y + 19, tile.w, 5);

      if (tile.kind === 'moving') {
        // Metallic anchor rivets
        ctx.fillStyle = '#BFDBFE';
        ctx.fillRect(tile.x + 6, tile.y + 10, 4, 4);
        ctx.fillRect(tile.x + tile.w - 10, tile.y + 10, 4, 4);
      }

      // Subtle cracks hint on crumbling tiles
      if (tile.kind === 'crumble' && !tile.dropped) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tile.x + tile.w * 0.28, tile.y + 4);
        ctx.lineTo(tile.x + tile.w * 0.42, tile.y + 18);
        ctx.moveTo(tile.x + tile.w * 0.68, tile.y + 5);
        ctx.lineTo(tile.x + tile.w * 0.55, tile.y + 20);
        ctx.stroke();
      }

      // Pop-up spikes with bright tip edge
      if (tile.kind === 'spikes' && tile.spikeH > 0.5) {
        const sxStart = tile.x + Math.round(tile.w * 0.25);
        const sxEnd = tile.x + Math.round(tile.w * 0.75);
        for (let sx = sxStart; sx < sxEnd - 6; sx += 10) {
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.moveTo(sx, tile.y);
          ctx.lineTo(sx + 5, tile.y - tile.spikeH);
          ctx.lineTo(sx + 10, tile.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FECDD3';
          ctx.beginPath();
          ctx.moveTo(sx + 5, tile.y - tile.spikeH);
          ctx.lineTo(sx + 7.5, tile.y - tile.spikeH * 0.35);
          ctx.lineTo(sx + 5, tile.y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Falling fake "FREE WIN!" signs
    for (const sign of gen.signs) {
      if (sign.x + 86 < camX - 60 || sign.x > camX + VIEW_W + 60) continue;
      if (!sign.triggered) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sign.x + 42, 0);
        ctx.lineTo(sign.x + 42, sign.y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
      ctx.fillRect(sign.x + 3, sign.y + 4, 84, 34);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(sign.x, sign.y, 84, 34);
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 2;
      ctx.strokeRect(sign.x, sign.y, 84, 34);
      ctx.fillStyle = '#052E16';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isAr ? 'فوز مجاني!' : 'FREE WIN!', sign.x + 42, sign.y + 21);
    }

    // Finish Flag
    const poleX = p.flagX;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(poleX, FLOOR_Y);
    ctx.lineTo(poleX, FLOOR_Y - 72);
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(poleX, FLOOR_Y - 72);
    ctx.lineTo(poleX + 38, FLOOR_Y - 56);
    ctx.lineTo(poleX, FLOOR_Y - 40);
    ctx.closePath();
    ctx.fill();

    if (p.flagBannerText) {
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.flagBannerText, poleX + 12, FLOOR_Y - 82);
    }

    // Expressive animated player hero with squash & stretch + active skin
    let mood: HeroMood = 'idle';
    if (j.moodOverride) mood = j.moodOverride;
    else if (phase === 'DEAD') mood = 'dead';
    else if (phase === 'WON') mood = 'win';
    else if (fever.isFever) mood = 'fever';
    else if (p.inverted) mood = 'shock';
    else if (!p.grounded && p.vy < -40) mood = 'jump';
    else if (!p.grounded && p.vy > 140) mood = 'fall';
    else if (Math.abs(p.vx) > 20) mood = 'happy';

    drawExpressiveHero(ctx, p.px + PLAYER_W / 2, p.py + PLAYER_H / 2, PLAYER_H, {
      skin,
      mood,
      elapsed: elapsedRef.current,
      scaleX: j.scaleX,
      scaleY: j.scaleY,
      lookX: j.lookX,
      lookY: Math.max(-0.8, Math.min(0.8, p.vy / 450)),
      fever: fever.isFever,
    });

    // Juice particle bursts
    drawParticles(ctx, j.particles);

    ctx.restore();

    // Subtle distance & biome HUD inside canvas
    ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
    ctx.fillRect(12, 12, 224, 26);
    ctx.fillStyle = palette.accentColor;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const pct = Math.min(100, Math.round((p.px / Math.max(1, p.flagX)) * 100));
    ctx.fillText(
      mode === 'campaign'
        ? `LVL ${level} · ${palette.labelEn.split(' ')[0]} · ${pct}%`
        : `BRIDGE #${endlessLoop} · ${pct}%`,
      20,
      29
    );

    ctx.restore();
  }, [activeSeedLevel, endlessLoop, isAr, level, mode, phase]);

  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  const startRound = useCallback(() => {
    const seedLvl = mode === 'campaign' ? level : endlessLoop * 7 + 3;
    resetWorld(seedLvl);
    setDeathCause('');
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [endlessLoop, level, mode, resetWorld]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputRef.current.jump = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'KeyP') {
        if (phase === 'PLAYING') setPhase('PAUSED');
        else if (phase === 'PAUSED') setPhase('PLAYING');
      } else if (e.code === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
          if (phase === 'PLAYING') setPhase('PAUSED');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')
        inputRef.current.jump = false;
    };
    const clearInput = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.jump = false;
    };
    const onVisibility = () => {
      if (document.hidden) {
        clearInput();
        if (phase === 'PLAYING') setPhase('PAUSED');
      }
    };
    const onBlur = () => {
      clearInput();
      if (phase === 'PLAYING') setPhase('PAUSED');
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
  }, [phase, isFullscreen]);

  // Physics loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const triggerFail = (causeAr: string, causeEn: string) => {
      const p = playerRef.current;
      const j = juiceRef.current;
      playDramaticFailBuzzer(mutedRef.current);
      triggerShake(j.shake, 14);
      spawnBurst(j.particles, p.px + PLAYER_W / 2, p.py + PLAYER_H / 2, '#FB7185', 22, 260, 'star', 280);
      j.moodOverride = 'dead';
      j.combo = 0;
      setCombo(0);
      drawFrame();
      setDeathCause(isAr ? causeAr : causeEn);
      setTaunt(pickRandomTaunt(lang));
      onFailRef.current();
      if (mode === 'endless') {
        onEndlessOverRef.current?.(Math.round(totalDistRef.current));
      }
      setPhase('DEAD');
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      elapsedRef.current += dt;
      const t = elapsedRef.current;

      const gen = worldRef.current;
      const p = playerRef.current;
      const j = juiceRef.current;
      const skin = getActiveSkin();
      const lvl = Math.max(1, Math.min(150, activeSeedLevel));
      const speedMult = mode === 'campaign' ? 1 + (lvl - 1) * 0.0025 : 1 + endlessLoop * 0.05;

      // Smooth squash & stretch recovery
      j.scaleX += (1 - j.scaleX) * Math.min(1, dt * 14);
      j.scaleY += (1 - j.scaleY) * Math.min(1, dt * 14);
      if (j.moodTimer > 0) {
        j.moodTimer -= dt;
        if (j.moodTimer <= 0) j.moodOverride = '';
      }
      updateParticles(j.particles, dt);
      shakeOffsetRef.current = updateShake(j.shake, dt);

      // Update moving platforms
      for (const tile of gen.tiles) {
        if (tile.kind === 'moving') {
          tile.x = tile.baseX + Math.sin(t * tile.moveSpeed + tile.phaseOffset) * tile.moveAmpX;
          tile.y = tile.baseY + Math.cos(t * tile.moveSpeed * 0.85 + tile.phaseOffset) * tile.moveAmpY;
        }
        if (tile.kind === 'crumble' && tile.dropped && tile.y < VIEW_H + 80) {
          tile.y += 420 * speedMult * dt;
        }
        if (tile.kind === 'spikes') {
          if (!tile.spikePopped && p.px + PLAYER_W > tile.x - 18 && p.px < tile.x + tile.w) {
            tile.spikePopped = true;
            triggerShake(j.shake, 5);
            spawnBurst(j.particles, tile.x + tile.w / 2, tile.y, '#FB7185', 8, 130, 'spark', 280);
            j.moodOverride = 'shock';
            j.moodTimer = 0.45;
            playComicBoing(mutedRef.current);
          }
          if (tile.spikePopped && tile.spikeH < 24) {
            tile.spikeH = Math.min(24, tile.spikeH + 250 * speedMult * dt);
          }
        }
      }

      // Check reverse zone overlap
      let nowInverted = false;
      for (const tile of gen.tiles) {
        if (tile.kind === 'reverse' && p.px + PLAYER_W > tile.x && p.px < tile.x + tile.w) {
          nowInverted = true;
          break;
        }
      }
      if (nowInverted !== p.inverted) {
        p.inverted = nowInverted;
        setIsInverted(nowInverted);
        if (nowInverted) {
          triggerShake(j.shake, 6);
          playComicBoing(mutedRef.current);
        }
      }

      // Horizontal movement (inverted inside reverse zones!)
      const moveSpeed = Math.round(240 * Math.min(1.3, speedMult));
      const goLeft = p.inverted ? inputRef.current.right : inputRef.current.left;
      const goRight = p.inverted ? inputRef.current.left : inputRef.current.right;
      p.vx = 0;
      if (goLeft) {
        p.vx -= moveSpeed;
        j.lookX = -1;
      }
      if (goRight) {
        p.vx += moveSpeed;
        j.lookX = 1;
      }
      p.px = Math.max(4, Math.min(gen.worldWidth - PLAYER_W - 4, p.px + p.vx * dt));

      // Jump with stretch + dust burst
      if (inputRef.current.jump && p.grounded) {
        p.vy = -545;
        p.grounded = false;
        j.scaleX = 0.78;
        j.scaleY = 1.28;
        spawnBurst(j.particles, p.px + PLAYER_W / 2, p.py + PLAYER_H, skin.accent, 8, 120, 'circle', 180);
        playArcadeJump(mutedRef.current, false);
      }

      // Gravity
      const prevBottom = p.py + PLAYER_H;
      p.vy += 1400 * dt;
      p.py += p.vy * dt;
      const nextBottom = p.py + PLAYER_H;

      // Floor collision against tiles
      p.grounded = false;
      for (const tile of gen.tiles) {
        if (tile.kind === 'gap') continue;
        if (tile.kind === 'crumble' && tile.y > tile.baseY + 26) continue;

        const overlapsX = p.px + PLAYER_W - 4 > tile.x && p.px + 4 < tile.x + tile.w;
        if (overlapsX && p.vy >= 0 && prevBottom <= tile.y + 18 && nextBottom >= tile.y) {
          p.py = tile.y - PLAYER_H;
          if (!j.wasGrounded && p.vy > 180) {
            j.scaleX = 1.26;
            j.scaleY = 0.76;
            spawnBurst(j.particles, p.px + PLAYER_W / 2, tile.y, '#CBD5E1', 5, 85, 'circle', 220);
          }
          p.vy = 0;
          p.grounded = true;

          // Trigger crumbling tile after standing on it briefly
          if (tile.kind === 'crumble' && !tile.dropped) {
            tile.dropTimer += dt;
            if (tile.dropTimer > 0.24) {
              tile.dropped = true;
              triggerShake(j.shake, 5);
              spawnBurst(j.particles, tile.x + tile.w / 2, tile.y + 10, '#FBBF24', 10, 150, 'spark', 360);
              playComicBoing(mutedRef.current);
            }
          }
          break;
        }
      }
      j.wasGrounded = p.grounded;

      // Track tile progress for Combo Fever!
      let passed = 0;
      for (const tile of gen.tiles) {
        if (tile.x + tile.w < p.px) passed += 1;
      }
      if (passed > j.passedTiles) {
        j.combo += passed - j.passedTiles;
        j.passedTiles = passed;
        setCombo(j.combo);
        if (j.combo >= 3) {
          spawnBurst(j.particles, p.px + PLAYER_W / 2, p.py + 8, '#FACC15', 6, 120, 'star', 100);
        }
      }

      // Falling Fake Win Signs
      for (const sign of gen.signs) {
        if (!sign.triggered && p.px + PLAYER_W > sign.x - 16) {
          sign.triggered = true;
          playComicBoing(mutedRef.current);
        }
        if (sign.triggered && sign.y < FLOOR_Y - 34) {
          sign.vy += 1200 * speedMult * dt;
          const nextY = sign.y + sign.vy * dt;
          if (nextY >= FLOOR_Y - 34) {
            sign.y = FLOOR_Y - 34;
            triggerShake(j.shake, 7);
            spawnBurst(j.particles, sign.x + 42, FLOOR_Y, '#6EE7B7', 10, 160, 'spark', 300);
          } else {
            sign.y = nextY;
          }
        }
      }

      // Runaway finish flag troll (once per bridge)
      if (!p.flagFled && Math.abs(p.px - p.flagX) < 62) {
        p.flagFled = true;
        spawnBurst(j.particles, p.flagX, FLOOR_Y - 50, '#FACC15', 14, 180, 'star', 160);
        p.flagX = Math.min(gen.worldWidth - 40, p.flagX + 82);
        p.flagBannerText = isAr ? 'هوبااا! 😜' : 'NOPE! 😜';
        j.moodOverride = 'shock';
        j.moodTimer = 0.65;
        triggerShake(j.shake, 6);
        playComicBoing(mutedRef.current);
      }

      // Smooth horizontal camera tracking
      const targetCamX = Math.max(
        0,
        Math.min(Math.max(0, gen.worldWidth - VIEW_W), p.px - VIEW_W * 0.34)
      );
      p.cameraX += (targetCamX - p.cameraX) * Math.min(1, dt * 8);

      // Periodic HUD progress update
      hudTick += dt;
      if (hudTick > 0.08) {
        hudTick = 0;
        const pct = Math.min(100, Math.round((p.px / Math.max(1, p.flagX)) * 100));
        setProgressPct(pct);
      }

      drawFrame();

      // Pit fall check
      if (p.py > VIEW_H + 14) {
        triggerFail('سقطت في الهاوية! 🕳️', 'You fell into the abyss! 🕳️');
        return;
      }

      // Spikes collision
      for (const tile of gen.tiles) {
        if (tile.kind !== 'spikes' || tile.spikeH <= 8) continue;
        const sxStart = tile.x + Math.round(tile.w * 0.25) + 2;
        const sxEnd = tile.x + Math.round(tile.w * 0.75) - 2;
        if (
          p.px + PLAYER_W - 4 > sxStart &&
          p.px + 4 < sxEnd &&
          p.py + PLAYER_H > tile.y - tile.spikeH + 4 &&
          p.py < tile.y
        ) {
          triggerFail('أشواك مفاجئة من العدم! 🌵', 'Surprise ninja spikes! 🌵');
          return;
        }
      }

      // Falling sign collision
      for (const sign of gen.signs) {
        if (
          sign.triggered &&
          sign.y < FLOOR_Y - 36 &&
          p.px + PLAYER_W - 3 > sign.x &&
          p.px + 3 < sign.x + 84 &&
          p.py < sign.y + 34 &&
          p.py + PLAYER_H > sign.y
        ) {
          triggerFail('لافتة "فوز مجاني" سحقتك! 😂', 'Crushed by the "FREE WIN!" sign! 😂');
          return;
        }
      }

      // Catch real flag!
      if (
        p.flagFled &&
        p.px + PLAYER_W > p.flagX - 8 &&
        p.px < p.flagX + 26 &&
        p.py + PLAYER_H > FLOOR_Y - 72
      ) {
        if (mode === 'endless') {
          totalDistRef.current += gen.worldWidth;
          setEndlessDist(Math.round(totalDistRef.current));
          const nextLoop = endlessLoop + 1;
          setEndlessLoop(nextLoop);
          playArcadeStar(mutedRef.current);
          resetWorld(nextLoop * 7 + 3);
          setTaunt(
            isAr
              ? `جسر رقم ${nextLoop}! مسافتك ${Math.round(totalDistRef.current)}px 🔥`
              : `Bridge #${nextLoop}! Total ${Math.round(totalDistRef.current)}px 🔥`
          );
        } else {
          playStageCompleteFanfare(mutedRef.current);
          setProgressPct(100);
          setIsFullscreen(false);
          setTaunt(
            isAr
              ? `أسطورة! عبرت المرحلة ${level} كاملة! 🎉`
              : `LEGEND! Cleared Level ${level}! 🎉`
          );
          onWinRef.current(level);
          setPhase('WON');
          return;
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, activeSeedLevel, endlessLoop, drawFrame, isAr, lang, level, mode, resetWorld]);

  const shellTitle = isAr
    ? `الجسر الغدّار — المرحلة ${mode === 'campaign' ? level : endlessLoop}`
    : `Troll Bridge — ${mode === 'campaign' ? `Level ${level}` : `Endless #${endlessLoop}`}`;

  const controlsBar = (
    <div
      className={`flex shrink-0 items-center justify-between gap-3 rounded-xl border border-slate-700/45 bg-[#070D1F]/90 p-2.5 sm:p-3 ${
        isFullscreen ? 'mt-2' : ''
      }`}
      dir="ltr"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={isAr ? 'يسار' : 'Move Left'}
          onPointerDown={() => {
            inputRef.current.left = true;
          }}
          onPointerUp={() => {
            inputRef.current.left = false;
          }}
          onPointerLeave={() => {
            inputRef.current.left = false;
          }}
          onPointerCancel={() => {
            inputRef.current.left = false;
          }}
          className="flex h-14 w-20 touch-none select-none items-center justify-center rounded-2xl border-2 border-slate-500/60 bg-[#152242]/95 text-white shadow-lg transition active:scale-95 active:bg-[#F59E0B] sm:h-16 sm:w-24"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          aria-label={isAr ? 'يمين' : 'Move Right'}
          onPointerDown={() => {
            inputRef.current.right = true;
          }}
          onPointerUp={() => {
            inputRef.current.right = false;
          }}
          onPointerLeave={() => {
            inputRef.current.right = false;
          }}
          onPointerCancel={() => {
            inputRef.current.right = false;
          }}
          className="flex h-14 w-20 touch-none select-none items-center justify-center rounded-2xl border-2 border-slate-500/60 bg-[#152242]/95 text-white shadow-lg transition active:scale-95 active:bg-[#F59E0B] sm:h-16 sm:w-24"
        >
          <ArrowRight className="h-6 w-6" />
        </button>
      </div>

      {isInverted && (
        <span className="animate-pulse rounded-lg border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 text-xs font-extrabold text-rose-200">
          {isAr ? '⟲ تحكم معكوس!' : '⟲ INVERTED!'}
        </span>
      )}

      <button
        type="button"
        aria-label={isAr ? 'قفز' : 'Jump'}
        onPointerDown={() => {
          inputRef.current.jump = true;
        }}
        onPointerUp={() => {
          inputRef.current.jump = false;
        }}
        onPointerLeave={() => {
          inputRef.current.jump = false;
        }}
        onPointerCancel={() => {
          inputRef.current.jump = false;
        }}
        className="inline-flex h-14 touch-none select-none items-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] px-8 text-base font-extrabold text-[#0B1120] shadow-lg shadow-[#F59E0B]/25 transition active:scale-95 sm:h-16 sm:px-10"
      >
        <ArrowUp className="h-6 w-6" />
        <span>{isAr ? 'قفز' : 'JUMP'}</span>
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#151F32] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5 text-rose-300">
              <Skull className="h-4 w-4" />
              <span>{isAr ? `الخسائر: ${fails}` : `Fails: ${fails}`}</span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-300">
              <Trophy className="h-4 w-4" />
              <span>{isAr ? `الانتصارات: ${wins}` : `Wins: ${wins}`}</span>
            </div>
            <span className="rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-2 py-0.5 text-xs font-bold text-[#F59E0B]">
              {isAr
                ? `${worldRef.current.tileCount} بلاطة · ${worldRef.current.worldWidth}px`
                : `${worldRef.current.tileCount} tiles · ${worldRef.current.worldWidth}px`}
            </span>
            {mode === 'endless' && endlessDist > 0 && (
              <span className="text-amber-300 font-bold">
                {isAr ? `المسافة: ${endlessDist}px` : `Dist: ${endlessDist}px`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {phase === 'PLAYING' && (
              <button
                type="button"
                onClick={() => setPhase('PAUSED')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/50 bg-[#0B142C] px-3 text-xs font-semibold text-[#CBD5E1]"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>{isAr ? 'إيقاف' : 'Pause'}</span>
              </button>
            )}
            {phase === 'PAUSED' && (
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] px-3 text-xs font-bold text-[#0B1120]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{isAr ? 'استئناف' : 'Resume'}</span>
              </button>
            )}
            {phase !== 'IDLE' && (
              <button
                type="button"
                onClick={startRound}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/50 bg-[#0B142C] px-3 text-xs font-semibold text-[#CBD5E1]"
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
        gameId="troll_bridge"
        isFullscreen={isFullscreen}
        title={shellTitle}
        badgeText={`${bridgeMeta.tileCount}T · ${bridgeMeta.worldWidth}px`}
        progressPct={progressPct}
        progressLabel={`${progressPct}%`}
        feverCombo={combo}
        accentClass="from-[#F59E0B] via-amber-400 to-sky-400"
        onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        onExitFullscreen={() => {
          setIsFullscreen(false);
          if (phase === 'PLAYING') setPhase('PAUSED');
        }}
        onRestart={startRound}
      >
        <div
          className={`flex flex-col ${
            isFullscreen ? 'min-h-0 flex-1' : 'space-y-3'
          }`}
        >
          <div
            className={`relative overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1120] shadow-2xl shadow-black/50 ${
              isFullscreen ? 'min-h-0 flex-1 flex items-center justify-center' : ''
            }`}
          >
            <canvas
              ref={canvasRef}
              width={VIEW_W}
              height={VIEW_H}
              className={`block touch-none select-none ${
                isFullscreen
                  ? 'h-full w-full object-contain'
                  : 'aspect-[800/380] w-full'
              }`}
            />

            {phase === 'IDLE' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-[2px]">
                <div className="w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
                  <p className="text-lg font-extrabold text-white sm:text-2xl">
                    {isAr
                      ? `الجسر الغدّار — المرحلة ${level} 😈`
                      : `The Troll Bridge — Level ${level} 😈`}
                  </p>
                  <p className="mt-1.5 text-xs text-[#E2E8F0] sm:text-sm">
                    {isAr
                      ? `خريطة فريدة بطول ${bridgeMeta.worldWidth}px (${bridgeMeta.tileCount} بلاطة) مع فجوات ومنصات متحركة وبلاط ينهار وأشواك ومناطق عكس!`
                      : `Unique ${bridgeMeta.worldWidth}px (${bridgeMeta.tileCount} tiles) layout with moving platforms, crumbling floors, spikes & reverse zones!`}
                  </p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120] shadow-lg transition-transform hover:scale-105"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isAr ? 'ابدأ المغامرة بملء الشاشة' : 'Start Fullscreen Run'}</span>
                  </button>
                </div>
              </div>
            )}

            {phase === 'PAUSED' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/88 p-4 text-center backdrop-blur-[2px]">
                <div className="w-full max-w-xs rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
                  <p className="text-xl font-bold text-white">
                    {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('PLAYING');
                      setIsFullscreen(true);
                    }}
                    className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isAr ? 'استئناف' : 'Resume'}</span>
                  </button>
                </div>
              </div>
            )}

            {phase === 'DEAD' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-sm">
                <div className="w-full max-w-sm rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
                  <p className="text-xl font-extrabold text-rose-300 sm:text-2xl">{deathCause}</p>
                  <p className="mt-1.5 text-sm font-semibold text-amber-300">{taunt}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={startRound}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120] shadow-lg"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{isAr ? 'حاول مجدداً 😂' : 'Try Again 😂'}</span>
                    </button>
                  {isFullscreen && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsFullscreen(false);
                        exitToGames?.();
                      }}
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-5 text-sm font-bold text-slate-200"
                    >
                      <span>{isAr ? 'خروج' : 'Exit'}</span>
                    </button>
                  )}
                  </div>
                </div>
              </div>
            )}

            {phase === 'WON' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#061C14]/88 p-4 text-center backdrop-blur-sm">
                <p className="text-xl font-extrabold text-emerald-300 sm:text-2xl">
                  {isAr ? `🎉 اجتزت المرحلة ${level}!` : `🎉 LEVEL ${level} CLEARED!`}
                </p>
                <button
                  type="button"
                  onClick={startRound}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-bold text-[#070D1F] shadow-lg"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة المرحلة' : 'Replay Stage'}</span>
                </button>
              </div>
            )}
          </div>

          {controlsBar}
        </div>
      </FullscreenGameShell>

      {!isFullscreen && (
        <TrollShareBanner
          lang={lang}
          gameTitleAr="الجسر الغدّار"
          gameTitleEn="The Troll Bridge"
          fails={fails}
          wins={wins}
          taunt={taunt}
        />
      )}
    </div>
  );
}
