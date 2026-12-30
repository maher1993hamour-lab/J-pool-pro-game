import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowDown,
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
  playArcadeStar,
  playComicBoing,
  playDramaticFailBuzzer,
  playStageCompleteFanfare,
} from '../../utils/academyAudio';
import {createSeededRandom, getMazeCols} from '../campaign/campaignTypes';
import {FullscreenGameShell} from '../campaign/FullscreenGameShell';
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

interface ReverseMazeCanvasProps {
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

type MazePhase = 'IDLE' | 'PLAYING' | 'PAUSED' | 'DEAD' | 'WON';

interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
  isGate?: boolean;
  gateDir?: 1 | -1;
  gateMinY?: number;
  gateMaxY?: number;
}

interface GeneratedMaze {
  walls: WallRect[];
  worldWidth: number;
  cols: number;
  invertX: number;
  exitX: number;
  exitY: number;
  exitH: number;
}

const VIEW_W = 760;
const VIEW_H = 380;
const ORB_R = 11;
const BORDER = 16;

function generateMazeLevel(level: number): GeneratedMaze {
  const safeLevel = Math.max(1, Math.min(150, level));
  const rng = createSeededRandom(safeLevel, 303);
  const cols = getMazeCols(safeLevel); // 5 dividers at L1 → 14 at L150
  const difficulty = (safeLevel - 1) / 149;

  const colSpacing = Math.round(118 - difficulty * 12); // generous space for orb
  const worldWidth = BORDER * 2 + 120 + cols * colSpacing + 120;
  const walls: WallRect[] = [
    {x: 0, y: 0, w: worldWidth, h: BORDER},
    {x: 0, y: VIEW_H - BORDER, w: worldWidth, h: BORDER},
    {x: 0, y: 0, w: BORDER, h: VIEW_H},
    {x: worldWidth - BORDER, y: 0, w: BORDER, h: VIEW_H},
  ];

  // Corridor gap size always comfortably wider than ORB_R * 2 (22px)
  const gapH = Math.round(108 - difficulty * 22); // 108px at L1 → 86px at L150

  for (let i = 0; i < cols; i++) {
    const x = BORDER + 100 + i * colSpacing;
    // Alternate top/bottom opening, jittered deterministically
    const gapOnBottom = i % 2 === 0;
    const margin = Math.round(12 + rng() * 32);
    const isGate = i === cols - 1 || (safeLevel >= 12 && rng() < 0.2);

    if (isGate) {
      const gateH = VIEW_H - BORDER * 2 - gapH;
      const startY = gapOnBottom ? BORDER : BORDER + gapH;
      walls.push({
        x,
        y: startY,
        w: 18,
        h: gateH,
        isGate: true,
        gateDir: gapOnBottom ? 1 : -1,
        gateMinY: BORDER,
        gateMaxY: VIEW_H - BORDER - gateH,
      });
    } else if (gapOnBottom) {
      const dividerH = Math.max(80, VIEW_H - BORDER * 2 - gapH - margin * 0.2);
      walls.push({x, y: BORDER, w: 18, h: dividerH});
    } else {
      const topGapY = BORDER + gapH + margin * 0.2;
      walls.push({x, y: topGapY, w: 18, h: VIEW_H - BORDER - topGapY});
    }
  }

  const invertX = BORDER + 100 + Math.floor(cols * 0.45) * colSpacing;
  const exitX = worldWidth - BORDER - 84;
  const exitY = 128;
  const exitH = 120;

  return {walls, worldWidth, cols, invertX, exitX, exitY, exitH};
}

