import type {CueSkinDef, DiamondSightStyle, FeltThemeDef} from './poolCosmetics';
import {
  BALL_R,
  BALL_STYLES,
  FOOT_SPOT_X,
  HEAD_STRING_X,
  L_SHAPE_CUTOUT,
  OUTER_H,
  OUTER_W,
  TABLE_BOTTOM,
  TABLE_CENTER_Y,
  TABLE_H,
  TABLE_LEFT,
  TABLE_RIGHT,
  TABLE_TOP,
  TABLE_W,
  computeAimPreview,
  getActivePockets,
  identityMat3,
} from './poolEngine';
import type {LaserWall, Mat3, PoolBall, PoolSpin, PoolVariant, TableShape} from './poolEngine';

export interface PoolParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'ring' | 'confetti' | 'starburst';
  rot?: number;
  vRot?: number;
}

export interface BallTrailPoint {
  x: number;
  y: number;
  speed: number;
}

export interface RailPulse {
  side: 'left' | 'right' | 'top' | 'bottom';
  pos: number;
  life: number;
  maxLife: number;
}

export interface FloatingTextFX {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

const tableCache = new Map<string, HTMLCanvasElement>();

function drawDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
}

// Deterministic pseudo-random helper for woven felt fiber grain (cached once per theme)
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawDiamondSight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  style: DiamondSightStyle
) {
  // Recessed dark bezel seat
  drawDiamond(ctx, cx, cy, rx + 1.2, ry + 1.2);
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fill();

  const grad = ctx.createRadialGradient(
    cx - rx * 0.25,
    cy - ry * 0.25,
    0.4,
    cx,
    cy,
    Math.max(rx, ry) * 1.15
  );
  if (style === 'brass') {
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.32, '#E5A952');
    grad.addColorStop(0.68, '#B46924');
    grad.addColorStop(1, '#78350F');
  } else if (style === 'gold') {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.28, '#FEF08A');
    grad.addColorStop(0.64, '#F59E0B');
    grad.addColorStop(1, '#92400E');
  } else if (style === 'cyan') {
    grad.addColorStop(0, '#ECFEFF');
    grad.addColorStop(0.38, '#67E8F9');
    grad.addColorStop(0.75, '#0EA5E9');
    grad.addColorStop(1, '#0369A1');
  } else {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.35, '#F8FAFC');
    grad.addColorStop(0.7, '#CBD5E1');
    grad.addColorStop(1, '#94A3B8');
  }

  drawDiamond(ctx, cx, cy, rx, ry);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle =
    style === 'cyan'
      ? 'rgba(186,230,253,0.8)'
      : style === 'gold'
        ? 'rgba(254,249,195,0.85)'
        : style === 'brass'
          ? 'rgba(253,230,138,0.65)'
          : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
}

function getVisualPocketGeom(p: {x: number; y: number; r: number; kind: 'corner' | 'side'}) {
  if (p.kind === 'corner') {
    const drawX = p.x < OUTER_W / 2 ? Math.max(p.x, TABLE_LEFT - 1) : Math.min(p.x, TABLE_RIGHT + 1);
    const drawY = p.y < OUTER_H / 2 ? Math.max(p.y, TABLE_TOP - 1) : Math.min(p.y, TABLE_BOTTOM + 1);
    return {x: drawX, y: drawY, r: p.r * 0.78};
  }
  const drawY = p.y < OUTER_H / 2 ? Math.max(p.y, TABLE_TOP - 4) : Math.min(p.y, TABLE_BOTTOM + 4);
  return {x: p.x, y: drawY, r: p.r * 0.76};
}

