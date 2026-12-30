import {useCallback, useEffect, useRef, useState} from 'react';
import {Pause, Play, RotateCcw, Sparkles, Timer, Zap} from 'lucide-react';
import type {Language} from '../../types';
import {
  playArcadeHit,
  playLightningSnap,
  playStageCompleteFanfare,
} from '../../utils/academyAudio';
import {createSeededRandom, getTargetCount} from '../campaign/campaignTypes';
import {FullscreenGameShell} from '../campaign/FullscreenGameShell';
import {
  createShakeState,
  drawDynamicBackground,
  drawParticles,
  getActiveSkin,
  getBiomePalette,
  getFeverInfo,
  spawnBurst,
  triggerShake,
  updateParticles,
  updateShake,
} from '../campaign/gameJuice';
import type {JuiceParticle} from '../campaign/gameJuice';
import {AdrenalineShareBanner} from './AdrenalineShareBanner';
import type {AdrenalinePhase} from './adrenalineTypes';

interface LightningReflexCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  campaignLevel?: number;
  bestScore: number;
  muted: boolean;
  onGameOver: (score: number, hitsCount: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

const W = 740;
const H = 400;
const MAX_CALLOUTS = 14;
const MAX_RINGS = 16;

interface ReflexTarget {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  superBolt: boolean;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  life: number;
  color: string;
}

interface Callout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface MissMark {
  x: number;
  y: number;
  life: number;
}

export function LightningReflexCanvas({
  lang,
  mode = 'campaign',
  campaignLevel = 1,
  bestScore,
  muted,
  onGameOver,
  onCampaignWin,
}: LightningReflexCanvasProps) {
  const isAr = lang === 'ar';
  const targetHits = mode === 'campaign' ? getTargetCount(campaignLevel) : 0;
  const blitzSec =
    mode === 'campaign' ? Math.max(25, 22 + Math.ceil(targetHits * 0.9)) : 30;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<AdrenalinePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(blitzSec);
  const [isNewBest, setIsNewBest] = useState(false);

  const phaseRef = useRef<AdrenalinePhase>('IDLE');
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const isArRef = useRef(isAr);
  isArRef.current = isAr;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;
  const rngRef = useRef<() => number>(createSeededRandom(campaignLevel, 909));

  const stateRef = useRef({
    targets: [] as ReflexTarget[],
    rings: [] as ShockRing[],
    callouts: [] as Callout[],
    misses: [] as MissMark[],
    particles: [] as JuiceParticle[],
    shake: createShakeState(),
    shakeOX: 0,
    shakeOY: 0,
    elapsed: 0,
    spawnTimer: 0.15,
    timeLeft: blitzSec,
    score: 0,
    hits: 0,
    streak: 0,
    lastShownTime: blitzSec,
    flash: 0,
    flashColor: '#7DD3FC',
  });

  const resetWorld = useCallback(() => {
    rngRef.current = createSeededRandom(mode === 'campaign' ? campaignLevel : 777, 909);
    stateRef.current = {
      targets: [],
      rings: [],
      callouts: [],
      misses: [],
      particles: [],
      shake: createShakeState(),
      shakeOX: 0,
      shakeOY: 0,
      elapsed: 0,
      spawnTimer: 0.1,
      timeLeft: blitzSec,
      score: 0,
      hits: 0,
      streak: 0,
      lastShownTime: blitzSec,
      flash: 0,
      flashColor: '#7DD3FC',
    };
    setScore(0);
    setHits(0);
    setStreak(0);
    setTimeLeft(blitzSec);
    setIsNewBest(false);
  }, [campaignLevel, mode, blitzSec]);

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
    if (s.shakeOX !== 0 || s.shakeOY !== 0) ctx.translate(s.shakeOX, s.shakeOY);

    drawDynamicBackground(ctx, W, H, palette, s.elapsed, s.elapsed * 20, 'horizontal');

    // Crisp tactical radar grid
    ctx.strokeStyle = palette.gridColor;
    ctx.lineWidth = 1;
    for (let x = 50; x < W; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 50; y < H; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Shockwave rings
    for (const rg of s.rings) {
      ctx.globalAlpha = Math.max(0, rg.life * 2.5);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Miss X marks
    for (const m of s.misses) {
      ctx.globalAlpha = Math.max(0, m.life * 2.4);
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x - 10, m.y - 10);
      ctx.lineTo(m.x + 10, m.y + 10);
      ctx.moveTo(m.x + 10, m.y - 10);
      ctx.lineTo(m.x - 10, m.y + 10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Glowing electric targets with radial countdown arc
    for (const t of s.targets) {
      const ratio = Math.max(0, t.life / t.maxLife);
      const outerR = t.r + ratio * 15;
      const pulse = 0.85 + 0.15 * Math.sin(s.elapsed * 18);
      const ringCol =
        ratio < 0.3 ? '#FB7185' : t.superBolt || fever.isFever ? '#FDE047' : skin.primary;

      // Countdown shrinking ring
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, outerR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();

      // Soft ambient halo
      ctx.fillStyle = t.superBolt
        ? 'rgba(250, 204, 21, 0.25)'
        : ratio < 0.3
          ? 'rgba(251, 113, 133, 0.25)'
          : skin.glow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, (t.r + 7) * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Shaded orb core
      const orbGrad = ctx.createRadialGradient(
        t.x - t.r * 0.28,
        t.y - t.r * 0.28,
        2,
        t.x,
        t.y,
        t.r
      );
      orbGrad.addColorStop(0, '#FFFFFF');
      orbGrad.addColorStop(0.35, t.superBolt ? '#FACC15' : skin.primary);
      orbGrad.addColorStop(1, t.superBolt ? '#B45309' : '#0369A1');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp inner rim
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Lightning bolt emblem
      ctx.fillStyle = '#070D1F';
      ctx.beginPath();
      ctx.moveTo(t.x + 3, t.y - 11);
      ctx.lineTo(t.x - 8, t.y + 1);
      ctx.lineTo(t.x - 1, t.y + 1);
      ctx.lineTo(t.x - 4, t.y + 11);
      ctx.lineTo(t.x + 8, t.y - 2);
      ctx.lineTo(t.x + 1, t.y - 2);
      ctx.closePath();
      ctx.fill();
    }

    drawParticles(ctx, s.particles);

    // Floating score / speed feedback callouts
    ctx.textAlign = 'center';
    ctx.font = '900 15px system-ui, sans-serif';
    for (const c of s.callouts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.5));
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.globalAlpha = 1;

    if (s.flash > 0.01) {
      ctx.fillStyle = s.flashColor;
      ctx.globalAlpha = s.flash;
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

  const addCallout = (x: number, y: number, text: string, color: string) => {
    const list = stateRef.current.callouts;
    list.push({x: Math.max(46, Math.min(W - 46, x)), y: Math.max(24, y), text, color, life: 0.65, maxLife: 0.65});
    if (list.length > MAX_CALLOUTS) list.shift();
  };

  const handleTap = useCallback(
    (clientX: number, clientY: number) => {
      if (phaseRef.current !== 'PLAYING' || stateRef.current.timeLeft <= 0) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const lx = ((clientX - rect.left) * W) / rect.width;
      const ly = ((clientY - rect.top) * H) / rect.height;
      const s = stateRef.current;

      let hitAny = false;
      for (let i = s.targets.length - 1; i >= 0; i--) {
        const t = s.targets[i];
        const dx = lx - t.x;
        const dy = ly - t.y;
        if (dx * dx + dy * dy <= (t.r + 16) * (t.r + 16)) {
          s.targets.splice(i, 1);
          hitAny = true;
          s.hits += 1;
          s.streak += 1;
          const lifeRatio = Math.max(0, t.life / t.maxLife);
          const speedBonus = Math.round(lifeRatio * 20);
          const streakMult = Math.min(4, 1 + Math.floor(s.streak / 5));
          const pts = ((t.superBolt ? 40 : 20) + speedBonus) * streakMult;
          s.score += pts;
          s.flash = t.superBolt ? 0.16 : 0.08;
          s.flashColor = t.superBolt ? '#FDE047' : '#7DD3FC';
          triggerShake(s.shake, t.superBolt ? 7.5 : 4.2);
          spawnBurst(
            s.particles,
            t.x,
            t.y,
            t.superBolt ? '#FDE047' : getActiveSkin().primary,
            t.superBolt ? 16 : 10,
            240,
            'star',
            120
          );
          s.rings.push({
            x: t.x,
            y: t.y,
            r: t.r,
            life: 0.32,
            color: t.superBolt ? '#FDE047' : getActiveSkin().primary,
          });
          if (s.rings.length > MAX_RINGS) s.rings.shift();

          const label = t.superBolt
            ? isArRef.current
              ? `خارق +${pts}!`
              : `SUPER +${pts}!`
            : lifeRatio > 0.72
              ? isArRef.current
                ? `سريع +${pts}`
                : `FAST +${pts}`
              : `+${pts}`;
          addCallout(t.x, t.y - 16, label, t.superBolt ? '#FDE047' : '#E0F2FE');

          setScore(s.score);
          setHits(s.hits);
          setStreak(s.streak);
          playLightningSnap(mutedRef.current, s.streak);

          if (mode === 'campaign' && s.hits >= targetHits) {
            playStageCompleteFanfare(mutedRef.current);
            setIsFullscreen(false);
            onCampaignWinRef.current?.(campaignLevel);
            setPhase('WON');
            return;
          }
          break;
        }
      }

      if (!hitAny && s.targets.length > 0) {
        s.streak = 0;
        triggerShake(s.shake, 7);
        s.flash = 0.12;
        s.flashColor = '#FB7185';
        s.misses.push({x: lx, y: ly, life: 0.42});
        addCallout(lx, ly - 14, isArRef.current ? 'خطأ!' : 'MISS!', '#FCA5A5');
        setStreak(0);
        playArcadeHit(mutedRef.current);
      }
    },
    [mode, targetHits, campaignLevel]
  );

  const startGame = useCallback(() => {
    resetWorld();
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [resetWorld]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && phaseRef.current === 'PLAYING') setPhase('PAUSED');
    };
    const onBlur = () => {
      if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
        else if (phaseRef.current === 'PAUSED') setPhase('PLAYING');
      } else if (e.code === 'Escape' && isFullscreen) {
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

      // Update shake cleanly with real dt inside simulation loop
      const sh = updateShake(s.shake, dt);
      s.shakeOX = sh.ox;
      s.shakeOY = sh.oy;

      s.timeLeft = Math.max(0, s.timeLeft - dt);
      const ceilTime = Math.ceil(s.timeLeft);
      if (ceilTime !== s.lastShownTime) {
        s.lastShownTime = ceilTime;
        setTimeLeft(ceilTime);
      }

      s.elapsed += dt;
      updateParticles(s.particles, dt);
      s.flash = Math.max(0, s.flash - dt * 1.8);

      const difficulty = (campaignLevel - 1) / 149;
      const progress = (blitzSec - s.timeLeft) / blitzSec;
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.targets.length < 4) {
        const superBolt = rng() < 0.22;
        const baseR = Math.max(20, 31 - difficulty * 7);
        const r = superBolt ? Math.max(19, baseR - 4) : baseR - progress * 3;
        const life = Math.max(0.75, 1.5 - difficulty * 0.4 - progress * 0.3);

        // Find non-overlapping spawn coordinate (minimum spacing check!)
        let sx = 64 + rng() * (W - 128);
        let sy = 64 + rng() * (H - 128);
        for (let attempt = 0; attempt < 12; attempt++) {
          const cx = 64 + rng() * (W - 128);
          const cy = 64 + rng() * (H - 128);
          const overlaps = s.targets.some((other) => {
            const minDist = other.r + r + 28;
            return (cx - other.x) ** 2 + (cy - other.y) ** 2 < minDist * minDist;
          });
          if (!overlaps) {
            sx = cx;
            sy = cy;
            break;
          }
        }

        s.targets.push({x: sx, y: sy, r, life, maxLife: life, superBolt});
        s.spawnTimer = Math.max(0.24, 0.62 - difficulty * 0.2 - progress * 0.2);
      }

      for (const t of s.targets) t.life -= dt;
      const beforeLen = s.targets.length;
      s.targets = s.targets.filter((t) => t.life > 0);
      if (s.targets.length < beforeLen && s.streak > 0) {
        s.streak = 0;
        setStreak(0);
      }

      for (const rg of s.rings) {
        rg.r += 160 * dt;
        rg.life -= dt;
      }
      s.rings = s.rings.filter((rg) => rg.life > 0);

      for (const m of s.misses) m.life -= dt;
      s.misses = s.misses.filter((m) => m.life > 0);

      for (const c of s.callouts) {
        c.y -= 42 * dt;
        c.life -= dt;
      }
      s.callouts = s.callouts.filter((c) => c.life > 0);

      drawFrame();

      if (s.timeLeft <= 0 && phaseRef.current === 'PLAYING') {
        const newRecord = onGameOverRef.current(s.score, s.hits);
        setIsNewBest(newRecord);
        setPhase('GAMEOVER');
        return;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, drawFrame, campaignLevel, blitzSec]);

  const progressPct =
    mode === 'campaign'
      ? Math.min(100, Math.round((hits / Math.max(1, targetHits)) * 100))
      : Math.min(100, Math.round((timeLeft / blitzSec) * 100));

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-4">
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#38BDF8]/40 bg-[#0A1128]/90 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <div>
              <span className="text-[#CBD5E1]">{isAr ? 'النقاط:' : 'Score:'} </span>
              <strong className="font-mono text-base tabular-nums text-white">{score}</strong>
            </div>
            <div className="flex items-center gap-1 text-[#FDE047]">
              <Zap className="h-3.5 w-3.5" />
              <strong className="font-mono tabular-nums">
                {mode === 'campaign' ? `${hits} / ${targetHits}` : streak}
              </strong>
            </div>
            <div className="flex items-center gap-1 text-rose-400">
              <Timer className="h-3.5 w-3.5" />
              <strong className="font-mono tabular-nums">{timeLeft}s</strong>
            </div>
            <div className="text-[#7DD3FC]">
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
        gameId="lightning_reflex"
        isFullscreen={isFullscreen}
        title={
          isAr
            ? `ضربة البرق — المرحلة ${campaignLevel}`
            : `Lightning Reflex — Level ${campaignLevel}`
        }
        badgeText={mode === 'campaign' ? `${hits}/${targetHits} · ${timeLeft}s` : `${timeLeft}s`}
        progressPct={progressPct}
        progressLabel={mode === 'campaign' ? `${hits}/${targetHits}` : `${timeLeft}s`}
        feverCombo={streak}
        accentClass="from-sky-400 via-cyan-300 to-amber-400"
        onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        onExitFullscreen={() => {
          setIsFullscreen(false);
          if (phase === 'PLAYING') setPhase('PAUSED');
        }}
        onRestart={startGame}
      >
        <div
          ref={hostRef}
          className={`relative overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1120] shadow-2xl shadow-black/50 ${
            isFullscreen ? 'flex min-h-0 flex-1 items-center justify-center p-1 sm:p-2' : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerDown={(e) => handleTap(e.clientX, e.clientY)}
            className={`block cursor-crosshair touch-none select-none ${
              isFullscreen
                ? 'aspect-[740/400] max-h-full max-w-full'
                : 'aspect-[740/400] w-full'
            }`}
          />

          {phase === 'IDLE' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1120]/90 p-4 text-center backdrop-blur-[2px]">
              <div className="w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 shadow-2xl">
                <p className="text-lg font-extrabold text-white sm:text-2xl">
                  {isAr
                    ? `ضربة البرق — المرحلة ${campaignLevel}`
                    : `Lightning Reflex — Level ${campaignLevel}`}
                </p>
                <p className="mt-1.5 text-xs text-[#E2E8F0] sm:text-sm">
                  {mode === 'campaign'
                    ? isAr
                      ? `اضرب ${targetHits} أهداف برق قبل نفاد ${blitzSec} ثانية! الأهداف الذهبية تمنح نقاطاً مضاعفة.`
                      : `Smash ${targetHits} lightning targets before ${blitzSec}s runs out! Golden orbs give double points.`
                    : isAr
                    ? 'اضرب أكبر عدد من أهداف البرق خلال 30 ثانية دون أخطاء!'
                    : 'Smash as many lightning targets as possible in 30s!'}
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-extrabold text-[#0B1120] shadow-lg transition-transform hover:scale-105"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'ابدأ التحدي بملء الشاشة' : 'Start Fullscreen'}</span>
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
                {isAr ? `أصبت ${hits} أهداف برق بسرعة البرق!` : `Smashed ${hits} Lightning Targets!`}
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
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070B1E]/85 p-4 text-center backdrop-blur-sm">
              {isNewBest && (
                <span className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isAr ? 'رقم برق قياسي!' : 'New Reflex Record!'}</span>
                </span>
              )}
              <p className="text-xl font-extrabold text-white sm:text-2xl">
                {mode === 'campaign'
                  ? isAr
                    ? `انتهى الوقت! أصبت ${hits} / ${targetHits}`
                    : `Time Up! Hit ${hits} / ${targetHits}`
                  : isAr
                  ? `سرعة مذهلة! ${score} نقطة`
                  : `Electric Speed! ${score} pts`}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#38BDF8] to-amber-400 px-6 text-sm font-bold text-[#070D1F] shadow-lg"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'العب مجدداً' : 'Smash Again'}</span>
              </button>
            </div>
          )}
        </div>
      </FullscreenGameShell>

      {!isFullscreen && (
        <AdrenalineShareBanner
          lang={lang}
          gameTitleAr="ضربة البرق السريعة"
          gameTitleEn="Lightning Reflex Smash"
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