export function ReverseMazeCanvas({
  lang,
  mode = 'campaign',
  level = 1,
  fails,
  wins,
  muted,
  onFail,
  onWin,
  onEndlessOver,
}: ReverseMazeCanvasProps) {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<MazePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inverted, setInverted] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [combo, setCombo] = useState(0);
  const [endlessChamber, setEndlessChamber] = useState(1);
  const [taunt, setTaunt] = useState<string>(() =>
    mode === 'campaign'
      ? isAr
        ? `المرحلة ${level}: اعبر ${getMazeCols(level)} ممرات معكوسة دون لمس الجدران! 🌀`
        : `Level ${level}: Cross ${getMazeCols(level)} inverted corridors cleanly! 🌀`
      : isAr
      ? 'الوضع اللانهائي: اعبر أكبر عدد من المتاهات دون لمس الجدران! 🔥'
      : 'Endless Maze: Traverse as many chambers as possible! 🔥'
  );

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  const onEndlessOverRef = useRef(onEndlessOver);
  onEndlessOverRef.current = onEndlessOver;

  const activeSeedLevel = mode === 'campaign' ? level : endlessChamber * 9 + 1;
  const mazeMeta = useMemo(() => generateMazeLevel(activeSeedLevel), [activeSeedLevel]);
  const mazeRef = useRef<GeneratedMaze>(generateMazeLevel(activeSeedLevel));
  const inputRef = useRef({left: false, right: false, up: false, down: false});
  const checkpointsRef = useRef(0);
  const dprRef = useRef(1);
  const shakeOffsetRef = useRef({ox: 0, oy: 0});

  const juiceRef = useRef({
    particles: [] as JuiceParticle[],
    shake: createShakeState(),
    elapsed: 0,
    lookX: 1,
    lookY: 0,
    trailTimer: 0,
    passedCols: 0,
    combo: 0,
  });

  const stateRef = useRef({
    ox: 58,
    oy: VIEW_H - 72,
    cameraX: 0,
    inverted: false,
  });

  const resetWorld = useCallback((seedLvl: number) => {
    const gen = generateMazeLevel(seedLvl);
    mazeRef.current = gen;
    juiceRef.current = {
      particles: [],
      shake: createShakeState(),
      elapsed: 0,
      lookX: 1,
      lookY: 0,
      trailTimer: 0,
      passedCols: 0,
      combo: 0,
    };
    stateRef.current = {
      ox: 58,
      oy: VIEW_H - 72,
      cameraX: 0,
      inverted: false,
    };
    inputRef.current = {left: false, right: false, up: false, down: false};
    setInverted(false);
    setProgressPct(0);
    setCombo(0);
  }, []);

  useEffect(() => {
    checkpointsRef.current = 0;
    setEndlessChamber(1);
    resetWorld(mode === 'campaign' ? level : 10);
    setPhase('IDLE');
    setTaunt(
      mode === 'campaign'
        ? isAr
          ? `المرحلة ${level}: اعبر ${getMazeCols(level)} ممرات معكوسة دون لمس الجدران! 🌀`
          : `Level ${level}: Cross ${getMazeCols(level)} inverted corridors cleanly! 🌀`
        : isAr
        ? 'الوضع اللانهائي: اعبر أكبر عدد من المتاهات! 🔥'
        : 'Endless Maze: Clear as many chambers as possible! 🔥'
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

    const s = stateRef.current;
    const gen = mazeRef.current;
    const j = juiceRef.current;
    const palette = getBiomePalette(activeSeedLevel);
    const skin = getActiveSkin();
    const fever = getFeverInfo(j.combo);
    const dpr = dprRef.current;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    const sh = shakeOffsetRef.current;
    if (sh.ox !== 0 || sh.oy !== 0) ctx.translate(sh.ox, sh.oy);

    drawDynamicBackground(ctx, VIEW_W, VIEW_H, palette, j.elapsed, s.cameraX, 'horizontal');

    ctx.save();
    ctx.translate(-s.cameraX, 0);

    // Inversion line marker
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gen.invertX, BORDER);
    ctx.lineTo(gen.invertX, VIEW_H - BORDER);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isAr ? '⟲ عكس التحكم' : '⟲ INVERT', gen.invertX, BORDER + 16);

    // Exit Goal Zone
    ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
    ctx.fillRect(gen.exitX, gen.exitY, 64, gen.exitH);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2;
    ctx.strokeRect(gen.exitX, gen.exitY, 64, gen.exitH);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isAr ? 'الخروج' : 'EXIT', gen.exitX + 32, gen.exitY + gen.exitH / 2 + 5);

    // Walls & Moving Gates with crisp bevels and end-caps
    for (const w of gen.walls) {
      if (w.x + w.w < s.cameraX - 40 || w.x > s.cameraX + VIEW_W + 40) continue;
      const baseCol = w.isGate ? '#F59E0B' : s.inverted ? '#F43F5E' : palette.accentColor;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.fillRect(w.x + 2, w.y + 3, w.w, w.h);
      ctx.fillStyle = baseCol;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(w.x, w.y, 3, w.h);
      if (w.isGate) {
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(w.x - 1, w.y, w.w + 2, 5);
        ctx.fillRect(w.x - 1, w.y + w.h - 5, w.w + 2, 5);
      }
    }

    drawParticles(ctx, j.particles);

    // Expressive orb mascot
    const mood: HeroMood =
      phase === 'DEAD'
        ? 'dead'
        : phase === 'WON'
        ? 'win'
        : fever.isFever
        ? 'fever'
        : s.inverted
        ? 'shock'
        : 'happy';

    drawExpressiveHero(ctx, s.ox, s.oy, ORB_R * 2.25, {
      skin,
      mood,
      elapsed: j.elapsed,
      lookX: j.lookX,
      lookY: j.lookY,
      fever: fever.isFever,
      shape: 'orb',
    });

    ctx.restore();
    ctx.restore();
  }, [activeSeedLevel, isAr, phase]);

  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  const startRound = useCallback(() => {
    resetWorld(mode === 'campaign' ? level : endlessChamber * 9 + 1);
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [endlessChamber, level, mode, resetWorld]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputRef.current.up = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        inputRef.current.down = true;
        if (phase === 'PLAYING') e.preventDefault();
      } else if (e.code === 'KeyP') {
        if (phase === 'PLAYING') setPhase('PAUSED');
        else if (phase === 'PAUSED') setPhase('PLAYING');
      } else if (e.code === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (phase === 'PLAYING') setPhase('PAUSED');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') inputRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.down = false;
    };
    const clearInput = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.up = false;
      inputRef.current.down = false;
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

  // Game Loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const gen = mazeRef.current;
      const j = juiceRef.current;
      const skin = getActiveSkin();
      j.elapsed += dt;
      updateParticles(j.particles, dt);
      shakeOffsetRef.current = updateShake(j.shake, dt);

      const lvl = Math.max(1, Math.min(150, activeSeedLevel));
      const mult =
        mode === 'campaign' ? 1 + (lvl - 1) * 0.003 : 1 + checkpointsRef.current * 0.07;
      const speed = Math.round(190 * Math.min(1.35, mult));

      let dx = 0;
      let dy = 0;
      if (inputRef.current.left) dx -= 1;
      if (inputRef.current.right) dx += 1;
      if (inputRef.current.up) dy -= 1;
      if (inputRef.current.down) dy += 1;

      if (dx !== 0 && dy !== 0) {
        const inv = Math.SQRT1_2;
        dx *= inv;
        dy *= inv;
      }

      if (s.inverted) {
        dx = -dx;
        dy = -dy;
      }

      if (dx !== 0 || dy !== 0) {
        j.lookX = dx;
        j.lookY = dy;
        j.trailTimer += dt;
        if (j.trailTimer > 0.045) {
          j.trailTimer = 0;
          spawnBurst(j.particles, s.ox, s.oy, s.inverted ? '#FB7185' : skin.accent, 1, 30, 'circle', 0);
        }
      }

      s.ox += dx * speed * dt;
      s.oy += dy * speed * dt;

      // Invert controls past the marker line
      if (!s.inverted && s.ox > gen.invertX) {
        s.inverted = true;
        setInverted(true);
        triggerShake(j.shake, 7);
        spawnBurst(j.particles, s.ox, s.oy, '#FDE047', 12, 170, 'star', 0);
        playComicBoing(mutedRef.current);
        setTaunt(
          isAr
            ? '⚠️ تم عكس الاتجاهات! اليمين صار يسار! 😂'
            : '⚠️ CONTROLS INVERTED! Left is now Right! 😂'
        );
      }

      // Track cleared corridors for Combo Fever (zero allocation)
      let passed = 0;
      for (let i = 0; i < gen.walls.length; i++) {
        const w = gen.walls[i];
        if (w.x > BORDER && w.x < gen.worldWidth - BORDER && w.x + w.w < s.ox) {
          passed++;
        }
      }
      if (passed > j.passedCols) {
        j.combo += passed - j.passedCols;
        j.passedCols = passed;
        setCombo(j.combo);
        spawnBurst(j.particles, s.ox, s.oy, '#FACC15', 8, 120, 'star', 0);
      }

      // Animate shifting gates
      for (const w of gen.walls) {
        if (!w.isGate || w.gateMinY === undefined || w.gateMaxY === undefined) continue;
        const gateSpeed = (34 + lvl * 0.25) * (w.gateDir ?? 1);
        w.y += gateSpeed * dt;
        if (w.y <= w.gateMinY) {
          w.y = w.gateMinY;
          w.gateDir = 1;
        } else if (w.y >= w.gateMaxY) {
          w.y = w.gateMaxY;
          w.gateDir = -1;
        }
      }

      // Smooth camera tracking
      const targetCamX = Math.max(
        0,
        Math.min(Math.max(0, gen.worldWidth - VIEW_W), s.ox - VIEW_W * 0.36)
      );
      s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 8);

      hudTick += dt;
      if (hudTick > 0.08) {
        hudTick = 0;
        setProgressPct(Math.min(100, Math.round((s.ox / Math.max(1, gen.exitX)) * 100)));
      }

      // Wall collision BEFORE drawing so we only draw once per frame
      let hitWall = false;
      for (const w of gen.walls) {
        const closestX = Math.max(w.x, Math.min(s.ox, w.x + w.w));
        const closestY = Math.max(w.y, Math.min(s.oy, w.y + w.h));
        const distX = s.ox - closestX;
        const distY = s.oy - closestY;
        if (distX * distX + distY * distY < (ORB_R - 1) * (ORB_R - 1)) {
          hitWall = true;
          break;
        }
      }

      if (hitWall) {
        triggerShake(j.shake, 14);
        shakeOffsetRef.current = updateShake(j.shake, dt);
        spawnBurst(j.particles, s.ox, s.oy, '#FB7185', 22, 240, 'spark', 0);
        j.combo = 0;
        setCombo(0);
        drawFrame();
        playDramaticFailBuzzer(mutedRef.current);
        setTaunt(pickRandomTaunt(lang));
        onFailRef.current();
        if (mode === 'endless') {
          onEndlessOverRef.current?.(checkpointsRef.current);
        }
        setPhase('DEAD');
        return;
      }

      drawFrame();

      // Exit goal
      if (s.ox > gen.exitX && s.oy > gen.exitY && s.oy < gen.exitY + gen.exitH) {
        if (mode === 'endless') {
          checkpointsRef.current += 1;
          const nextCh = endlessChamber + 1;
          setEndlessChamber(nextCh);
          playArcadeStar(mutedRef.current);
          resetWorld(nextCh * 9 + 1);
          setTaunt(
            isAr
              ? `المتاهة رقم ${nextCh}! ممرات أكثر وسرعة أعلى! 🔥`
              : `Chamber #${nextCh}! Wider & faster! 🔥`
          );
        } else {
          playStageCompleteFanfare(mutedRef.current);
          setProgressPct(100);
          setIsFullscreen(false);
          setTaunt(
            isAr ? `عقل خرافي! اجتزت المرحلة ${level}! 🏆` : `GENIUS! You beat Level ${level}! 🏆`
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
  }, [phase, activeSeedLevel, drawFrame, endlessChamber, isAr, lang, level, mode, resetWorld]);

  const dpad = (
    <div
      className={`flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700/45 bg-[#070D1F]/90 p-2.5 sm:p-3 ${
        isFullscreen ? 'mt-2' : ''
      }`}
      dir="ltr"
    >
      <button
        type="button"
        aria-label="Left"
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
        className="flex h-14 w-16 touch-none select-none items-center justify-center rounded-2xl border-2 border-slate-500/60 bg-[#152242]/95 text-white shadow-lg transition active:scale-95 active:bg-[#38BDF8] active:text-[#070D1F] sm:h-16 sm:w-24"
      >
        <ArrowLeft className="h-6 w-6" />
      </button>
      <button
        type="button"
        aria-label="Up"
        onPointerDown={() => {
          inputRef.current.up = true;
        }}
        onPointerUp={() => {
          inputRef.current.up = false;
        }}
        onPointerLeave={() => {
          inputRef.current.up = false;
        }}
        onPointerCancel={() => {
          inputRef.current.up = false;
        }}
        className="flex h-14 w-16 touch-none select-none items-center justify-center rounded-2xl border-2 border-slate-500/60 bg-[#152242]/95 text-white shadow-lg transition active:scale-95 active:bg-[#38BDF8] active:text-[#070D1F] sm:h-16 sm:w-24"
      >
        <ArrowUp className="h-6 w-6" />
      </button>
      <button
        type="button"
        aria-label="Down"
        onPointerDown={() => {
          inputRef.current.down = true;
        }}
        onPointerUp={() => {
          inputRef.current.down = false;
        }}
        onPointerLeave={() => {
          inputRef.current.down = false;
        }}
        onPointerCancel={() => {
          inputRef.current.down = false;
        }}
        className="flex h-14 w-16 touch-none select-none items-center justify-center rounded-2xl border-2 border-slate-500/60 bg-[#152242]/95 text-white shadow-lg transition active:scale-95 active:bg-[#38BDF8] active:text-[#070D1F] sm:h-16 sm:w-24"
      >
        <ArrowDown className="h-6 w-6" />
      </button>
      <button
        type="button"
        aria-label="Right"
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
        className="flex h-14 w-16 touch-none select-none items-center justify-center rounded-2xl border-2 border-slate-500/60 bg-[#152242]/95 text-white shadow-lg transition active:scale-95 active:bg-[#38BDF8] active:text-[#070D1F] sm:h-16 sm:w-24"
      >
        <ArrowRight className="h-6 w-6" />
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/35 bg-[#081226]/90 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5 text-rose-300">
              <Skull className="h-4 w-4" />
              <span>{isAr ? `الخسائر: ${fails}` : `Fails: ${fails}`}</span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-300">
              <Trophy className="h-4 w-4" />
              <span>{isAr ? `الانتصارات: ${wins}` : `Wins: ${wins}`}</span>
            </div>
            <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-xs font-bold text-cyan-200">
              {isAr ? `${mazeMeta.cols} ممرات` : `${mazeMeta.cols} corridors`}
            </span>
            {inverted && (
              <span className="font-bold text-rose-400">
                {isAr ? '⚠️ تحكم معكوس!' : '⚠️ INVERTED!'}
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
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#38BDF8] px-3 text-xs font-bold text-[#070D1F]"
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
        gameId="reverse_maze"
        isFullscreen={isFullscreen}
        title={
          isAr
            ? `المتاهة المقلوبة — المرحلة ${mode === 'campaign' ? level : endlessChamber}`
            : `Reverse Maze — ${mode === 'campaign' ? `Level ${level}` : `Chamber #${endlessChamber}`}`
        }
        badgeText={`${mazeMeta.cols}C · ${inverted ? '⟲' : '→'}`}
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
                  : 'aspect-[760/380] w-full'
              }`}
            />

            {phase === 'IDLE' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-[2px]">
                <div className="w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
                  <p className="text-lg font-extrabold text-white sm:text-2xl">
                    {isAr
                      ? `المتاهة المقلوبة — المرحلة ${level} 🌀`
                      : `Reverse Maze — Level ${level} 🌀`}
                  </p>
                  <p className="mt-1.5 text-xs text-[#E2E8F0] sm:text-sm">
                    {isAr
                      ? `خريطة متاهة فريدة بـ ${mazeMeta.cols} ممرات وبوابات متحركة — في منتصف الطريق ينعكس التحكم!`
                      : `Unique ${mazeMeta.cols}-corridor maze with shifting gates — controls invert halfway!`}
                  </p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120] shadow-lg transition-transform hover:scale-105"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isAr ? 'ادخل المتاهة بملء الشاشة' : 'Enter Maze Fullscreen'}</span>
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
                  <p className="text-xl font-extrabold text-rose-300 sm:text-2xl">
                    {isAr ? 'بوووم! لمست الجدار! 💥' : 'ZAPPED! Touched a wall! 💥'}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-amber-300">{taunt}</p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120] shadow-lg"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{isAr ? 'حاول مجدداً' : 'Retry Maze'}</span>
                  </button>
                </div>
              </div>
            )}

            {phase === 'WON' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#061C14]/88 p-4 text-center backdrop-blur-sm">
                <p className="text-xl font-extrabold text-emerald-300 sm:text-2xl">
                  {isAr ? `🎉 نجحت في المرحلة ${level}!` : `🎉 LEVEL ${level} CONQUERED!`}
                </p>
                <button
                  type="button"
                  onClick={startRound}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-400 px-6 text-sm font-bold text-[#052E16]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة المرحلة' : 'Replay Stage'}</span>
                </button>
              </div>
            )}
          </div>

          {dpad}
        </div>
      </FullscreenGameShell>

      {!isFullscreen && (
        <TrollShareBanner
          lang={lang}
          gameTitleAr="المتاهة المقلوبة"
          gameTitleEn="Reverse Gravity Maze"
          fails={fails}
          wins={wins}
          taunt={taunt}
        />
      )}
    </div>
  );
}
