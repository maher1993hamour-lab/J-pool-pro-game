import {
  getPawnGridCoord,
  getTrackIndex,
  LUDO_HOME_COLUMNS,
  LUDO_OUTER_TRACK,
  LUDO_STAR_SAFE_INDICES,
  LUDO_START_SAFE_INDICES,
  LUDO_YARD_SLOTS,
} from './ludoEngine';
import type {GridCoord} from './ludoEngine';
import {
  LUDO_BOARD_THEMES,
  LUDO_COLOR_META,
} from './ludoTypes';
import type {
  LudoBoardThemeId,
  LudoColor,
  LudoPawn,
  LudoPawnSkinId,
  LudoPlayer,
} from './ludoTypes';

export interface LudoParticle {
  x: number; // normalized 0..1 relative to canvas board box
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'confetti' | 'ring';
}

export interface LudoActiveHop {
  color: LudoColor;
  pawnIndex: number;
  fromCoord: GridCoord;
  pathCoords: GridCoord[];
  progress: number; // 0..pathCoords.length
  trailPoints: Array<{x: number; y: number; alpha: number}>;
}

export interface LudoRenderState {
  width: number;
  height: number;
  dpr: number;
  themeId: LudoBoardThemeId;
  pawnSkinId: LudoPawnSkinId;
  players: LudoPlayer[];
  activeSeat: number;
  validPawnIndices: number[]; // for activeSeat
  canSelectPawn: boolean;
  elapsedSec: number;
  activeHop: LudoActiveHop | null;
  particles: LudoParticle[];
  shakeX: number;
  shakeY: number;
}

export interface LudoBoardLayout {
  boardX: number;
  boardY: number;
  boardSize: number;
  innerX: number;
  innerY: number;
  innerSize: number;
  cell: number;
}

export function computeLudoLayout(width: number, height: number): LudoBoardLayout {
  const pad = Math.min(width, height) * 0.028;
  const maxDim = Math.max(200, Math.min(width - pad * 2, height - pad * 2));
  const boardSize = maxDim;
  const boardX = (width - boardSize) * 0.5;
  const boardY = (height - boardSize) * 0.5;
  const frameThickness = boardSize * 0.046;
  const innerSize = boardSize - frameThickness * 2;
  const innerX = boardX + frameThickness;
  const innerY = boardY + frameThickness;
  const cell = innerSize / 15;
  return {boardX, boardY, boardSize, innerX, innerY, innerSize, cell};
}

// Offscreen cache for static ultra-detailed board texture per theme
const boardCanvasCache = new Map<string, HTMLCanvasElement>();

function drawGoldenStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string | CanvasGradient,
  stroke?: string
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1, outerR * 0.09);
    ctx.stroke();
  }
}

function drawRoyalCrownIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string | CanvasGradient,
  stroke: string
) {
  const w = size;
  const h = size * 0.68;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.48, cy + h * 0.38);
  ctx.lineTo(cx - w * 0.54, cy - h * 0.24);
  ctx.lineTo(cx - w * 0.22, cy + h * 0.06);
  ctx.lineTo(cx, cy - h * 0.46);
  ctx.lineTo(cx + w * 0.22, cy + h * 0.06);
  ctx.lineTo(cx + w * 0.54, cy - h * 0.24);
  ctx.lineTo(cx + w * 0.48, cy + h * 0.38);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1, size * 0.045);
  ctx.stroke();

  // Base crown band
  ctx.fillStyle = stroke;
  ctx.fillRect(cx - w * 0.46, cy + h * 0.32, w * 0.92, Math.max(2, h * 0.14));

  // Tiny jewel dots on peaks
  for (const [px, py] of [
    [cx - w * 0.53, cy - h * 0.27],
    [cx, cy - h * 0.49],
    [cx + w * 0.53, cy - h * 0.27],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.4, size * 0.065), 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
}

