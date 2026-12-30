import {useCallback, useEffect, useRef, useState} from 'react';
import {Pause, Play, RotateCcw, Sparkles, Timer} from 'lucide-react';
import type {Language} from '../../types';
import {
  playAdrenalineExplosion,
  playArcadeHit,
  playStageCompleteFanfare,
} from '../../utils/academyAudio';
import {createSeededRandom, getTargetCount} from '../campaign/campaignTypes';
import {FullscreenGameShell} from '../campaign/FullscreenGameShell';
import {
  drawDynamicBackground,
  drawParticles,
  getActiveSkin,
  getBiomePalette,
  getFeverInfo,
  spawnBurst,
  updateParticles,
} from '../campaign/gameJuice';
import type {JuiceParticle} from '../campaign/gameJuice';
import {AdrenalineShareBanner} from './AdrenalineShareBanner';
import {drawRoundedBox} from './adrenalineTypes';
import type {AdrenalinePhase} from './adrenalineTypes';

interface SmashBlastCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  campaignLevel?: number;
  bestScore: number;
  muted: boolean;
  onGameOver: (score: number, smashedCount: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

const W = 740;
const H = 410;
const MAX_SHARDS = 96;
const MAX_CALLOUTS = 16;
const MAX_SLASH_PTS = 20;

type TargetKind = 'crate' | 'golden' | 'bomb';

interface FlyingTarget {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  kind: TargetKind;
  color: string;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

interface SlashPoint {
  x: number;
  y: number;
  life: number;
}

function getComboMultiplier(streak: number): number {
  if (streak >= 18) return 10;
  if (streak >= 9) return 5;
  if (streak >= 4) return 2;
  return 1;
}

/** Exact squared distance from circle center (px,py) to slash segment (ax,ay)-(bx,by). */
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

export function SmashBlastCanvas({
  lang,
  mode = 'campaign',
  campaignLevel = 1,
  bestScore,
  muted,
  onGameOver,
  onCampaignWin,
}: SmashBlastCanvasProps) {
  const isAr = lang === 'ar';
  const targetCrates = mode === 'campaign' ? getTargetCount(campaignLevel) : 0;
  const roundSec =
    mode === 'campaign' ? Math.max(30, 26 + Math.ceil(targetCrates * 0.85)) : 45;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<AdrenalinePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(roundSec);
  const [multiplier, setMultiplier] = useState(1);
  const [feverStreak, setFeverStreak] = useState(0);
  const [smashedCount, setSmashedCount] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const phaseRef = useRef<AdrenalinePhase>('IDLE');
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;
  const activePointerRef = useRef<number | null>(null);
  const lastSlashPtRef = useRef<{x: number; y: number} | null>(null);
  const rngRef = useRef<() => number>(createSeededRandom(campaignLevel, 707));

  const stateRef = useRef({
    targets: [] as FlyingTarget[],
    shards: [] as Shard[],
    particles: [] as JuiceParticle[],
    callouts: [] as FloatingCallout[],
    slash: [] as SlashPoint[],
    nextId: 1,
    spawnTimer: 0.25,
    timeLeft: roundSec,
    elapsed: 0,
    hitstop: 0,
    score: 0,
    streak: 0,
    smashed: 0,
    shake: 0,
    shakeOX: 0,
    shakeOY: 0,
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    lastShownTime: roundSec,
  });

  const resetWorld = useCallback(() => {
    rngRef.current = createSeededRandom(mode === 'campaign' ? campaignLevel : 777, 707);
    activePointerRef.current = null;
    lastSlashPtRef.current = null;
    stateRef.current = {
      targets: [],
      shards: [],
      particles: [],
      callouts: [],
      slash: [],
      nextId: 1,
      spawnTimer: 0.2,
      timeLeft: roundSec,
      elapsed: 0,
      hitstop: 0,
      score: 0,
      streak: 0,
      smashed: 0,
      shake: 0,
      shakeOX: 0,
      shakeOY: 0,
      flashAlpha: 0,
      flashColor: '#FFFFFF',
      lastShownTime: roundSec,
    };
    setScore(0);
    setTimeLeft(roundSec);
    setMultiplier(1);
    setFeverStreak(0);
    setSmashedCount(0);
    setIsNewBest(false);
  }, [campaignLevel, mode, roundSec]);

  const syncCanvasDpr = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(120, Math.round(rect.width * dpr));
    const targetH = Math.max(120, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = stateRef.current;
    const palette = getBiomePalette(campaignLevel);
    const skin = getActiveSkin();
    const fever = getFeverInfo(s.streak);

    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.save();
    if (s.shakeOX !== 0 || s.shakeOY !== 0) {
      ctx.translate(s.shakeOX, s.shakeOY);
    }

    drawDynamicBackground(ctx, W, H, palette, s.elapsed, s.elapsed * 30, 'horizontal');

    // Subtle diagonal laser grid lines
    ctx.strokeStyle = palette.gridColor;
    ctx.lineWidth = 1.6;
    for (let x = -H; x < W + H; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + H * 0.55, H);
      ctx.stroke();
    }

    // Targets (Beveled Crates, Golden Vault Crates, Animated Fuse Bombs)
    for (const t of s.targets) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.rot);

      if (t.kind === 'bomb') {
        const pulse = 0.72 + 0.28 * Math.sin(s.elapsed * 14 + t.id);
        // Warning danger halo
        ctx.fillStyle = `rgba(239, 68, 68, ${0.22 + 0.14 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, t.size * 0.76, 0, Math.PI * 2);
        ctx.fill();

        // Fuse wire + burning spark
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -t.size * 0.44);
        ctx.quadraticCurveTo(9, -t.size * 0.68, 15, -t.size * 0.58);
        ctx.stroke();
        ctx.fillStyle = pulse > 0.8 ? '#FFFFFF' : '#FACC15';
        ctx.beginPath();
        ctx.arc(15, -t.size * 0.58, 3.8 + pulse * 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Bomb body gradient
        const bGrad = ctx.createRadialGradient(-6, -6, 2, 0, 0, t.size * 0.5);
        bGrad.addColorStop(0, '#475569');
        bGrad.addColorStop(0.6, '#1E293B');
        bGrad.addColorStop(1, '#090D16');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(0, 0, t.size * 0.46, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Bold skull/X icon
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, -8);
        ctx.lineTo(8, 8);
        ctx.moveTo(8, -8);
        ctx.lineTo(-8, 8);
        ctx.stroke();
      } else {
        const half = t.size / 2;
        ctx.fillStyle =
          t.kind === 'golden' ? 'rgba(251, 191, 36, 0.28)' : 'rgba(249, 115, 22, 0.2)';
        drawRoundedBox(ctx, -half - 6, -half - 6, t.size + 12, t.size + 12, 12);
        ctx.fill();

        // Beveled base
        ctx.fillStyle = t.color;
        drawRoundedBox(ctx, -half, -half, t.size, t.size, 9);
        ctx.fill();

        // Specular top bevel
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        drawRoundedBox(ctx, -half + 3, -half + 3, t.size - 6, t.size * 0.32, 6);
        ctx.fill();

        // Crisp neon border & cross-brace
        ctx.strokeStyle = t.kind === 'golden' ? '#FEF08A' : 'rgba(255,255,255,0.68)';
        ctx.lineWidth = 2;
        drawRoundedBox(ctx, -half, -half, t.size, t.size, 9);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-half + 8, -half + 8);
        ctx.lineTo(half - 8, half - 8);
        ctx.moveTo(half - 8, -half + 8);
        ctx.lineTo(-half + 8, half - 8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Rotating faceted debris shards
    for (const sh of s.shards) {
      const a = Math.max(0, Math.min(1, sh.life / sh.maxLife));
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.globalAlpha = a;
      ctx.fillStyle = sh.color;
      ctx.beginPath();
      ctx.moveTo(0, -sh.size * 0.7);
      ctx.lineTo(sh.size * 0.65, 0);
      ctx.lineTo(sh.size * 0.15, sh.size * 0.65);
      ctx.lineTo(-sh.size * 0.6, sh.size * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    drawParticles(ctx, s.particles);

    // Tapered glowing slash ribbon
    if (s.slash.length > 1) {
      ctx.lineCap = 'round';
      for (let i = 1; i < s.slash.length; i++) {
        const prev = s.slash[i - 1];
        const curr = s.slash[i];
        const alpha = Math.max(0, Math.min(1, curr.life * 4.5));
        ctx.strokeStyle = fever.isFever ? '#FACC15' : skin.primary;
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = Math.max(3, curr.life * 32);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(1.5, curr.life * 10);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Floating score callouts
    ctx.textAlign = 'center';
    ctx.font = '900 18px system-ui, sans-serif';
    for (const c of s.callouts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.5));
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.globalAlpha = 1;

    if (s.flashAlpha > 0.01) {
      ctx.fillStyle = s.flashColor;
      ctx.globalAlpha = s.flashAlpha;
      ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }, [campaignLevel]);

  useEffect(() => {
    const el = hostRef.current;
    syncCanvasDpr();
    drawFrame();
    if (!el) return;
    const ro = new ResizeObserver(() => {
      syncCanvasDpr();
      drawFrame();
    });
    ro.observe(el);
    window.addEventListener('resize', syncCanvasDpr);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncCanvasDpr);
    };
  }, [drawFrame, isFullscreen, syncCanvasDpr]);

  const addShards = (x: number, y: number, color: string, count: number) => {
    const shards = stateRef.current.shards;
    for (let k = 0; k < count; k++) {
      const maxLife = 0.45 + Math.random() * 0.3;
      shards.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 460,
        vy: -110 + (Math.random() - 0.5) * 380,
        size: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        life: maxLife,
        maxLife,
        color: k % 3 === 0 ? '#FFFFFF' : color,
      });
    }
    if (shards.length > MAX_SHARDS) shards.splice(0, shards.length - MAX_SHARDS);
  };

  const addCallout = (x: number, y: number, text: string, color: string) => {
    const list = stateRef.current.callouts;
    list.push({x, y, text, color, life: 0.68, maxLife: 0.68});
    if (list.length > MAX_CALLOUTS) list.shift();
  };

  // Swept slash collision from previous pointer coordinate to current coordinate
  const smashSegmentTo = useCallback(
    (clientX: number, clientY: number) => {
      if (phaseRef.current !== 'PLAYING') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const lx = ((clientX - rect.left) * W) / rect.width;
      const ly = ((clientY - rect.top) * H) / rect.height;
      const prev = lastSlashPtRef.current ?? {x: lx, y: ly};
      lastSlashPtRef.current = {x: lx, y: ly};

      const s = stateRef.current;
      s.slash.push({x: lx, y: ly, life: 0.22});
      if (s.slash.length > MAX_SLASH_PTS) s.slash.shift();

      for (let i = s.targets.length - 1; i >= 0; i--) {
        const t = s.targets[i];
        const hitRadius = t.size * 0.62 + 16;
        if (
          pointToSegmentDistSq(t.x, t.y, prev.x, prev.y, lx, ly) <=
          hitRadius * hitRadius
        ) {
          s.targets.splice(i, 1);

          if (t.kind === 'bomb') {
            s.streak = 0;
            setFeverStreak(0);
            s.score = Math.max(0, s.score - 40);
            s.shake = 16;
            s.hitstop = 0.045;
            s.flashAlpha = 0.24;
            s.flashColor = '#EF4444';
            setMultiplier(1);
            setScore(s.score);
            spawnBurst(s.particles, t.x, t.y, '#EF4444', 18, 280, 'spark', 280);
            playArcadeHit(mutedRef.current);
            addCallout(t.x, t.y, '-40!', '#FCA5A5');
            addShards(t.x, t.y, '#EF4444', 16);
            continue;
          }

          s.streak += 1;
          setFeverStreak(s.streak);
          s.smashed += 1;
          const mult = getComboMultiplier(s.streak);
          const gained = (t.kind === 'golden' ? 35 : 15) * mult;
          s.score += gained;
          s.shake = Math.min(16, 5.5 + mult * 1.1);
          s.flashAlpha = t.kind === 'golden' ? 0.16 : mult >= 5 ? 0.12 : 0.05;
          s.flashColor = t.kind === 'golden' ? '#FACC15' : '#FFFFFF';
          if (t.kind === 'golden') s.hitstop = 0.024;
          spawnBurst(
            s.particles,
            t.x,
            t.y,
            t.kind === 'golden' ? '#FACC15' : t.color,
            t.kind === 'golden' ? 18 : 10,
            260,
            'star',
            240
          );

          setMultiplier(mult);
          setScore(s.score);
          setSmashedCount(s.smashed);
          playAdrenalineExplosion(mutedRef.current, mult);

          if (mode === 'campaign' && s.smashed >= targetCrates) {
            playStageCompleteFanfare(mutedRef.current);
            activePointerRef.current = null;
            lastSlashPtRef.current = null;
            setIsFullscreen(false);
            onCampaignWinRef.current?.(campaignLevel);
            setPhase('WON');
            return;
          }

          addCallout(
            t.x,
            t.y - 10,
            mult > 1 ? `+${gained} x${mult}!` : `+${gained}`,
            t.kind === 'golden' ? '#FDE047' : mult >= 5 ? '#38BDF8' : '#FB923C'
          );
          addShards(t.x, t.y, t.color, t.kind === 'golden' ? 20 : 12);
        }
      }
    },
    [mode, targetCrates, campaignLevel]
  );

  const startGame = useCallback(() => {
    resetWorld();
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [resetWorld]);

  useEffect(() => {
    const clearDrag = () => {
      activePointerRef.current = null;
      lastSlashPtRef.current = null;
    };
    const onVisibility = () => {
      if (document.hidden && phaseRef.current === 'PLAYING') {
        clearDrag();
        setPhase('PAUSED');
      }
    };
    const onBlur = () => {
      clearDrag();
      if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
        if (phaseRef.current === 'PLAYING') {
          clearDrag();
          setPhase('PAUSED');
        } else if (phaseRef.current === 'PAUSED') {
          setPhase('PLAYING');
        }
      } else if (e.code === 'Escape' && isFullscreen) {
        clearDrag();
        setIsFullscreen(false);
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const rng = rngRef.current;

      // Update shake in loop time (never inside drawFrame)
      if (s.shake > 0.2) {
        s.shakeOX = (Math.random() - 0.5) * s.shake * 2;
        s.shakeOY = (Math.random() - 0.5) * s.shake * 2;
        s.shake = Math.max(0, s.shake - dt * 42);
      } else {
        s.shake = 0;
        s.shakeOX = 0;
        s.shakeOY = 0;
      }
      s.flashAlpha = Math.max(0, s.flashAlpha - dt * 1.5);

      if (s.hitstop > 0) {
        s.hitstop = Math.max(0, s.hitstop - dt);
        drawFrame();
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      s.timeLeft = Math.max(0, s.timeLeft - dt);
      const ceilTime = Math.ceil(s.timeLeft);
      if (ceilTime !== s.lastShownTime) {
        s.lastShownTime = ceilTime;
        setTimeLeft(ceilTime);
      }

      s.elapsed += dt;
      updateParticles(s.particles, dt);

      const difficulty = (campaignLevel - 1) / 149;
      const intensity = 1 + difficulty * 0.45 + (roundSec - s.timeLeft) / 36;
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        const burst = rng() < 0.32 + difficulty * 0.2 ? 2 : 1;
        for (let b = 0; b < burst; b++) {
          const fromSide = rng() < 0.45;
          const roll = rng();
          const bombChance = 0.12 + difficulty * 0.1;
          const kind: TargetKind =
            roll < bombChance ? 'bomb' : roll < bombChance + 0.18 ? 'golden' : 'crate';
          const colors = ['#F97316', '#FB7185', '#38BDF8', '#A855F7'];
          const color =
            kind === 'golden' ? '#FACC15' : colors[Math.floor(rng() * colors.length)];

          if (fromSide) {
            const left = rng() > 0.5;
            s.targets.push({
              id: s.nextId++,
              x: left ? -30 : W + 30,
              y: 90 + rng() * (H - 180),
              vx: (left ? 1 : -1) * (240 + rng() * 170) * intensity * 0.78,
              vy: -140 - rng() * 140,
              size: kind === 'golden' ? 40 : 48,
              rot: rng() * Math.PI,
              vRot: (rng() - 0.5) * 6,
              kind,
              color,
            });
          } else {
            s.targets.push({
              id: s.nextId++,
              x: 70 + rng() * (W - 140),
              y: H + 30,
              vx: (rng() - 0.5) * 210,
              vy: -(470 + rng() * 155),
              size: kind === 'golden' ? 40 : 48,
              rot: rng() * Math.PI,
              vRot: (rng() - 0.5) * 7,
              kind,
              color,
            });
          }
        }
        s.spawnTimer = Math.max(0.24, 0.62 / intensity);
      }

      for (const t of s.targets) {
        t.vy += 520 * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.rot += t.vRot * dt;
      }
      s.targets = s.targets.filter((t) => t.y < H + 70 && t.x > -70 && t.x < W + 70);

      for (const sh of s.shards) {
        sh.vy += 460 * dt;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += sh.vRot * dt;
        sh.life -= dt;
      }
      s.shards = s.shards.filter((sh) => sh.life > 0);

      for (const c of s.callouts) {
        c.y -= 55 * dt;
        c.life -= dt;
      }
      s.callouts = s.callouts.filter((c) => c.life > 0);

      for (const pt of s.slash) pt.life -= dt;
      s.slash = s.slash.filter((pt) => pt.life > 0);

      drawFrame();

      if (s.timeLeft <= 0 && phaseRef.current === 'PLAYING') {
        activePointerRef.current = null;
        lastSlashPtRef.current = null;
        const newRecord = onGameOverRef.current(s.score, s.smashed);
        setIsNewBest(newRecord);
        setPhase('GAMEOVER');
        return;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, drawFrame, campaignLevel, roundSec]);

  const progressPct =
    mode === 'campaign'
      ? Math.min(100, Math.round((smashedCount / Math.max(1, targetCrates)) * 100))
      : Math.min(100, Math.round((timeLeft / roundSec) * 100));

  const endSlashPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerRef.current === e.pointerId) {
      activePointerRef.current = null;
      lastSlashPtRef.current = null;
    }
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-4">
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-500/35 bg-[#120918]/90 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div>
              <span className="text-[#CBD5E1]">{isAr ? 'النقاط:' : 'Score:'} </span>
              <strong className="font-mono text-base tabular-nums text-white">{score}</strong>
            </div>
            <div className="text-orange-300">
              <span className="text-[#9FB0C9]">
                {mode === 'campaign' ? (isAr ? 'الأهداف:' : 'Targets:') : isAr ? 'الكومبو:' : 'Combo:'}{' '}
              </span>
              <strong className="font-mono tabular-nums text-amber-300">
                {mode === 'campaign' ? `${smashedCount} / ${targetCrates}` : `x${multiplier}`}
              </strong>
            </div>
            <div className="flex items-center gap-1 text-rose-400">
              <Timer className="h-3.5 w-3.5" />
              <strong className="font-mono tabular-nums">{timeLeft}s</strong>
            </div>
            <div className="text-orange-300">
              <span className="text-[#9FB0C9]">{isAr ? 'الأفضل:' : 'Best:'} </span>
              <strong className="font-mono tabular-nums">{Math.max(bestScore, score)}</strong>
            </div>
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
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-orange-500 px-3 text-xs font-bold text-white"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{isAr ? 'استئناف' : 'Resume'}</span>
              </button>
            )}
            {phase !== 'IDLE' && (
              <button
                type="button"
                onClick={startGame}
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
        gameId="smash_blast"
        isFullscreen={isFullscreen}
        title={
          isAr
            ? `تحطيم وتفجير — المرحلة ${campaignLevel}`
            : `Smash & Blast — Level ${campaignLevel}`
        }
        badgeText={mode === 'campaign' ? `${smashedCount}/${targetCrates} · ${timeLeft}s` : `${timeLeft}s`}
        progressPct={progressPct}
        progressLabel={mode === 'campaign' ? `${smashedCount}/${targetCrates}` : `${timeLeft}s`}
        feverCombo={feverStreak}
        accentClass="from-orange-500 via-rose-500 to-amber-300"
        onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        onExitFullscreen={() => {
          setIsFullscreen(false);
          if (phase === 'PLAYING') setPhase('PAUSED');
        }}
        onRestart={startGame}
      >
        <div
          ref={hostRef}
          className={`relative overflow-hidden rounded-2xl border border-orange-500/45 bg-[#0D0614] shadow-2xl shadow-black/50 ${
            isFullscreen ? 'flex min-h-0 flex-1 items-center justify-center p-1 sm:p-2' : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerDown={(e) => {
              if (phaseRef.current !== 'PLAYING') return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              activePointerRef.current = e.pointerId;
              lastSlashPtRef.current = null;
              smashSegmentTo(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (
                activePointerRef.current === e.pointerId &&
                phaseRef.current === 'PLAYING'
              ) {
                smashSegmentTo(e.clientX, e.clientY);
              }
            }}
            onPointerUp={endSlashPointer}
            onPointerCancel={endSlashPointer}
            onLostPointerCapture={endSlashPointer}
            className={`block cursor-crosshair touch-none select-none ${
              isFullscreen
                ? 'aspect-[740/410] max-h-full max-w-full'
                : 'aspect-[740/410] w-full'
            }`}
          />

          {phase === 'IDLE' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-[2px]">
              <div className="w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
                <p className="text-lg font-extrabold text-white sm:text-2xl">
                  {isAr
                    ? `تحطيم وتفجير — المرحلة ${campaignLevel}!`
                    : `Smash & Blast — Level ${campaignLevel}`}
                </p>
                <p className="mt-1.5 text-xs text-[#E2E8F0] sm:text-sm">
                  {mode === 'campaign'
                    ? isAr
                      ? `فجّر ${targetCrates} صندوق نيون خلال ${roundSec} ثانية وتجنّب القنابل ذات الفتيل المشتعل!`
                      : `Shatter ${targetCrates} flying neon crates within ${roundSec}s while dodging lit bombs!`
                    : isAr
                    ? 'اضغط أو اسحب بسرعة لتحطيم الصناديق بمضاعفات x10!'
                    : 'Tap or swipe fast to smash flying crates for massive x10 combos!'}
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120] shadow-lg transition-transform hover:scale-105"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'ابدأ التفجير بملء الشاشة' : 'Start Fullscreen'}</span>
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
                  <span>{isAr ? 'استئناف اللعب' : 'Resume'}</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'WON' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#051C12]/90 p-4 text-center backdrop-blur-sm">
              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-0.5 text-xs font-bold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isAr ? `اجتزت المرحلة ${campaignLevel}! 🏆` : `Level ${campaignLevel} Cleared! 🏆`}</span>
              </span>
              <p className="text-xl font-extrabold text-white sm:text-2xl">
                {isAr ? `فجّرت ${smashedCount} هدفاً بنجاح ساحق!` : `Shattered ${smashedCount} Targets!`}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-6 text-sm font-bold text-slate-950 shadow-lg"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة المرحلة' : 'Replay Stage'}</span>
              </button>
            </div>
          )}

          {phase === 'GAMEOVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0D0614]/84 p-4 text-center backdrop-blur-sm">
              {isNewBest && (
                <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isAr ? 'رقم ناري جديد!' : 'New High Score!'}</span>
                </span>
              )}
              <p className="text-xl font-extrabold text-white sm:text-2xl">
                {mode === 'campaign'
                  ? isAr
                    ? `انتهى الوقت! حطّمت ${smashedCount} / ${targetCrates}`
                    : `Time Up! Smashed ${smashedCount} / ${targetCrates}`
                  : isAr
                  ? `تفجير رائع! ${score} نقطة`
                  : `Total Chaos! ${score} pts`}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-6 text-sm font-bold text-white shadow-lg"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'جولة جديدة' : 'Smash Again'}</span>
              </button>
            </div>
          )}
        </div>
      </FullscreenGameShell>

      {!isFullscreen && (
        <AdrenalineShareBanner
          lang={lang}
          gameTitleAr="تحطيم وتفجير الأهداف"
          gameTitleEn="Smash & Blast Mania"
          score={score}
          bestScore={Math.max(bestScore, score)}
          unitAr="نقطة"
          unitEn="pts"
          isNewBest={isNewBest}
        />
      )}
    </div>
  );
}