export function getCachedTableCanvas(
  theme: FeltThemeDef,
  shape: TableShape = 'rect',
  portraitRotated = false
): HTMLCanvasElement {
  const cacheKey = `${theme.id}_${shape}_${portraitRotated ? 'p' : 'l'}_v6`;
  const existing = tableCache.get(cacheKey);
  if (existing) return existing;

  const pockets = getActivePockets(shape);

  const off = document.createElement('canvas');
  off.width = OUTER_W;
  off.height = OUTER_H;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Ambient arena floor vignette beneath table
  const floorGrad = ctx.createRadialGradient(
    OUTER_W * 0.5,
    OUTER_H * 0.5,
    140,
    OUTER_W * 0.5,
    OUTER_H * 0.5,
    OUTER_W * 0.62
  );
  floorGrad.addColorStop(0, theme.ambientGlow);
  floorGrad.addColorStop(1, theme.ambientBg);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 0, OUTER_W, OUTER_H);

  // Sculpted outer cabinet drop shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.beginPath();
  ctx.roundRect(10, 14, OUTER_W - 18, OUTER_H - 18, 38);
  ctx.fill();
  ctx.restore();

  // Outer carved rosewood / mahogany / walnut rail cabinet
  const railGrad = ctx.createLinearGradient(0, 8, 0, OUTER_H - 8);
  railGrad.addColorStop(0, theme.railTop);
  railGrad.addColorStop(0.18, theme.railMid);
  railGrad.addColorStop(0.55, theme.railMid);
  railGrad.addColorStop(0.86, theme.railDeep);
  railGrad.addColorStop(1, '#0F0704');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(10, 10, OUTER_W - 20, OUTER_H - 20, 36);
  ctx.fillStyle = railGrad;
  ctx.fill();
  ctx.clip();

  // Organic wood grain, brushed gold sheen, or dark brushed titanium finish
  const rng = seededRand(theme.id.length * 9137 + 42);
  if (theme.isGoldFrame) {
    const sheen = ctx.createLinearGradient(0, 10, OUTER_W, OUTER_H - 10);
    sheen.addColorStop(0, 'rgba(255,251,235,0.22)');
    sheen.addColorStop(0.3, 'rgba(251,191,36,0.04)');
    sheen.addColorStop(0.55, 'rgba(254,240,138,0.24)');
    sheen.addColorStop(0.8, 'rgba(180,83,9,0.12)');
    sheen.addColorStop(1, 'rgba(254,243,199,0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(10, 10, OUTER_W - 20, OUTER_H - 20);

    ctx.lineWidth = 0.9;
    for (let y = 14; y < OUTER_H - 14; y += 5) {
      ctx.strokeStyle = y % 10 === 0 ? 'rgba(255,251,235,0.12)' : 'rgba(120,53,15,0.16)';
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(OUTER_W - 10, y);
      ctx.stroke();
    }
  } else if (theme.isCarbon) {
    ctx.lineWidth = 0.85;
    for (let y = 13; y < OUTER_H - 13; y += 4) {
      ctx.strokeStyle = y % 8 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(OUTER_W - 10, y);
      ctx.stroke();
    }
  } else {
    ctx.lineWidth = 1.15;
    for (let y = 12; y < OUTER_H - 12; y += 3.5) {
      const wave = rng() * 6 - 3;
      ctx.strokeStyle = y % 7 === 0 ? 'rgba(0,0,0,0.18)' : theme.railGrain;
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.bezierCurveTo(
        OUTER_W * 0.28,
        y + Math.sin(y * 0.12) * 5 + wave,
        OUTER_W * 0.72,
        y - Math.cos(y * 0.1) * 5 - wave,
        OUTER_W - 10,
        y + wave * 0.5
      );
      ctx.stroke();
    }
  }

  // Dramatic 3D sculpted top rail specular bevel
  const topBevel = ctx.createLinearGradient(0, 10, 0, 34);
  topBevel.addColorStop(0, theme.isGoldFrame ? 'rgba(255,252,232,0.45)' : 'rgba(255,244,214,0.3)');
  topBevel.addColorStop(0.35, 'rgba(255,244,214,0.08)');
  topBevel.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topBevel;
  ctx.fillRect(10, 10, OUTER_W - 20, 24);

  const botBevel = ctx.createLinearGradient(0, OUTER_H - 10, 0, OUTER_H - 34);
  botBevel.addColorStop(0, 'rgba(0,0,0,0.48)');
  botBevel.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = botBevel;
  ctx.fillRect(10, OUTER_H - 34, OUTER_W - 20, 24);

  // Inner rail apron rim highlight separating cabinet from rubber cushions
  ctx.strokeStyle = theme.isNeon ? 'rgba(56,189,248,0.28)' : 'rgba(255,235,190,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(TABLE_LEFT - 17, TABLE_TOP - 17, TABLE_W + 34, TABLE_H + 34, 18);
  ctx.stroke();

  ctx.restore();

  // Outer sleek brushed chrome / titanium / gold / calm cyan molding strip
  const moldGrad = ctx.createLinearGradient(0, 10, OUTER_W, OUTER_H - 10);
  if (theme.isNeon) {
    moldGrad.addColorStop(0, '#7DD3FC');
    moldGrad.addColorStop(0.35, '#38BDF8');
    moldGrad.addColorStop(0.7, '#0284C7');
    moldGrad.addColorStop(1, '#38BDF8');
  } else if (theme.isGoldFrame) {
    moldGrad.addColorStop(0, '#FEF9C3');
    moldGrad.addColorStop(0.3, '#FBBF24');
    moldGrad.addColorStop(0.65, '#B45309');
    moldGrad.addColorStop(1, '#FDE68A');
  } else {
    moldGrad.addColorStop(0, '#F1F5F9');
    moldGrad.addColorStop(0.24, theme.trim);
    moldGrad.addColorStop(0.52, theme.trimDark);
    moldGrad.addColorStop(0.78, '#CBD5E1');
    moldGrad.addColorStop(1, '#334155');
  }
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = moldGrad;
  ctx.beginPath();
  ctx.roundRect(10, 10, OUTER_W - 20, OUTER_H - 20, 36);
  ctx.stroke();

  // Brushed chrome / gold / titanium miter corner armor plates with micro rivets
  const corners = [
    {x: 10, y: 10, rot: 0},
    {x: OUTER_W - 10, y: 10, rot: Math.PI / 2},
    {x: OUTER_W - 10, y: OUTER_H - 10, rot: Math.PI},
    {x: 10, y: OUTER_H - 10, rot: -Math.PI / 2},
  ];
  for (const c of corners) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    const cg = ctx.createLinearGradient(0, 0, 68, 68);
    if (theme.isNeon) {
      cg.addColorStop(0, '#7DD3FC');
      cg.addColorStop(0.38, '#0284C7');
      cg.addColorStop(0.72, '#0F172A');
      cg.addColorStop(1, '#38BDF8');
    } else if (theme.isGoldFrame) {
      cg.addColorStop(0, '#FEF9C3');
      cg.addColorStop(0.35, '#F59E0B');
      cg.addColorStop(0.7, '#78350F');
      cg.addColorStop(1, '#FDE047');
    } else {
      cg.addColorStop(0, '#F8FAFC');
      cg.addColorStop(0.32, '#94A3B8');
      cg.addColorStop(0.66, '#334155');
      cg.addColorStop(1, '#CBD5E1');
    }
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.arc(36, 36, 36, Math.PI, Math.PI * 1.5);
    ctx.lineTo(70, 0);
    ctx.lineTo(70, 17);
    ctx.lineTo(36, 17);
    ctx.arc(36, 36, 19, Math.PI * 1.5, Math.PI, true);
    ctx.lineTo(17, 70);
    ctx.lineTo(0, 70);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Micro rivets on corner plates
    for (const [rx, ry] of [
      [58, 8.5],
      [8.5, 58],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = theme.isNeon ? '#082F49' : '#1E293B';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx - 0.5, ry - 0.5, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = theme.isNeon ? '#7DD3FC' : theme.isGoldFrame ? '#FEF08A' : '#F8FAFC';
      ctx.fill();
    }
    ctx.restore();
  }

  // Deep inner rail housing around cushion rubber
  ctx.fillStyle = '#090705';
  ctx.beginPath();
  ctx.roundRect(TABLE_LEFT - 14, TABLE_TOP - 14, TABLE_W + 28, TABLE_H + 28, 16);
  ctx.fill();

  // Cushion inner nose bevel (3D sculpted rubber lip)
  const cushionGrad = ctx.createLinearGradient(0, TABLE_TOP - 10, 0, TABLE_BOTTOM + 10);
  cushionGrad.addColorStop(0, theme.clothMid);
  cushionGrad.addColorStop(0.5, theme.cushionInner);
  cushionGrad.addColorStop(1, '#04120C');
  ctx.fillStyle = cushionGrad;
  ctx.beginPath();
  ctx.roundRect(TABLE_LEFT - 9.5, TABLE_TOP - 9.5, TABLE_W + 19, TABLE_H + 19, 12);
  ctx.fill();

  // Crisp subtle inner lip highlight (stronger neon rim for Cyberpunk Neon)
  ctx.save();
  ctx.strokeStyle = theme.cushionGlow;
  ctx.lineWidth = theme.isNeon ? 3.1 : 2.4;
  ctx.beginPath();
  ctx.roundRect(TABLE_LEFT - 1.5, TABLE_TOP - 1.5, TABLE_W + 3, TABLE_H + 3, 8);
  ctx.stroke();
  ctx.restore();

  // === TOURNAMENT WOVEN FELT BED ===
  ctx.save();
  ctx.beginPath();
  ctx.rect(TABLE_LEFT, TABLE_TOP, TABLE_W, TABLE_H);
  ctx.clip();

  // Rich base cloth gradient
  const feltBase = ctx.createRadialGradient(
    TABLE_LEFT + TABLE_W * 0.5,
    TABLE_CENTER_Y,
    30,
    TABLE_LEFT + TABLE_W * 0.5,
    TABLE_CENTER_Y,
    TABLE_W * 0.64
  );
  feltBase.addColorStop(0, theme.clothCenter);
  feltBase.addColorStop(0.52, theme.clothMid);
  feltBase.addColorStop(1, theme.clothEdge);
  ctx.fillStyle = feltBase;
  ctx.fillRect(TABLE_LEFT, TABLE_TOP, TABLE_W, TABLE_H);

  // Dramatic triple overhead arena softbox spotlight pools + subtle studio Vignette
  const spotXs = [
    TABLE_LEFT + TABLE_W * 0.24,
    TABLE_LEFT + TABLE_W * 0.5,
    TABLE_LEFT + TABLE_W * 0.76,
  ];
  for (let i = 0; i < spotXs.length; i++) {
    const sx = spotXs[i];
    const radius = i === 1 ? 320 : 255;
    const intensity = i === 1 ? 0.145 : 0.09;
    const spot = ctx.createRadialGradient(sx, TABLE_CENTER_Y - 12, 8, sx, TABLE_CENTER_Y, radius);
    spot.addColorStop(0, `rgba(255,252,238,${intensity})`);
    spot.addColorStop(0.45, `rgba(255,250,235,${intensity * 0.36})`);
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(TABLE_LEFT, TABLE_TOP, TABLE_W, TABLE_H);
  }

  // Realistic outer felt edge Vignette
  const feltVig = ctx.createRadialGradient(
    TABLE_LEFT + TABLE_W * 0.5,
    TABLE_CENTER_Y,
    TABLE_H * 0.35,
    TABLE_LEFT + TABLE_W * 0.5,
    TABLE_CENTER_Y,
    TABLE_W * 0.58
  );
  feltVig.addColorStop(0, 'rgba(0,0,0,0)');
  feltVig.addColorStop(0.68, 'rgba(0,0,0,0.08)');
  feltVig.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = feltVig;
  ctx.fillRect(TABLE_LEFT, TABLE_TOP, TABLE_W, TABLE_H);

  if (theme.isCarbon) {
    // High-density Cyber Obsidian carbon-fiber micro weave
    ctx.strokeStyle = 'rgba(255,255,255,0.028)';
    ctx.lineWidth = 1;
    for (let i = -TABLE_H; i < TABLE_W + TABLE_H; i += 6) {
      ctx.beginPath();
      ctx.moveTo(TABLE_LEFT + i, TABLE_TOP);
      ctx.lineTo(TABLE_LEFT + i + TABLE_H * 0.55, TABLE_BOTTOM);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(TABLE_LEFT + i, TABLE_BOTTOM);
      ctx.lineTo(TABLE_LEFT + i + TABLE_H * 0.55, TABLE_TOP);
      ctx.stroke();
    }
  } else {
    // Synthesized worsted wool twill weave pattern
    ctx.strokeStyle = theme.weaveColor;
    ctx.lineWidth = 0.9;
    for (let i = -TABLE_H; i < TABLE_W + TABLE_H; i += 5) {
      ctx.beginPath();
      ctx.moveTo(TABLE_LEFT + i, TABLE_TOP);
      ctx.lineTo(TABLE_LEFT + i + TABLE_H * 0.36, TABLE_BOTTOM);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.036)';
    for (let y = TABLE_TOP; y < TABLE_BOTTOM; y += 3) {
      ctx.beginPath();
      ctx.moveTo(TABLE_LEFT, y);
      ctx.lineTo(TABLE_RIGHT, y);
      ctx.stroke();
    }
  }

  // Subtle natural cloth fiber grain flecks (cached once — zero frame cost!)
  for (let i = 0; i < 2400; i++) {
    const fx = TABLE_LEFT + rng() * TABLE_W;
    const fy = TABLE_TOP + rng() * TABLE_H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(fx, fy, 1.3, 1.3);
  }

  // Baize/Head-string line, foot spot & royal center crest
  ctx.strokeStyle = theme.lineColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(HEAD_STRING_X, TABLE_TOP);
  ctx.lineTo(HEAD_STRING_X, TABLE_BOTTOM);
  ctx.stroke();

  // Head-string break spot
  ctx.fillStyle = theme.lineColor;
  ctx.beginPath();
  ctx.arc(HEAD_STRING_X, TABLE_CENTER_Y, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Foot spot tournament sticker
  ctx.beginPath();
  ctx.arc(FOOT_SPOT_X, TABLE_CENTER_Y, 6.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15,23,42,0.56)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(FOOT_SPOT_X, TABLE_CENTER_Y, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fill();

  // Center watermark is rendered as a crisp interactive-fade Minimalist SVG Logo overlay in RoyalPoolGame.tsx

  // Deep ambient occlusion cushion shadows tucked beneath all 4 sculpted rails
  const aoTop = ctx.createLinearGradient(0, TABLE_TOP, 0, TABLE_TOP + 32);
  aoTop.addColorStop(0, 'rgba(0,0,0,0.64)');
  aoTop.addColorStop(0.45, 'rgba(0,0,0,0.24)');
  aoTop.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aoTop;
  ctx.fillRect(TABLE_LEFT, TABLE_TOP, TABLE_W, 32);

  const aoBot = ctx.createLinearGradient(0, TABLE_BOTTOM, 0, TABLE_BOTTOM - 26);
  aoBot.addColorStop(0, 'rgba(0,0,0,0.58)');
  aoBot.addColorStop(0.45, 'rgba(0,0,0,0.2)');
  aoBot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aoBot;
  ctx.fillRect(TABLE_LEFT, TABLE_BOTTOM - 26, TABLE_W, 26);

  const aoLeft = ctx.createLinearGradient(TABLE_LEFT, 0, TABLE_LEFT + 30, 0);
  aoLeft.addColorStop(0, 'rgba(0,0,0,0.58)');
  aoLeft.addColorStop(0.45, 'rgba(0,0,0,0.2)');
  aoLeft.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aoLeft;
  ctx.fillRect(TABLE_LEFT, TABLE_TOP, 30, TABLE_H);

  const aoRight = ctx.createLinearGradient(TABLE_RIGHT, 0, TABLE_RIGHT - 30, 0);
  aoRight.addColorStop(0, 'rgba(0,0,0,0.58)');
  aoRight.addColorStop(0.45, 'rgba(0,0,0,0.2)');
  aoRight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aoRight;
  ctx.fillRect(TABLE_RIGHT - 30, TABLE_TOP, 30, TABLE_H);

  // Subtle corner pocket felt darkening vignettes
  for (const p of pockets) {
    const pv = ctx.createRadialGradient(p.x, p.y, p.r * 0.6, p.x, p.y, p.r + 34);
    pv.addColorStop(0, 'rgba(0,0,0,0.5)');
    pv.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pv;
    ctx.fillRect(p.x - p.r - 34, p.y - p.r - 34, (p.r + 34) * 2, (p.r + 34) * 2);
  }

  ctx.restore();

  // L-Shape Beveled Solid Cabinet Cutout (renders once into cached offscreen canvas!)
  if (shape === 'L') {
    const {x, y, w, h} = L_SHAPE_CUTOUT;
    ctx.save();
    // Drop shadow over felt
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 10, w + 26, h + 26, 22);
    ctx.fill();

    // Cushion rubber rim along inner walls
    ctx.fillStyle = theme.cushionInner;
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, w + 18, h + 18, 18);
    ctx.fill();

    // Outer wood housing fill matching cabinet
    const lGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    lGrad.addColorStop(0, theme.railTop);
    lGrad.addColorStop(0.5, theme.railMid);
    lGrad.addColorStop(1, theme.railDeep);
    ctx.fillStyle = lGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w + 52, h + 52, 16);
    ctx.fill();

    // Gold / Neon trim stroke along L-wall edge
    ctx.strokeStyle = theme.isNeon ? '#22D3EE' : theme.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, TABLE_BOTTOM + 26);
    ctx.lineTo(x, y);
    ctx.lineTo(TABLE_RIGHT + 26, y);
    ctx.stroke();

    // Subtle geometric crest emblem on blocked corner deck
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('L-ARENA', x + w * 0.5, y + h * 0.5);
    ctx.restore();
  }

  // Diamond Sights on Sculpted Rails (White / Brass / Gleaming Gold / Cyan Neon)
  const sightXs = [
    TABLE_LEFT + TABLE_W * 0.125,
    TABLE_LEFT + TABLE_W * 0.25,
    TABLE_LEFT + TABLE_W * 0.375,
    TABLE_LEFT + TABLE_W * 0.625,
    TABLE_LEFT + TABLE_W * 0.75,
    TABLE_LEFT + TABLE_W * 0.875,
  ];
  for (const sx of sightXs) {
    for (const sy of [32, OUTER_H - 32]) {
      drawDiamondSight(ctx, sx, sy, 5.6, 3.3, theme.sightStyle);
    }
  }
  const sightYs = [TABLE_TOP + TABLE_H * 0.25, TABLE_TOP + TABLE_H * 0.5, TABLE_TOP + TABLE_H * 0.75];
  for (const sy of sightYs) {
    for (const sx of [32, OUTER_W - 32]) {
      drawDiamondSight(ctx, sx, sy, 3.3, 5.6, theme.sightStyle);
    }
  }

  // Brushed Chrome / Gold / Titanium Tournament Pockets recessed flush inside the wooden rails
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(11, 11, OUTER_W - 22, OUTER_H - 22, 34);
  ctx.clip();

  for (const p of pockets) {
    const vp = getVisualPocketGeom(p);

    // Subtle recessed collar shadow inside rail
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r + 6.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.fill();

    // Flush stitched leather jaw collar
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r + 4.8, 0, Math.PI * 2);
    ctx.fillStyle = theme.pocketLeather;
    ctx.fill();

    // Slim brushed metallic pocket collar rim
    const rimGrad = ctx.createLinearGradient(vp.x - vp.r, vp.y - vp.r, vp.x + vp.r, vp.y + vp.r);
    if (theme.isNeon) {
      rimGrad.addColorStop(0, '#7DD3FC');
      rimGrad.addColorStop(0.5, '#0284C7');
      rimGrad.addColorStop(1, '#38BDF8');
    } else if (theme.isGoldFrame) {
      rimGrad.addColorStop(0, '#FEF9C3');
      rimGrad.addColorStop(0.35, '#F59E0B');
      rimGrad.addColorStop(0.7, '#92400E');
      rimGrad.addColorStop(1, '#FDE047');
    } else {
      rimGrad.addColorStop(0, '#F8FAFC');
      rimGrad.addColorStop(0.28, '#94A3B8');
      rimGrad.addColorStop(0.56, '#334155');
      rimGrad.addColorStop(0.84, '#CBD5E1');
      rimGrad.addColorStop(1, '#1E293B');
    }
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r + 2.6, 0, Math.PI * 2);
    ctx.stroke();

    // Thin inner specular glint along top metallic rim
    ctx.strokeStyle = 'rgba(248,250,252,0.54)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r + 4.0, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();

    // Deep velvet pocket drop well with strong inner cavity shadow
    const well = ctx.createRadialGradient(vp.x, vp.y + 2, 2, vp.x, vp.y, vp.r + 1.0);
    well.addColorStop(0, '#000000');
    well.addColorStop(0.7, '#040507');
    well.addColorStop(0.92, '#111827');
    well.addColorStop(1, '#262930');
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r + 0.6, 0, Math.PI * 2);
    ctx.fillStyle = well;
    ctx.fill();

    // Inner depth rim shadow arc for sculpted recessed drop look
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r - 0.8, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // Subtle inner pocket netting sheen arc
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, vp.r * 0.72, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  ctx.restore();

  tableCache.set(cacheKey, off);
  return off;
}

function drawRollingBallMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  label: string,
  m: Mat3,
  sign: 1 | -1
) {
  const nx = m[2] * sign;
  const ny = m[5] * sign;
  const nz = m[8] * sign;

  if (nz <= 0.08) return;

  const px = cx + nx * r * 0.96;
  const py = cy + ny * r * 0.96;

  const ax = m[0] * sign;
  const ay = m[3] * sign;
  const angle = Math.atan2(ay, ax);

  const squash = Math.max(0.18, nz);
  const medR = r * 0.49;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.scale(1, squash);
  ctx.globalAlpha *= Math.min(1, nz * 1.45);

  ctx.beginPath();
  ctx.arc(0, 0, medR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = `900 ${Math.max(7, Math.round(r * 0.67))}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0.5);
  ctx.restore();
}

export function drawPoolBall(
  ctx: CanvasRenderingContext2D,
  b: PoolBall,
  options?: {
    highlightRingColor?: string;
    highlightPulse?: number;
    alpha?: number;
    feltBounceColor?: string;
    portraitRotated?: boolean;
  }
) {
  let scale = 1;
  let alpha = options?.alpha ?? 1;
  let cx = b.x;
  let cy = b.y;

  if (b.pocketed) {
    if ((b.pocketAnim ?? 1) >= 1) return;
    const p = b.pocketAnim ?? 0;
    scale = Math.max(0.16, 1 - p * 0.82);
    cx = b.x + ((b.pocketX ?? b.x) - b.x) * p;
    cy = b.y + ((b.pocketY ?? b.y) - b.y) * p;
    alpha *= 1 - p * 0.94;
  }

  const r = BALL_R * scale;
  const st = BALL_STYLES[b.id] || BALL_STYLES[0];
  const m: Mat3 = b.rot ?? identityMat3();

  ctx.save();
  ctx.globalAlpha = alpha;

  // Dynamic distance-reactive directional felt shadow relative to center arena light
  const lightDx = (cx - (TABLE_LEFT + TABLE_W * 0.5)) / (TABLE_W * 0.5);
  const lightDy = (cy - TABLE_CENTER_Y) / (TABLE_H * 0.5);
  const radialDist = Math.min(1.2, Math.hypot(lightDx, lightDy));
  const baseOffX = options?.portraitRotated ? 3.8 : 2.5;
  const baseOffY = options?.portraitRotated ? -2.5 : 3.8;
  const shOffX = baseOffX + lightDx * (2.6 + radialDist * 1.4);
  const shOffY = baseOffY + lightDy * (2.6 + radialDist * 1.4);
  const shadowSpread = 1.05 + radialDist * 0.1;

  // Soft outer penumbra felt shadow
  ctx.beginPath();
  ctx.arc(cx + shOffX * 1.2, cy + shOffY * 1.2, r * shadowSpread, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.14, 0.25 - radialDist * 0.06)})`;
  ctx.fill();

  // Crisp grounded contact shadow core
  ctx.beginPath();
  ctx.arc(cx + shOffX * 0.62, cy + shOffY * 0.62, r * 0.91, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  ctx.fill();

  // Clip sphere interior for stripe, rolling medallions & reflections
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Base phenolic resin color
  ctx.fillStyle = st.stripe ? '#F8FAFC' : st.color;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Rotating 3D equatorial stripe band (balls 9–15)
  if (st.stripe) {
    const ex = m[1];
    const ey = m[4];
    const stripeAngle = Math.atan2(ey, ex) + Math.PI * 0.5;
    const bandHalf = r * 0.58;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(stripeAngle);
    ctx.fillStyle = st.color;
    ctx.fillRect(-r * 1.25, -bandHalf, r * 2.5, bandHalf * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-r * 1.25, -bandHalf);
    ctx.lineTo(r * 1.25, -bandHalf);
    ctx.moveTo(-r * 1.25, bandHalf);
    ctx.lineTo(r * 1.25, bandHalf);
    ctx.stroke();
    ctx.restore();
  }

  // Rolling number medallions on opposite poles
  if (b.id > 0 && scale > 0.52) {
    drawRollingBallMedallion(ctx, cx, cy, r, st.label, m, 1);
    drawRollingBallMedallion(ctx, cx, cy, r, st.label, m, -1);
  }

  // Cue ball red pro training dots (makes spin & English visibly alive!)
  if (b.id === 0 && scale > 0.65) {
    const poles: [number, number, number][] = [
      [m[2], m[5], m[8]],
      [-m[2], -m[5], -m[8]],
      [m[0], m[3], m[6]],
      [-m[0], -m[3], -m[6]],
    ];
    for (const [nx, ny, nz] of poles) {
      if (nz > 0.2) {
        ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.66, nz * 0.76)})`;
        ctx.beginPath();
        ctx.arc(cx + nx * r * 0.78, cy + ny * r * 0.78, Math.max(1.3, r * 0.13 * nz), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Screen-space light direction angle (top-left of actual viewer screen)
  const specX = options?.portraitRotated ? cx - r * 0.34 : cx - r * 0.3;
  const specY = options?.portraitRotated ? cy + r * 0.3 : cy - r * 0.34;
  const rimX = options?.portraitRotated ? cx + r * 0.42 : cx + r * 0.38;
  const rimY = options?.portraitRotated ? cy - r * 0.38 : cy + r * 0.42;

  // Hyper-glossy 3D sphere shading
  const shade = ctx.createRadialGradient(specX, specY, r * 0.05, cx, cy, r * 1.04);
  shade.addColorStop(0, 'rgba(255,255,255,0.48)');
  shade.addColorStop(0.24, 'rgba(255,255,255,0.08)');
  shade.addColorStop(0.68, 'rgba(0,0,0,0.14)');
  shade.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Subtle colored felt bounce-light rim at lower hemisphere
  if (options?.feltBounceColor) {
    const bounce = ctx.createRadialGradient(rimX, rimY, 0, rimX, rimY, r * 0.72);
    bounce.addColorStop(0, options.feltBounceColor);
    bounce.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha *= 0.35;
    ctx.fillStyle = bounce;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.globalAlpha = alpha;
  }

  // Primary overhead studio softbox specular reflection
  ctx.save();
  ctx.translate(specX, specY);
  ctx.rotate(options?.portraitRotated ? 0.95 : -0.52);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.28, r * 0.145, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();
  ctx.restore();

  // Curved glass clearcoat studio rim reflection arc
  ctx.save();
  ctx.beginPath();
  if (options?.portraitRotated) {
    ctx.arc(cx, cy, r * 0.78, Math.PI * 0.58, Math.PI * 0.98);
  } else {
    ctx.arc(cx, cy, r * 0.78, Math.PI * 1.08, Math.PI * 1.48);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = Math.max(1, r * 0.11);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // Crisp secondary pinpoint reflection
  ctx.beginPath();
  ctx.arc(specX + (options?.portraitRotated ? r * 0.12 : r * 0.22), specY - (options?.portraitRotated ? r * 0.2 : -r * 0.14), r * 0.068, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.fill();

  ctx.restore(); // end sphere clip

  // Subtle razor-clean glass edge bevel around glossy sphere
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.35, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Optional target highlight ring (9-ball lowest ball, trick-shot target)
  if (options?.highlightRingColor && !b.pocketed) {
    const pulse = options.highlightPulse ?? 0;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4 + Math.sin(pulse) * 1.6, 0, Math.PI * 2);
    ctx.strokeStyle = options.highlightRingColor;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawCustomCueStick(
  ctx: CanvasRenderingContext2D,
  cue: PoolBall,
  aimAngle: number,
  power01: number,
  skin: CueSkinDef
) {
  const pullback = 18 + power01 * 116;
  const stickLen = 304;
  ctx.save();
  ctx.translate(cue.x, cue.y);
  ctx.rotate(aimAngle + Math.PI);

  // Subtle luminous tension aura behind tip when charging power
  if (power01 > 0.08) {
    const aura = ctx.createRadialGradient(pullback, 0, 2, pullback, 0, 14 + power01 * 18);
    aura.addColorStop(0, power01 > 0.7 ? 'rgba(250,204,21,0.58)' : 'rgba(56,189,248,0.42)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(pullback, 0, 14 + power01 * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft cast shadow on felt
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pullback + 4, 6.2);
  ctx.lineTo(pullback + stickLen + 4, 6.2);
  ctx.stroke();

  // Legendary soft outer glow for special Armory cues
  if (skin.accentGlow) {
    ctx.save();
    ctx.strokeStyle = skin.accentGlow;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pullback + 10, 0);
    ctx.lineTo(pullback + stickLen - 4, 0);
    ctx.stroke();
    ctx.restore();
  }

  const drawSegment = (x0: number, x1: number, w0: number, w1: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.moveTo(x0, -w0 / 2);
    ctx.lineTo(x1, -w1 / 2);
    ctx.lineTo(x1, w1 / 2);
    ctx.lineTo(x0, w0 / 2);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // Blue chalked leather dome tip
  ctx.beginPath();
  ctx.arc(pullback + 2.4, 0, 2.35, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fillStyle = skin.tipColor === '#38BDF8' ? '#0EA5E9' : '#1D4ED8';
  ctx.fill();
  drawSegment(pullback + 2.2, pullback + 6.5, 4.5, 4.9, '#2563EB');

  // Burnished brass ferrule collar
  const ferruleGrad = ctx.createLinearGradient(0, -3, 0, 3);
  ferruleGrad.addColorStop(0, '#FFF3B0');
  ferruleGrad.addColorStop(0.5, '#D4AF37');
  ferruleGrad.addColorStop(1, '#7C5714');
  drawSegment(pullback + 6.5, pullback + 14.5, 4.9, 5.2, ferruleGrad);

  // Artisan tapered shaft (Wood Grain / Carbon Fiber Weave / Dragon / Neon Plasma)
  const shaftGrad = ctx.createLinearGradient(pullback + 14.5, 0, pullback + 152, 0);
  shaftGrad.addColorStop(0, skin.shaftStart);
  shaftGrad.addColorStop(1, skin.shaftEnd);
  drawSegment(pullback + 14.5, pullback + 152, 5.2, 7.8, shaftGrad);

  if (skin.pattern === 'carbon') {
    // High-density woven carbon fiber cross-hatch along shaft
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 0.9;
    for (let x = pullback + 17; x < pullback + 149; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, -2.6);
      ctx.lineTo(x + 3.5, 2.6);
      ctx.stroke();
    }
  } else if (skin.pattern === 'plasma' || skin.pattern === 'titanium') {
    // Pulsing cyber-neon / titanium cyan energy core ribbon down shaft
    ctx.strokeStyle = skin.pattern === 'titanium' ? '#38BDF8' : '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pullback + 15, 0);
    ctx.lineTo(pullback + 151, 0);
    ctx.stroke();
  } else if (skin.pattern === 'silver') {
    // Brushed satin silver longitudinal shimmer streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(pullback + 15, -1.1);
    ctx.lineTo(pullback + 150, -1.6);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(120,72,28,0.18)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(pullback + 16, -1.2);
    ctx.lineTo(pullback + 150, -1.8);
    ctx.moveTo(pullback + 16, 1.4);
    ctx.lineTo(pullback + 150, 2.1);
    ctx.stroke();
  }

  // Brass / Titanium joint collar with inlaid ring
  const jointGrad = ctx.createLinearGradient(0, -4.5, 0, 4.5);
  jointGrad.addColorStop(0, '#FFFFFF');
  jointGrad.addColorStop(0.5, skin.jointColor);
  jointGrad.addColorStop(1, '#1E293B');
  drawSegment(pullback + 152, pullback + 161, 7.8, 8.1, jointGrad);

  // Carved forearm with pattern-specific inlays (Dragon scales, Carbon/Titanium rings, Silver, Mother-of-Pearl)
  drawSegment(pullback + 161, pullback + 218, 8.1, 9.1, skin.forearm);
  if (skin.pattern === 'dragon') {
    for (let i = 0; i < 4; i++) {
      const ix = pullback + 170 + i * 11.5;
      drawDiamond(ctx, ix, 0, 5.8, 3.1);
      ctx.fillStyle = skin.inlayColor;
      ctx.fill();
    }
  } else if (skin.pattern === 'plasma' || skin.pattern === 'titanium') {
    for (let i = 0; i < 4; i++) {
      const ix = pullback + 169 + i * 12;
      drawSegment(ix, ix + 3.2, 8.2, 8.4, skin.inlayColor);
    }
  } else if (skin.pattern === 'carbon' || skin.pattern === 'silver') {
    for (let i = 0; i < 3; i++) {
      const ix = pullback + 173 + i * 15;
      drawSegment(ix, ix + 2.5, 8.2, 8.5, skin.inlayColor);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      drawDiamondSight(ctx, pullback + 175 + i * 15.5, 0, 5.2, 2.3, 'white');
    }
  }

  // Textured Irish linen / braided carbon wrap grip
  drawSegment(pullback + 218, pullback + 264, 9.1, 9.7, skin.wrapColor);
  ctx.strokeStyle =
    skin.pattern === 'plasma' || skin.pattern === 'titanium'
      ? 'rgba(56,189,248,0.28)'
      : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 0.85;
  for (let x = pullback + 221; x < pullback + 262; x += 3.8) {
    ctx.beginPath();
    ctx.moveTo(x, -4.5);
    ctx.lineTo(x, 4.5);
    ctx.stroke();
  }

  // Butt sleeve + double trim bands + cushioned bumper
  drawSegment(pullback + 264, pullback + 294, 9.7, 10.2, skin.buttColor);
  drawSegment(pullback + 275, pullback + 279, 9.9, 10.0, skin.jointColor);
  drawSegment(pullback + 282, pullback + 284, 10.0, 10.1, skin.inlayColor);
  drawSegment(pullback + 294, pullback + stickLen, 10.2, 9.6, skin.bumperColor);

  // Full-length cylindrical specular gloss highlight along stick spine
  const gloss = ctx.createLinearGradient(0, -4.8, 0, -0.4);
  gloss.addColorStop(0, 'rgba(255,255,255,0.42)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  drawSegment(pullback + 14.5, pullback + 294, 2.3, 3.4, gloss);

  ctx.restore();
}

function renderMotionTrails(
  ctx: CanvasRenderingContext2D,
  trails?: Map<number, BallTrailPoint[]>
) {
  if (!trails || trails.size === 0) return;

  trails.forEach((pts, ballId) => {
    if (pts.length < 2) return;
    const isCue = ballId === 0;
    const st = BALL_STYLES[ballId] || BALL_STYLES[0];
    const baseColor = isCue ? '#38BDF8' : st.color === '#111827' ? '#FBBF24' : st.color;

    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const t = i / pts.length;
      const spdFactor = Math.max(0, Math.min(1, (p1.speed - 200) / 820));
      if (spdFactor <= 0.02) continue;

      ctx.save();
      ctx.lineCap = 'round';
      // Sleek outer luminous aura ribbon
      ctx.globalAlpha = t * spdFactor * (isCue ? 0.45 : 0.36);
      ctx.strokeStyle = isCue && p1.speed > 760 ? '#FDE047' : baseColor;
      ctx.lineWidth = BALL_R * (isCue ? 0.65 + 1.15 * t : 0.42 + 0.9 * t);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // White-hot inner energy core specifically for high-velocity cue ball
      if (isCue && p1.speed > 380) {
        ctx.globalAlpha = t * spdFactor * 0.68;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = BALL_R * (0.18 + 0.42 * t);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  });
}

function renderRailPulses(ctx: CanvasRenderingContext2D, pulses?: RailPulse[]) {
  if (!pulses || pulses.length === 0) return;
  for (const p of pulses) {
    const t = Math.max(0, Math.min(1, p.life / p.maxLife));
    const span = 22 + (1 - t) * 44;
    const indent = Math.sin(t * Math.PI) * 3.2;
    ctx.save();
    ctx.globalAlpha = t * 0.85;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3.2 * t + 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (p.side === 'top') {
      ctx.moveTo(p.pos - span, TABLE_TOP);
      ctx.quadraticCurveTo(p.pos, TABLE_TOP - indent, p.pos + span, TABLE_TOP);
    } else if (p.side === 'bottom') {
      ctx.moveTo(p.pos - span, TABLE_BOTTOM);
      ctx.quadraticCurveTo(p.pos, TABLE_BOTTOM + indent, p.pos + span, TABLE_BOTTOM);
    } else if (p.side === 'left') {
      ctx.moveTo(TABLE_LEFT, p.pos - span);
      ctx.quadraticCurveTo(TABLE_LEFT - indent, p.pos, TABLE_LEFT, p.pos + span);
    } else {
      ctx.moveTo(TABLE_RIGHT, p.pos - span);
      ctx.quadraticCurveTo(TABLE_RIGHT + indent, p.pos, TABLE_RIGHT, p.pos + span);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function renderParticles(ctx: CanvasRenderingContext2D, particles: PoolParticle[]) {
  for (const pt of particles) {
    const t = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.save();
    ctx.globalAlpha = t;
    if (pt.kind === 'ring') {
      const expand = 1 + (1 - t) * 2.4;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * expand, 0, Math.PI * 2);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1, 3.6 * t);
      ctx.stroke();
    } else if (pt.kind === 'starburst') {
      // Golden radial 8-ray starburst flare on ball pocket drop
      const outerR = pt.size * (1.2 + (1 - t) * 2.8);
      const innerR = outerR * 0.28;
      ctx.translate(pt.x, pt.y);
      ctx.rotate((pt.rot ?? 0) + (1 - t) * 0.9);
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const ang = (k * Math.PI) / 8;
        const rad = k % 2 === 0 ? outerR : innerR;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = pt.color;
      ctx.fill();
    } else if (pt.kind === 'confetti') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot ?? 0);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size, -pt.size * 0.45, pt.size * 2, pt.size * 0.9);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.45 + 0.55 * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderLaserWalls(
  ctx: CanvasRenderingContext2D,
  walls: LaserWall[] | undefined,
  elapsedSec: number
) {
  if (!walls || walls.length === 0) return;
  const pulse = 0.65 + 0.35 * Math.sin(elapsedSec * 7.2);
  for (const w of walls) {
    ctx.save();
    ctx.lineCap = 'round';
    // Fast pseudo-glow outer aura (no shadowBlur!)
    ctx.globalAlpha = 0.25 * pulse;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();

    ctx.globalAlpha = 0.68;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();

    // White-hot inner energy core
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();

    // Metallic anchor emitters at both ends
    for (const [ex, ey] of [
      [w.x1, w.y1],
      [w.x2, w.y2],
    ]) {
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = w.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderFloatingTexts(ctx: CanvasRenderingContext2D, texts?: FloatingTextFX[]) {
  if (!texts || texts.length === 0) return;
  for (const ft of texts) {
    const t = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.save();
    ctx.globalAlpha = t;
    ctx.translate(ft.x, ft.y);
    const sc = (ft.scale ?? 1) * (0.9 + (1 - t) * 0.25);
    ctx.scale(sc, sc);
    ctx.font = '900 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  }
}

export interface FrameRenderContext {
  balls: PoolBall[];
  theme: FeltThemeDef;
  cueSkin: CueSkinDef;
  variant: PoolVariant;
  tableShape?: TableShape;
  laserWalls?: LaserWall[];
  bombBallIds?: number[];
  detonatedBombIds?: Set<number>;
  aimAngle: number;
  power01: number;
  aimLengthScale?: number;
  spin: PoolSpin;
  ballInHand: boolean;
  isHumanTurn: boolean;
  ballsMoving: boolean;
  hasWinner: boolean;
  trickTargetIds: number[];
  lowestNineBallId: number | null;
  mustCallPocket: boolean;
  calledPocketIndex: number | null;
  particles: PoolParticle[];
  floatingTexts?: FloatingTextFX[];
  ballTrails?: Map<number, BallTrailPoint[]>;
  railPulses?: RailPulse[];
  elapsedSec: number;
  isReplay: boolean;
  portraitRotated?: boolean;
  showAiCue?: boolean;
  aiCueAngle?: number;
  aiCuePower?: number;
}

export function renderPoolFrame(ctx: CanvasRenderingContext2D, state: FrameRenderContext) {
  const shape: TableShape = state.tableShape ?? 'rect';
  const pockets = getActivePockets(shape);

  // 1. Blit cached cinema-grade table surface (0 costly regen per frame!)
  const tableImg = getCachedTableCanvas(state.theme, shape, Boolean(state.portraitRotated));
  ctx.drawImage(tableImg, 0, 0);

  // 1b. Elastic cushion bounce compression ripples
  renderRailPulses(ctx, state.railPulses);

  // 1c. Reflective Laser Barriers (Trickshot viral tables)
  renderLaserWalls(ctx, state.laserWalls, state.elapsedSec);

  // 2. Luminous Motion Trails & Energy Ribbons behind high-velocity balls
  if (state.ballsMoving || state.isReplay) {
    renderMotionTrails(ctx, state.ballTrails);
  }

  // 3. 8-Ball Pocket-Call glowing indicators when shooting the 8-ball
  if (state.mustCallPocket && !state.ballsMoving && !state.hasWinner) {
    const pulse = 0.5 + 0.5 * Math.sin(state.elapsedSec * 5.2);
    for (const p of pockets) {
      const vp = getVisualPocketGeom(p);
      const isCalled = state.calledPocketIndex === p.index;
      ctx.save();
      ctx.beginPath();
      ctx.arc(vp.x, vp.y, vp.r + (isCalled ? 7 + pulse * 2.5 : 4.5), 0, Math.PI * 2);
      ctx.strokeStyle = isCalled ? '#FACC15' : `rgba(250, 204, 21, ${0.36 + pulse * 0.28})`;
      ctx.lineWidth = isCalled ? 3.4 : 2.0;
      if (!isCalled) ctx.setLineDash([5, 4]);
      ctx.stroke();

      if (isCalled) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(vp.x - 9, vp.y);
        ctx.lineTo(vp.x + 9, vp.y);
        ctx.moveTo(vp.x, vp.y - 9);
        ctx.lineTo(vp.x, vp.y + 9);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4. Pocketed-animating balls first, then active hyper-glossy 3D balls
  for (const b of state.balls) {
    if (b.pocketed) {
      drawPoolBall(ctx, b, {
        feltBounceColor: state.theme.clothCenter,
        portraitRotated: state.portraitRotated,
      });
    }
  }
  const bombSet = state.bombBallIds;
  const detSet = state.detonatedBombIds;
  for (const b of state.balls) {
    if (b.pocketed) continue;
    const isBomb = Boolean(bombSet?.includes(b.id) && !detSet?.has(b.id));
    let ringColor: string | undefined;
    if (isBomb) {
      ringColor = 'rgba(249, 115, 22, 0.96)';
    } else if (state.variant === 'trick' && state.trickTargetIds.includes(b.id)) {
      ringColor = 'rgba(251, 191, 36, 0.88)';
    } else if (state.variant === '9ball' && state.lowestNineBallId === b.id && !state.ballsMoving) {
      ringColor = 'rgba(250, 204, 21, 0.94)';
    }
    drawPoolBall(ctx, b, {
      highlightRingColor: ringColor,
      highlightPulse: state.elapsedSec * (isBomb ? 9.5 : 4.8),
      feltBounceColor: state.theme.clothCenter,
      portraitRotated: state.portraitRotated,
    });

    // Explosive bomb spark overlay icon
    if (isBomb) {
      const bp = 0.6 + 0.4 * Math.sin(state.elapsedSec * 12);
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, BALL_R + 7 + bp * 3, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 * bp})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡', b.x, b.y - BALL_R - 7);
      ctx.restore();
    }
  }

  // 5. Luminous Cyan/Gold Laser Aiming HUD, Pulsing Ghost Ball & Artisan Cue Stick
  const cue = state.balls.find((b) => b.id === 0 && !b.pocketed);
  if (cue && !state.ballsMoving && !state.hasWinner && state.isHumanTurn && !state.isReplay) {
    if (state.ballInHand) {
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsedSec * 6.2);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cue.x, cue.y, BALL_R + 7.5 + pulse * 3, 0, Math.PI * 2);
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.restore();
    }

    const aim = computeAimPreview(state.balls, state.aimAngle, state.spin, {
      tableShape: shape,
      laserWalls: state.laserWalls,
      aimLengthScale: state.aimLengthScale ?? 1,
    });
    if (aim) {
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsedSec * 5.6);
      const dashOffset = -(state.elapsedSec * 28);
      ctx.save();

      // Soft outer luminous cyan/gold laser halo
      ctx.strokeStyle = state.power01 > 0.65 ? 'rgba(250, 204, 21, 0.3)' : 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 6.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      ctx.lineTo(aim.ghostX, aim.ghostY);
      ctx.stroke();

      // Crisp animated dotted laser line
      ctx.strokeStyle = state.power01 > 0.65 ? '#FDE047' : '#7DD3FC';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 7]);
      ctx.lineDashOffset = dashOffset;
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      ctx.lineTo(aim.ghostX, aim.ghostY);
      ctx.stroke();

      // Pulsing target-lock ghost-ball reticle
      ctx.setLineDash([]);
      if (aim.hitType === 'ball') {
        const lockR = BALL_R + 4.5 + pulse * 4;
        ctx.beginPath();
        ctx.arc(aim.ghostX, aim.ghostY, lockR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.46 - pulse * 0.24})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const tickR = BALL_R + 4;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        for (let q = 0; q < 4; q++) {
          const a = q * (Math.PI / 2) + Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(aim.ghostX + Math.cos(a) * (tickR - 2.5), aim.ghostY + Math.sin(a) * (tickR - 2.5));
          ctx.lineTo(aim.ghostX + Math.cos(a) * (tickR + 3.5), aim.ghostY + Math.sin(a) * (tickR + 3.5));
          ctx.stroke();
        }
      }

      // Main ghost-ball impact ring
      ctx.beginPath();
      ctx.arc(aim.ghostX, aim.ghostY, BALL_R, 0, Math.PI * 2);
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle =
        aim.hitType === 'laser'
          ? '#22D3EE'
          : aim.hitType === 'ball'
            ? '#FEF08A'
            : 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 2.3;
      ctx.stroke();

      // Reflected laser preview ray when aiming at a reflective laser barrier!
      if (aim.hitType === 'laser' && aim.laserReflectX !== undefined && aim.laserReflectY !== undefined) {
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = dashOffset;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.34)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(aim.ghostX, aim.ghostY);
        ctx.lineTo(aim.laserReflectX, aim.laserReflectY);
        ctx.stroke();

        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(aim.ghostX, aim.ghostY);
        ctx.lineTo(aim.laserReflectX, aim.laserReflectY);
        ctx.stroke();
      }

      // Crisp inner pinpoint contact dot
      ctx.setLineDash([]);
      ctx.fillStyle = aim.hitType === 'laser' ? '#67E8F9' : aim.hitType === 'ball' ? '#FEF08A' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(aim.ghostX, aim.ghostY, 3, 0, Math.PI * 2);
      ctx.fill();

      // Dual post-collision trajectories (Full Pocket-Lock Target Ray + Cue Deflection Vector)
      if (aim.hitType === 'ball' && aim.objDirX !== undefined && aim.objDirY !== undefined) {
        const objStartX = aim.ghostX + aim.objDirX * BALL_R * 2;
        const objStartY = aim.ghostY + aim.objDirY * BALL_R * 2;
        const objEndX = aim.objEndX ?? aim.ghostX + aim.objDirX * (BALL_R * 2 + 180);
        const objEndY = aim.objEndY ?? aim.ghostY + aim.objDirY * (BALL_R * 2 + 180);
        const lockedPocket =
          aim.objPocketHit !== null && aim.objPocketHit !== undefined
            ? pockets[aim.objPocketHit]
            : null;

        ctx.strokeStyle = lockedPocket ? 'rgba(52, 211, 153, 0.36)' : 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = lockedPocket ? 7.5 : 6.2;
        ctx.beginPath();
        ctx.moveTo(objStartX, objStartY);
        ctx.lineTo(objEndX, objEndY);
        ctx.stroke();

        ctx.strokeStyle = lockedPocket ? '#34D399' : '#38BDF8';
        ctx.lineWidth = lockedPocket ? 3 : 2.6;
        ctx.setLineDash([7, 4]);
        ctx.lineDashOffset = dashOffset;
        ctx.beginPath();
        ctx.moveTo(objStartX, objStartY);
        ctx.lineTo(objEndX, objEndY);
        ctx.stroke();

        const angObj = Math.atan2(aim.objDirY, aim.objDirX);
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(objEndX, objEndY);
        ctx.lineTo(objEndX - Math.cos(angObj - 0.48) * 10, objEndY - Math.sin(angObj - 0.48) * 10);
        ctx.moveTo(objEndX, objEndY);
        ctx.lineTo(objEndX - Math.cos(angObj + 0.48) * 10, objEndY - Math.sin(angObj + 0.48) * 10);
        ctx.strokeStyle = lockedPocket ? '#6EE7B7' : '#7DD3FC';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        if (lockedPocket) {
          ctx.beginPath();
          ctx.arc(lockedPocket.x, lockedPocket.y, lockedPocket.r + 3.5 + pulse * 3, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
          ctx.lineWidth = 2.8;
          ctx.stroke();
        }

        const useSpin = Math.abs(state.spin.y) > 0.08 || Math.abs(state.spin.x) > 0.1;
        const dVecX = useSpin ? (aim.spinPostX ?? aim.cueDeflectX ?? 0) : (aim.cueDeflectX ?? 0);
        const dVecY = useSpin ? (aim.spinPostY ?? aim.cueDeflectY ?? 0) : (aim.cueDeflectY ?? 0);
        if (Math.hypot(dVecX, dVecY) > 0.05) {
          const defEndX = aim.ghostX + dVecX * (92 * (state.aimLengthScale ?? 1));
          const defEndY = aim.ghostY + dVecY * (92 * (state.aimLengthScale ?? 1));
          const defColor = useSpin
            ? state.spin.y > 0.08
              ? 'rgba(52, 211, 153, 0.94)'
              : state.spin.y < -0.08
                ? 'rgba(251, 146, 60, 0.94)'
                : 'rgba(103, 232, 249, 0.92)'
            : 'rgba(253, 224, 71, 0.85)';

          ctx.strokeStyle = 'rgba(0,0,0,0.24)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(aim.ghostX, aim.ghostY);
          ctx.lineTo(defEndX, defEndY);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(aim.ghostX, aim.ghostY);
          ctx.lineTo(defEndX, defEndY);
          ctx.strokeStyle = defColor;
          ctx.lineWidth = 2.3;
          ctx.setLineDash([4, 4]);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.fillStyle = defColor;
          ctx.beginPath();
          ctx.arc(defEndX, defEndY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawCustomCueStick(ctx, cue, state.aimAngle, state.power01, state.cueSkin);
  } else if (cue && !state.ballsMoving && !state.hasWinner && state.showAiCue && !state.isReplay) {
    // Realistic AI live aiming preview: gently sweeps cue stick & pulls back before firing
    ctx.save();
    ctx.globalAlpha = 0.92;
    drawCustomCueStick(ctx, cue, state.aiCueAngle ?? state.aimAngle, state.aiCuePower ?? 0.2, state.cueSkin);
    ctx.restore();
  }

  // 6. Particles & Floating Combo / +2s Popups
  renderParticles(ctx, state.particles);
  renderFloatingTexts(ctx, state.floatingTexts);

  // 7. Slow-Mo Replay cinematic vignette wash
  if (state.isReplay) {
    const vig = ctx.createRadialGradient(
      OUTER_W * 0.5,
      OUTER_H * 0.5,
      OUTER_H * 0.3,
      OUTER_W * 0.5,
      OUTER_H * 0.5,
      OUTER_W * 0.62
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(12, 10, 28, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, OUTER_W, OUTER_H);
  }
}
