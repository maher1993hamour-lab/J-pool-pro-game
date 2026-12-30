// Galactic Laser Defender 3D — Zero-Lag 60fps Deep-Space Sprite & Viewport Renderer
// ZERO per-frame shadowBlur, filter, or dynamic createRadialGradient/createLinearGradient!
// Pre-renders nebulae, planets, asteroids, laser bolts, orbs, thruster flames & beams once onto offscreen canvases.

import {getSpaceShipSpec} from './spaceTypes';
import type {SpaceShipId, SpaceShipSpec} from './spaceTypes';

export interface SpaceLaserBolt {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  coreColor: string;
  outerColor: string;
  isEnemy?: boolean;
  isMissile?: boolean;
  age?: number;
}

export interface SpaceEnemy {
  id: number;
  kind: 'asteroid' | 'drone' | 'fighter' | 'cruiser' | 'boss';
  bossTier?: 'commander' | 'dreadnought';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radiusNorm: number;
  hp: number;
  maxHp: number;
  shieldHp?: number;
  maxShieldHp?: number;
  rot: number;
  rotSpeed: number;
  hitFlash: number;
  fireCooldown: number;
  phaseTimer?: number;
  waveAmp?: number;
  waveFreq?: number;
  wavePhase?: number;
  baseX?: number;
  verts: number[];
}

export interface SpacePowerup {
  id: number;
  kind: 'spread' | 'missile' | 'shield' | 'beam' | 'coin';
  x: number;
  y: number;
  vy: number;
  pulse: number;
}

export interface SpaceParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'fire' | 'spark' | 'rock' | 'cyan';
}

export interface SpaceFighterState {
  id: string;
  name: string;
  shipId: SpaceShipId;
  x: number;
  y: number;
  bank: number;
  shields: number;
  maxShields: number;
  shieldFlash: number;
  megaBeamTimer: number;
  spreadTimer: number;
  spreadLevel: 1 | 2 | 3;
  missileTimer: number;
  plasmaShieldTimer: number;
  isPlayer: boolean;
}

// ============================================================
// Offscreen Sprite & Backdrop Caches (Built Once, Never in rAF!)
// ============================================================
const nebulaCache = new Map<string, HTMLCanvasElement>();
const orbSpriteCache = new Map<string, HTMLCanvasElement>();
const asteroidSpriteCache = new Map<string, HTMLCanvasElement>();
const laserSpriteCache = new Map<string, HTMLCanvasElement>();
const thrusterSpriteCache = new Map<string, HTMLCanvasElement>();
const megaBeamSpriteCache = new Map<string, HTMLCanvasElement>();
let auxFlameSprite: HTMLCanvasElement | null = null;
let enemyOrbSprite: HTMLCanvasElement | null = null;
let bossAuraSprite: HTMLCanvasElement | null = null;
let bossReactorSprite: HTMLCanvasElement | null = null;
let droneEyeSprite: HTMLCanvasElement | null = null;
let missileSprite: HTMLCanvasElement | null = null;
let meteorFlameSprite: HTMLCanvasElement | null = null;
let plasmaShieldSprite: HTMLCanvasElement | null = null;
let cruiserShieldSprite: HTMLCanvasElement | null = null;

