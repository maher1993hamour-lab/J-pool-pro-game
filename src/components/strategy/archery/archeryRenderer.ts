import {
  DART_RADII,
  DARTBOARD_NUMBERS,
  DARTS_BOARD_OUTER_RADIUS_M,
  OLYMPIC_TARGET_RADIUS_M,
} from './archeryEngine';
import type {WindState} from './archeryEngine';
import {ARROW_SKINS, BOW_SKINS, DART_SKINS} from './archeryTypes';
import type {
  ActiveProjectile,
  ArcheryMode,
  ArenaThemeId,
  ArrowSkinId,
  BowSkinId,
  DartSkinId,
  OlympicDistance,
  StuckProjectile,
} from './archeryTypes';

export interface SceneParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'dust' | 'ember' | 'confetti' | 'ring';
}

export interface AmbientMote {
  nx: number; // 0..1
  ny: number; // 0..1
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

export interface ArcheryRenderState {
  width: number;
  height: number;
  dpr: number;
  mode: ArcheryMode;
  isDartsFace: boolean;
  theme: ArenaThemeId;
  distanceM: OlympicDistance;
  bowSkin: BowSkinId;
  arrowSkin: ArrowSkinId;
  dartSkin: DartSkinId;
  aimX: number; // target plane meters
  aimY: number;
  drawTension: number; // 0..1
  isDrawing: boolean;
  swayX: number;
  swayY: number;
  wind: WindState;
  targetOffsetX: number;
  targetOffsetY: number;
  elapsedSec: number;
  activeProjectile: ActiveProjectile | null;
  stuckProjectiles: StuckProjectile[];
  particles: SceneParticle[];
  motes: AmbientMote[];
  shakeX: number;
  shakeY: number;
  canAim: boolean;
  bulletTimeFactor: number; // 0 = normal, 1 = full bullet-time camera
  hitFlash: number; // 0..1
  checkoutHint?: string[] | null;
}

// Offscreen caches for ultra-HD procedural textures (sisal dartboard + wood grain)
let cachedDartboardCanvas: HTMLCanvasElement | null = null;
let cachedWoodCanvas: HTMLCanvasElement | null = null;

function getWoodGrainTexture(): HTMLCanvasElement {
  if (cachedWoodCanvas) return cachedWoodCanvas;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const base = ctx.createLinearGradient(0, 0, 512, 0);
  base.addColorStop(0, '#2B140C');
  base.addColorStop(0.25, '#3E1C10');
  base.addColorStop(0.5, '#2A120A');
  base.addColorStop(0.75, '#4A2213');
  base.addColorStop(1, '#261009');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical plank seams
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(x, 0, 2, 512);
    ctx.fillStyle = 'rgba(255,190,120,0.05)';
    ctx.fillRect(x + 2, 0, 1, 512);
  }

  // Organic wood fibers
  for (let i = 0; i < 420; i++) {
    const x = (i * 73.13) % 512;
    const alpha = 0.03 + ((i * 19) % 10) * 0.008;
    ctx.strokeStyle = i % 3 === 0 ? `rgba(255,175,95,${alpha})` : `rgba(12,4,2,${alpha * 1.8})`;
    ctx.lineWidth = 0.8 + (i % 3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 64) {
      const wave = Math.sin(y * 0.02 + i * 0.7) * 4;
      ctx.lineTo(x + wave, y);
    }
    ctx.stroke();
  }

  cachedWoodCanvas = c;
  return c;
}

function getSisalDartboardCanvas(): HTMLCanvasElement {
  if (cachedDartboardCanvas) return cachedDartboardCanvas;
  const size = 900;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.365; // corresponds to DART_RADII.doubleOuter (1.0)
  const backR = outerR * DART_RADII.outerBoard;

  // Outer rubber/velvet surround ring
  const surroundGrad = ctx.createRadialGradient(cx - 40, cy - 40, outerR * 0.9, cx, cy, backR);
  surroundGrad.addColorStop(0, '#1B1D22');
  surroundGrad.addColorStop(0.7, '#0D0E12');
  surroundGrad.addColorStop(1, '#050608');
  ctx.fillStyle = surroundGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, backR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle metallic outer bevel rim
  ctx.strokeStyle = 'rgba(218,186,120,0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, backR - 3, 0, Math.PI * 2);
  ctx.stroke();

  const wedge = (Math.PI * 2) / 20;

  // Draw 20 wedges (black/cream singles + red/emerald doubles & trebles)
  for (let i = 0; i < 20; i++) {
    const startA = -Math.PI / 2 - wedge / 2 + i * wedge;
    const endA = startA + wedge;
    const isEven = i % 2 === 0;
    const singleFill = isEven ? '#141519' : '#ECE3CE';
    const multFill = isEven ? '#C81E2B' : '#13824A';

    // Outer single + inner single base
    ctx.fillStyle = singleFill;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outerR * DART_RADII.doubleOuter, startA, endA);
    ctx.closePath();
    ctx.fill();

    // Double ring
    ctx.fillStyle = multFill;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * DART_RADII.doubleOuter, startA, endA);
    ctx.arc(cx, cy, outerR * DART_RADII.doubleInner, endA, startA, true);
    ctx.closePath();
    ctx.fill();

    // Treble ring
    ctx.fillStyle = multFill;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * DART_RADII.trebleOuter, startA, endA);
    ctx.arc(cx, cy, outerR * DART_RADII.trebleInner, endA, startA, true);
    ctx.closePath();
    ctx.fill();
  }

  // Outer Bull (25) & Inner Bull (50)
  ctx.fillStyle = '#13824A';
  ctx.beginPath();
  ctx.arc(cx, cy, outerR * DART_RADII.outerBull, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#C81E2B';
  ctx.beginPath();
  ctx.arc(cx, cy, outerR * DART_RADII.innerBull, 0, Math.PI * 2);
  ctx.fill();

  // Woven sisal bristle grain noise (subtle organic realism!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR * DART_RADII.doubleOuter, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 6200; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const rr = Math.sqrt((i % 997) / 997) * outerR * DART_RADII.doubleOuter;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  // Brushed-steel spider wire dividers with crisp dark under-stroke (zero shadowBlur)
  const drawSpiderWires = () => {
    for (let i = 0; i < 20; i++) {
      const a = -Math.PI / 2 - wedge / 2 + i * wedge;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * outerR * DART_RADII.outerBull, cy + Math.sin(a) * outerR * DART_RADII.outerBull);
      ctx.lineTo(cx + Math.cos(a) * outerR * DART_RADII.doubleOuter, cy + Math.sin(a) * outerR * DART_RADII.doubleOuter);
      ctx.stroke();
    }
    for (const r of [
      DART_RADII.innerBull,
      DART_RADII.outerBull,
      DART_RADII.trebleInner,
      DART_RADII.trebleOuter,
      DART_RADII.doubleInner,
      DART_RADII.doubleOuter,
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * r, 0, Math.PI * 2);
      ctx.stroke();
    }
  };
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 4.6;
  drawSpiderWires();
  ctx.strokeStyle = '#DCE2E8';
  ctx.lineWidth = 2.8;
  drawSpiderWires();

  // Classic curved silver wire number ring
  ctx.strokeStyle = 'rgba(220,226,232,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR * DART_RADII.numberRing, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 20; i++) {
    const a = -Math.PI / 2 + i * wedge;
    const nx = cx + Math.cos(a) * outerR * DART_RADII.numberRing;
    const ny = cy + Math.sin(a) * outerR * DART_RADII.numberRing;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(String(DARTBOARD_NUMBERS[i]), nx + 2, ny + 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(String(DARTBOARD_NUMBERS[i]), nx, ny);
  }

  // Dramatic overhead soft specular sheen across board
  const sheen = ctx.createRadialGradient(cx - outerR * 0.25, cy - outerR * 0.45, 20, cx, cy, outerR * 1.3);
  sheen.addColorStop(0, 'rgba(255,244,214,0.14)');
  sheen.addColorStop(0.55, 'rgba(255,244,214,0.03)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, backR, 0, Math.PI * 2);
  ctx.fill();

  cachedDartboardCanvas = c;
  return c;
}