function getCachedBoardCanvas(themeId: LudoBoardThemeId, sizePx: number): HTMLCanvasElement {
  const bucket = Math.max(480, Math.min(1024, Math.ceil(sizePx / 64) * 64));
  const key = `v2_${themeId}_${bucket}`;
  const existing = boardCanvasCache.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = bucket;
  c.height = bucket;
  const ctx = c.getContext('2d')!;
  const theme = LUDO_BOARD_THEMES[themeId];
  const frame = bucket * 0.046;
  const inner = bucket - frame * 2;
  const cell = inner / 15;
  const radius = bucket * 0.042;

  // 1. Sculpted Mahogany / Emerald / Obsidian Outer Frame with wood grain
  const frameGrad = ctx.createLinearGradient(0, 0, bucket, bucket);
  frameGrad.addColorStop(0, theme.frameLight);
  frameGrad.addColorStop(0.28, theme.frameMid);
  frameGrad.addColorStop(0.7, theme.frameDark);
  frameGrad.addColorStop(1, theme.frameMid);
  ctx.fillStyle = frameGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, bucket, bucket, radius);
  ctx.fill();

  // Subtle wood/stone grain lines across outer frame
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, bucket, bucket, radius);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,220,170,0.065)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const yy = (i / 42) * bucket;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.bezierCurveTo(bucket * 0.3, yy + Math.sin(i * 1.4) * 8, bucket * 0.7, yy - Math.cos(i * 1.1) * 8, bucket, yy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer gleaming 24K brushed gold bezel border
  ctx.strokeStyle = theme.goldTrim;
  ctx.lineWidth = Math.max(3, bucket * 0.0065);
  ctx.beginPath();
  ctx.roundRect(bucket * 0.012, bucket * 0.012, bucket - bucket * 0.024, bucket - bucket * 0.024, radius * 0.85);
  ctx.stroke();

  // Decorative brass corner medallions
  for (const [mx, my] of [
    [frame * 0.56, frame * 0.56],
    [bucket - frame * 0.56, frame * 0.56],
    [frame * 0.56, bucket - frame * 0.56],
    [bucket - frame * 0.56, bucket - frame * 0.56],
  ]) {
    ctx.fillStyle = theme.goldTrim;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(4, frame * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.goldBright;
    ctx.beginPath();
    ctx.arc(mx - frame * 0.05, my - frame * 0.05, Math.max(1.8, frame * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner recessed dark lip framing the playing surface
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath();
  ctx.roundRect(frame - 4, frame - 4, inner + 8, inner + 8, 12);
  ctx.fill();
  ctx.strokeStyle = theme.goldTrim;
  ctx.lineWidth = Math.max(2, bucket * 0.004);
  ctx.beginPath();
  ctx.roundRect(frame - 2, frame - 2, inner + 4, inner + 4, 10);
  ctx.stroke();

  // 2. Playing Field Marble Base
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(frame, frame, inner, inner, 8);
  ctx.clip();
  ctx.fillStyle = theme.tileBase;
  ctx.fillRect(frame, frame, inner, inner);

  // Subtle marble tile grid on track zone
  for (let r = 0; r < 15; r++) {
    for (let col = 0; col < 15; col++) {
      const tx = frame + col * cell;
      const ty = frame + r * cell;
      const isAlt = (r + col) % 2 === 0;
      ctx.fillStyle = isAlt ? theme.tileBase : theme.tileAlt;
      ctx.fillRect(tx, ty, cell, cell);
      ctx.strokeStyle = theme.tileBorder;
      ctx.lineWidth = Math.max(0.8, cell * 0.028);
      ctx.strokeRect(tx, ty, cell, cell);
    }
  }

  // Subtle marble veining across inner surface
  ctx.strokeStyle = themeId === 'obsidian' ? 'rgba(255,255,255,0.03)' : 'rgba(130,100,60,0.06)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(frame + (i * 53) % inner, frame);
    ctx.quadraticCurveTo(frame + inner * 0.5, frame + inner * ((i * 0.13) % 1), frame + ((i * 97) % inner), frame + inner);
    ctx.stroke();
  }

  // 3. Draw 4 Velvet-Textured Jewel Quadrants (Home Yards)
  const quads: Array<{color: LudoColor; gx: number; gy: number}> = [
    {color: 'red', gx: 0, gy: 0},
    {color: 'green', gx: 9, gy: 0},
    {color: 'yellow', gx: 9, gy: 9},
    {color: 'blue', gx: 0, gy: 9},
  ];

  for (const q of quads) {
    const meta = LUDO_COLOR_META[q.color];
    const qx = frame + q.gx * cell;
    const qy = frame + q.gy * cell;
    const qSize = cell * 6;

    // Deep, rich jewel-toned velvet radial gradient filling the ENTIRE 6x6 corner quadrant
    const vg = ctx.createRadialGradient(
      qx + qSize * 0.42,
      qy + qSize * 0.36,
      cell * 0.35,
      qx + qSize * 0.5,
      qy + qSize * 0.5,
      qSize * 0.78
    );
    if (q.color === 'red') {
      vg.addColorStop(0, '#D91A3C');
      vg.addColorStop(0.55, '#8F0E26');
      vg.addColorStop(1, '#3E0510');
    } else if (q.color === 'green') {
      vg.addColorStop(0, '#0FA968');
      vg.addColorStop(0.55, '#076843');
      vg.addColorStop(1, '#022A1B');
    } else if (q.color === 'blue') {
      vg.addColorStop(0, '#2363E6');
      vg.addColorStop(0.55, '#123892');
      vg.addColorStop(1, '#07163E');
    } else {
      // Imperial Gold rich amber-velvet (deep enough for high-contrast golden filigree)
      vg.addColorStop(0, '#E39B12');
      vg.addColorStop(0.55, '#9F5E06');
      vg.addColorStop(1, '#472402');
    }
    ctx.fillStyle = vg;
    ctx.fillRect(qx, qy, qSize, qSize);

    // Subtle woven velvet micro-grain noise across the whole quadrant
    let seed = q.gx * 97 + q.gy * 31 + 11;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 460; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,214,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(qx + rand() * qSize, qy + rand() * qSize, 1.8, 1.8);
    }

    // Diagonal velvet studio sheen across corner base
    const vsheen = ctx.createLinearGradient(qx, qy, qx + qSize, qy + qSize);
    vsheen.addColorStop(0, 'rgba(255,245,215,0.12)');
    vsheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    vsheen.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = vsheen;
    ctx.fillRect(qx, qy, qSize, qSize);

    // NO WHITE BOX: Inner double-gold filigree frames directly on deep jewel velvet!
    const padOuter = cell * 0.46;
    const sizeOuter = qSize - padOuter * 2;
    const padInner = cell * 0.68;
    const sizeInner = qSize - padInner * 2;

    // Outer filigree gold border
    ctx.strokeStyle = theme.goldTrim;
    ctx.lineWidth = Math.max(2.6, cell * 0.085);
    ctx.beginPath();
    ctx.roundRect(qx + padOuter, qy + padOuter, sizeOuter, sizeOuter, cell * 0.42);
    ctx.stroke();

    // Inner bright 24K gold hairline filigree border
    ctx.strokeStyle = theme.goldBright;
    ctx.lineWidth = Math.max(1.4, cell * 0.042);
    ctx.beginPath();
    ctx.roundRect(qx + padInner, qy + padInner, sizeInner, sizeInner, cell * 0.3);
    ctx.stroke();

    // Decorative gold corner diamond rosettes between the double filigree frames
    const cornerPts: Array<[number, number]> = [
      [qx + padOuter * 0.72, qy + padOuter * 0.72],
      [qx + qSize - padOuter * 0.72, qy + padOuter * 0.72],
      [qx + padOuter * 0.72, qy + qSize - padOuter * 0.72],
      [qx + qSize - padOuter * 0.72, qy + qSize - padOuter * 0.72],
    ];
    for (const [cxPt, cyPt] of cornerPts) {
      const dr = Math.max(3.5, cell * 0.14);
      ctx.fillStyle = theme.goldBright;
      ctx.beginPath();
      ctx.moveTo(cxPt, cyPt - dr);
      ctx.lineTo(cxPt + dr, cyPt);
      ctx.lineTo(cxPt, cyPt + dr);
      ctx.lineTo(cxPt - dr, cyPt);
      ctx.closePath();
      ctx.fill();
    }

    // Center subtle embossed golden crest line connecting the 4 pedestals
    const midQx = qx + qSize * 0.5;
    const midQy = qy + qSize * 0.5;
    ctx.strokeStyle = 'rgba(253,230,138,0.28)';
    ctx.lineWidth = Math.max(1.2, cell * 0.04);
    ctx.beginPath();
    ctx.arc(midQx, midQy, cell * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // 4 Glowing Golden Circular Pedestals inside the deep jewel velvet yard
    for (const slot of LUDO_YARD_SLOTS[q.color]) {
      const sx = frame + (slot.col + 0.5) * cell;
      const sy = frame + (slot.row + 0.5) * cell;
      const pr = cell * 0.54;

      // Soft warm golden radial halo beneath pedestal
      const halo = ctx.createRadialGradient(sx, sy, pr * 0.25, sx, sy, pr * 1.48);
      halo.addColorStop(0, 'rgba(253,224,71,0.5)');
      halo.addColorStop(0.55, 'rgba(245,158,11,0.18)');
      halo.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, pr * 1.48, 0, Math.PI * 2);
      ctx.fill();

      // Contact drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy + 2.5, pr * 1.06, 0, Math.PI * 2);
      ctx.fill();

      // Beveled golden outer medallion ring
      const ringGrad = ctx.createLinearGradient(sx - pr, sy - pr, sx + pr, sy + pr);
      ringGrad.addColorStop(0, '#FEF9C3');
      ringGrad.addColorStop(0.42, '#F5C451');
      ringGrad.addColorStop(0.75, '#B45309');
      ringGrad.addColorStop(1, '#FDE68A');
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, pr, 0, Math.PI * 2);
      ctx.fill();

      // Recessed jewel velvet center socket inside golden pedestal
      const sockR = pr * 0.78;
      const pg = ctx.createRadialGradient(sx - sockR * 0.24, sy - sockR * 0.26, sockR * 0.1, sx, sy, sockR);
      pg.addColorStop(0, meta.light);
      pg.addColorStop(0.52, meta.primary);
      pg.addColorStop(1, meta.velvetOuter);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(sx, sy, sockR, 0, Math.PI * 2);
      ctx.fill();

      // Bright crisp inner rim highlight
      ctx.strokeStyle = 'rgba(255,249,195,0.85)';
      ctx.lineWidth = Math.max(1.2, cell * 0.04);
      ctx.stroke();
    }

    // Outer gold border separating quadrant from track
    ctx.strokeStyle = theme.goldTrim;
    ctx.lineWidth = Math.max(2.2, cell * 0.07);
    ctx.strokeRect(qx, qy, qSize, qSize);
  }

  // 4. Draw Colored Home Stretch Lanes (5 tiles each)
  (['red', 'green', 'yellow', 'blue'] as LudoColor[]).forEach((color) => {
    const meta = LUDO_COLOR_META[color];
    for (const hc of LUDO_HOME_COLUMNS[color]) {
      const tx = frame + hc.col * cell;
      const ty = frame + hc.row * cell;
      const lg = ctx.createLinearGradient(tx, ty, tx + cell, ty + cell);
      lg.addColorStop(0, meta.light);
      lg.addColorStop(0.55, meta.primary);
      lg.addColorStop(1, meta.dark);
      ctx.fillStyle = lg;
      ctx.fillRect(tx + 1, ty + 1, cell - 2, cell - 2);
      ctx.strokeStyle = theme.goldTrim;
      ctx.lineWidth = Math.max(1, cell * 0.04);
      ctx.strokeRect(tx + 1, ty + 1, cell - 2, cell - 2);
    }
  });

  // 5. Colored Starting Track Tiles + Directional Gold Arrows + 4 Golden Star Safe Squares
  LUDO_OUTER_TRACK.forEach((coord, idx) => {
    const tx = frame + coord.col * cell;
    const ty = frame + coord.row * cell;
    const cx = tx + cell * 0.5;
    const cy = ty + cell * 0.5;

    if (LUDO_START_SAFE_INDICES.has(idx)) {
      const owner: LudoColor = idx === 0 ? 'red' : idx === 13 ? 'green' : idx === 26 ? 'yellow' : 'blue';
      const meta = LUDO_COLOR_META[owner];
      const sg = ctx.createRadialGradient(cx - cell * 0.15, cy - cell * 0.15, 2, cx, cy, cell * 0.7);
      sg.addColorStop(0, meta.light);
      sg.addColorStop(0.6, meta.primary);
      sg.addColorStop(1, meta.dark);
      ctx.fillStyle = sg;
      ctx.fillRect(tx + 1, ty + 1, cell - 2, cell - 2);
      ctx.strokeStyle = theme.goldBright;
      ctx.lineWidth = Math.max(1.4, cell * 0.05);
      ctx.strokeRect(tx + 1, ty + 1, cell - 2, cell - 2);
      drawGoldenStar(ctx, cx, cy, cell * 0.34, cell * 0.16, '#FEF08A', '#854D0E');
    } else if (LUDO_STAR_SAFE_INDICES.has(idx)) {
      const starTileGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.65);
      starTileGrad.addColorStop(0, themeId === 'obsidian' ? '#3B2F12' : '#FEF3C7');
      starTileGrad.addColorStop(1, themeId === 'obsidian' ? '#1E2433' : '#FDE68A');
      ctx.fillStyle = starTileGrad;
      ctx.fillRect(tx + 1, ty + 1, cell - 2, cell - 2);
      ctx.strokeStyle = theme.goldTrim;
      ctx.lineWidth = Math.max(1.4, cell * 0.05);
      ctx.strokeRect(tx + 1, ty + 1, cell - 2, cell - 2);

      const starGrad = ctx.createLinearGradient(cx - cell * 0.3, cy - cell * 0.3, cx + cell * 0.3, cy + cell * 0.3);
      starGrad.addColorStop(0, '#FEF08A');
      starGrad.addColorStop(0.5, '#F59E0B');
      starGrad.addColorStop(1, '#B45309');
      drawGoldenStar(ctx, cx, cy, cell * 0.36, cell * 0.17, starGrad, '#78350F');
    }
  });

  // Subtle gold entrance arrows into each home column
  const arrows: Array<{col: number; row: number; dir: number; color: string}> = [
    {col: 0, row: 7, dir: 0, color: LUDO_COLOR_META.red.primary},
    {col: 7, row: 0, dir: Math.PI / 2, color: LUDO_COLOR_META.green.primary},
    {col: 14, row: 7, dir: Math.PI, color: LUDO_COLOR_META.yellow.primary},
    {col: 7, row: 14, dir: -Math.PI / 2, color: LUDO_COLOR_META.blue.primary},
  ];
  for (const ar of arrows) {
    ctx.save();
    ctx.translate(frame + (ar.col + 0.5) * cell, frame + (ar.row + 0.5) * cell);
    ctx.rotate(ar.dir);
    ctx.fillStyle = ar.color;
    ctx.beginPath();
    ctx.moveTo(cell * 0.28, 0);
    ctx.lineTo(-cell * 0.18, -cell * 0.24);
    ctx.lineTo(-cell * 0.18, cell * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.goldBright;
    ctx.lineWidth = Math.max(1, cell * 0.035);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Center Home Sanctuary (4 glossy jewel triangles meeting under a 24K golden crown!)
  const midX = frame + 7.5 * cell;
  const midY = frame + 7.5 * cell;
  const hLeft = frame + 6 * cell;
  const hTop = frame + 6 * cell;
  const hSize = cell * 3;

  const tris: Array<{color: LudoColor; p1: [number, number]; p2: [number, number]}> = [
    {color: 'red', p1: [hLeft, hTop], p2: [hLeft, hTop + hSize]},
    {color: 'green', p1: [hLeft, hTop], p2: [hLeft + hSize, hTop]},
    {color: 'yellow', p1: [hLeft + hSize, hTop], p2: [hLeft + hSize, hTop + hSize]},
    {color: 'blue', p1: [hLeft, hTop + hSize], p2: [hLeft + hSize, hTop + hSize]},
  ];
  for (const t of tris) {
    const meta = LUDO_COLOR_META[t.color];
    const tg = ctx.createLinearGradient(midX, midY, (t.p1[0] + t.p2[0]) * 0.5, (t.p1[1] + t.p2[1]) * 0.5);
    tg.addColorStop(0, meta.light);
    tg.addColorStop(0.5, meta.primary);
    tg.addColorStop(1, meta.dark);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(t.p1[0], t.p1[1]);
    ctx.lineTo(t.p2[0], t.p2[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.goldBright;
    ctx.lineWidth = Math.max(1.8, cell * 0.06);
    ctx.stroke();
  }

  // Gold square trim around center hub
  ctx.strokeStyle = theme.goldTrim;
  ctx.lineWidth = Math.max(2.4, cell * 0.08);
  ctx.strokeRect(hLeft, hTop, hSize, hSize);

  // Studio overhead lighting sheen across entire playing field
  const sheen = ctx.createRadialGradient(
    frame + inner * 0.3,
    frame + inner * 0.24,
    inner * 0.05,
    frame + inner * 0.5,
    frame + inner * 0.5,
    inner * 0.78
  );
  sheen.addColorStop(0, 'rgba(255,250,235,0.16)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(frame, frame, inner, inner);

  ctx.restore();

  if (boardCanvasCache.size > 8) {
    const firstKey = boardCanvasCache.keys().next().value;
    if (firstKey) boardCanvasCache.delete(firstKey);
  }
  boardCanvasCache.set(key, c);
  return c;
}

// Draw Glossy 3D Crown-Topped Chess-Like Pawn
function draw3DPawn(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: LudoColor,
  pawnSkinId: LudoPawnSkinId,
  isSelectable: boolean,
  elapsedSec: number,
  hopLiftPx: number,
  stackCount?: number
) {
  const meta = LUDO_COLOR_META[color];
  const drawY = cy - hopLiftPx;

  ctx.save();

  // Pulsing golden selection ring beneath legally movable pawns!
  if (isSelectable) {
    const pulse = 1 + Math.sin(elapsedSec * 7.5) * 0.14;
    ctx.save();
    ctx.strokeStyle = 'rgba(250,204,21,0.34)';
    ctx.lineWidth = Math.max(6.2, r * 0.5);
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.16, r * 1.24 * pulse, r * 0.94 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = Math.max(2.4, r * 0.22);
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.16, r * 1.24 * pulse, r * 0.94 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Soft grounded contact shadow (expands & fades slightly while hopping in the air)
  const shadowScale = Math.max(0.55, 1 - hopLiftPx / (r * 4.5));
  ctx.fillStyle = `rgba(0,0,0,${0.48 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy + r * 0.34, r * 0.96 * shadowScale, r * 0.48 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Metallic 24K Gold Lower Pedestal Flange (3D base rim for ALL 16 pawns!)
  const goldBaseGrad = ctx.createLinearGradient(cx - r, drawY + r * 0.1, cx + r, drawY + r * 0.36);
  goldBaseGrad.addColorStop(0, '#92400E');
  goldBaseGrad.addColorStop(0.28, '#FEF08A');
  goldBaseGrad.addColorStop(0.6, '#D97706');
  goldBaseGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = goldBaseGrad;
  ctx.beginPath();
  ctx.ellipse(cx, drawY + r * 0.26, r * 0.94, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jewel Pedestal Base Collar
  const baseGrad = ctx.createLinearGradient(cx - r, drawY, cx + r, drawY);
  baseGrad.addColorStop(0, meta.dark);
  baseGrad.addColorStop(0.32, meta.light);
  baseGrad.addColorStop(0.58, meta.primary);
  baseGrad.addColorStop(1, meta.dark);

  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.ellipse(cx, drawY + r * 0.16, r * 0.84, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  ctx.stroke();

  // Tapered chess-like sculptural pawn torso with vertical specular sheen
  const bodyGrad = ctx.createLinearGradient(cx - r * 0.72, drawY - r * 0.4, cx + r * 0.72, drawY + r * 0.2);
  bodyGrad.addColorStop(0, meta.dark);
  bodyGrad.addColorStop(0.3, meta.light);
  bodyGrad.addColorStop(0.52, meta.primary);
  bodyGrad.addColorStop(0.78, meta.primary);
  bodyGrad.addColorStop(1, meta.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.64, drawY + r * 0.12);
  ctx.quadraticCurveTo(cx - r * 0.24, drawY - r * 0.42, cx - r * 0.42, drawY - r * 0.66);
  ctx.lineTo(cx + r * 0.42, drawY - r * 0.66);
  ctx.quadraticCurveTo(cx + r * 0.24, drawY - r * 0.42, cx + r * 0.64, drawY + r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(254,240,138,0.45)';
  ctx.lineWidth = Math.max(0.8, r * 0.045);
  ctx.stroke();

  // Sculpted 24K gold collar ring around pawn neck
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = Math.max(2, r * 0.145);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.44, drawY - r * 0.34);
  ctx.quadraticCurveTo(cx, drawY - r * 0.22, cx + r * 0.44, drawY - r * 0.34);
  ctx.stroke();

  // Glossy 3D spherical head
  const headY = drawY - r * 0.8;
  const headR = r * 0.56;
  const headGrad = ctx.createRadialGradient(
    cx - headR * 0.34,
    headY - headR * 0.36,
    headR * 0.1,
    cx,
    headY,
    headR
  );
  headGrad.addColorStop(0, '#FFFFFF');
  headGrad.addColorStop(0.28, meta.light);
  headGrad.addColorStop(0.7, meta.primary);
  headGrad.addColorStop(1, meta.dark);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253,230,138,0.9)';
  ctx.lineWidth = Math.max(1.2, r * 0.075);
  ctx.stroke();

  // Crisp studio glass specular highlight on head
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.beginPath();
  ctx.ellipse(cx - headR * 0.28, headY - headR * 0.3, headR * 0.27, headR * 0.15, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // ALL 16 pawns wear a gleaming 3D Golden Crown atop the chess-like head!
  const crownScale = pawnSkinId === 'royal_crown' ? 0.98 : 0.78;
  const cg = ctx.createLinearGradient(cx - r * 0.42, headY - headR * 1.65, cx + r * 0.42, headY - headR * 0.5);
  cg.addColorStop(0, '#FEF9C3');
  cg.addColorStop(0.5, '#FACC15');
  cg.addColorStop(1, '#92400E');
  ctx.save();
  if (pawnSkinId === 'royal_crown') {
    const aura = ctx.createRadialGradient(cx, headY - headR * 0.96, 1, cx, headY - headR * 0.96, r * 0.95);
    aura.addColorStop(0, 'rgba(253,224,71,0.45)');
    aura.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.96, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  drawRoyalCrownIcon(ctx, cx, headY - headR * 0.96, r * crownScale, cg, '#451A03');
  ctx.restore();

  // Extra radiant diamond crystal crest for the Crystal Gem Armory skin
  if (pawnSkinId === 'crystal_gem') {
    ctx.save();
    const gemAura = ctx.createRadialGradient(cx, headY - headR * 1.32, 1, cx, headY - headR * 1.32, headR * 0.9);
    gemAura.addColorStop(0, 'rgba(224,242,254,0.6)');
    gemAura.addColorStop(1, 'rgba(224,242,254,0)');
    ctx.fillStyle = gemAura;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 1.32, headR * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx, headY - headR * 1.72);
    ctx.lineTo(cx + headR * 0.32, headY - headR * 1.28);
    ctx.lineTo(cx, headY - headR * 0.98);
    ctx.lineTo(cx - headR * 0.32, headY - headR * 1.28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = meta.light;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Optional tiny stack count badge when multiple pawns share a square
  if (stackCount && stackCount > 1) {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + r * 0.62, headY - r * 0.15, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${Math.max(9, r * 0.54)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(stackCount), cx + r * 0.62, headY - r * 0.15);
  }

  ctx.restore();
}

export function renderLudoScene(
  ctx: CanvasRenderingContext2D,
  state: LudoRenderState
): LudoBoardLayout {
  const {width: w, height: h, dpr, themeId, pawnSkinId, elapsedSec} = state;
  const theme = LUDO_BOARD_THEMES[themeId];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Studio Spotlight Arena Backdrop (zero wasted black margins)
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, Math.min(w, h) * 0.1, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.62);
  bg.addColorStop(0, theme.bgInner);
  bg.addColorStop(1, theme.bgOuter);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const layout = computeLudoLayout(w, h);
  const {boardX, boardY, boardSize, innerX, innerY, cell} = layout;

  ctx.save();
  ctx.translate(state.shakeX, state.shakeY);

  // Elevated 3D Mahogany Board Drop Shadow (zero shadowBlur)
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(boardX - 8, boardY + 6, boardSize + 16, boardSize + 18);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(boardX - 2, boardY + 10, boardSize + 4, boardSize + 8);
  const cachedBoard = getCachedBoardCanvas(themeId, boardSize * dpr);
  ctx.drawImage(cachedBoard, boardX, boardY, boardSize, boardSize);
  ctx.restore();

  // Animated shimmering glow on the 4 golden star safe-squares
  const shimmer = 0.25 + 0.2 * Math.sin(elapsedSec * 3.8);
  for (const idx of LUDO_STAR_SAFE_INDICES) {
    const coord = LUDO_OUTER_TRACK[idx];
    const sx = innerX + (coord.col + 0.5) * cell;
    const sy = innerY + (coord.row + 0.5) * cell;
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, cell * 0.52);
    sg.addColorStop(0, `rgba(254,240,138,${shimmer})`);
    sg.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, cell * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiant pulsing golden center crown medallion
  const midX = innerX + 7.5 * cell;
  const midY = innerY + 7.5 * cell;
  const cPulse = 1 + Math.sin(elapsedSec * 3.2) * 0.06;
  ctx.save();
  const medGlow = ctx.createRadialGradient(midX, midY, cell * 0.4, midX, midY, cell * 0.88 * cPulse);
  medGlow.addColorStop(0, 'rgba(251,191,36,0.48)');
  medGlow.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = medGlow;
  ctx.beginPath();
  ctx.arc(midX, midY, cell * 0.88 * cPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(midX, midY, cell * 0.56 * cPulse, 0, Math.PI * 2);
  ctx.fill();
  const crownGrad = ctx.createLinearGradient(midX - cell * 0.4, midY - cell * 0.4, midX + cell * 0.4, midY + cell * 0.4);
  crownGrad.addColorStop(0, '#FEF9C3');
  crownGrad.addColorStop(0.5, '#FACC15');
  crownGrad.addColorStop(1, '#B45309');
  ctx.strokeStyle = crownGrad;
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.stroke();
  drawRoyalCrownIcon(ctx, midX, midY, cell * 0.72 * cPulse, crownGrad, '#451A03');
  ctx.restore();

  // Group stationary pawns by tile key so multiple pawns on one tile fan out cleanly
  const grouped = new Map<string, Array<{pawn: LudoPawn; seat: number}>>();
  const activeHop = state.activeHop;

  for (const player of state.players) {
    for (const pawn of player.pawns) {
      if (activeHop && activeHop.color === pawn.color && activeHop.pawnIndex === pawn.index) {
        continue; // drawn smoothly mid-hop below
      }
      const trackIdx = getTrackIndex(pawn.color, pawn.step);
      const key =
        pawn.step === -1
          ? `yard_${pawn.color}_${pawn.index}`
          : pawn.step === 56
            ? `done_${pawn.color}_${pawn.index}`
            : trackIdx !== null
              ? `track_${trackIdx}`
              : `home_${pawn.color}_${pawn.step}`;
      const list = grouped.get(key) || [];
      list.push({pawn, seat: player.seat});
      grouped.set(key, list);
    }
  }

  // Render stationary pawns sorted top-to-bottom for true 3D overlap depth
  const drawQueue: Array<{
    cx: number;
    cy: number;
    r: number;
    pawn: LudoPawn;
    selectable: boolean;
    stackCount?: number;
  }> = [];

  grouped.forEach((items) => {
    const first = items[0];
    const baseCoord = getPawnGridCoord(first.pawn);
    const baseCx = innerX + (baseCoord.col + 0.5) * cell;
    const baseCy = innerY + (baseCoord.row + 0.5) * cell;

    if (items.length === 1) {
      const selectable =
        state.canSelectPawn &&
        first.seat === state.activeSeat &&
        state.validPawnIndices.includes(first.pawn.index);
      drawQueue.push({
        cx: baseCx,
        cy: baseCy,
        r: first.pawn.step === 56 ? cell * 0.28 : cell * 0.36,
        pawn: first.pawn,
        selectable,
      });
    } else {
      const spread = cell * 0.22;
      const offsets: Array<[number, number]> =
        items.length === 2
          ? [[-spread, 0], [spread, 0]]
          : items.length === 3
            ? [[-spread, -spread * 0.7], [spread, -spread * 0.7], [0, spread * 0.8]]
            : [[-spread, -spread], [spread, -spread], [-spread, spread], [spread, spread]];
      items.forEach((it, idx) => {
        const [ox, oy] = offsets[idx % offsets.length];
        const selectable =
          state.canSelectPawn &&
          it.seat === state.activeSeat &&
          state.validPawnIndices.includes(it.pawn.index);
        drawQueue.push({
          cx: baseCx + ox,
          cy: baseCy + oy,
          r: cell * 0.27,
          pawn: it.pawn,
          selectable,
          stackCount: idx === items.length - 1 && items.length > 2 ? items.length : undefined,
        });
      });
    }
  });

  drawQueue.sort((a, b) => a.cy - b.cy);
  for (const d of drawQueue) {
    draw3DPawn(ctx, d.cx, d.cy, d.r, d.pawn.color, pawnSkinId, d.selectable, elapsedSec, 0, d.stackCount);
  }

  // Render active arc-hopping pawn with golden particle trail
  if (activeHop && activeHop.pathCoords.length > 0) {
    // Golden trail ribbon behind hopping pawn
    if (activeHop.trailPoints.length > 1) {
      ctx.save();
      for (let i = 1; i < activeHop.trailPoints.length; i++) {
        const a = activeHop.trailPoints[i - 1];
        const b = activeHop.trailPoints[i];
        ctx.strokeStyle = `rgba(253,224,71,${b.alpha * 0.75})`;
        ctx.lineWidth = Math.max(2, cell * 0.14 * b.alpha);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const totalSegs = activeHop.pathCoords.length;
    const clamped = Math.max(0, Math.min(totalSegs - 0.0001, activeHop.progress));
    const segIdx = Math.floor(clamped);
    const t = clamped - segIdx;
    const pA = segIdx === 0 ? activeHop.fromCoord : activeHop.pathCoords[segIdx - 1];
    const pB = activeHop.pathCoords[segIdx];

    const ax = innerX + (pA.col + 0.5) * cell;
    const ay = innerY + (pA.row + 0.5) * cell;
    const bx = innerX + (pB.col + 0.5) * cell;
    const by = innerY + (pB.row + 0.5) * cell;
    const hx = ax + (bx - ax) * t;
    const hy = ay + (by - ay) * t;
    const hopLift = Math.sin(t * Math.PI) * cell * 0.82;

    draw3DPawn(ctx, hx, hy, cell * 0.4, activeHop.color, pawnSkinId, false, elapsedSec, hopLift);
  }

  // Render impact shockwave rings, golden sparkles, & victory confetti
  for (const pt of state.particles) {
    const px = boardX + pt.x * boardSize;
    const py = boardY + pt.y * boardSize;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'ring') {
      const rr = pt.size * (1 + (1 - alpha) * 2.4) * cell;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(2, 4.5 * alpha);
      ctx.beginPath();
      ctx.arc(px, py, rr, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'confetti') {
      ctx.translate(px, py);
      ctx.rotate((1 - alpha) * 8 + pt.size);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.28, pt.size, pt.size * 0.56);
    } else {
      const pr = Math.max(1.5, pt.size * alpha);
      ctx.fillStyle = pt.color;
      ctx.save();
      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.arc(px, py, pr * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
  return layout;
}

// Convert canvas click/tap coordinates to matching selectable pawn index
export function hitTestSelectablePawn(
  px: number,
  py: number,
  layout: LudoBoardLayout,
  player: LudoPlayer | undefined,
  validPawnIndices: number[]
): number | null {
  if (!player || validPawnIndices.length === 0) return null;
  const {innerX, innerY, cell} = layout;
  let bestIdx: number | null = null;
  let bestDist = cell * 0.88; // generous touch hit target for iPad & mobile!

  for (const idx of validPawnIndices) {
    const pawn = player.pawns[idx];
    if (!pawn) continue;
    const coord = getPawnGridCoord(pawn);
    const cx = innerX + (coord.col + 0.5) * cell;
    const cy = innerY + (coord.row + 0.5) * cell;
    const d = Math.hypot(px - cx, py - cy);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = idx;
    }
  }
  return bestIdx;
}