function getNebulaBackdrop(w: number, h: number): HTMLCanvasElement {
  const cw = Math.max(360, Math.min(1280, Math.round(w)));
  const ch = Math.max(240, Math.min(860, Math.round(h)));
  const key = `${cw}_${ch}`;
  const cached = nebulaCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const base = ctx.createLinearGradient(0, 0, cw, ch);
  base.addColorStop(0, '#040710');
  base.addColorStop(0.5, '#070E1D');
  base.addColorStop(1, '#040710');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, cw, ch);

  const clouds = [
    {x: cw * 0.24, y: ch * 0.34, r: Math.max(cw, ch) * 0.42, c1: 'rgba(217, 142, 42, 0.22)'},
    {x: cw * 0.72, y: ch * 0.26, r: Math.max(cw, ch) * 0.46, c1: 'rgba(34, 211, 238, 0.18)'},
    {x: cw * 0.56, y: ch * 0.58, r: Math.max(cw, ch) * 0.44, c1: 'rgba(245, 158, 11, 0.16)'},
    {x: cw * 0.16, y: ch * 0.78, r: Math.max(cw, ch) * 0.35, c1: 'rgba(14, 165, 233, 0.16)'},
  ];
  for (const cl of clouds) {
    const g = ctx.createRadialGradient(cl.x, cl.y, 8, cl.x, cl.y, cl.r);
    g.addColorStop(0, cl.c1);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }

  for (let i = 0; i < 140; i++) {
    const hash1 = Math.sin(i * 12.9898) * 43758.5453;
    const hash2 = Math.sin(i * 78.233) * 19341.1234;
    const sx = (hash1 - Math.floor(hash1)) * cw;
    const sy = (hash2 - Math.floor(hash2)) * ch;
    const r = i % 11 === 0 ? 1.8 : i % 4 === 0 ? 1.2 : 0.75;
    ctx.fillStyle =
      i % 7 === 0 ? 'rgba(254, 240, 138, 0.85)' : i % 5 === 0 ? 'rgba(165, 243, 252, 0.8)' : 'rgba(248, 250, 252, 0.7)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Giant Saturn-ringed Planet
  const px = cw * 0.23;
  const py = ch * 0.27;
  const pr = Math.min(cw, ch) * 0.1;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(235, 210, 170, 0.34)';
  ctx.lineWidth = Math.max(4, pr * 0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 2.05, pr * 0.44, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  const pg = ctx.createRadialGradient(-pr * 0.35, -pr * 0.35, pr * 0.12, 0, 0, pr);
  pg.addColorStop(0, '#E2C9A0');
  pg.addColorStop(0.55, '#6B5842');
  pg.addColorStop(1, '#111520');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(0, 0, pr, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 224, 165, 0.46)';
  ctx.lineWidth = Math.max(4, pr * 0.16);
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 2.05, pr * 0.44, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  // Small ringed moon
  const mx = cw * 0.87;
  const my = ch * 0.22;
  const mr = Math.min(cw, ch) * 0.032;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(0.15);
  const mg = ctx.createRadialGradient(-mr * 0.3, -mr * 0.3, 1, 0, 0, mr);
  mg.addColorStop(0, '#CBD5E1');
  mg.addColorStop(1, '#0F172A');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(0, 0, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
  ctx.lineWidth = Math.max(1.5, mr * 0.24);
  ctx.beginPath();
  ctx.ellipse(0, 0, mr * 2.1, mr * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  nebulaCache.set(key, canvas);
  return canvas;
}

function getOrbSprite(kind: SpacePowerup['kind']): HTMLCanvasElement {
  const cached = orbSpriteCache.get(kind);
  if (cached) return cached;
  const col =
    kind === 'shield'
      ? '#34D399'
      : kind === 'beam'
        ? '#22D3EE'
        : kind === 'spread'
          ? '#F97316'
          : kind === 'missile'
            ? '#FB7185'
            : '#FDE047';
  const glyph =
    kind === 'shield'
      ? '🛡'
      : kind === 'beam'
        ? '⚡'
        : kind === 'spread'
          ? '🔥'
          : kind === 'missile'
            ? '🚀'
            : '🪙';
  const c = document.createElement('canvas');
  c.width = 76;
  c.height = 76;
  const g = c.getContext('2d');
  if (g) {
    const og = g.createRadialGradient(38, 38, 4, 38, 38, 35);
    og.addColorStop(0, 'rgba(255,255,255,0.92)');
    og.addColorStop(0.45, col);
    og.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = og;
    g.fillRect(0, 0, 76, 76);

    g.fillStyle = '#090D16';
    g.beginPath();
    g.arc(38, 38, 17, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = col;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(38, 38, 20, 0, Math.PI * 2);
    g.stroke();

    g.font = '700 18px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#FFFFFF';
    g.fillText(glyph, 38, 39);
  }
  orbSpriteCache.set(kind, c);
  return c;
}

function getAsteroidSprite(variant: number, damaged: boolean, flash: boolean): HTMLCanvasElement {
  const key = `${variant % 6}_${damaged ? 1 : 0}_${flash ? 1 : 0}`;
  const cached = asteroidSpriteCache.get(key);
  if (cached) return cached;

  const size = 128;
  const rad = 50;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    g.save();
    g.translate(size * 0.5, size * 0.5);
    const rg = g.createRadialGradient(-rad * 0.25, -rad * 0.25, rad * 0.08, 0, 0, rad);
    rg.addColorStop(0, flash ? '#FEF08A' : '#A68364');
    rg.addColorStop(0.58, flash ? '#EA580C' : '#4A382E');
    rg.addColorStop(1, '#1A110E');
    g.fillStyle = rg;

    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const h = Math.sin((variant + 1) * 13.7 + i * 7.1) * 43758.5453;
      const frac = h - Math.floor(h);
      const rScale = 0.74 + frac * 0.42;
      const ang = (i / 9) * Math.PI * 2;
      const rx = Math.cos(ang) * rad * rScale;
      const ry = Math.sin(ang) * rad * rScale;
      if (i === 0) g.moveTo(rx, ry);
      else g.lineTo(rx, ry);
    }
    g.closePath();
    g.fill();

    // Glowing molten crust rim
    g.strokeStyle = flash ? '#FDE047' : 'rgba(251, 146, 60, 0.78)';
    g.lineWidth = 2.8;
    g.stroke();

    // Pre-cached molten lava fracture lines across meteor
    g.strokeStyle = damaged ? '#FDE047' : '#FB923C';
    g.lineWidth = damaged ? 3.2 : 2.0;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-rad * 0.48, -rad * 0.16);
    g.lineTo(-rad * 0.06, rad * 0.08);
    g.lineTo(rad * 0.44, rad * 0.3);
    g.moveTo(-rad * 0.06, rad * 0.08);
    g.lineTo(-rad * 0.2, rad * 0.52);
    g.moveTo(rad * 0.24, -rad * 0.42);
    g.lineTo(rad * 0.04, -rad * 0.05);
    g.stroke();

    if (damaged) {
      g.strokeStyle = '#FFFFFF';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-rad * 0.42, -rad * 0.14);
      g.lineTo(-rad * 0.06, rad * 0.08);
      g.lineTo(rad * 0.38, rad * 0.28);
      g.stroke();
    }
    g.restore();
  }
  asteroidSpriteCache.set(key, c);
  return c;
}