// Compute camera framing so target fills generously on BOTH portrait & landscape
function getCameraParams(state: ArcheryRenderState) {
  const {width, height, isDartsFace, distanceM, bulletTimeFactor, activeProjectile, aimX, aimY, targetOffsetX, targetOffsetY} = state;
  const minDim = Math.min(width, height);

  // Base target pixel radius (generous & monumental on every screen)
  let baseTargetRadiusPx: number;
  if (isDartsFace) {
    baseTargetRadiusPx = minDim * (width < height ? 0.34 : 0.31);
  } else {
    const distScale = distanceM === 30 ? 1.0 : distanceM === 50 ? 0.84 : distanceM === 70 ? 0.72 : 0.62;
    baseTargetRadiusPx = minDim * (width < height ? 0.30 : 0.275) * distScale;
  }

  const bt = Math.max(0, Math.min(1, bulletTimeFactor));
  const zoom = 1 + bt * 0.62;

  const targetWorldRadius = isDartsFace ? DARTS_BOARD_OUTER_RADIUS_M : OLYMPIC_TARGET_RADIUS_M;
  const worldToPx = (baseTargetRadiusPx * zoom) / targetWorldRadius;

  // Horizon sits naturally above midpoint for cinematic range perspective
  const horizonY = isDartsFace ? height * 0.48 : height * (width < height ? 0.40 : 0.43);

  // Subtle camera pan tracking aim point (amplified during Bullet-Time follow camera!)
  let camFocusX = (aimX + state.swayX * 0.45) * 0.14;
  let camFocusY = (aimY + state.swayY * 0.45) * 0.12;
  if (activeProjectile && bt > 0.01) {
    camFocusX = camFocusX * (1 - bt) + (activeProjectile.plannedTargetX + targetOffsetX) * bt * 0.75;
    camFocusY = camFocusY * (1 - bt) + (activeProjectile.plannedTargetY + targetOffsetY) * bt * 0.75;
  }

  const cx = width * 0.5 - camFocusX * worldToPx * 0.55 + state.shakeX;
  const cy = horizonY + (height * 0.025) + camFocusY * worldToPx * 0.45 + state.shakeY;

  return {
    cx,
    cy,
    horizonY,
    targetRadiusPx: baseTargetRadiusPx * zoom,
    worldToPx,
    targetWorldRadius,
    zoom,
    bt,
  };
}

