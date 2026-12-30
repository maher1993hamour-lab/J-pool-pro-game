import {useCallback, useEffect, useRef, useState} from 'react';
import {Check, Pause, Play, RotateCcw, Sparkles, Trophy, Volume2, VolumeX} from 'lucide-react';
import type {Language} from '../../types';
import {useUnifiedFullscreen} from '../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../common/UnifiedFullscreenButton';
import {buildDirectInviteUrl} from '../../utils/deepLinks';
import {incrementGameAttempt} from '../campaign/ViralChallengeBar';
import {ArcadeShareBanner} from './ArcadeShareBanner';
import {drawRoundedRect} from './arcadeTypes';
import type {ArcadePhase} from './arcadeTypes';

interface SkyDashCanvasProps {
  lang: Language;
  mode?: 'campaign' | 'endless';
  level?: number;
  bestScore: number;
  muted: boolean;
  onGameOver: (score: number) => boolean;
  onCampaignWin?: (level: number) => void;
}

type BiomeTheme = 'blue_magenta' | 'solar_gold' | 'crimson_lava' | 'emerald_matrix';

interface CyberObstacle {
  x: number;
  w: number;
  h: number;
  type: 'spike' | 'bridge' | 'drone';
  passed: boolean;
  color: string;
}

interface SuperJumpPad {
  x: number;
  w: number;
  y: number;
  used: boolean;
}

interface CollectibleOrb {
  x: number;
  y: number;
  r: number;
  type: 'coin' | 'magnet' | 'shield';
  collected: boolean;
  phase: number;
}

interface NeonParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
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