function getMeteorFlameSprite(): HTMLCanvasElement {
  if (meteorFlameSprite) return meteorFlameSprite;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 144;
  const g = c.getContext('2d');
  if (g) {
    const fg = g.createRadialGradient(48, 92, 6, 48, 84, 52);
    fg.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    fg.addColorStop(0.45, 'rgba(249, 115, 22, 0.62)');
    fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(48, 4);
    g.quadraticCurveTo(84, 62, 78, 108);
    g.quadraticCurveTo(48, 138, 18, 108);
    g.quadraticCurveTo(12, 62, 48, 4);
    g.fill();
  }
  meteorFlameSprite = c;
  return c;
}

function getMissileSprite(): HTMLCanvasElement {
  if (missileSprite) return missileSprite;
  const c = document.createElement('canvas');
  c.width = 36;
  c.height = 68;
  const g = c.getContext('2d');
  if (g) {
    // Exhaust flare
    const ex = g.createRadialGradient(18, 52, 2, 18, 52, 16);
    ex.addColorStop(0, '#FFFFFF');
    ex.addColorStop(0.45, '#FB923C');
    ex.addColorStop(1, 'rgba(249, 115, 22, 0)');
    g.fillStyle = ex;
    g.fillRect(2, 36, 32, 32);

    // Fins
    g.fillStyle = '#E11D48';
    g.beginPath();
    g.moveTo(10, 44);
    g.lineTo(26, 44);
    g.lineTo(18, 30);
    g.closePath();
    g.fill();

    // Metallic gold warhead hull
    g.fillStyle = '#F8FAFC';
    g.beginPath();
    g.moveTo(18, 6);
    g.lineTo(23, 20);
    g.lineTo(22, 46);
    g.lineTo(14, 46);
    g.lineTo(13, 20);
    g.closePath();
    g.fill();

    g.fillStyle = '#F59E0B';
    g.beginPath();
    g.moveTo(18, 6);
    g.lineTo(22, 18);
    g.lineTo(14, 18);
    g.closePath();
    g.fill();
  }
  missileSprite = c;
  return c;
}

function getPlasmaShieldSprite(): HTMLCanvasElement {
  if (plasmaShieldSprite) return plasmaShieldSprite;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d');
  if (g) {
    const sg = g.createRadialGradient(80, 80, 44, 80, 80, 76);
    sg.addColorStop(0, 'rgba(52, 211, 153, 0.04)');
    sg.addColorStop(0.74, 'rgba(34, 211, 238, 0.25)');
    sg.addColorStop(0.92, 'rgba(110, 231, 183, 0.72)');
    sg.addColorStop(1, 'rgba(34, 211, 238, 0)');
    g.fillStyle = sg;
    g.fillRect(0, 0, 160, 160);

    g.strokeStyle = 'rgba(167, 243, 208, 0.85)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(80, 80, 68, 0, Math.PI * 2);
    g.stroke();
  }
  plasmaShieldSprite = c;
  return c;
}

function getCruiserShieldSprite(): HTMLCanvasElement {
  if (cruiserShieldSprite) return cruiserShieldSprite;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d');
  if (g) {
    const sg = g.createRadialGradient(80, 80, 42, 80, 80, 76);
    sg.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    sg.addColorStop(0.7, 'rgba(168, 85, 247, 0.25)');
    sg.addColorStop(0.9, 'rgba(56, 189, 248, 0.85)');
    sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    g.fillStyle = sg;
    g.fillRect(0, 0, 160, 160);

    g.strokeStyle = 'rgba(125, 211, 252, 0.92)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(80, 80, 67, 0, Math.PI * 2);
    g.stroke();
  }
  cruiserShieldSprite = c;
  return c;
}

function getLaserSprite(coreColor: string, outerColor: string): HTMLCanvasElement {
  const key = `${coreColor}_${outerColor}`;
  const cached = laserSpriteCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 28;
  c.height = 72;
  const g = c.getContext('2d');
  if (g) {
    const lg = g.createLinearGradient(0, 6, 0, 68);
    lg.addColorStop(0, coreColor);
    lg.addColorStop(0.55, outerColor);
    lg.addColorStop(1, 'rgba(0,0,0,0)');

    g.strokeStyle = outerColor;
    g.globalAlpha = 0.35;
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(14, 10);
    g.lineTo(14, 62);
    g.stroke();

    g.globalAlpha = 1;
    g.strokeStyle = lg;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(14, 10);
    g.lineTo(14, 64);
    g.stroke();

    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(14, 12);
    g.lineTo(14, 52);
    g.stroke();
  }
  laserSpriteCache.set(key, c);
  return c;
}