// Draw Stadium Night Arena
function drawStadiumBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  t: number,
  wind: WindState,
  distanceM: OlympicDistance
) {
  // Deep atmospheric twilight sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
  sky.addColorStop(0, '#020612');
  sky.addColorStop(0.55, '#07152B');
  sky.addColorStop(1, '#0F2942');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizonY + 50);

  // Distant tiered stadium bowl silhouette + soft depth-of-field bokeh crowd lights
  ctx.fillStyle = '#061120';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 8);
  ctx.quadraticCurveTo(w * 0.5, horizonY - h * 0.17, w, horizonY + 8);
  ctx.lineTo(w, horizonY + 25);
  ctx.lineTo(0, horizonY + 25);
  ctx.closePath();
  ctx.fill();

  // Bokeh stadium seating lights
  for (let i = 0; i < 42; i++) {
    const px = ((i * 97.3) % 100) / 100 * w;
    const arch = Math.sin((px / w) * Math.PI) * h * 0.095;
    const py = horizonY - 12 - ((i * 31.7) % 100) / 100 * arch;
    const twinkle = 0.28 + Math.sin(t * 2.1 + i) * 0.16;
    const r = 1.6 + (i % 4) * 1.1;
    ctx.fillStyle = i % 5 === 0
      ? `rgba(251,191,36,${twinkle})`
      : i % 3 === 0
        ? `rgba(125,211,252,${twinkle * 0.9})`
        : `rgba(241,245,249,${twinkle * 0.7})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twin overhead floodlight towers + volumetric light cones
  const towers = [w * 0.14, w * 0.86];
  for (const tx of towers) {
    // Volumetric diagonal shaft
    ctx.save();
    const beam = ctx.createRadialGradient(tx, h * 0.05, 8, w * 0.5, horizonY + 20, h * 0.95);
    beam.addColorStop(0, 'rgba(186,230,253,0.22)');
    beam.addColorStop(0.45, 'rgba(56,189,248,0.06)');
    beam.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(tx - 38, h * 0.06);
    ctx.lineTo(tx + 38, h * 0.06);
    ctx.lineTo(w * 0.5 + (tx < w * 0.5 ? w * 0.28 : w * 0.52), h);
    ctx.lineTo(w * 0.5 - (tx < w * 0.5 ? w * 0.52 : w * 0.28), h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Glowing luminaire bank
    const glow = ctx.createRadialGradient(tx, h * 0.06, 2, tx, h * 0.06, 54);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.28, 'rgba(186,230,253,0.45)');
    glow.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, h * 0.06, 54, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mowed championship emerald turf with perspective depth stripes
  const turf = ctx.createLinearGradient(0, horizonY, 0, h);
  turf.addColorStop(0, '#07221D');
  turf.addColorStop(0.32, '#0A3527');
  turf.addColorStop(1, '#062018');
  ctx.fillStyle = turf;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Perspective mowing bands
  for (let i = 0; i < 10; i++) {
    const p0 = Math.pow(i / 10, 1.8);
    const p1 = Math.pow((i + 1) / 10, 1.8);
    const y0 = horizonY + (h - horizonY) * p0;
    const y1 = horizonY + (h - horizonY) * p1;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(52,211,153,0.055)';
      ctx.fillRect(0, y0, w, y1 - y0);
    }
  }

  // Subtle range lane lines receding toward target
  ctx.strokeStyle = 'rgba(226,232,240,0.09)';
  ctx.lineWidth = 1.2;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + k * w * 0.06, horizonY);
    ctx.lineTo(w * 0.5 + k * w * 0.28, h);
    ctx.stroke();
  }

  // Distance marker line on turf
  const markerY = horizonY + (h - horizonY) * 0.42;
  ctx.strokeStyle = 'rgba(251,191,36,0.22)';
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(0, markerY);
  ctx.lineTo(w, markerY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '700 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(253,230,138,0.65)';
  ctx.textAlign = 'left';
  ctx.fillText(`${distanceM}m`, w * 0.05, markerY - 6);

  // Swaying wind-reactive stadium flags
  drawWindFlag(ctx, w * 0.17, horizonY + 8, h * 0.16, wind, t, '#38BDF8', '#0F172A');
  drawWindFlag(ctx, w * 0.83, horizonY + 8, h * 0.16, wind, t, '#FBBF24', '#0F172A');

  // Target area halo mist glow
  const halo = ctx.createRadialGradient(w * 0.5, horizonY + 18, 12, w * 0.5, horizonY + 18, Math.min(w, h) * 0.46);
  halo.addColorStop(0, 'rgba(56,189,248,0.2)');
  halo.addColorStop(0.55, 'rgba(14,165,233,0.06)');
  halo.addColorStop(1, 'rgba(14,165,233,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
}

// Draw Royal Castle Courtyard
function drawCastleBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  t: number,
  wind: WindState
) {
  // Golden-hour sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
  sky.addColorStop(0, '#1D1528');
  sky.addColorStop(0.42, '#5C3221');
  sky.addColorStop(0.78, '#B86E2E');
  sky.addColorStop(1, '#F5C470');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizonY + 40);

  // Distant sun glow & volumetric sunbeams
  const sunX = w * 0.72;
  const sunY = horizonY * 0.36;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.min(w, h) * 0.55);
  sunGlow.addColorStop(0, 'rgba(255,246,204,0.85)');
  sunGlow.addColorStop(0.22, 'rgba(251,191,36,0.38)');
  sunGlow.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(w, h) * 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal golden sunbeams
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const spread = (i - 1.5) * w * 0.14;
    const beamGrad = ctx.createLinearGradient(sunX, sunY, sunX - w * 0.35 + spread, h);
    beamGrad.addColorStop(0, 'rgba(254,240,138,0.12)');
    beamGrad.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(sunX - 18, sunY);
    ctx.lineTo(sunX + 18, sunY);
    ctx.lineTo(sunX - w * 0.38 + spread + 90, h);
    ctx.lineTo(sunX - w * 0.38 + spread - 70, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Castle silhouette with battlements & turrets
  ctx.fillStyle = '#2A1914';
  const cw = w * 0.82;
  const cx0 = (w - cw) / 2;
  const wallTop = horizonY - h * 0.13;
  ctx.fillRect(cx0, wallTop, cw, h * 0.16);
  // Battlement merlons
  for (let mx = cx0; mx < cx0 + cw - 12; mx += 28) {
    ctx.fillRect(mx, wallTop - 12, 16, 14);
  }
  // Left & Right turrets
  for (const tx of [cx0 - 10, cx0 + cw - 44]) {
    ctx.fillRect(tx, wallTop - h * 0.12, 54, h * 0.28);
    ctx.beginPath();
    ctx.moveTo(tx - 6, wallTop - h * 0.12);
    ctx.lineTo(tx + 27, wallTop - h * 0.21);
    ctx.lineTo(tx + 60, wallTop - h * 0.12);
    ctx.closePath();
    ctx.fill();
  }

  // Sunlit stone pavers courtyard floor
  const floor = ctx.createLinearGradient(0, horizonY, 0, h);
  floor.addColorStop(0, '#59412E');
  floor.addColorStop(0.35, '#3E2B1E');
  floor.addColorStop(1, '#211610');
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Perspective courtyard stone lines
  ctx.strokeStyle = 'rgba(255,215,150,0.1)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 7; i++) {
    const yy = horizonY + (h - horizonY) * Math.pow(i / 7, 1.9);
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(w, yy);
    ctx.stroke();
  }
  for (let k = -4; k <= 4; k++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + k * w * 0.055, horizonY);
    ctx.lineTo(w * 0.5 + k * w * 0.27, h);
    ctx.stroke();
  }

  // Heraldic fluttering banners
  drawWindFlag(ctx, w * 0.15, horizonY + 14, h * 0.18, wind, t, '#B91C1C', '#FBBF24');
  drawWindFlag(ctx, w * 0.85, horizonY + 14, h * 0.18, wind, t, '#B91C1C', '#FBBF24');
}

// Draw Grand Mahogany Darts Club
function drawMahoganyClubBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  boardR: number
) {
  const wood = getWoodGrainTexture();
  const pat = ctx.createPattern(wood, 'repeat');
  ctx.fillStyle = pat || '#2C140C';
  ctx.fillRect(0, 0, w, h);

  // Warm wood molding wainscoting lines
  ctx.strokeStyle = 'rgba(230,179,90,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Overhead brass cabinet pendant spotlight
  const spot = ctx.createRadialGradient(cx, cy - boardR * 0.18, boardR * 0.15, cx, cy, Math.max(w, h) * 0.72);
  spot.addColorStop(0, 'rgba(255,228,170,0.34)');
  spot.addColorStop(0.32, 'rgba(180,100,40,0.14)');
  spot.addColorStop(0.7, 'rgba(10,4,2,0.55)');
  spot.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // Ornate mahogany backing frame shadow behind dartboard
  const framePad = boardR * 1.48;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(cx - framePad + 8, cy - framePad + 14, framePad * 2, framePad * 2, 22);
  ctx.fill();

  const cabGrad = ctx.createLinearGradient(cx - framePad, cy - framePad, cx + framePad, cy + framePad);
  cabGrad.addColorStop(0, '#3C1B0E');
  cabGrad.addColorStop(0.5, '#1D0C06');
  cabGrad.addColorStop(1, '#31150A');
  ctx.fillStyle = cabGrad;
  ctx.strokeStyle = 'rgba(230,179,90,0.48)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - framePad, cy - framePad, framePad * 2, framePad * 2, 20);
  ctx.fill();
  ctx.stroke();

  // Soft brushed brass corner brackets
  ctx.fillStyle = '#E6B35A';
  for (const [bx, by] of [
    [cx - framePad + 10, cy - framePad + 10],
    [cx + framePad - 10, cy - framePad + 10],
    [cx - framePad + 10, cy + framePad - 10],
    [cx + framePad - 10, cy + framePad - 10],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Draw swaying silk flag reflecting live wind speed & direction
function drawWindFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  poleH: number,
  wind: WindState,
  t: number,
  colorA: string,
  colorB: string
) {
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, groundY + 12);
  ctx.lineTo(x, groundY - poleH);
  ctx.stroke();

  // Finial ball
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(x, groundY - poleH, 3.2, 0, Math.PI * 2);
  ctx.fill();

  const dir = wind.vx >= 0 ? 1 : -1;
  const strength = Math.min(1, Math.abs(wind.vx) / 6.0);
  const flagLen = 20 + strength * 30;
  const flutter = Math.sin(t * (3.2 + strength * 6.5)) * (3 + strength * 6);
  const droop = (1 - strength) * 14;

  const topY = groundY - poleH + 3;
  const h = 18;
  ctx.fillStyle = colorA;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.quadraticCurveTo(x + dir * flagLen * 0.5, topY + flutter * 0.6 + droop * 0.4, x + dir * flagLen, topY + flutter + droop);
  ctx.lineTo(x + dir * flagLen * 0.88, topY + h * 0.5 + flutter + droop);
  ctx.lineTo(x + dir * flagLen, topY + h + flutter + droop);
  ctx.quadraticCurveTo(x + dir * flagLen * 0.5, topY + h - flutter * 0.4 + droop * 0.4, x, topY + h);
  ctx.closePath();
  ctx.fill();

  // Gold/contrast stripe
  ctx.strokeStyle = colorB;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, topY + h * 0.5);
  ctx.quadraticCurveTo(x + dir * flagLen * 0.45, topY + h * 0.5 + flutter * 0.5 + droop * 0.4, x + dir * flagLen * 0.86, topY + h * 0.5 + flutter + droop);
  ctx.stroke();
}

// Offscreen-cached Luxury Velvet FITA 10-Ring Target Face for silky 60fps
let cachedVelvetTargetCanvas: HTMLCanvasElement | null = null;

function getVelvetTargetCanvas(): HTMLCanvasElement {
  if (cachedVelvetTargetCanvas) return cachedVelvetTargetCanvas;

  const size = 640;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const buttR = size * 0.48;
  const rFace = size * 0.425;

  // Thick woven straw buttress backing with coiled texture
  const straw = ctx.createRadialGradient(cx - buttR * 0.24, cy - buttR * 0.28, buttR * 0.2, cx, cy, buttR);
  straw.addColorStop(0, '#E3B96A');
  straw.addColorStop(0.68, '#A97834');
  straw.addColorStop(0.92, '#6A461C');
  straw.addColorStop(1, '#3E260C');
  ctx.fillStyle = straw;
  ctx.beginPath();
  ctx.arc(cx, cy, buttR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle woven concentric straw coils
  ctx.save();
  ctx.strokeStyle = 'rgba(54,32,8,0.32)';
  ctx.lineWidth = 1.6;
  for (let rr = rFace + 4; rr < buttR - 2; rr += 5.5) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Outer braided leather/brass trim strap around target rim
  ctx.strokeStyle = '#D4A843';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, rFace + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,210,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, rFace + 1.5, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Rich velvet-shaded FITA 10-ring palette
  const rings: Array<{r: number; inner: string; outer: string; stroke: string; label?: string; textColor?: string}> = [
    {r: 1.0, inner: '#F8FAFC', outer: '#D5DEE8', stroke: '#94A3B8', label: '1', textColor: '#475569'}, // Pearl white
    {r: 0.9, inner: '#FFFFFF', outer: '#DCE4EE', stroke: '#64748B', label: '2', textColor: '#334155'},
    {r: 0.8, inner: '#273142', outer: '#0F172A', stroke: '#475569', label: '3', textColor: '#CBD5E1'}, // Obsidian black
    {r: 0.7, inner: '#1E293B', outer: '#090F1D', stroke: '#64748B', label: '4', textColor: '#CBD5E1'},
    {r: 0.6, inner: '#2563EB', outer: '#1E3A8A', stroke: '#60A5FA', label: '5', textColor: '#E0F2FE'}, // Royal blue
    {r: 0.5, inner: '#3B82F6', outer: '#1D4ED8', stroke: '#1E3A8A', label: '6', textColor: '#E0F2FE'},
    {r: 0.4, inner: '#E11D48', outer: '#881337', stroke: '#FDA4AF', label: '7', textColor: '#FFE4E6'}, // Crimson velvet
    {r: 0.3, inner: '#DC2626', outer: '#7F1D1D', stroke: '#991B1B', label: '8', textColor: '#FFE4E6'},
    {r: 0.2, inner: '#FDE047', outer: '#CA8A04', stroke: '#854D0E', label: '9', textColor: '#422006'}, // Radiant gold
    {r: 0.1, inner: '#FEF08A', outer: '#EAB308', stroke: '#713F12'}, // Gold 10 bullseye
  ];

  for (const ring of rings) {
    const rr = rFace * ring.r;
    const g = ctx.createRadialGradient(cx - rr * 0.22, cy - rr * 0.28, rr * 0.08, cx, cy, rr);
    g.addColorStop(0, ring.inner);
    g.addColorStop(1, ring.outer);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.fill();

    // Subtle beveled ring separator for velvet depth
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 0.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ring.stroke;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Tactile woven velvet micro-grain overlay clipped to target face
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rFace, 0, Math.PI * 2);
  ctx.clip();
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * rFace;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(px, py, 1.5, 1.5);
  }
  // Fine radial velvet sheen rays
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * rFace, cy + Math.sin(a) * rFace);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp subtle ring value numbers along horizontal axis (left/right)
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const ring = rings[i];
    if (!ring.label) continue;
    const midR = rFace * (ring.r - 0.05);
    ctx.fillStyle = ring.textColor ?? '#F8FAFC';
    ctx.globalAlpha = 0.72;
    ctx.fillText(ring.label, cx, cy - midR);
    ctx.fillText(ring.label, cx, cy + midR);
  }
  ctx.globalAlpha = 1;

  // Inner X-10 gleaming gold bullseye ring + crosshair
  const xR = rFace * 0.052;
  const xGrad = ctx.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, xR * 1.4);
  xGrad.addColorStop(0, '#FFFFFF');
  xGrad.addColorStop(0.35, '#FEF08A');
  xGrad.addColorStop(1, '#CA8A04');
  ctx.fillStyle = xGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, xR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(113,63,18,0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, xR, 0, Math.PI * 2);
  ctx.moveTo(cx - 6, cy);
  ctx.lineTo(cx + 6, cy);
  ctx.moveTo(cx, cy - 6);
  ctx.lineTo(cx, cy + 6);
  ctx.stroke();

  // Corner brass anchor pins securing velvet target face onto straw buttress
  const pinAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  for (const pa of pinAngles) {
    const px = cx + Math.cos(pa) * (rFace + 10);
    const py = cy + Math.sin(pa) * (rFace + 10);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(px + 1, py + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#713F12';
    ctx.beginPath();
    ctx.arc(px, py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dramatic overhead studio softbox reflection across entire board
  const sheen = ctx.createRadialGradient(cx - rFace * 0.28, cy - rFace * 0.38, 12, cx, cy, rFace * 1.15);
  sheen.addColorStop(0, 'rgba(255,252,235,0.22)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.26)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, rFace, 0, Math.PI * 2);
  ctx.fill();

  cachedVelvetTargetCanvas = c;
  return c;
}

// Draw Olympic FITA 10-Ring Luxury Velvet Target + Carved Oak A-Frame Stand
function drawOlympicTarget(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  radius: number,
  theme: ArenaThemeId
) {
  ctx.save();

  // Deep grounded oval contact shadow beneath stand
  const groundGrad = ctx.createRadialGradient(tx, ty + radius * 1.5, radius * 0.15, tx, ty + radius * 1.5, radius * 1.28);
  groundGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
  groundGrad.addColorStop(0.6, 'rgba(0,0,0,0.26)');
  groundGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(tx, ty + radius * 1.5, radius * 1.28, radius * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Carved oak/mahogany A-frame stand legs with edge highlights
  const legMain = theme === 'castle' ? '#5C3216' : '#432B1D';
  const legHi = theme === 'castle' ? '#92542A' : '#7C5338';
  const lw = Math.max(7, radius * 0.125);
  ctx.lineCap = 'round';

  // Back center support leg
  ctx.strokeStyle = '#24160E';
  ctx.lineWidth = lw * 0.85;
  ctx.beginPath();
  ctx.moveTo(tx, ty + radius * 0.1);
  ctx.lineTo(tx, ty + radius * 1.46);
  ctx.stroke();

  // Crossbar connecting A-frame legs
  ctx.strokeStyle = legMain;
  ctx.lineWidth = lw * 0.72;
  ctx.beginPath();
  ctx.moveTo(tx - radius * 0.68, ty + radius * 1.12);
  ctx.lineTo(tx + radius * 0.68, ty + radius * 1.12);
  ctx.stroke();

  // Side legs (shadow + main + warm highlight strip)
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = legMain;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(tx + dir * radius * 0.46, ty + radius * 0.22);
    ctx.lineTo(tx + dir * radius * 0.92, ty + radius * 1.54);
    ctx.stroke();

    ctx.strokeStyle = legHi;
    ctx.lineWidth = lw * 0.26;
    ctx.beginPath();
    ctx.moveTo(tx + dir * radius * 0.44, ty + radius * 0.24);
    ctx.lineTo(tx + dir * radius * 0.89, ty + radius * 1.50);
    ctx.stroke();

    // Brass bolt caps
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(tx + dir * radius * 0.66, ty + radius * 1.12, Math.max(2.2, radius * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw cached velvet target face with deep radial studio drop shadow (zero shadowBlur)
  const drawSize = (radius / 0.425) * 1.0;
  ctx.save();
  const targetShadow = ctx.createRadialGradient(
    tx,
    ty + radius * 0.12,
    radius * 0.65,
    tx,
    ty + radius * 0.12,
    radius * 1.24
  );
  targetShadow.addColorStop(0, 'rgba(0,0,0,0.52)');
  targetShadow.addColorStop(0.68, 'rgba(0,0,0,0.22)');
  targetShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = targetShadow;
  ctx.beginPath();
  ctx.arc(tx, ty + radius * 0.12, radius * 1.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(getVelvetTargetCanvas(), tx - drawSize / 2, ty - drawSize / 2, drawSize, drawSize);
  ctx.restore();

  ctx.restore();
}

// Draw Stuck Arrows / Darts embedded in the target with realistic decaying wobble
function drawStuckProjectiles(
  ctx: CanvasRenderingContext2D,
  list: StuckProjectile[],
  tx: number,
  ty: number,
  worldToPx: number,
  isDartsFace: boolean,
  elapsedSec: number
) {
  for (const s of list) {
    const px = tx + s.targetX * worldToPx;
    const py = ty - s.targetY * worldToPx;
    const age = Math.max(0, elapsedSec - s.embeddedAt);
    const wobble = age < 0.7 ? Math.sin(age * 42 + s.wobblePhase) * s.wobbleAmp * Math.exp(-age * 4.5) : 0;

    ctx.save();
    ctx.translate(px, py);

    // Contact shadow cast diagonally on target face
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = isDartsFace ? 2.8 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(isDartsFace ? 16 : 26, isDartsFace ? 18 : 22);
    ctx.stroke();

    if (isDartsFace) {
      const skin = DART_SKINS[s.dartSkin];
      const len = Math.max(26, worldToPx * 0.048);
      ctx.rotate(-0.42 + wobble);
      // Steel needle tip shadow dot
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Barrel
      ctx.strokeStyle = skin.barrelColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, len * 0.55);
      ctx.stroke();
      ctx.strokeStyle = skin.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, len * 0.22);
      ctx.lineTo(0, len * 0.42);
      ctx.stroke();
      // Shaft
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, len * 0.55);
      ctx.lineTo(0, len * 0.92);
      ctx.stroke();
      // Flights (X-wing top view)
      ctx.fillStyle = skin.flightColor;
      ctx.beginPath();
      ctx.moveTo(0, len * 0.72);
      ctx.lineTo(-9, len * 1.08);
      ctx.lineTo(0, len * 0.98);
      ctx.lineTo(9, len * 1.08);
      ctx.closePath();
      ctx.fill();
    } else {
      const skin = ARROW_SKINS[s.arrowSkin];
      const len = Math.max(26, worldToPx * 0.145);
      ctx.rotate(s.angleZ + wobble);
      // Shaft sticking out from point
      ctx.strokeStyle = skin.shaftColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, len);
      ctx.stroke();
      // Glowing accent glow for special arrows
      if (skin.trailType !== 'air') {
        ctx.strokeStyle = skin.trailColor;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, len * 0.85);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Feathers (Fletching)
      ctx.fillStyle = skin.fletchColorA;
      ctx.beginPath();
      ctx.moveTo(0, len * 0.78);
      ctx.lineTo(-7, len * 0.98);
      ctx.lineTo(0, len * 0.94);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skin.fletchColorB;
      ctx.beginPath();
      ctx.moveTo(0, len * 0.78);
      ctx.lineTo(7, len * 0.98);
      ctx.lineTo(0, len * 0.94);
      ctx.closePath();
      ctx.fill();
      // Nock tip
      ctx.fillStyle = s.playerColor;
      ctx.beginPath();
      ctx.arc(0, len, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// Draw 3D parabolic flying Arrow / Dart with luminous aerodynamic trail
function drawActiveProjectile(
  ctx: CanvasRenderingContext2D,
  proj: ActiveProjectile,
  cx: number,
  cy: number,
  worldToPx: number,
  targetOffsetX: number,
  targetOffsetY: number,
  w: number,
  h: number,
  bulletTimeFactor: number
) {
  const isDarts = proj.mode === 'darts';
  const progress = Math.min(1, proj.age / Math.max(0.05, proj.expectedDuration));

  // Project a 3D flight point (0 = bottom-center shooter foreground, 1 = target plane)
  const mapPoint = (wx: number, wy: number, p01: number) => {
    const startX = w * 0.5;
    const startY = h * 0.84;
    const endX = cx + (wx + targetOffsetX) * worldToPx;
    const endY = cy - (wy + targetOffsetY) * worldToPx;
    const arcLift = Math.sin(p01 * Math.PI) * (isDarts ? h * 0.065 : h * 0.115);
    const persp = Math.pow(p01, 0.86);
    return {
      x: startX + (endX - startX) * persp,
      y: startY + (endY - startY) * persp - arcLift,
      scale: 1.85 - persp * (1.28 - bulletTimeFactor * 0.35),
    };
  };

  // Trail ribbon
  const trailType = isDarts ? DART_SKINS[proj.dartSkin].trailType : ARROW_SKINS[proj.arrowSkin].trailType;
  const trailColor = isDarts ? DART_SKINS[proj.dartSkin].trailColor : ARROW_SKINS[proj.arrowSkin].trailColor;

  if (proj.prevPositions.length > 1) {
    ctx.save();
    for (let i = 1; i < proj.prevPositions.length; i++) {
      const a = proj.prevPositions[i - 1];
      const b = proj.prevPositions[i];
      const pA = mapPoint(a.x, a.y, a.z / proj.distanceM);
      const pB = mapPoint(b.x, b.y, b.z / proj.distanceM);
      const alpha = (i / proj.prevPositions.length) * (trailType === 'air' ? 0.45 : 0.88);
      ctx.strokeStyle =
        trailType === 'fire'
          ? i > proj.prevPositions.length * 0.6
            ? `rgba(254,240,138,${alpha})`
            : `rgba(249,115,22,${alpha})`
          : trailType === 'neon'
            ? i % 2 === 0
              ? `rgba(34,211,238,${alpha})`
              : `rgba(232,121,249,${alpha})`
            : trailColor;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.5, (trailType === 'air' ? 3 : 8) * (i / proj.prevPositions.length) * pB.scale * 0.65);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Head + angled flying shaft/flights
  const head = mapPoint(proj.x, proj.y, progress);
  const tail = mapPoint(
    proj.x - (proj.vx * 0.045),
    proj.y - (proj.vy * 0.045),
    Math.max(0, progress - 0.14)
  );
  const ang = Math.atan2(head.y - tail.y, head.x - tail.x);

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(ang);
  const s = Math.max(0.55, head.scale);

  if (isDarts) {
    const skin = DART_SKINS[proj.dartSkin];
    // Layered glow halo for special dart skins (zero shadowBlur)
    if (skin.trailType !== 'air') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = skin.trailColor;
      ctx.beginPath();
      ctx.ellipse(-20 * s, 0, 22 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = skin.barrelColor;
    ctx.beginPath();
    ctx.ellipse(-18 * s, 0, 14 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.flightColor;
    ctx.beginPath();
    ctx.moveTo(-30 * s, 0);
    ctx.lineTo(-48 * s, -12 * s);
    ctx.lineTo(-42 * s, 0);
    ctx.lineTo(-48 * s, 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-6 * s, -2 * s);
    ctx.lineTo(-6 * s, 2 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    const skin = ARROW_SKINS[proj.arrowSkin];
    if (skin.trailType !== 'air') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = skin.trailColor;
      ctx.lineWidth = Math.max(8, 12 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-56 * s, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = skin.shaftColor;
    ctx.lineWidth = Math.max(2, 3.8 * s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-56 * s, 0);
    ctx.stroke();

    // Steel broadhead tip
    ctx.fillStyle = skin.tipColor;
    ctx.beginPath();
    ctx.moveTo(8 * s, 0);
    ctx.lineTo(-6 * s, -4 * s);
    ctx.lineTo(-6 * s, 4 * s);
    ctx.closePath();
    ctx.fill();

    // Fletching feathers
    ctx.fillStyle = skin.fletchColorA;
    ctx.beginPath();
    ctx.moveTo(-40 * s, 0);
    ctx.lineTo(-62 * s, -11 * s);
    ctx.lineTo(-55 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = skin.fletchColorB;
    ctx.beginPath();
    ctx.moveTo(-40 * s, 0);
    ctx.lineTo(-62 * s, 11 * s);
    ctx.lineTo(-55 * s, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Draw Luxury First-Person Front-Facing Sculpted Mahogany-and-Gold Recurve Bow
// Positioned cleanly at bottom-center with symmetrical carbon-gloss bending limbs
// and a straight 3D crimson-and-gold arrow aligned directly toward the reticle.
function drawFirstPersonBow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ArcheryRenderState,
  aimPxX: number,
  aimPxY: number
) {
  const skin = BOW_SKINS[state.bowSkin];
  const arrowSkin = ARROW_SKINS[state.arrowSkin];
  const tension = state.drawTension; // 0..1

  // True bottom-center anchor aligned straight forward toward the target
  const bowScale = Math.min(w * 0.00215, h * 0.00225);
  const centerX = w * 0.5 + (aimPxX - w * 0.5) * 0.14 + state.swayX * 10;
  const centerY = h * 0.875 + Math.min(18, Math.max(-18, (aimPxY - h * 0.42) * 0.055)) + tension * 12 * bowScale + state.swayY * 8;

  // Symmetrical recurve limb geometry (horizontal wings left/right bending symmetrically backward when drawn)
  const wingHalfSpan = Math.min(w * 0.41, 232 * bowScale);
  const limbBackBend = tension * 46 * bowScale; // symmetrical pull-back toward shooter
  const limbInwardPull = tension * 18 * bowScale;
  const tipX = wingHalfSpan - limbInwardPull;
  const tipY = 16 * bowScale + limbBackBend;
  const stringNockY = 22 * bowScale + tension * 86 * bowScale; // straight down center line

  // Choose rich mahogany/gold default look while honoring unlocked bow skins
  const isClassic = state.bowSkin === 'maple';
  const riserDark = isClassic ? '#3B180A' : skin.riserPrimary;
  const riserMid = isClassic ? '#7C3216' : skin.riserPrimary;
  const riserHi = isClassic ? '#B45328' : skin.riserAccent;
  const goldTrim = isClassic ? '#F5C451' : skin.riserAccent;
  const limbCarbon = isClassic ? '#111827' : skin.limbPrimary;
  const limbGloss = isClassic ? '#475569' : skin.limbAccent;

  ctx.save();
  ctx.translate(centerX, centerY);

  // Soft grounded shadow halo beneath the bow limbs
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.48)';
  ctx.lineWidth = Math.max(12, 20 * bowScale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-tipX, tipY + 10 * bowScale);
  ctx.quadraticCurveTo(0, -10 * bowScale, tipX, tipY + 10 * bowScale);
  ctx.stroke();
  ctx.restore();

  // 1. Taut Symmetrical V-Bowstring anchored to left & right bent limb tips
  ctx.save();
  if (tension > 0.72) {
    ctx.strokeStyle = 'rgba(253,224,71,0.34)';
    ctx.lineWidth = Math.max(4.4, 6.2 * bowScale);
    ctx.beginPath();
    ctx.moveTo(-tipX + 4 * bowScale, tipY);
    ctx.lineTo(0, stringNockY);
    ctx.lineTo(tipX - 4 * bowScale, tipY);
    ctx.stroke();
  }
  ctx.strokeStyle = skin.stringColor;
  ctx.lineWidth = Math.max(1.6, 2.5 * bowScale);
  ctx.beginPath();
  ctx.moveTo(-tipX + 4 * bowScale, tipY);
  ctx.lineTo(0, stringNockY);
  ctx.lineTo(tipX - 4 * bowScale, tipY);
  ctx.stroke();
  ctx.restore();

  // 2. Symmetrical Carbon-Gloss Recurve Limbs (Left & Right)
  for (const dir of [-1, 1]) {
    const startX = dir * 48 * bowScale;
    const startY = -4 * bowScale;
    const cpX = dir * wingHalfSpan * 0.54;
    const cpY = -28 * bowScale + limbBackBend * 0.24;
    const endX = dir * tipX;
    const endY = tipY;

    // Outer limb body (carbon-gloss dark core)
    ctx.strokeStyle = limbCarbon;
    ctx.lineWidth = Math.max(8, 15 * bowScale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(cpX, cpY, endX, endY);
    ctx.stroke();

    // Specular carbon-gloss sheen strip along upper bevel
    ctx.strokeStyle = limbGloss;
    ctx.lineWidth = Math.max(2.5, 4.6 * bowScale);
    ctx.beginPath();
    ctx.moveTo(startX, startY - 3 * bowScale);
    ctx.quadraticCurveTo(cpX, cpY - 3.5 * bowScale, endX - dir * 6 * bowScale, endY - 2.5 * bowScale);
    ctx.stroke();

    // Thin 24K gold pinstripe running down the center of each limb
    ctx.strokeStyle = goldTrim;
    ctx.lineWidth = Math.max(1.2, 1.9 * bowScale);
    ctx.beginPath();
    ctx.moveTo(startX + dir * 10 * bowScale, startY - 1 * bowScale);
    ctx.quadraticCurveTo(cpX, cpY - 0.5 * bowScale, endX - dir * 14 * bowScale, endY - 0.5 * bowScale);
    ctx.stroke();

    // Sculpted brass limb-pocket ferrule joining riser to limb
    ctx.fillStyle = goldTrim;
    ctx.beginPath();
    ctx.roundRect(
      dir > 0 ? startX - 8 * bowScale : startX - 8 * bowScale,
      startY - 9 * bowScale,
      16 * bowScale,
      18 * bowScale,
      4 * bowScale
    );
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.roundRect(
      startX - 5 * bowScale,
      startY - 7 * bowScale,
      10 * bowScale,
      4 * bowScale,
      2 * bowScale
    );
    ctx.fill();

    // Brass nock tip cap at end of each limb
    ctx.fillStyle = goldTrim;
    ctx.beginPath();
    ctx.arc(endX, endY, Math.max(3.5, 6.2 * bowScale), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(endX, endY, Math.max(1.6, 2.5 * bowScale), 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Sculpted Mahogany-and-Gold Center Riser Bridge
  const riserGrad = ctx.createLinearGradient(-58 * bowScale, -16 * bowScale, 58 * bowScale, 16 * bowScale);
  riserGrad.addColorStop(0, riserDark);
  riserGrad.addColorStop(0.28, riserMid);
  riserGrad.addColorStop(0.5, riserHi);
  riserGrad.addColorStop(0.72, riserMid);
  riserGrad.addColorStop(1, riserDark);

  ctx.fillStyle = riserGrad;
  ctx.beginPath();
  ctx.moveTo(-54 * bowScale, -12 * bowScale);
  ctx.quadraticCurveTo(0, -24 * bowScale, 54 * bowScale, -12 * bowScale);
  ctx.lineTo(54 * bowScale, 6 * bowScale);
  ctx.quadraticCurveTo(0, 18 * bowScale, -54 * bowScale, 6 * bowScale);
  ctx.closePath();
  ctx.fill();

  // Polished gold bezel trim around sculpted riser
  ctx.strokeStyle = goldTrim;
  ctx.lineWidth = Math.max(1.6, 2.6 * bowScale);
  ctx.stroke();

  // Subtle wood-grain & specular center highlight across riser
  ctx.strokeStyle = 'rgba(255,244,214,0.32)';
  ctx.lineWidth = Math.max(1.2, 2.2 * bowScale);
  ctx.beginPath();
  ctx.moveTo(-40 * bowScale, -7 * bowScale);
  ctx.quadraticCurveTo(0, -16 * bowScale, 40 * bowScale, -7 * bowScale);
  ctx.stroke();

  // Stitched dark leather center hand grip cradle
  ctx.fillStyle = skin.gripColor;
  ctx.beginPath();
  ctx.roundRect(-14 * bowScale, -16 * bowScale, 28 * bowScale, 32 * bowScale, 7 * bowScale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,196,81,0.55)';
  ctx.lineWidth = Math.max(1, 1.5 * bowScale);
  ctx.stroke();

  // Subtle arrow shelf brass groove centered at x = 0
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-4.5 * bowScale, -18 * bowScale, 9 * bowScale, 20 * bowScale, 3 * bowScale);
  ctx.fill();
  ctx.strokeStyle = goldTrim;
  ctx.lineWidth = Math.max(1, 1.4 * bowScale);
  ctx.stroke();

  // Live Wind-Drift Silk Ribbon tied to the left riser arm
  const wDir = state.wind.vx >= 0 ? 1 : -1;
  const wPow = Math.min(1, Math.abs(state.wind.vx) / 6.0);
  const ribLen = 28 * bowScale + wPow * 48 * bowScale;
  const flutter = Math.sin(state.elapsedSec * (5 + wPow * 9)) * (4 + wPow * 9) * bowScale;
  ctx.strokeStyle = Math.abs(state.wind.vx) < 0.25 ? '#94A3B8' : state.wind.vx > 0 ? '#38BDF8' : '#FB923C';
  ctx.lineWidth = Math.max(2.5, 4.4 * bowScale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42 * bowScale, -10 * bowScale);
  ctx.quadraticCurveTo(
    -42 * bowScale + wDir * ribLen * 0.5,
    -10 * bowScale + (1 - wPow) * 16 * bowScale + flutter,
    -42 * bowScale + wDir * ribLen,
    -4 * bowScale + (1 - wPow) * 26 * bowScale - flutter * 0.5
  );
  ctx.stroke();

  // 4. Straight 3D Nocked Arrow Aligned Directly Along the Center Aiming Line
  if (!state.activeProjectile) {
    // Point cleanly straight forward with subtle angle toward crosshair
    const aimDeltaX = Math.max(-0.22, Math.min(0.22, (aimPxX - centerX) / Math.max(1, h * 0.85)));
    ctx.save();
    ctx.rotate(aimDeltaX * 0.55);

    const arrowLen = Math.max(142, 186 * bowScale);
    const tipEndY = stringNockY - arrowLen;

    // Grounded arrow shadow on shelf
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = Math.max(4, 6.2 * bowScale);
    ctx.beginPath();
    ctx.moveTo(2 * bowScale, stringNockY + 2 * bowScale);
    ctx.lineTo(2 * bowScale, tipEndY + 10 * bowScale);
    ctx.stroke();

    // Glowing trail aura when drawn with special arrow skin (zero shadowBlur)
    if (arrowSkin.trailType !== 'air' && tension > 0.22) {
      ctx.save();
      ctx.globalAlpha = 0.24 + tension * 0.16;
      ctx.strokeStyle = arrowSkin.trailColor;
      ctx.lineWidth = Math.max(9, (12 + tension * 8) * bowScale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, stringNockY);
      ctx.lineTo(0, tipEndY + 14 * bowScale);
      ctx.stroke();
      ctx.restore();
    }

    // Sleek straight carbon/hardwood arrow shaft
    const shaftGrad = ctx.createLinearGradient(-3.5 * bowScale, 0, 3.5 * bowScale, 0);
    shaftGrad.addColorStop(0, '#1E293B');
    shaftGrad.addColorStop(0.42, arrowSkin.shaftColor);
    shaftGrad.addColorStop(0.68, '#FFFFFF');
    shaftGrad.addColorStop(1, '#0F172A');
    ctx.strokeStyle = shaftGrad;
    ctx.lineWidth = Math.max(3.6, 5.8 * bowScale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, stringNockY);
    ctx.lineTo(0, tipEndY + 14 * bowScale);
    ctx.stroke();

    // Subtle brass arrow collar behind broadhead
    ctx.fillStyle = goldTrim;
    ctx.fillRect(-3.8 * bowScale, tipEndY + 12 * bowScale, 7.6 * bowScale, 6 * bowScale);

    // Gleaming faceted steel broadhead arrowhead pointing straight forward
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(0, tipEndY - 12 * bowScale);
    ctx.lineTo(-9.5 * bowScale, tipEndY + 13 * bowScale);
    ctx.lineTo(0, tipEndY + 8 * bowScale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, tipEndY - 12 * bowScale);
    ctx.lineTo(9.5 * bowScale, tipEndY + 13 * bowScale);
    ctx.lineTo(0, tipEndY + 8 * bowScale);
    ctx.closePath();
    ctx.fill();

    // Central steel blade ridge
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = Math.max(1, 1.4 * bowScale);
    ctx.beginPath();
    ctx.moveTo(0, tipEndY - 12 * bowScale);
    ctx.lineTo(0, tipEndY + 8 * bowScale);
    ctx.stroke();

    // 3D Crimson-and-Gold Fletching Feathers at rear nock
    const fletchBotY = stringNockY - 6 * bowScale;
    const fletchTopY = stringNockY - 48 * bowScale;
    const fColA = state.arrowSkin === 'classic' ? '#DC2626' : arrowSkin.fletchColorA;
    const fColB = state.arrowSkin === 'classic' ? '#F5C451' : arrowSkin.fletchColorB;

    // Left crimson feather vane
    const leftGrad = ctx.createLinearGradient(-16 * bowScale, fletchTopY, 0, fletchBotY);
    leftGrad.addColorStop(0, fColA);
    leftGrad.addColorStop(0.85, '#7F1D1D');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(-2 * bowScale, fletchTopY);
    ctx.quadraticCurveTo(-18 * bowScale, fletchTopY + 14 * bowScale, -16 * bowScale, fletchBotY - 2 * bowScale);
    ctx.lineTo(-2 * bowScale, fletchBotY);
    ctx.closePath();
    ctx.fill();

    // Right crimson feather vane
    const rightGrad = ctx.createLinearGradient(0, fletchTopY, 16 * bowScale, fletchBotY);
    rightGrad.addColorStop(0, '#EF4444');
    rightGrad.addColorStop(0.85, fColA);
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(2 * bowScale, fletchTopY);
    ctx.quadraticCurveTo(18 * bowScale, fletchTopY + 14 * bowScale, 16 * bowScale, fletchBotY - 2 * bowScale);
    ctx.lineTo(2 * bowScale, fletchBotY);
    ctx.closePath();
    ctx.fill();

    // Gold fletching edge trim
    ctx.strokeStyle = fColB;
    ctx.lineWidth = Math.max(1.1, 1.8 * bowScale);
    ctx.beginPath();
    ctx.moveTo(-2 * bowScale, fletchTopY);
    ctx.quadraticCurveTo(-17 * bowScale, fletchTopY + 14 * bowScale, -15 * bowScale, fletchBotY - 3 * bowScale);
    ctx.moveTo(2 * bowScale, fletchTopY);
    ctx.quadraticCurveTo(17 * bowScale, fletchTopY + 14 * bowScale, 15 * bowScale, fletchBotY - 3 * bowScale);
    ctx.stroke();

    // Top 3D gold center cock-feather spine
    ctx.fillStyle = fColB;
    ctx.beginPath();
    ctx.roundRect(-2.4 * bowScale, fletchTopY + 1 * bowScale, 4.8 * bowScale, fletchBotY - fletchTopY - 2 * bowScale, 2.4 * bowScale);
    ctx.fill();

    // Polished gold arrow nock gripping the bowstring
    ctx.fillStyle = goldTrim;
    ctx.beginPath();
    ctx.arc(0, stringNockY, Math.max(3, 5 * bowScale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// Draw First-Person 3D Poised Dart Barrel centered cleanly at bottom-center
function drawFirstPersonDart(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ArcheryRenderState,
  aimPxX: number,
  aimPxY: number
) {
  if (state.activeProjectile) return;
  const skin = DART_SKINS[state.dartSkin];
  const tension = state.drawTension;
  const x = w * 0.5 + (aimPxX - w * 0.5) * 0.16 + state.swayX * 10;
  const y = h * 0.87 + (aimPxY - h * 0.5) * 0.08 + tension * 26 + state.swayY * 8;
  const ang = Math.atan2(aimPxY - y, aimPxX - x);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const s = Math.min(w, h) * 0.0022;

  // Metallic needle point
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = Math.max(2, 3.2 * s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(48 * s, 0);
  ctx.stroke();

  // Knurled metallic dart barrel
  const barrelGrad = ctx.createLinearGradient(0, -10 * s, 0, 10 * s);
  barrelGrad.addColorStop(0, '#FFFFFF');
  barrelGrad.addColorStop(0.35, skin.barrelColor);
  barrelGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = barrelGrad;
  ctx.beginPath();
  ctx.ellipse(-28 * s, 0, 34 * s, 9.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Accent knurl bands
  ctx.strokeStyle = skin.accentColor;
  ctx.lineWidth = Math.max(2, 3.2 * s);
  for (let bx = -14; bx >= -42; bx -= 10) {
    ctx.beginPath();
    ctx.moveTo(bx * s, -7.5 * s);
    ctx.lineTo(bx * s, 7.5 * s);
    ctx.stroke();
  }

  // Translucent angled flights
  ctx.fillStyle = skin.flightColor;
  ctx.globalAlpha = 0.94;
  ctx.beginPath();
  ctx.moveTo(-64 * s, 0);
  ctx.lineTo(-110 * s, -30 * s);
  ctx.lineTo(-92 * s, 0);
  ctx.lineTo(-110 * s, 30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Draw Razor-Sharp Glowing Sight Reticle — turns Radiant Pulsing Gold when locked on Bullseye!
function drawSightReticle(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  state: ArcheryRenderState
) {
  const skin = BOW_SKINS[state.bowSkin];
  const distToCenter = Math.hypot(
    state.aimX + state.swayX - state.targetOffsetX,
    state.aimY + state.swayY - state.targetOffsetY
  );
  const lockRadius = state.isDartsFace
    ? DARTS_BOARD_OUTER_RADIUS_M * 0.1
    : OLYMPIC_TARGET_RADIUS_M * 0.2;
  const isBullseyeLocked = distToCenter <= lockRadius;

  const baseRadius = state.isDartsFace
    ? 22 - state.drawTension * 8
    : 34 - state.drawTension * 16;
  const pulse = isBullseyeLocked ? Math.sin(state.elapsedSec * 12) * 2.2 : 0;
  const radius = Math.max(10, baseRadius + pulse);

  const color = isBullseyeLocked
    ? '#FDE047'
    : state.isDartsFace
      ? DART_SKINS[state.dartSkin].accentColor
      : state.drawTension > 0.78
        ? '#FDE047'
        : skin.sightColor;

  ctx.save();
  ctx.translate(px, py);

  // Layered glow halo ring (zero shadowBlur)
  ctx.save();
  ctx.globalAlpha = isBullseyeLocked ? 0.34 : state.isDrawing ? 0.25 : 0.16;
  ctx.strokeStyle = color;
  ctx.lineWidth = isBullseyeLocked ? 9 : state.isDrawing ? 6.5 : 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = color;
  ctx.lineWidth = isBullseyeLocked ? 3 : state.isDrawing ? 2.4 : 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Gold target-lock corner brackets when locked onto Bullseye!
  if (isBullseyeLocked) {
    const bR = radius + 9;
    const bLen = 7;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.4;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * (bR - bLen), sy * bR);
        ctx.lineTo(sx * bR, sy * bR);
        ctx.lineTo(sx * bR, sy * (bR - bLen));
        ctx.stroke();
      }
    }
  }

  // Crosshair ticks
  const gap = Math.max(5, radius * 0.42);
  const outer = radius + 8;
  ctx.lineWidth = isBullseyeLocked ? 2.4 : 1.9;
  ctx.beginPath();
  ctx.moveTo(-outer, 0);
  ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0);
  ctx.lineTo(outer, 0);
  ctx.moveTo(0, -outer);
  ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap);
  ctx.lineTo(0, outer);
  ctx.stroke();

  // Center glowing pin
  ctx.fillStyle = isBullseyeLocked ? '#FFFFFF' : color;
  ctx.beginPath();
  ctx.arc(0, 0, isBullseyeLocked ? 3.6 : 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Subtle curved tension progress arc when drawing
  if (state.isDrawing && state.drawTension > 0.03) {
    ctx.strokeStyle = isBullseyeLocked
      ? '#FDE047'
      : state.drawTension > 0.85
        ? '#34D399'
        : '#FACC15';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(14, radius + 12), -Math.PI / 2, -Math.PI / 2 + state.drawTension * Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// Draw Ambient Dust / Ember Motes & Impact Particles
function drawParticlesAndMotes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ArcheryRenderState
) {
  // Drifting ambient dust / golden pollen / embers
  for (const m of state.motes) {
    const mx = ((m.nx + state.wind.vx * 0.008 * state.elapsedSec + Math.sin(state.elapsedSec * 0.7 + m.phase) * 0.015) % 1 + 1) % 1;
    const my = ((m.ny - m.speed * 0.012 * state.elapsedSec) % 1 + 1) % 1;
    const color =
      state.theme === 'castle'
        ? `rgba(254,240,138,${m.alpha})`
        : state.theme === 'club'
          ? `rgba(251,191,36,${m.alpha * 0.85})`
          : `rgba(186,230,253,${m.alpha * 0.75})`;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx * w, my * h, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Impact sparks, bursts, expanding rings & confetti
  for (const p of state.particles) {
    const life01 = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = life01;
    if (p.kind === 'ring') {
      const rr = p.size + (1 - life01) * 58;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, 4 * life01);
      ctx.beginPath();
      ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'confetti') {
      ctx.translate(p.x, p.y);
      ctx.rotate(state.elapsedSec * 6 + p.size);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
    } else {
      const pr = Math.max(1, p.size * life01);
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.save();
        ctx.globalAlpha = life01 * 0.3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pr * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Cinematic Bullet-Time radial speed lines & golden rim vignette
function drawBulletTimeOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bt: number,
  t: number
) {
  if (bt <= 0.04) return;
  ctx.save();
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(180,83,9,${bt * 0.34})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle radial golden slow-mo speed lines
  ctx.strokeStyle = `rgba(253,224,71,${bt * 0.22})`;
  ctx.lineWidth = 1.6;
  const maxR = Math.hypot(w, h) * 0.55;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + t * 0.4;
    const r0 = maxR * (0.48 + ((i * 17) % 10) * 0.025);
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + Math.cos(a) * r0, h * 0.5 + Math.sin(a) * r0);
    ctx.lineTo(w * 0.5 + Math.cos(a) * maxR, h * 0.5 + Math.sin(a) * maxR);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderArcheryScene(
  ctx: CanvasRenderingContext2D,
  state: ArcheryRenderState
): {targetScreenX: number; targetScreenY: number; worldToPx: number} {
  const {width: w, height: h, dpr} = state;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const cam = getCameraParams(state);
  const tx = cam.cx + state.targetOffsetX * cam.worldToPx;
  const ty = cam.cy - state.targetOffsetY * cam.worldToPx;

  // 1. Environment Backdrop
  if (state.theme === 'club') {
    drawMahoganyClubBackground(ctx, w, h, tx, ty, cam.targetRadiusPx);
  } else if (state.theme === 'castle') {
    drawCastleBackground(ctx, w, h, cam.horizonY, state.elapsedSec, state.wind);
  } else {
    drawStadiumBackground(ctx, w, h, cam.horizonY, state.elapsedSec, state.wind, state.distanceM);
  }

  // 2. Target Face (Olympic FITA 10-ring OR Woven Sisal Bristle Dartboard)
  if (state.isDartsFace) {
    const boardImg = getSisalDartboardCanvas();
    const drawDiameter = (cam.targetRadiusPx / 0.365) * 1.0;
    ctx.save();
    const boardR = drawDiameter * 0.5;
    const boardShadow = ctx.createRadialGradient(
      tx,
      ty + boardR * 0.08,
      boardR * 0.72,
      tx,
      ty + boardR * 0.08,
      boardR * 1.18
    );
    boardShadow.addColorStop(0, 'rgba(0,0,0,0.58)');
    boardShadow.addColorStop(0.7, 'rgba(0,0,0,0.22)');
    boardShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = boardShadow;
    ctx.beginPath();
    ctx.arc(tx, ty + boardR * 0.08, boardR * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(boardImg, tx - drawDiameter / 2, ty - drawDiameter / 2, drawDiameter, drawDiameter);
    ctx.restore();
  } else {
    drawOlympicTarget(ctx, tx, ty, cam.targetRadiusPx, state.theme);
  }

  // 3. Embedded arrows/darts (wobbling on impact!)
  drawStuckProjectiles(ctx, state.stuckProjectiles, tx, ty, cam.worldToPx, state.isDartsFace, state.elapsedSec);

  // 4. Flying 3D projectile with luminous aerodynamic trail
  if (state.activeProjectile) {
    drawActiveProjectile(
      ctx,
      state.activeProjectile,
      cam.cx,
      cam.cy,
      cam.worldToPx,
      state.targetOffsetX,
      state.targetOffsetY,
      w,
      h,
      cam.bt
    );
  }

  // 5. Sight Reticle (hidden during flight / non-aim turn)
  const aimPxX = cam.cx + (state.aimX + state.swayX) * cam.worldToPx;
  const aimPxY = cam.cy - (state.aimY + state.swayY) * cam.worldToPx;
  if (state.canAim && !state.activeProjectile) {
    drawSightReticle(ctx, aimPxX, aimPxY, state);
  }

  // 6. First-Person Foreground Bow or Dart Barrel
  if (state.isDartsFace) {
    drawFirstPersonDart(ctx, w, h, state, aimPxX, aimPxY);
  } else {
    drawFirstPersonBow(ctx, w, h, state, aimPxX, aimPxY);
  }

  // 7. Ambient motes & impact particles
  drawParticlesAndMotes(ctx, w, h, state);

  // 8. Bullet-Time slow-mo overlay & subtle impact flash
  drawBulletTimeOverlay(ctx, w, h, cam.bt, state.elapsedSec);
  if (state.hitFlash > 0.01) {
    ctx.fillStyle = `rgba(254,240,138,${state.hitFlash * 0.25})`;
    ctx.fillRect(0, 0, w, h);
  }

  return {
    targetScreenX: cam.cx,
    targetScreenY: cam.cy,
    worldToPx: cam.worldToPx,
  };
}