// --- Web Audio Synthesizer ---
let sharedCtx: AudioContext | null = null;
function getAudio(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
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

function synthTone(muted: boolean, f0: number, f1: number, dur: number, type: OscillatorType = 'sine', peak = 0.12, delay = 0) {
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

function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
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

export function SkyDashCanvas({
  lang,
  mode = 'endless',
  level = 1,
  bestScore,
  muted: parentMuted,
  onGameOver,
  onCampaignWin,
}: SkyDashCanvasProps) {
  const isAr = lang === 'ar';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({w: 1200, h: 700, dpr: 1});

  const [phase, setPhase] = useState<ArcadePhase>('IDLE');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fs = useUnifiedFullscreen({
    targetRef: containerRef,
    isFullscreen,
    exitOnEscape: false,
    onChange: setIsFullscreen,
  });
  const [localMuted, setLocalMuted] = useState(parentMuted);
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [checkpoint, setCheckpoint] = useState(1);
  const [coins, setCoins] = useState(0);
  const [combo, setCombo] = useState(0);
  const [isShieldActive, setIsShieldActive] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  useEffect(() => {
    setLocalMuted(parentMuted);
  }, [parentMuted]);

  const mutedRef = useRef(localMuted);
  mutedRef.current = localMuted;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const onCampaignWinRef = useRef(onCampaignWin);
  onCampaignWinRef.current = onCampaignWin;

  const stateRef = useRef({
    playerX: 140,
    playerY: 350,
    vy: 0,
    isGrounded: true,
    jumpsCount: 0,
    speed: 400,
    distance: 0,
    score: 0,
    coins: 0,
    combo: 0,
    maxCombo: 0,
    elapsed: 0,
    shake: 0,
    shieldActive: false,
    magnetActive: false,
    biome: 'blue_magenta' as BiomeTheme,
    obstacles: [] as CyberObstacle[],
    pads: [] as SuperJumpPad[],
    orbs: [] as CollectibleOrb[],
    particles: [] as NeonParticle[],
    shockwaves: [] as ShockwaveRing[],
    spawnObsTimer: 1.1,
    spawnPadTimer: 4.2,
    spawnOrbTimer: 0.75,
    hudTick: 0,
  });

  const getWorldMetrics = useCallback(() => {
    const {w, h, dpr} = sizeRef.current;
    const clientW = canvasRef.current?.clientWidth || w;
    const scale = Math.min(1.15, Math.max(0.75, clientW / 520));
    const logicW = w / scale;
    const logicH = h / scale;
    const groundY = logicH * 0.76;
    const playerX = logicW * 0.22;
    return {w, h, dpr, scale, logicW, logicH, groundY, playerX};
  }, []);

  const makeInitialState = (playerX: number, groundY: number) => {
    return {
      playerX,
      playerY: groundY - 20,
      vy: 0,
      isGrounded: true,
      jumpsCount: 0,
      speed: 400,
      distance: 0,
      score: 0,
      coins: 0,
      combo: 0,
      maxCombo: 0,
      elapsed: 0,
      shake: 0,
      shieldActive: false,
      magnetActive: false,
      biome: 'blue_magenta' as BiomeTheme,
      obstacles: [],
      pads: [],
      orbs: [],
      particles: [],
      shockwaves: [],
      spawnObsTimer: 1.1,
      spawnPadTimer: 4.2,
      spawnOrbTimer: 0.75,
      hudTick: 0,
    };
  };

  // True Full-Viewport Canvas ResizeObserver with Capped dpr (Max 1.5)
  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      sizeRef.current = {w: rect.width, h: rect.height, dpr};
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    window.addEventListener('resize', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, [isFullscreen]);

  const startGame = useCallback(() => {
    getAudio();
    incrementGameAttempt('neon_runner');
    const {playerX, groundY} = getWorldMetrics();
    stateRef.current = makeInitialState(playerX, groundY);
    setScore(0);
    setDistance(0);
    setCheckpoint(1);
    setCoins(0);
    setCombo(0);
    setIsShieldActive(false);
    setIsNewBest(false);
    setCopiedChallenge(false);
    setPhase('PLAYING');
    setIsFullscreen(true);
  }, [getWorldMetrics]);

  const triggerAction = useCallback(() => {
    const s = stateRef.current;
    if (phase !== 'PLAYING') return;

    const {playerX, groundY} = getWorldMetrics();
    s.playerX = playerX;

    if (s.isGrounded) {
      // Single Tap: Agile Jump
      s.vy = -740;
      s.isGrounded = false;
      s.jumpsCount = 1;
      synthTone(mutedRef.current, 340, 620, 0.12, 'triangle', 0.15);
      // Spark burst (capped to max 45 particles)
      for (let i = 0; i < 8; i++) {
        if (s.particles.length >= 45) s.particles.shift();
        s.particles.push({
          x: s.playerX,
          y: groundY,
          vx: (Math.random() - 0.5) * 220,
          vy: -Math.random() * 160,
          size: 3 + Math.random() * 3,
          color: '#38BDF8',
          alpha: 1,
          life: 0.4,
        });
      }
    } else if (s.jumpsCount === 1) {
      // Double Tap: 360° Mid-Air Flip Jump with Double Expanding Shockwave Rings
      s.vy = -700;
      s.jumpsCount = 2;
      s.shockwaves.push({
        x: s.playerX,
        y: s.playerY,
        r: 16,
        maxR: 170,
        color: '#EC4899',
        alpha: 1,
      });
      s.shockwaves.push({
        x: s.playerX,
        y: s.playerY,
        r: 8,
        maxR: 130,
        color: '#38BDF8',
        alpha: 1,
      });
      synthTone(mutedRef.current, 540, 1040, 0.18, 'sawtooth', 0.18);
      synthTone(mutedRef.current, 820, 1400, 0.14, 'triangle', 0.14, 0.04);
    }
  }, [phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (phase === 'PLAYING') {
          e.preventDefault();
          triggerAction();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phase === 'PLAYING') setPhase('PAUSED');
        else if (phase === 'PAUSED') setPhase('PLAYING');
      }
    };
    const onVisibility = () => {
      if (document.hidden && phase === 'PLAYING') setPhase('PAUSED');
    };
    const onBlur = () => {
      if (phase === 'PLAYING') setPhase('PAUSED');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [phase, triggerAction]);

  // Main Render & Physics Game Loop (Optimized 60 FPS without heavy shadowBlur)
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const {dpr, scale, logicW, logicH, groundY, playerX} = getWorldMetrics();
      s.playerX = playerX;

      s.elapsed += dt;
      s.speed = Math.min(780, 400 + s.distance * 0.045);
      s.distance += s.speed * dt * 0.1;
      const currentDistMeters = Math.floor(s.distance);
      const currentCheck = Math.min(150, Math.floor(currentDistMeters / 500) + 1);

      if (currentDistMeters < 500) s.biome = 'blue_magenta';
      else if (currentDistMeters < 1000) s.biome = 'solar_gold';
      else if (currentDistMeters < 1500) s.biome = 'crimson_lava';
      else s.biome = 'emerald_matrix';

      s.shake = Math.max(0, s.shake - dt * 25);

      s.vy += 2200 * dt;
      s.playerY += s.vy * dt;
      if (s.playerY >= groundY - 20) {
        s.playerY = groundY - 20;
        s.vy = 0;
        s.isGrounded = true;
        s.jumpsCount = 0;
      }

      // Spawn Obstacles
      s.spawnObsTimer -= dt;
      if (s.spawnObsTimer <= 0) {
        const typeRoll = Math.random();
        const type = typeRoll < 0.45 ? 'spike' : typeRoll < 0.75 ? 'bridge' : 'drone';
        const obsH = type === 'spike' ? 44 : type === 'bridge' ? 64 : 38;
        const obsW = type === 'bridge' ? 80 : 38;
        s.obstacles.push({
          x: logicW + 60,
          w: obsW,
          h: obsH,
          type,
          passed: false,
          color: type === 'spike' ? '#F43F5E' : type === 'bridge' ? '#38BDF8' : '#A855F7',
        });
        s.spawnObsTimer = Math.max(0.6, 1.4 - (s.speed - 400) / 450) + Math.random() * 0.5;
      }

      // Spawn Super Jump Pads
      s.spawnPadTimer -= dt;
      if (s.spawnPadTimer <= 0) {
        s.pads.push({
          x: logicW + 70,
          w: 64,
          y: groundY - 16,
          used: false,
        });
        s.spawnPadTimer = 4.8 + Math.random() * 2.8;
      }

      // Spawn Collectible Orbs
      s.spawnOrbTimer -= dt;
      if (s.spawnOrbTimer <= 0) {
        const roll = Math.random();
        const oType = roll < 0.70 ? 'coin' : roll < 0.90 ? 'magnet' : 'shield';
        if (s.particles.length < 45) {
          // Keep particle count capped
        }
        s.orbs.push({
          x: logicW + 50,
          y: groundY - (70 + Math.random() * 130),
          r: 15,
          type: oType,
          collected: false,
          phase: Math.random() * Math.PI * 2,
        });
        s.spawnOrbTimer = 0.6 + Math.random() * 0.7;
      }

      // Update Obstacles
      for (const ob of s.obstacles) {
        ob.x -= s.speed * dt;
        if (!ob.passed && ob.x + ob.w < s.playerX) {
          ob.passed = true;
          s.combo += 1;
          if (s.combo > s.maxCombo) s.maxCombo = s.combo;
          s.score += 20 * Math.min(5, s.combo);
        }
      }
      s.obstacles = s.obstacles.filter((ob) => ob.x + ob.w > -60);

      // Update Super Jump Pads
      for (const pad of s.pads) {
        pad.x -= s.speed * dt;
        if (!pad.used && s.playerX + 20 >= pad.x && s.playerX - 20 <= pad.x + pad.w && s.playerY + 20 >= pad.y - 6) {
          pad.used = true;
          s.vy = -1080;
          s.isGrounded = false;
          s.jumpsCount = 2;
          s.score += 150;
          synthTone(mutedRef.current, 620, 1480, 0.22, 'triangle', 0.2);
          for (let i = 0; i < 5; i++) {
            s.orbs.push({
              x: pad.x + i * 28,
              y: pad.y - 80 - i * 24,
              r: 14,
              type: 'coin',
              collected: false,
              phase: i,
            });
          }
        }
      }
      s.pads = s.pads.filter((p) => p.x + p.w > -60);

      // Update Collectible Orbs
      for (const orb of s.orbs) {
        orb.x -= s.speed * dt;
        orb.phase += dt * 7;
        if (s.magnetActive && orb.type === 'coin' && Math.abs(orb.x - s.playerX) < 240) {
          orb.x += (s.playerX - orb.x) * 10 * dt;
          orb.y += (s.playerY - orb.y) * 10 * dt;
        }
        if (!orb.collected) {
          const dx = orb.x - s.playerX;
          const dy = orb.y - s.playerY;
          if (dx * dx + dy * dy < (orb.r + 22) * (orb.r + 22)) {
            orb.collected = true;
            if (orb.type === 'coin') {
              s.coins += 1;
              s.score += 60;
              synthTone(mutedRef.current, 920, 1400, 0.1, 'sine', 0.12);
            } else if (orb.type === 'shield') {
              s.shieldActive = true;
              setIsShieldActive(true);
              s.score += 200;
              synthTone(mutedRef.current, 460, 920, 0.16, 'triangle', 0.15);
            } else if (orb.type === 'magnet') {
              s.magnetActive = true;
              setTimeout(() => { s.magnetActive = false; }, 8000);
              s.score += 200;
              synthTone(mutedRef.current, 380, 760, 0.15, 'sine', 0.15);
            }
          }
        }
      }
      s.orbs = s.orbs.filter((o) => !o.collected && o.x > -50);

      // Collision with Obstacles (matched cleanly to 20px Cyber-Sphere radius)
      const playerBox = {x: s.playerX - 16, y: s.playerY - 16, w: 32, h: 32};
      let crashed = false;
      for (const ob of s.obstacles) {
        const ox = ob.x + 4;
        const oy = groundY - ob.h;
        const ow = ob.w - 8;
        const oh = ob.h;
        if (
          playerBox.x < ox + ow &&
          playerBox.x + playerBox.w > ox &&
          playerBox.y < oy + oh &&
          playerBox.y + playerBox.h > oy
        ) {
          if (s.shieldActive) {
            s.shieldActive = false;
            setIsShieldActive(false);
            ob.x = -400;
            s.shake = 10;
            synthTone(mutedRef.current, 200, 90, 0.2, 'sawtooth', 0.2);
          } else {
            crashed = true;
          }
          break;
        }
      }

      // Update Particles & Shockwaves (Capped at max 45 particles)
      for (const pt of s.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        pt.alpha = Math.max(0, pt.life / 0.4);
      }
      s.particles = s.particles.filter((p) => p.life > 0);
      if (s.particles.length > 45) {
        s.particles = s.particles.slice(s.particles.length - 45);
      }

      for (const sw of s.shockwaves) {
        sw.r += (sw.maxR - sw.r) * dt * 12;
        sw.alpha -= dt * 2.5;
      }
      s.shockwaves = s.shockwaves.filter((sw) => sw.alpha > 0);

      s.hudTick += dt;
      if (s.hudTick >= 0.08) {
        s.hudTick = 0;
        setScore(s.score);
        setDistance(currentDistMeters);
        setCheckpoint(currentCheck);
        setCoins(s.coins);
        setCombo(s.combo);
      }

      // Draw frame (Optimized 60 FPS: 0 shadowBlur calls, layered pseudo-glow strokes)
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d', {alpha: false});
        if (ctx) {
          ctx.save();
          ctx.scale(dpr * scale, dpr * scale);

          if (s.shake > 0.2) {
            ctx.translate((Math.random() - 0.5) * s.shake * 3.5, (Math.random() - 0.5) * s.shake * 3.5);
          }

          // 1. Biome Background Gradient
          const biomeBgMap: Record<BiomeTheme, {top: string; mid: string; bot: string; grid: string; neon: string}> = {
            blue_magenta: {top: '#020617', mid: '#090D1F', bot: '#0F172A', grid: 'rgba(56, 189, 248, 0.28)', neon: '#38BDF8'},
            solar_gold: {top: '#1A0B02', mid: '#261205', bot: '#331608', grid: 'rgba(251, 191, 36, 0.28)', neon: '#FBBF24'},
            crimson_lava: {top: '#1F0408', mid: '#2B0810', bot: '#380B14', grid: 'rgba(244, 63, 94, 0.3)', neon: '#F43F5E'},
            emerald_matrix: {top: '#021A10', mid: '#04291B', bot: '#073824', grid: 'rgba(52, 211, 153, 0.3)', neon: '#34D399'},
          };
          const bColors = biomeBgMap[s.biome];
          const bgGrad = ctx.createLinearGradient(0, 0, 0, logicH);
          bgGrad.addColorStop(0, bColors.top);
          bgGrad.addColorStop(0.5, bColors.mid);
          bgGrad.addColorStop(1, bColors.bot);
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, logicW, logicH);

          // Volumetric Light Beams (Fast flat fill)
          ctx.save();
          ctx.globalAlpha = 0.12;
          ctx.fillStyle = bColors.neon;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(logicW * 0.3, 0);
          ctx.lineTo(logicW * 0.7, logicH);
          ctx.lineTo(0, logicH);
          ctx.fill();
          ctx.restore();

          // Glowing Neon Skyline Clouds drifting below top HUD
          const hudClearanceY = Math.max(92, logicH * 0.18);
          const cloudSpanW = logicW + 220;
          ctx.save();
          for (let c = 0; c < 6; c++) {
            const cx = (((c * 175) - (s.distance * 0.16) % cloudSpanW) + cloudSpanW) % cloudSpanW - 110;
            const cy = hudClearanceY + 18 + (c % 3) * 34;
            const cw = 76 + (c % 2) * 26;
            ctx.fillStyle = c % 2 === 0 ? 'rgba(56, 189, 248, 0.13)' : 'rgba(236, 72, 153, 0.12)';
            drawRoundedRect(ctx, cx, cy, cw, 16, 8);
            ctx.fill();
            ctx.fillStyle = c % 2 === 0 ? 'rgba(125, 211, 252, 0.28)' : 'rgba(244, 114, 182, 0.24)';
            drawRoundedRect(ctx, cx + 10, cy - 7, cw * 0.58, 12, 6);
            ctx.fill();
          }
          ctx.restore();

          // Tall Dark-Blue Skyscrapers Scaled Comfortably Below Top HUD (0 shadowBlur)
          const maxBldgH = Math.max(70, Math.min(240, (groundY - hudClearanceY - 12) * 0.88));
          const minBldgH = Math.max(46, maxBldgH * 0.38);
          const skylineLoopW = Math.max(logicW + 180, 14 * 78);
          for (let i = 0; i < 14; i++) {
            const bx = (((i * 78) - (s.distance * 0.35) % skylineLoopW) + skylineLoopW) % skylineLoopW - 90;
            const frac = ((i * 37 + 19) % 100) / 100;
            const height = minBldgH + frac * (maxBldgH - minBldgH);
            const bTop = groundY - height;
            const bw = 62;
            ctx.fillStyle = '#070D1D';
            ctx.fillRect(bx, bTop, bw, height);

            // Subtle illuminated rooftop cap
            ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(236, 72, 153, 0.5)';
            ctx.fillRect(bx + 2, bTop, bw - 4, 2.5);

            // Layered pseudo-glow window grid (0.25 alpha)
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(236, 72, 153, 0.25)';
            ctx.lineWidth = 2;
            for (let wy = bTop + 10; wy < groundY - 10; wy += 16) {
              for (let wx = bx + 8; wx < bx + bw - 8; wx += 14) {
                ctx.strokeRect(wx, wy, 7, 9);
              }
            }
          }

          // 2. Track at 76% of Viewport Height
          ctx.fillStyle = '#01040F';
          ctx.fillRect(0, groundY, logicW, logicH - groundY);

          // Layered Pseudo-Glow Track Side-Rail (0 shadowBlur)
          ctx.strokeStyle = bColors.neon;
          ctx.globalAlpha = 0.3;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(0, groundY);
          ctx.lineTo(logicW, groundY);
          ctx.stroke();

          ctx.globalAlpha = 1.0;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, groundY);
          ctx.lineTo(logicW, groundY);
          ctx.stroke();

          // Perspective Grid Lines
          ctx.strokeStyle = bColors.grid;
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 24; i++) {
            const tx = (((i * 60) - (s.distance * 1.8) % 60) + 60) % 60;
            ctx.beginPath();
            ctx.moveTo(i * 60 - tx, groundY);
            ctx.lineTo((i - 6) * 60 - tx, logicH);
            ctx.stroke();
          }

          // Shockwaves (Layered pseudo-glow rings)
          for (const sw of s.shockwaves) {
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = sw.alpha * 0.3;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.globalAlpha = sw.alpha;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Super Jump Pads
          for (const pad of s.pads) {
            ctx.save();
            ctx.fillStyle = '#065F46';
            drawRoundedRect(ctx, pad.x, pad.y, pad.w, 14, 6);
            ctx.fill();

            // Pseudo-glow outer stroke
            ctx.strokeStyle = '#34D399';
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 6;
            drawRoundedRect(ctx, pad.x, pad.y, pad.w, 14, 6);
            ctx.stroke();

            ctx.globalAlpha = 1.0;
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, pad.x, pad.y, pad.w, 14, 6);
            ctx.stroke();

            ctx.fillStyle = '#A7F3D0';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡ 🡱🡱', pad.x + pad.w / 2, pad.y - 5);
            ctx.restore();
          }

          // Collectible Orbs
          for (const orb of s.orbs) {
            ctx.save();
            ctx.translate(orb.x, orb.y);
            const p = 1 + Math.sin(orb.phase) * 0.15;
            ctx.scale(p, p);
            const orbColor = orb.type === 'coin' ? '#FACC15' : orb.type === 'shield' ? '#38BDF8' : '#C084FC';

            // Glow ring
            ctx.fillStyle = orbColor;
            ctx.globalAlpha = 0.3;
            ctx.beginPath();
            ctx.arc(0, 0, orb.r + 5, 0, Math.PI * 2);
            ctx.fill();

            // Core
            ctx.globalAlpha = 1.0;
            ctx.beginPath();
            ctx.arc(0, 0, orb.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }

          // Obstacles
          for (const ob of s.obstacles) {
            ctx.save();
            ctx.fillStyle = ob.color;
            if (ob.type === 'spike') {
              ctx.beginPath();
              ctx.moveTo(ob.x, groundY);
              ctx.lineTo(ob.x + ob.w / 2, groundY - ob.h);
              ctx.lineTo(ob.x + ob.w, groundY);
              ctx.closePath();
              ctx.fill();

              ctx.strokeStyle = '#FFFFFF';
              ctx.globalAlpha = 0.35;
              ctx.lineWidth = 5;
              ctx.stroke();
              ctx.globalAlpha = 1.0;
              ctx.lineWidth = 2;
              ctx.stroke();
            } else {
              drawRoundedRect(ctx, ob.x, groundY - ob.h, ob.w, ob.h, 8);
              ctx.fill();
              ctx.strokeStyle = '#FFFFFF';
              ctx.globalAlpha = 0.35;
              ctx.lineWidth = 5;
              ctx.stroke();
              ctx.globalAlpha = 1.0;
              ctx.lineWidth = 2;
              ctx.stroke();
            }
            ctx.restore();
          }

          // Cyber-Sphere Drone Character (crisp radius: 20px)
          ctx.save();
          ctx.translate(s.playerX, s.playerY);

          // Comet ribbon trail (lighter composite, 0 shadowBlur)
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const trailGrad = ctx.createLinearGradient(-58, 0, 0, 0);
          trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
          trailGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.65)');
          trailGrad.addColorStop(1, 'rgba(236, 72, 153, 0.9)');
          ctx.fillStyle = trailGrad;
          ctx.beginPath();
          ctx.moveTo(-14, 9);
          ctx.lineTo(-58, 3);
          ctx.lineTo(-14, -9);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Pseudo-glow outer ring
          ctx.rotate(s.elapsed * 3);
          ctx.strokeStyle = '#A855F7';
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1.0;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.rotate(-s.elapsed * 6);
          ctx.strokeStyle = '#38BDF8';
          ctx.globalAlpha = 0.4;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1.0;
          ctx.lineWidth = 1.8;
          ctx.stroke();

          const sphereGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, 20);
          sphereGrad.addColorStop(0, '#7DD3FC');
          sphereGrad.addColorStop(0.4, '#0284C7');
          sphereGrad.addColorStop(1, '#030712');
          ctx.fillStyle = sphereGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.fillStyle = s.shieldActive ? '#38BDF8' : '#EC4899';
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(-7, -7, 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();

          // Particles (Capped at 45, 0 shadowBlur)
          for (const pt of s.particles) {
            ctx.save();
            ctx.globalAlpha = pt.alpha;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.restore();
        }
      }

      if (crashed) {
        synthTone(mutedRef.current, 120, 50, 0.35, 'sawtooth', 0.22);
        const finalScore = s.score;
        const newRecord = onGameOverRef.current(finalScore);
        setIsNewBest(newRecord);
        setScore(finalScore);
        setPhase('GAMEOVER');
        return;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, getWorldMetrics]);

  const handleCopyChallenge = useCallback(() => {
    const url = buildDirectInviteUrl('neon_runner');
    const msg = isAr
      ? `🎮 تحدَّني في عدّاء النيون السيبراني! قطعت ${distance} متر وسجلت ${score} نقطة 🔥\nالعب الآن: ${url}`
      : `🎮 Beat my score in Neon Cyber Runner! Ran ${distance}m · ${score} pts 🔥\nPlay now: ${url}`;
    copyTextSafe(msg).then((ok) => {
      if (ok) {
        setCopiedChallenge(true);
        window.setTimeout(() => setCopiedChallenge(false), 2400);
      }
    });
  }, [isAr, distance, score]);

  const displayBest = Math.max(bestScore, score);

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        data-juzoor-fs-root="true"
        data-juzoor-fs-mode={fs.mode}
        className={
          isFullscreen
            ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x overflow-hidden bg-[#020617]'
            : 'relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#020617] shadow-2xl shadow-cyan-950/50'
        }
      >
        <canvas
          ref={canvasRef}
          onPointerDown={() => {
            if (phase === 'PLAYING') triggerAction();
          }}
          className="block h-full w-full cursor-pointer touch-none select-none"
        />

        {/* Floating Glassmorphic Top HUD with Crisp 20px Bold Arabic Badges */}
        <div className="pointer-events-none absolute inset-x-4 top-4 z-40 flex flex-wrap items-center justify-between gap-3 sm:inset-x-8 sm:top-6">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-cyan-400/30 bg-slate-950/80 px-5 py-2.5 text-sm font-bold backdrop-blur-md sm:text-base md:text-lg">
            <span className="text-cyan-300 font-extrabold">
              {isAr ? 'المسافة:' : 'Dist:'} <strong className="font-mono text-white tabular-nums">{distance}m</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-amber-300 font-extrabold">
              {isAr ? 'النقاط:' : 'Score:'} <strong className="font-mono text-white tabular-nums">{score}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-emerald-300 font-extrabold">
              {isAr ? 'أعلى رقم:' : 'Best:'} <strong className="font-mono text-white tabular-nums">{displayBest}</strong>
            </span>
            {combo >= 2 && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-fuchsia-300 font-mono font-extrabold">COMBO x{combo}</span>
              </>
            )}
            {isShieldActive && (
              <span className="rounded-full border border-sky-400/50 bg-sky-500/20 px-2.5 py-0.5 text-xs text-sky-200 font-extrabold">
                🛡️ درع مفعل
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLocalMuted((m) => !m)}
              aria-label={isAr ? 'كتم/تشغيل الصوت' : 'Toggle Mute'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/80 text-slate-200 backdrop-blur-md transition hover:bg-slate-800"
            >
              {localMuted ? <VolumeX className="h-5 w-5 text-rose-400" /> : <Volume2 className="h-5 w-5 text-emerald-400" />}
            </button>

            {phase === 'PLAYING' && (
              <button
                type="button"
                onClick={() => setPhase('PAUSED')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-400/50 bg-slate-950/80 px-4 text-sm font-bold text-amber-200 backdrop-blur-md transition hover:bg-amber-500/20"
              >
                <Pause className="h-5 w-5" />
                <span className="hidden sm:inline">{isAr ? 'إيقاف' : 'Pause'}</span>
              </button>
            )}

            <DeepLinkShareButton
              lang={lang}
              gameId="sky_dash"
              compact
              variant="hud"
              className="h-10 w-10"
            />

            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={isFullscreen}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={() => void fs.toggle()}
              variant="cyan"
              className="h-10 px-3 sm:px-4 sm:text-sm"
            />
          </div>
        </div>

        {/* IDLE Start Overlay */}
        {phase === 'IDLE' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1120]/90 p-5 text-center backdrop-blur-md">
            <div className="w-full max-w-md space-y-5 rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-8 shadow-2xl">
              <h3 className="text-2xl font-black text-white sm:text-3xl">
                {isAr ? 'عدّاء النيون السيبراني 🏃‍♂️⚡' : 'Cyberpunk Neon Runner 🏃‍♂️⚡'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isAr
                  ? 'اضغط مرة واحدة للقفز، واضغط مرتين للقفز المزدوج الهوائي مع موجة صدمة نيون مزدوجة وكرة سيبرانية فائقة!'
                  : 'Tap once to Jump, double-tap for 360° Mid-Air Flip Jump with double plasma shockwave and cyber-drone!'}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-6 text-base font-black text-[#0B1120] shadow-xl shadow-[#F59E0B]/20 transition hover:bg-[#FBBF24] active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>{isAr ? 'ابدأ الجري الآن' : 'Start Running'}</span>
              </button>
            </div>
          </div>
        )}

        {/* PAUSE Overlay */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B1120]/90 p-5 text-center backdrop-blur-md">
            <div className="w-full max-w-xs space-y-5 rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-6 shadow-2xl">
              <p className="text-2xl font-black text-white">{isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}</p>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('PLAYING')}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-5 text-base font-extrabold text-[#0B1120] hover:bg-[#FBBF24]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>{isAr ? 'استئناف' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-base font-bold text-white hover:bg-white/20"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>{isAr ? 'إعادة' : 'Restart'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER Viral Challenge Card */}
        {phase === 'GAMEOVER' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#020617]/90 p-5 text-center backdrop-blur-md">
            <div className="w-full max-w-md space-y-5 rounded-3xl border border-cyan-400/40 bg-[#070D1D]/95 p-8 shadow-2xl">
              {isNewBest && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-500/20 px-3.5 py-1 text-xs font-extrabold text-amber-200">
                  <Sparkles className="h-4 w-4" />
                  <span>{isAr ? 'رقم قياسي جديد! 🏆' : 'New High Score! 🏆'}</span>
                </span>
              )}
              <h3 className="text-2xl font-black text-white sm:text-3xl">
                {isAr ? `انتهت الجولة — ${score} نقطة` : `Run Over — ${score} pts`}
              </h3>
              <div className="flex items-center justify-center gap-4 rounded-2xl border border-slate-700/60 bg-slate-900/90 px-5 py-3 text-sm sm:text-base">
                <span className="text-cyan-300 font-bold">{distance}m</span>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-300 font-bold">
                  {isAr ? 'أعلى نتيجة:' : 'Best:'} <strong className="font-mono text-white">{displayBest}</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300 font-bold">🪙 {coins}</span>
              </div>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-amber-300 px-5 text-base font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyChallenge}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-4 text-sm font-extrabold text-amber-100 transition hover:bg-amber-500/30 sm:text-base"
                >
                  {copiedChallenge ? <Check className="h-5 w-5 text-emerald-300" /> : <Trophy className="h-5 w-5 text-amber-300" />}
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
          gameTitleAr="عدّاء النيون السيبراني"
          gameTitleEn="Cyberpunk Neon Runner"
          score={score}
          bestScore={displayBest}
          isNewBest={isNewBest}
        />
      )}
    </div>
  );
}