function getEnemyOrbSprite(): HTMLCanvasElement {
  if (enemyOrbSprite) return enemyOrbSprite;
  const c = document.createElement('canvas');
  c.width = 36;
  c.height = 36;
  const g = c.getContext('2d');
  if (g) {
    const rg = g.createRadialGradient(18, 18, 2, 18, 18, 16);
    rg.addColorStop(0, '#FFFFFF');
    rg.addColorStop(0.35, '#F43F5E');
    rg.addColorStop(1, 'rgba(244,63,94,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 36, 36);
  }
  enemyOrbSprite = c;
  return c;
}

function getThrusterSprite(coreColor: string, glowColor: string): HTMLCanvasElement {
  const key = `${coreColor}_${glowColor}`;
  const cached = thrusterSpriteCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 96;
  const g = c.getContext('2d');
  if (g) {
    const fg = g.createRadialGradient(24, 24, 2, 24, 34, 42);
    fg.addColorStop(0, coreColor);
    fg.addColorStop(0.35, glowColor);
    fg.addColorStop(0.75, 'rgba(37, 99, 235, 0.42)');
    fg.addColorStop(1, 'rgba(37, 99, 235, 0)');
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(6, 4);
    g.lineTo(24, 92);
    g.lineTo(42, 4);
    g.closePath();
    g.fill();
  }
  thrusterSpriteCache.set(key, c);
  return c;
}

function getAuxFlameSprite(): HTMLCanvasElement {
  if (auxFlameSprite) return auxFlameSprite;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const ag = g.createRadialGradient(16, 18, 1, 16, 24, 28);
    ag.addColorStop(0, '#FEF08A');
    ag.addColorStop(0.45, 'rgba(249, 115, 22, 0.85)');
    ag.addColorStop(1, 'rgba(249, 115, 22, 0)');
    g.fillStyle = ag;
    g.beginPath();
    g.moveTo(4, 2);
    g.lineTo(16, 62);
    g.lineTo(28, 2);
    g.closePath();
    g.fill();
  }
  auxFlameSprite = c;
  return c;
}

function getMegaBeamSprite(glowColor: string, lightColor: string): HTMLCanvasElement {
  const key = `${glowColor}_${lightColor}`;
  const cached = megaBeamSpriteCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 16;
  const g = c.getContext('2d');
  if (g) {
    const outerG = g.createLinearGradient(0, 0, 128, 0);
    outerG.addColorStop(0, 'rgba(0,0,0,0)');
    outerG.addColorStop(0.25, glowColor);
    outerG.addColorStop(0.5, '#FFFFFF');
    outerG.addColorStop(0.75, lightColor);
    outerG.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = outerG;
    g.fillRect(0, 0, 128, 16);
    g.fillStyle = '#FFFFFF';
    g.fillRect(48, 0, 32, 16);
  }
  megaBeamSpriteCache.set(key, c);
  return c;
}

function getBossAuraSprite(): HTMLCanvasElement {
  if (bossAuraSprite) return bossAuraSprite;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d');
  if (g) {
    const ag = g.createRadialGradient(80, 80, 14, 80, 80, 76);
    ag.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ag;
    g.fillRect(0, 0, 160, 160);
  }
  bossAuraSprite = c;
  return c;
}

function getBossReactorSprite(): HTMLCanvasElement {
  if (bossReactorSprite) return bossReactorSprite;
  const c = document.createElement('canvas');
  c.width = 80;
  c.height = 80;
  const g = c.getContext('2d');
  if (g) {
    const rg = g.createRadialGradient(40, 40, 4, 40, 40, 38);
    rg.addColorStop(0, '#FFFFFF');
    rg.addColorStop(0.32, '#FB923C');
    rg.addColorStop(0.7, 'rgba(245,158,11,0.35)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 80, 80);
  }
  bossReactorSprite = c;
  return c;
}

function getDroneEyeSprite(): HTMLCanvasElement {
  if (droneEyeSprite) return droneEyeSprite;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const g = c.getContext('2d');
  if (g) {
    const dg = g.createRadialGradient(24, 24, 2, 24, 24, 22);
    dg.addColorStop(0, '#FFFFFF');
    dg.addColorStop(0.35, '#38BDF8');
    dg.addColorStop(1, 'rgba(56,189,248,0)');
    g.fillStyle = dg;
    g.fillRect(0, 0, 48, 48);
  }
  droneEyeSprite = c;
  return c;
}

// ============================================================
// Sculpted Gold-and-Obsidian Starfighter Renderer (Zero Per-Frame Gradients!)
// ============================================================
export function drawStarfighter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sizePx: number,
  ship: SpaceShipSpec,
  opts: {
    bank: number;
    time: number;
    megaBeamActive?: boolean;
    shieldFlash?: number;
    plasmaShield?: boolean;
    label?: string;
  }
): void {
  const s = Math.max(22, sizePx);
  const bank = Math.max(-1, Math.min(1, opts.bank));
  const flicker = 0.88 + Math.sin(opts.time * 48) * 0.14;

  ctx.save();
  ctx.translate(cx, cy);
  if (Math.abs(bank) > 0.01) ctx.rotate(bank * 0.26);

  // Subtle wingtip cyan plasma trails
  ctx.strokeStyle = ship.engineGlow;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = Math.max(1.5, s * 0.042);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    const wx = side * s * 0.92;
    const wy = s * 0.32;
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx - bank * s * 0.16, wy + s * 0.72);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Swept heavy armored wings (layered metallic dark/main/light)
  ctx.fillStyle = ship.hullDark;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.88);
  ctx.lineTo(-s * 0.22, -s * 0.34);
  ctx.lineTo(-s * 0.96, s * 0.28);
  ctx.lineTo(-s * 0.84, s * 0.48);
  ctx.lineTo(-s * 0.24, s * 0.28);
  ctx.lineTo(0, s * 0.46);
  ctx.lineTo(s * 0.24, s * 0.28);
  ctx.lineTo(s * 0.84, s * 0.48);
  ctx.lineTo(s * 0.96, s * 0.28);
  ctx.lineTo(s * 0.22, -s * 0.34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = ship.hullMain;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.82);
  ctx.lineTo(-s * 0.18, -s * 0.32);
  ctx.lineTo(-s * 0.88, s * 0.27);
  ctx.lineTo(-s * 0.78, s * 0.42);
  ctx.lineTo(-s * 0.22, s * 0.24);
  ctx.lineTo(0, s * 0.4);
  ctx.lineTo(s * 0.22, s * 0.24);
  ctx.lineTo(s * 0.78, s * 0.42);
  ctx.lineTo(s * 0.88, s * 0.27);
  ctx.lineTo(s * 0.18, -s * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 245, 205, 0.52)';
  ctx.lineWidth = Math.max(1, s * 0.018);
  ctx.stroke();

  // Dark obsidian armor wing vents & cyan edge strips
  ctx.fillStyle = ship.trimColor;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.32, -s * 0.06);
    ctx.lineTo(side * s * 0.72, s * 0.22);
    ctx.lineTo(side * s * 0.64, s * 0.32);
    ctx.lineTo(side * s * 0.3, s * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = ship.engineGlow;
  ctx.lineWidth = Math.max(1.2, s * 0.026);
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * s * 0.36, -s * 0.02);
    ctx.lineTo(side * s * 0.82, s * 0.32);
  }
  ctx.stroke();

  // Forward Twin Plasma Cannon Barrels
  for (const side of [-1, 1]) {
    const gx = side * s * 0.28;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(gx - s * 0.045, -s * 0.54, s * 0.09, s * 0.44);
    ctx.fillStyle = ship.hullLight;
    ctx.fillRect(gx - s * 0.03, -s * 0.56, s * 0.06, s * 0.09);
  }

  // Vertical Stabilizer Fins
  ctx.fillStyle = ship.hullMain;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.34, s * 0.02);
    ctx.lineTo(side * s * 0.5, -s * 0.26);
    ctx.lineTo(side * s * 0.52, s * 0.26);
    ctx.closePath();
    ctx.fill();
  }

  // Central Armored Fuselage Nose
  ctx.fillStyle = ship.hullLight;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.96);
  ctx.lineTo(-s * 0.2, -s * 0.24);
  ctx.lineTo(-s * 0.21, s * 0.4);
  ctx.lineTo(s * 0.21, s * 0.4);
  ctx.lineTo(s * 0.2, -s * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(1, s * 0.016);
  ctx.stroke();

  // Tinted Glass Cockpit Canopy
  ctx.fillStyle = '#0F2544';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.46, s * 0.095, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = Math.max(1, s * 0.014);
  ctx.stroke();

  // Pre-cached Thrusters + Outer Aux Flames (Zero radial gradients!)
  const thrusterSpr = getThrusterSprite(ship.engineCore, ship.engineGlow);
  const auxSpr = getAuxFlameSprite();
  const flameLen = s * (opts.megaBeamActive ? 1.12 : 0.76) * flicker;
  const flameW = s * 0.34;
  for (const side of [-1, 1]) {
    const ax = side * s * 0.36;
    const ay = s * 0.34;
    ctx.drawImage(auxSpr, ax - s * 0.1, ay, s * 0.2, s * 0.36 * flicker);

    const tx = side * s * 0.16;
    const ty = s * 0.38;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(tx, ty, s * 0.11, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(thrusterSpr, tx - flameW * 0.5, ty, flameW, flameLen);
  }

  if ((opts.shieldFlash ?? 0) > 0) {
    ctx.strokeStyle = `rgba(34, 211, 238, ${Math.min(1, opts.shieldFlash ?? 0).toFixed(2)})`;
    ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath();
    ctx.arc(0, -s * 0.12, s * 0.96, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (opts.plasmaShield) {
    const pSpr = getPlasmaShieldSprite();
    const pScale = s * 2.25 * (1 + Math.sin(opts.time * 10) * 0.03);
    ctx.drawImage(pSpr, -pScale * 0.5, -s * 0.12 - pScale * 0.5, pScale, pScale);
  }

  if (opts.label) {
    if (Math.abs(bank) > 0.01) ctx.rotate(-bank * 0.26);
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE68A';
    ctx.fillText(opts.label, 0, s * 0.85);
  }

  ctx.restore();
}

export function drawHangarShowroom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ship: SpaceShipSpec,
  time: number
): void {
  const nebula = getNebulaBackdrop(w, h);
  ctx.drawImage(nebula, 0, 0, w, h);

  const py = h * 0.72;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, py, w * 0.34, h * 0.12, 0, 0, Math.PI * 2);
  ctx.stroke();

  const bank = Math.sin(time * 1.4) * 0.45;
  drawStarfighter(ctx, w * 0.5, h * 0.48 + Math.sin(time * 2.2) * 5, Math.min(w, h) * 0.34, ship, {
    bank,
    time,
    megaBeamActive: Math.sin(time * 2.0) > 0.5,
  });
}

// ============================================================
// Main Space Viewport Renderer (Zero Per-Frame Gradients/Blurs!)
// ============================================================
export function renderSpaceViewport(opts: {
  ctx: CanvasRenderingContext2D;
  vx: number;
  vy: number;
  vw: number;
  vh: number;
  time: number;
  fighters: SpaceFighterState[];
  cameraFighter: SpaceFighterState;
  lasers: SpaceLaserBolt[];
  enemies: SpaceEnemy[];
  powerups: SpacePowerup[];
  particles: SpaceParticle[];
  shakeX: number;
  shakeY: number;
  labelBadge?: string;
}): void {
  const {
    ctx,
    vx,
    vy,
    vw,
    vh,
    time,
    fighters,
    cameraFighter,
    lasers,
    enemies,
    powerups,
    particles,
    shakeX,
    shakeY,
    labelBadge,
  } = opts;

  ctx.save();
  ctx.beginPath();
  ctx.rect(vx, vy, vw, vh);
  ctx.clip();
  ctx.translate(vx + shakeX, vy + shakeY);

  // 1. Pre-cached Golden-Cyan Deep Space Nebula + Ringed Planets
  const nebula = getNebulaBackdrop(vw, vh);
  ctx.drawImage(nebula, 0, 0, vw, vh);

  // 2. Fast Batched Warp Starfield (2 batched path calls instead of 64!)
  const starCount = vw > 640 ? 48 : 30;
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
  ctx.beginPath();
  for (let i = 0; i < starCount; i += 2) {
    const sx = (((i * 97.31) + cameraFighter.x * -24) % vw + vw) % vw;
    const speed = 120 + (i % 5) * 75;
    const sy = ((i * 53.7 + time * speed) % (vh + 30)) - 15;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy + 6 + (i % 4) * 4);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 240, 195, 0.44)';
  ctx.beginPath();
  for (let i = 1; i < starCount; i += 2) {
    const sx = (((i * 97.31) + cameraFighter.x * -24) % vw + vw) % vw;
    const speed = 120 + (i % 5) * 75;
    const sy = ((i * 53.7 + time * speed) % (vh + 30)) - 15;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy + 6 + (i % 4) * 4);
  }
  ctx.stroke();

  const scaleUnit = Math.min(vw, vh);

  // 3. Pre-cached Energy Orb Powerups
  for (let i = 0; i < powerups.length; i++) {
    const p = powerups[i];
    const px = p.x * vw;
    const py = p.y * vh;
    const r = Math.max(12, scaleUnit * 0.032) * (1 + Math.sin(time * 8 + p.pulse) * 0.12);
    const spr = getOrbSprite(p.kind);
    ctx.drawImage(spr, px - r * 1.4, py - r * 1.4, r * 2.8, r * 2.8);
  }

  // 4. Pre-cached Flaming Fractured Meteors, Drones, Alien Commanders & Dreadnought Bosses
  const dEyeSpr = getDroneEyeSprite();
  const flameSpr = getMeteorFlameSprite();
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    const ex = e.x * vw;
    const ey = e.y * vh;
    const rad = Math.max(14, e.radiusNorm * scaleUnit);

    if (e.kind === 'asteroid') {
      const spr = getAsteroidSprite(e.id, e.hp < e.maxHp, e.hitFlash > 0);
      const flameW = rad * 2.1;
      const flameH = rad * 3.1;
      const trailAng = Math.atan2(-e.vy, -e.vx) + Math.PI * 0.5;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.save();
      ctx.rotate(trailAng);
      ctx.drawImage(flameSpr, -flameW * 0.5, -flameH * 0.72, flameW, flameH);
      ctx.restore();
      ctx.rotate(e.rot);
      const drawD = rad * 2.3;
      ctx.drawImage(spr, -drawD * 0.5, -drawD * 0.5, drawD, drawD);
      ctx.restore();
    } else if (e.kind === 'drone') {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.strokeStyle = e.hitFlash > 0 ? '#FDE047' : '#94A3B8';
      ctx.lineWidth = Math.max(2, rad * 0.14);
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(side * rad * 0.4, -rad * 0.2);
        ctx.lineTo(side * rad * 1.05, -rad * 0.45);
        ctx.lineTo(side * rad * 0.92, rad * 0.65);
      }
      ctx.stroke();

      ctx.fillStyle = e.hitFlash > 0 ? '#FDE047' : '#334155';
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.66, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F5B942';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.drawImage(dEyeSpr, -rad * 0.46, -rad * 0.38, rad * 0.92, rad * 0.92);
      ctx.restore();
    } else if (e.kind === 'fighter') {
      // Sleek Swept-Wing Alien Interceptor Fighter
      ctx.save();
      ctx.translate(ex, ey);
      const bankRot = Math.max(-0.35, Math.min(0.35, e.vx * 0.9));
      if (Math.abs(bankRot) > 0.02) ctx.rotate(bankRot);

      // Swept crimson-obsidian delta wings
      ctx.fillStyle = e.hitFlash > 0 ? '#FEF08A' : '#4C1D3D';
      ctx.beginPath();
      ctx.moveTo(0, rad * 0.95);
      ctx.lineTo(-rad * 1.05, -rad * 0.28);
      ctx.lineTo(-rad * 0.45, -rad * 0.72);
      ctx.lineTo(0, -rad * 0.45);
      ctx.lineTo(rad * 0.45, -rad * 0.72);
      ctx.lineTo(rad * 1.05, -rad * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FB7185';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Core fuselage & glowing cyan-rose cockpit
      ctx.fillStyle = e.hitFlash > 0 ? '#FDE047' : '#1E1B2E';
      ctx.beginPath();
      ctx.moveTo(0, rad * 0.98);
      ctx.lineTo(-rad * 0.28, -rad * 0.55);
      ctx.lineTo(rad * 0.28, -rad * 0.55);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(0, rad * 0.14, rad * 0.14, rad * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.kind === 'cruiser') {
      // Heavy Armored Shielded Alien Cruiser
      const hasShield = (e.shieldHp ?? 0) > 0;
      ctx.save();
      ctx.translate(ex, ey);

      // Heavy armored twin wings
      ctx.fillStyle = e.hitFlash > 0 ? '#EA580C' : '#31103F';
      ctx.beginPath();
      ctx.moveTo(0, rad * 0.85);
      ctx.lineTo(-rad * 1.15, rad * 0.1);
      ctx.lineTo(-rad * 0.92, -rad * 0.75);
      ctx.lineTo(rad * 0.92, -rad * 0.75);
      ctx.lineTo(rad * 1.15, rad * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Citadel core
      ctx.fillStyle = e.hitFlash > 0 ? '#FDE047' : '#17172A';
      ctx.beginPath();
      ctx.moveTo(0, rad * 0.95);
      ctx.lineTo(-rad * 0.45, -rad * 0.6);
      ctx.lineTo(rad * 0.45, -rad * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.drawImage(dEyeSpr, -rad * 0.45, -rad * 0.25, rad * 0.9, rad * 0.9);

      // Glowing outer plasma shield bubble while shieldHp > 0
      if (hasShield) {
        const cSpr = getCruiserShieldSprite();
        const sScale = rad * 2.55 * (1 + Math.sin(time * 9 + e.id) * 0.03);
        ctx.drawImage(cSpr, -sScale * 0.5, -sScale * 0.5, sScale, sScale);
      }

      // Compact HP/Shield bar above cruiser
      const barW = rad * 1.5;
      const barY = -rad * 1.08;
      ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
      ctx.fillRect(-barW * 0.5, barY, barW, 4);
      if (hasShield && e.maxShieldHp) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(-barW * 0.5, barY, barW * Math.max(0, (e.shieldHp ?? 0) / e.maxShieldHp), 4);
      } else {
        ctx.fillStyle = '#FB7185';
        ctx.fillRect(-barW * 0.5, barY, barW * Math.max(0, e.hp / e.maxHp), 4);
      }
      ctx.restore();
    } else {
      const isDreadnought = e.bossTier === 'dreadnought';
      const pulse = 1 + Math.sin(time * 6) * 0.05;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.drawImage(
        getBossAuraSprite(),
        -rad * (isDreadnought ? 1.75 : 1.4),
        -rad * (isDreadnought ? 1.75 : 1.4),
        rad * (isDreadnought ? 3.5 : 2.8),
        rad * (isDreadnought ? 3.5 : 2.8)
      );

      if (isDreadnought) {
        // MASSIVE MULTI-TURRET DREADNOUGHT BOSS (Every 5th stage)
        ctx.fillStyle = e.hitFlash > 0 ? '#EA580C' : '#263042';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * rad * 0.32, -rad * 0.55);
          ctx.lineTo(side * rad * 1.38, -rad * 0.2);
          ctx.lineTo(side * rad * 1.25, rad * 0.68);
          ctx.lineTo(side * rad * 0.45, rad * 0.46);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#F5B942';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Outer & Inner Wing Gun Turrets (4 total turrets)
          for (const tx of [side * rad * 0.72, side * rad * 1.08]) {
            const ty = tx === side * rad * 0.72 ? rad * 0.34 : rad * 0.14;
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(tx, ty, rad * 0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FB7185';
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.fillStyle = '#FDE047';
            ctx.fillRect(tx - rad * 0.04, ty, rad * 0.08, rad * 0.22);
          }
        }

        // Dreadnought Armored Command Citadel
        ctx.fillStyle = e.hitFlash > 0 ? '#FDE047' : '#141B29';
        ctx.beginPath();
        ctx.moveTo(0, -rad * 0.88);
        ctx.lineTo(rad * 0.72, -rad * 0.3);
        ctx.lineTo(rad * 0.58, rad * 0.72);
        ctx.lineTo(-rad * 0.58, rad * 0.72);
        ctx.lineTo(-rad * 0.72, -rad * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        const rDraw = rad * 0.96 * pulse;
        ctx.drawImage(getBossReactorSprite(), -rDraw * 0.5, rad * 0.02 - rDraw * 0.5, rDraw, rDraw);
      } else {
        // END-OF-STAGE ALIEN COMMANDER SHIP
        ctx.fillStyle = e.hitFlash > 0 ? '#EA580C' : '#3B1D36';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * rad * 0.25, -rad * 0.45);
          ctx.lineTo(side * rad * 1.12, -rad * 0.08);
          ctx.lineTo(side * rad * 0.92, rad * 0.78);
          ctx.lineTo(side * rad * 0.36, rad * 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#FB7185';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.fillStyle = e.hitFlash > 0 ? '#FDE047' : '#1E1B2E';
        ctx.beginPath();
        ctx.moveTo(0, -rad * 0.78);
        ctx.lineTo(rad * 0.64, -rad * 0.16);
        ctx.lineTo(rad * 0.44, rad * 0.66);
        ctx.lineTo(-rad * 0.44, rad * 0.66);
        ctx.lineTo(-rad * 0.64, -rad * 0.16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#F5B942';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        const rDraw = rad * 0.78 * pulse;
        ctx.drawImage(getBossReactorSprite(), -rDraw * 0.5, rad * 0.05 - rDraw * 0.5, rDraw, rDraw);
      }

      ctx.restore();
    }
  }

  // 5. Pre-cached Laser Beams, Homing Missiles & Enemy Plasma Bolts
  const eOrb = getEnemyOrbSprite();
  const mSpr = getMissileSprite();
  const enemyOrbSize = Math.max(14, scaleUnit * 0.032);
  const boltW = Math.max(14, scaleUnit * 0.034);
  const boltH = Math.max(32, scaleUnit * 0.085);
  const missileW = Math.max(18, scaleUnit * 0.042);
  const missileH = Math.max(34, scaleUnit * 0.08);

  for (let i = 0; i < lasers.length; i++) {
    const b = lasers[i];
    const bx = b.x * vw;
    const by = b.y * vh;
    if (b.isEnemy) {
      ctx.drawImage(eOrb, bx - enemyOrbSize * 0.5, by - enemyOrbSize * 0.5, enemyOrbSize, enemyOrbSize);
    } else if (b.isMissile) {
      const ang = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.drawImage(mSpr, -missileW * 0.5, -missileH * 0.5, missileW, missileH);
      ctx.restore();
    } else {
      const spr = getLaserSprite(b.coreColor, b.outerColor);
      if (Math.abs(b.vx) < 0.01) {
        ctx.drawImage(spr, bx - boltW * 0.5, by - boltH * 0.65, boltW, boltH);
      } else {
        const ang = Math.atan2(b.vy, b.vx) + Math.PI / 2;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ang);
        ctx.drawImage(spr, -boltW * 0.5, -boltH * 0.65, boltW, boltH);
        ctx.restore();
      }
    }
  }

  // 6. Pre-cached MEGA BEAM Super-Laser Pillar
  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (f.megaBeamTimer <= 0) continue;
    const fx = f.x * vw;
    const fy = f.y * vh - scaleUnit * 0.09;
    const pulseW = Math.max(24, scaleUnit * (0.09 + Math.sin(time * 55) * 0.02));
    const shipSpec = getSpaceShipSpec(f.shipId);
    const beamSpr = getMegaBeamSprite(shipSpec.engineGlow, shipSpec.hullLight);
    ctx.drawImage(beamSpr, fx - pulseW, 0, pulseW * 2, fy);
  }

  // 7. Recycled Pool of Explosions & Asteroid Shards
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.5, p.size * 0.5);
      ctx.beginPath();
      ctx.moveTo(p.x * vw, p.y * vh);
      ctx.lineTo(p.x * vw - p.vx * 0.035, p.y * vh - p.vy * 0.035);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      const sz = p.size * (p.kind === 'rock' ? 1 : 0.7 + (1 - alpha) * 0.6);
      ctx.fillRect(p.x * vw - sz * 0.5, p.y * vh - sz * 0.5, sz, sz * 0.85);
    }
  }
  ctx.globalAlpha = 1;

  // 8. Fighters (AI wingmen first, human fighter on top)
  for (let pass = 0; pass < 2; pass++) {
    const wantPlayer = pass === 1;
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.isPlayer !== wantPlayer) continue;
      const spec = getSpaceShipSpec(f.shipId);
      const fSize = Math.max(30, scaleUnit * (f.isPlayer ? 0.115 : 0.078));
      drawStarfighter(ctx, f.x * vw, f.y * vh, fSize, spec, {
        bank: f.bank,
        time,
        megaBeamActive: f.megaBeamTimer > 0,
        shieldFlash: f.shieldFlash,
        plasmaShield: f.plasmaShieldTimer > 0,
        label: f.id === cameraFighter.id ? undefined : f.name,
      });
    }
  }

  if (labelBadge) {
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    ctx.fillRect(vw * 0.5 - 52, 8, 104, 22);
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(vw * 0.5 - 52, 8, 104, 22);
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'center';
    ctx.fillText(labelBadge, vw * 0.5, 23);
  }

  ctx.restore();
}
