import type {
  BladeParticle,
  BladePlayerColor,
  BladeSkinDef,
  FloatingCallout,
  FlyingTarget,
  PetalParticle,
  SlicedHalf,
  TrailPoint,
} from './bladeTypes';

interface CachedBackdrop {
  width: number;
  height: number;
  dpr: number;
  canvas: HTMLCanvasElement;
}

let backdropCache: CachedBackdrop | null = null;

function drawMarblePillar(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  bottomY: number,
  width: number,
  side: 'left' | 'right'
): void {
  const h = bottomY - topY;
  const halfW = width / 2;

  // Pillar shaft (dark sculpted obsidian marble with 3D cylindrical gradient)
  const shaftGrad = ctx.createLinearGradient(x - halfW, 0, x + halfW, 0);
  if (side === 'left') {
    shaftGrad.addColorStop(0, '#070B14');
    shaftGrad.addColorStop(0.32, '#1A2438');
    shaftGrad.addColorStop(0.65, '#2A364F');
    shaftGrad.addColorStop(1, '#0A101D');
  } else {
    shaftGrad.addColorStop(0, '#0A101D');
    shaftGrad.addColorStop(0.35, '#2A364F');
    shaftGrad.addColorStop(0.68, '#1A2438');
    shaftGrad.addColorStop(1, '#070B14');
  }
  ctx.fillStyle = shaftGrad;
  ctx.fillRect(x - halfW, topY, width, h);

  // Subtle marble veining
  ctx.save();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
  ctx.lineWidth = Math.max(1, width * 0.03);
  ctx.beginPath();
  ctx.moveTo(x - halfW * 0.4, topY + h * 0.12);
  ctx.bezierCurveTo(
    x + halfW * 0.2,
    topY + h * 0.35,
    x - halfW * 0.3,
    topY + h * 0.6,
    x + halfW * 0.25,
    topY + h * 0.85
  );
  ctx.stroke();
  ctx.restore();

  // Gold capital & base collars
  const goldGrad = ctx.createLinearGradient(x - halfW * 1.25, 0, x + halfW * 1.25, 0);
  goldGrad.addColorStop(0, '#6B4610');
  goldGrad.addColorStop(0.35, '#F6D365');
  goldGrad.addColorStop(0.65, '#D49B2A');
  goldGrad.addColorStop(1, '#5B3A0B');

  const capH = Math.max(12, width * 0.42);
  const baseH = Math.max(16, width * 0.56);

  // Top capital
  ctx.fillStyle = goldGrad;
  ctx.fillRect(x - halfW * 1.18, topY - capH * 0.2, width * 1.18, capH);
  ctx.fillRect(x - halfW * 1.32, topY - capH * 0.45, width * 1.32, capH * 0.38);

  // Bottom ornate base
  ctx.fillRect(x - halfW * 1.2, bottomY - baseH, width * 1.2, baseH);
  ctx.fillStyle = '#0B1220';
  ctx.fillRect(x - halfW * 1.05, bottomY - baseH * 0.72, width * 1.05, baseH * 0.44);
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x - halfW * 1.05, bottomY - baseH * 0.72, width * 1.05, baseH * 0.44);
}

function drawStaticLanternBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
): void {
  ctx.save();
  // Hanging chain
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 28 * scale);
  ctx.lineTo(x, y - 14 * scale);
  ctx.stroke();

  const w = 22 * scale;
  const h = 34 * scale;
  // Lantern glow body
  const glow = ctx.createRadialGradient(x, y + h * 0.5, 2, x, y + h * 0.5, w * 1.6);
  glow.addColorStop(0, '#FEF08A');
  glow.addColorStop(0.45, '#F59E0B');
  glow.addColorStop(1, 'rgba(245,158,11,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y + h * 0.5, w * 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Glass pane
  const paneGrad = ctx.createLinearGradient(x, y, x, y + h);
  paneGrad.addColorStop(0, '#FEF9C3');
  paneGrad.addColorStop(0.55, '#FBBF24');
  paneGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = paneGrad;
  ctx.fillRect(x - w * 0.5, y, w, h);

  // Dark bronze lattice frame
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2 * scale;
  ctx.strokeRect(x - w * 0.5, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + h);
  ctx.stroke();

  // Top & bottom cap
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x - w * 0.65, y - 5 * scale, w * 1.3, 6 * scale);
  ctx.fillRect(x - w * 0.55, y + h, w * 1.1, 5 * scale);
  ctx.restore();
}

function drawCherryBlossomCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spread: number,
  flip: boolean
): void {
  ctx.save();
  // Dark branch silhouette
  ctx.strokeStyle = '#080C17';
  ctx.lineWidth = Math.max(3, spread * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(flip ? cx + spread * 0.9 : cx - spread * 0.9, cy - spread * 0.25);
  ctx.quadraticCurveTo(cx, cy, flip ? cx - spread * 0.3 : cx + spread * 0.3, cy + spread * 0.24);
  ctx.stroke();

  // Soft sakura blossom clusters
  const dots = [
    [-0.45, -0.18, 0.22],
    [-0.2, -0.05, 0.26],
    [0.08, -0.16, 0.24],
    [0.28, 0.04, 0.2],
    [-0.08, 0.14, 0.21],
    [0.14, 0.22, 0.16],
    [-0.35, 0.08, 0.18],
  ];
  for (const [dx, dy, r] of dots) {
    const px = cx + (flip ? -dx : dx) * spread;
    const py = cy + dy * spread;
    const rad = r * spread;
    const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
    g.addColorStop(0, 'rgba(251, 207, 232, 0.65)');
    g.addColorStop(0.55, 'rgba(244, 114, 182, 0.38)');
    g.addColorStop(1, 'rgba(190, 24, 93, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getCourtyardBackdrop(width: number, height: number, dpr: number): HTMLCanvasElement {
  if (
    backdropCache &&
    backdropCache.width === width &&
    backdropCache.height === height &&
    backdropCache.dpr === dpr
  ) {
    return backdropCache.canvas;
  }

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = Math.max(1, Math.round(width * dpr));
  rawCanvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = rawCanvas.getContext('2d');
  if (!ctx) return rawCanvas;

  ctx.scale(dpr, dpr);

  const horizonY = height * 0.62;
  const centerX = width * 0.5;

  // 1. Deep moonlit night sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#040711');
  skyGrad.addColorStop(0.42, '#0A152B');
  skyGrad.addColorStop(1, '#16294B');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + 10);

  // Twinkling static stars (deterministic seed)
  let seed = 4207;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 72; i++) {
    const sx = nextRand() * width;
    const sy = nextRand() * (horizonY * 0.72);
    const sr = 0.6 + nextRand() * 1.4;
    ctx.fillStyle = `rgba(226, 232, 240, ${0.25 + nextRand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Full glowing moon on upper right of central courtyard arch
  const moonX = width * 0.64;
  const moonY = height * 0.23;
  const moonR = Math.max(16, Math.min(width, height) * 0.042);
  const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 5.2);
  moonHalo.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
  moonHalo.addColorStop(0.35, 'rgba(125, 211, 252, 0.16)');
  moonHalo.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 5.2, 0, Math.PI * 2);
  ctx.fill();

  const moonDisc = ctx.createRadialGradient(
    moonX - moonR * 0.25,
    moonY - moonR * 0.25,
    moonR * 0.1,
    moonX,
    moonY,
    moonR
  );
  moonDisc.addColorStop(0, '#FFFFFF');
  moonDisc.addColorStop(0.75, '#E2E8F0');
  moonDisc.addColorStop(1, '#94A3B8');
  ctx.fillStyle = moonDisc;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Distant misty mountains behind courtyard
  ctx.fillStyle = '#0D1A33';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width * 0.22, horizonY - height * 0.1);
  ctx.lineTo(width * 0.45, horizonY - height * 0.05);
  ctx.lineTo(width * 0.72, horizonY - height * 0.13);
  ctx.lineTo(width, horizonY - height * 0.04);
  ctx.lineTo(width, horizonY);
  ctx.closePath();
  ctx.fill();

  // 4. Cherry blossom foliage clusters upper left/right
  const blossomScale = Math.min(width, height) * 0.22;
  drawCherryBlossomCluster(ctx, width * 0.14, height * 0.09, blossomScale, false);
  drawCherryBlossomCluster(ctx, width * 0.86, height * 0.09, blossomScale, true);

  // 5. Background royal palace colonnade terrace & central moonlit archway
  const archTop = height * 0.27;
  const archBottom = horizonY;
  ctx.fillStyle = '#0B1324';
  ctx.fillRect(width * 0.18, archTop, width * 0.64, archBottom - archTop);

  // Gold horizontal cornice beam above rear terrace
  const beamGrad = ctx.createLinearGradient(0, archTop - 10, 0, archTop + 12);
  beamGrad.addColorStop(0, '#1E293B');
  beamGrad.addColorStop(0.5, '#D4AF37');
  beamGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(width * 0.16, archTop - 8, width * 0.68, 12);

  // Cut out open archway sky glow in center
  const archW = width * 0.22;
  const archX = centerX - archW * 0.5;
  const archSky = ctx.createLinearGradient(0, archTop + 14, 0, archBottom);
  archSky.addColorStop(0, '#1E3A5F');
  archSky.addColorStop(0.65, '#38BDF824');
  archSky.addColorStop(1, '#0F172A');
  ctx.fillStyle = archSky;
  ctx.beginPath();
  ctx.moveTo(archX, archBottom);
  ctx.lineTo(archX, archTop + 48);
  ctx.arc(centerX, archTop + 48, archW * 0.5, Math.PI, 0, false);
  ctx.lineTo(archX + archW, archBottom);
  ctx.closePath();
  ctx.fill();

  // Gold arch trim
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rear balustrade posts
  ctx.fillStyle = '#142038';
  ctx.fillRect(width * 0.18, archBottom - 26, archX - width * 0.18, 26);
  ctx.fillRect(archX + archW, archBottom - 26, width * 0.82 - (archX + archW), 26);

  // 6. Reflective dark obsidian marble courtyard floor in 3D perspective
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  floorGrad.addColorStop(0, '#0D172B');
  floorGrad.addColorStop(0.45, '#070E1C');
  floorGrad.addColorStop(1, '#03060D');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Central moonbeam floor reflection
  const refGrad = ctx.createRadialGradient(
    centerX,
    horizonY + (height - horizonY) * 0.25,
    10,
    centerX,
    height * 0.85,
    width * 0.48
  );
  refGrad.addColorStop(0, 'rgba(125, 211, 252, 0.16)');
  refGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.08)');
  refGrad.addColorStop(1, 'rgba(3, 6, 13, 0)');
  ctx.fillStyle = refGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Perspective floor tile grid lines + gold border inlay
  const vanishX = centerX;
  const vanishY = horizonY - height * 0.18;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, height - horizonY);
  ctx.clip();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    const bx = centerX + i * (width * 0.11);
    ctx.beginPath();
    ctx.moveTo(vanishX + i * (width * 0.015), horizonY);
    ctx.lineTo(bx, height);
    ctx.stroke();
  }
  const rows = 9;
  for (let r = 0; r <= rows; r++) {
    const t = Math.pow(r / rows, 1.65);
    const ry = horizonY + t * (height - horizonY);
    ctx.strokeStyle = r === 1 ? 'rgba(234, 179, 8, 0.22)' : 'rgba(148, 163, 184, 0.12)';
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(width, ry);
    ctx.stroke();
  }
  // Ignore unused vanishY lint while keeping perspective constants self-documenting
  void vanishY;
  ctx.restore();

  // 7. Side colonnade black-marble & gold pillars (back + foreground pairs)
  const backBottom = horizonY + (height - horizonY) * 0.18;
  const midBottom = horizonY + (height - horizonY) * 0.45;
  const frontBottom = horizonY + (height - horizonY) * 0.84;

  const pScale = Math.max(0.55, Math.min(1.25, width / 960));
  drawMarblePillar(ctx, width * 0.24, height * 0.19, backBottom, 20 * pScale, 'left');
  drawMarblePillar(ctx, width * 0.76, height * 0.19, backBottom, 20 * pScale, 'right');

  drawMarblePillar(ctx, width * 0.14, height * 0.11, midBottom, 30 * pScale, 'left');
  drawMarblePillar(ctx, width * 0.86, height * 0.11, midBottom, 30 * pScale, 'right');

  drawMarblePillar(ctx, width * 0.055, height * 0.02, frontBottom, 44 * pScale, 'left');
  drawMarblePillar(ctx, width * 0.945, height * 0.02, frontBottom, 44 * pScale, 'right');

  // 8. Side upper eaves + hanging golden lanterns
  ctx.fillStyle = '#070B14';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.27, height * 0.22);
  ctx.lineTo(0, height * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(width * 0.73, height * 0.22);
  ctx.lineTo(width, height * 0.22);
  ctx.closePath();
  ctx.fill();

  drawStaticLanternBody(ctx, width * 0.11, height * 0.2, 0.95 * pScale);
  drawStaticLanternBody(ctx, width * 0.2, height * 0.25, 0.65 * pScale);
  drawStaticLanternBody(ctx, width * 0.89, height * 0.2, 0.95 * pScale);
  drawStaticLanternBody(ctx, width * 0.8, height * 0.25, 0.65 * pScale);

  // Softly blur and deepen the cached palace backdrop once (0 per-frame cost!)
  // so foreground 3D jewels, crowns, orbs, bombs, and slash trails stand out razor-sharp.
  const canvas = document.createElement('canvas');
  canvas.width = rawCanvas.width;
  canvas.height = rawCanvas.height;
  const outCtx = canvas.getContext('2d');
  if (outCtx) {
    outCtx.fillStyle = '#03060E';
    outCtx.fillRect(0, 0, canvas.width, canvas.height);
    if ('filter' in outCtx) {
      outCtx.filter = `blur(${Math.max(2.5, Math.min(5, dpr * 2.8))}px) brightness(0.68) saturate(0.88)`;
    }
    outCtx.drawImage(rawCanvas, 0, 0);
    if ('filter' in outCtx) {
      outCtx.filter = 'none';
    }

    // Atmospheric obsidian vignette + dark center depth scrim for maximum contrast
    const vig = outCtx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.48,
      Math.min(canvas.width, canvas.height) * 0.18,
      canvas.width * 0.5,
      canvas.height * 0.5,
      Math.max(canvas.width, canvas.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(3, 6, 16, 0.24)');
    vig.addColorStop(0.65, 'rgba(3, 6, 16, 0.46)');
    vig.addColorStop(1, 'rgba(2, 4, 12, 0.72)');
    outCtx.fillStyle = vig;
    outCtx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    backdropCache = {width, height, dpr, canvas: rawCanvas};
    return rawCanvas;
  }

  backdropCache = {width, height, dpr, canvas};
  return canvas;
}

function drawCrownGraphic(
  ctx: CanvasRenderingContext2D,
  r: number,
  gemColor: string
): void {
  const w = r * 1.48;
  const h = r * 1.12;

  // Radiant golden rim backlight behind crown
  const backGlow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.38);
  backGlow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
  backGlow.addColorStop(0.6, 'rgba(245, 158, 11, 0.14)');
  backGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = backGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
  ctx.fill();

  // Crisp dark rim halo for strong foreground separation (zero shadowBlur cost)
  ctx.save();
  ctx.translate(0, Math.max(4, r * 0.14));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, h * 0.4);
  ctx.lineTo(-w * 0.57, -h * 0.3);
  ctx.lineTo(-w * 0.24, h * 0.02);
  ctx.lineTo(0, -h * 0.52);
  ctx.lineTo(w * 0.24, h * 0.02);
  ctx.lineTo(w * 0.57, -h * 0.3);
  ctx.lineTo(w * 0.48, h * 0.4);
  ctx.quadraticCurveTo(0, h * 0.58, -w * 0.48, h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crimson velvet inner cap
  ctx.fillStyle = '#991B1B';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.12, w * 0.42, h * 0.35, 0, Math.PI, 0);
  ctx.fill();

  // Golden crown silhouette with 5 royal prongs
  const gold = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
  gold.addColorStop(0, '#FEF9C3');
  gold.addColorStop(0.28, '#FACC15');
  gold.addColorStop(0.62, '#D97706');
  gold.addColorStop(1, '#FDE047');

  ctx.fillStyle = gold;
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = Math.max(2.2, r * 0.068);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-w * 0.46, h * 0.38);
  ctx.lineTo(-w * 0.55, -h * 0.29);
  ctx.lineTo(-w * 0.24, h * 0.02);
  ctx.lineTo(0, -h * 0.5);
  ctx.lineTo(w * 0.24, h * 0.02);
  ctx.lineTo(w * 0.55, -h * 0.29);
  ctx.lineTo(w * 0.46, h * 0.38);
  ctx.quadraticCurveTo(0, h * 0.56, -w * 0.46, h * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tip bright pearl/gold spheres
  const tips: Array<[number, number]> = [
    [-w * 0.55, -h * 0.31],
    [0, -h * 0.52],
    [w * 0.55, -h * 0.31],
  ];
  for (const [tx, ty] of tips) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(tx, ty, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Rim jewel sockets (Ruby, Emerald, Sapphire)
  const gems: Array<[number, number, string, number]> = [
    [0, h * 0.14, gemColor, r * 0.16],
    [-w * 0.27, h * 0.18, '#38BDF8', r * 0.12],
    [w * 0.27, h * 0.18, '#10B981', r * 0.12],
  ];
  for (const [gx, gy, col, gr] of gems) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(gx, gy - gr);
    ctx.lineTo(gx + gr * 0.85, gy);
    ctx.lineTo(gx, gy + gr);
    ctx.lineTo(gx - gr * 0.85, gy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(gx - gr * 0.22, gy - gr * 0.26, gr * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDiamondGraphic(ctx: CanvasRenderingContext2D, r: number): void {
  const w = r * 1.18;
  const h = r * 1.08;

  // Outer ice-blue crystal aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
  aura.addColorStop(0, 'rgba(186, 230, 253, 0.56)');
  aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.2)');
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Main upper crown & lower pavilion facets with crisp layered shadow
  ctx.save();
  ctx.translate(0, Math.max(4, r * 0.14));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.58, -h * 0.64);
  ctx.lineTo(w * 0.58, -h * 0.64);
  ctx.lineTo(w * 0.99, -h * 0.14);
  ctx.lineTo(0, h * 0.99);
  ctx.lineTo(-w * 0.99, -h * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const grad = ctx.createLinearGradient(-w, -h, w, h);
  grad.addColorStop(0, '#F0F9FF');
  grad.addColorStop(0.42, '#38BDF8');
  grad.addColorStop(1, '#1E40AF');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(-w * 0.56, -h * 0.62);
  ctx.lineTo(w * 0.56, -h * 0.62);
  ctx.lineTo(w * 0.96, -h * 0.14);
  ctx.lineTo(0, h * 0.96);
  ctx.lineTo(-w * 0.96, -h * 0.14);
  ctx.closePath();
  ctx.fill();

  // Facet planes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.62);
  ctx.lineTo(w * 0.34, -h * 0.62);
  ctx.lineTo(w * 0.45, -h * 0.14);
  ctx.lineTo(-w * 0.45, -h * 0.14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(186, 230, 253, 0.44)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, -h * 0.14);
  ctx.lineTo(w * 0.45, -h * 0.14);
  ctx.lineTo(0, h * 0.96);
  ctx.closePath();
  ctx.fill();

  // Razor-sharp bright rim outline & facet seams
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.2, r * 0.068);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.56, -h * 0.62);
  ctx.lineTo(w * 0.56, -h * 0.62);
  ctx.lineTo(w * 0.96, -h * 0.14);
  ctx.lineTo(0, h * 0.96);
  ctx.lineTo(-w * 0.96, -h * 0.14);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
  ctx.lineWidth = Math.max(1.4, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-w * 0.96, -h * 0.14);
  ctx.lineTo(w * 0.96, -h * 0.14);
  ctx.moveTo(-w * 0.34, -h * 0.62);
  ctx.lineTo(-w * 0.45, -h * 0.14);
  ctx.lineTo(0, h * 0.96);
  ctx.moveTo(w * 0.34, -h * 0.62);
  ctx.lineTo(w * 0.45, -h * 0.14);
  ctx.lineTo(0, h * 0.96);
  ctx.stroke();

  // Crisp sparkle cross glint
  const gx = -w * 0.28;
  const gy = -h * 0.38;
  const gs = r * 0.22;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(gx, gy - gs);
  ctx.lineTo(gx + gs * 0.24, gy - gs * 0.24);
  ctx.lineTo(gx + gs, gy);
  ctx.lineTo(gx + gs * 0.24, gy + gs * 0.24);
  ctx.lineTo(gx, gy + gs);
  ctx.lineTo(gx - gs * 0.24, gy + gs * 0.24);
  ctx.lineTo(gx - gs, gy);
  ctx.lineTo(gx - gs * 0.24, gy - gs * 0.24);
  ctx.closePath();
  ctx.fill();
}

function drawOrbGraphic(ctx: CanvasRenderingContext2D, r: number, nowSec: number): void {
  const pulse = 1 + Math.sin(nowSec * 6) * 0.09;
  const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.58 * pulse);
  halo.addColorStop(0, '#FFFFFF');
  halo.addColorStop(0.4, 'rgba(34, 211, 238, 0.85)');
  halo.addColorStop(0.75, 'rgba(14, 165, 233, 0.28)');
  halo.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.58 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.arc(0, Math.max(4, r * 0.13), r * 0.95, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.08, 0, 0, r * 0.9);
  core.addColorStop(0, '#FFFFFF');
  core.addColorStop(0.32, '#67E8F9');
  core.addColorStop(0.78, '#0284C7');
  core.addColorStop(1, '#082F49');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ECFEFF';
  ctx.lineWidth = Math.max(2.2, r * 0.065);
  ctx.stroke();

  // Dual orbiting plasma arcs
  ctx.strokeStyle = 'rgba(236, 254, 255, 0.92)';
  ctx.lineWidth = Math.max(1.8, r * 0.065);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.12, r * 0.36, nowSec * 1.8, 0, Math.PI * 1.3);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.06, r * 0.3, -nowSec * 1.4, Math.PI * 0.2, Math.PI * 1.1);
  ctx.stroke();
}

function drawBombGraphic(ctx: CanvasRenderingContext2D, r: number, nowSec: number): void {
  const pulse = 0.78 + Math.sin(nowSec * 9.5) * 0.22;

  // Crimson danger aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.62);
  aura.addColorStop(0, `rgba(239, 68, 68, ${0.58 * pulse})`);
  aura.addColorStop(0.55, `rgba(220, 38, 38, ${0.22 * pulse})`);
  aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.62, 0, Math.PI * 2);
  ctx.fill();

  // Soft dark base drop silhouette (zero shadowBlur cost)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.arc(0, Math.max(5, r * 0.15), r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // 8 metallic crimson spikes with bright rim outlines
  ctx.fillStyle = '#EF4444';
  ctx.strokeStyle = '#FECACA';
  ctx.lineWidth = Math.max(1.6, r * 0.048);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.72);
    ctx.lineTo(0, -r * 1.28);
    ctx.lineTo(r * 0.18, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Obsidian volcanic core
  const body = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 0.9);
  body.addColorStop(0, '#64748B');
  body.addColorStop(0.38, '#1E293B');
  body.addColorStop(1, '#05080F');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FF6B6B';
  ctx.lineWidth = Math.max(2.5, r * 0.072);
  ctx.stroke();

  // Glowing warning triangle emblem on front facet (layered stroke glow)
  const triR = r * 0.46;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
  ctx.lineWidth = Math.max(6, r * 0.18);
  ctx.beginPath();
  ctx.moveTo(0, -triR);
  ctx.lineTo(triR * 0.9, triR * 0.68);
  ctx.lineTo(-triR * 0.9, triR * 0.68);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = Math.max(2.5, r * 0.085);
  ctx.stroke();

  // Bold exclamation mark inside triangle
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-r * 0.055, -triR * 0.44, r * 0.11, triR * 0.66);
  ctx.beginPath();
  ctx.arc(0, triR * 0.42, r * 0.068, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface RenderBladeSceneParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  nowMs: number;
  targets: FlyingTarget[];
  halves: SlicedHalf[];
  particles: BladeParticle[];
  callouts: FloatingCallout[];
  petals: PetalParticle[];
  trails: Map<number, {points: TrailPoint[]; seatIndex: number}>;
  skin: BladeSkinDef;
  overdriveActive: boolean;
  shakeOffset: {x: number; y: number};
  localPlayers: number;
  quickDrawState?: {
    phase: 'waiting' | 'ready' | 'go' | 'result';
    lastMs: number | null;
    falseStart: boolean;
    isAr: boolean;
  } | null;
  playerColors: BladePlayerColor[];
}

export function renderBladeScene(params: RenderBladeSceneParams): void {
  const {
    ctx,
    width,
    height,
    dpr,
    nowMs,
    targets,
    halves,
    particles,
    callouts,
    petals,
    trails,
    skin,
    overdriveActive,
    shakeOffset,
    localPlayers,
    quickDrawState,
    playerColors,
  } = params;

  const nowSec = nowMs * 0.001;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.translate(shakeOffset.x, shakeOffset.y);

  // 1. Cached moonlit royal palace courtyard backdrop
  const backdrop = getCourtyardBackdrop(width, height, dpr);
  ctx.drawImage(backdrop, 0, 0, width, height);

  // Subtle flickering golden lantern shimmer overlay
  const lanternPulse = 0.08 + Math.sin(nowSec * 3.8) * 0.03;
  const flickerLeft = ctx.createRadialGradient(width * 0.11, height * 0.24, 4, width * 0.11, height * 0.24, width * 0.16);
  flickerLeft.addColorStop(0, `rgba(251, 191, 36, ${lanternPulse})`);
  flickerLeft.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = flickerLeft;
  ctx.fillRect(0, 0, width, height * 0.55);

  const flickerRight = ctx.createRadialGradient(width * 0.89, height * 0.24, 4, width * 0.89, height * 0.24, width * 0.16);
  flickerRight.addColorStop(0, `rgba(251, 191, 36, ${lanternPulse})`);
  flickerRight.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = flickerRight;
  ctx.fillRect(0, 0, width, height * 0.55);

  // 2. Overdrive golden frenzy atmospheric aurora
  if (overdriveActive) {
    const overdriveGlow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.2,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    overdriveGlow.addColorStop(0, 'rgba(251, 191, 36, 0.03)');
    overdriveGlow.addColorStop(0.75, 'rgba(245, 158, 11, 0.12)');
    overdriveGlow.addColorStop(1, 'rgba(217, 119, 6, 0.28)');
    ctx.fillStyle = overdriveGlow;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Drifting cherry blossom petals
  for (const petal of petals) {
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.rotate(petal.rot);
    ctx.globalAlpha = petal.alpha;
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Local 2–4P Split-Zone borders if multiplayer active
  if (localPlayers === 2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width * 0.5, height * 0.14);
    ctx.lineTo(width * 0.5, height * 0.9);
    ctx.stroke();
    ctx.restore();
  } else if (localPlayers >= 3) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width * 0.5, height * 0.14);
    ctx.lineTo(width * 0.5, height * 0.9);
    ctx.moveTo(0, height * 0.52);
    ctx.lineTo(width, height * 0.52);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Floor shadows beneath flying targets
  const floorY = height * 0.87;
  for (const t of targets) {
    const heightRatio = Math.max(0.18, Math.min(1, 1 - (floorY - t.y) / (height * 0.78)));
    ctx.save();
    ctx.fillStyle = `rgba(2, 6, 23, ${0.42 * heightRatio})`;
    ctx.beginPath();
    ctx.ellipse(t.x, floorY + 8, t.radius * (0.55 + 0.45 * heightRatio), t.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Sliced flying halves
  for (const h of halves) {
    ctx.save();
    ctx.globalAlpha = h.alpha;
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);

    // Clip to half plane relative to sliceAngle - rot
    const localCut = h.sliceAngle - h.rot;
    ctx.rotate(localCut);
    ctx.beginPath();
    if (h.side === -1) {
      ctx.rect(-h.radius * 2, -h.radius * 2, h.radius * 4, h.radius * 2);
    } else {
      ctx.rect(-h.radius * 2, 0, h.radius * 4, h.radius * 2);
    }
    ctx.clip();
    ctx.rotate(-localCut);

    if (h.kind === 'crown') {
      drawCrownGraphic(ctx, h.radius, h.gemColor);
    } else if (h.kind === 'diamond') {
      drawDiamondGraphic(ctx, h.radius);
    } else {
      drawOrbGraphic(ctx, h.radius, nowSec);
    }

    // Incandescent energy cut seam glow (two-pass stroke, zero shadowBlur cost)
    ctx.rotate(localCut);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-h.radius * 1.25, 0);
    ctx.lineTo(h.radius * 1.25, 0);
    ctx.strokeStyle = skin.glowColor;
    ctx.lineWidth = 10;
    ctx.globalAlpha = h.alpha * 0.4;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4.2;
    ctx.globalAlpha = h.alpha;
    ctx.stroke();

    ctx.restore();
  }

  // 7. Active flying 3D targets
  for (const t of targets) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);
    const breathScale = t.scale3d * (1 + Math.sin(nowSec * 3.4 + t.tiltPhase) * 0.04);
    ctx.scale(breathScale, breathScale);

    if (t.kind === 'crown') {
      drawCrownGraphic(ctx, t.radius, t.gemColor);
    } else if (t.kind === 'diamond') {
      drawDiamondGraphic(ctx, t.radius);
    } else if (t.kind === 'orb') {
      drawOrbGraphic(ctx, t.radius, nowSec);
    } else {
      drawBombGraphic(ctx, t.radius, nowSec);
    }
    ctx.restore();
  }

  // 8. Quick-Draw samurai reflex duel centerpiece
  if (quickDrawState) {
    const cx = width * 0.5;
    const cy = height * 0.52;
    const ringR = Math.min(width, height) * 0.21;

    ctx.save();
    if (quickDrawState.phase === 'ready') {
      const pulse = 0.7 + Math.sin(nowSec * 7) * 0.25;
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 * pulse})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FEF3C7';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        quickDrawState.isAr ? 'استعد... لا تتحرك!' : 'STEADY... HOLD!',
        cx,
        cy
      );
    } else if (quickDrawState.phase === 'go') {
      const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, ringR * 1.45);
      rad.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
      rad.addColorStop(0.65, 'rgba(251, 191, 36, 0.24)');
      rad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        quickDrawState.isAr ? '⚔️ اسحب الآن!' : '⚔️ STRIKE NOW!',
        cx,
        cy + 8
      );
    } else if (quickDrawState.phase === 'result') {
      ctx.fillStyle = quickDrawState.falseStart ? '#FDA4AF' : '#FDE68A';
      ctx.font = '900 30px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const label = quickDrawState.falseStart
        ? quickDrawState.isAr
          ? 'تسرّع مبكر!'
          : 'TOO EARLY!'
        : `${quickDrawState.lastMs ?? 0}ms`;
      ctx.fillText(label, cx, cy);
    }
    ctx.restore();
  }

  // 9. Particles (crystalline shards, fiery sparks, shockwave rings)
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'shard') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.72, p.size * 0.45);
      ctx.lineTo(-p.size * 0.6, p.size * 0.75);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * 0.35;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 10. Multi-pointer thicker, ultra-responsive luminous golden-cyan katana blade trails
  trails.forEach(({points, seatIndex}) => {
    if (points.length < 2) return;
    const palette =
      localPlayers > 1
        ? playerColors[seatIndex % playerColors.length]
        : {
            core: '#FFFFFF',
            glow: overdriveActive ? '#FDE047' : skin.glowColor,
            outer: overdriveActive ? '#F97316' : skin.outerColor,
          };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const t = i / (points.length - 1);
      const age = Math.max(0, 1 - (nowMs - curr.time) / 240);
      if (age <= 0) continue;

      const widthFactor = t * age;

      // Outer luminous cyan / plasma energy aura
      ctx.strokeStyle = palette.outer;
      ctx.globalAlpha = 0.36 * age;
      ctx.lineWidth = Math.max(3, 30 * widthFactor);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();

      // Middle vivid golden blade ribbon
      ctx.strokeStyle = palette.glow;
      ctx.globalAlpha = 0.82 * age;
      ctx.lineWidth = Math.max(2, 16 * widthFactor);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();

      // Inner bright cyan-gold sheen
      ctx.strokeStyle = '#E0F2FE';
      ctx.globalAlpha = 0.78 * age;
      ctx.lineWidth = Math.max(1.5, 8.5 * widthFactor);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();

      // Hot razor white katana core
      ctx.strokeStyle = palette.core;
      ctx.globalAlpha = 0.98 * age;
      ctx.lineWidth = Math.max(1.2, 4.5 * widthFactor);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }

    // Leading blade tip star glint
    const tip = points[points.length - 1];
    const tipAge = Math.max(0, 1 - (nowMs - tip.time) / 140);
    if (tipAge > 0.1) {
      ctx.globalAlpha = tipAge * 0.45;
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 10.5 * tipAge, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = tipAge;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 4.5 * tipAge, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 11. Bold high-contrast floating "+100" / "COMBO!" callouts
  for (const c of callouts) {
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.lineWidth = 10;
    ctx.strokeText(c.text, 0, 2);
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.96)';
    ctx.lineWidth = 6;
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    if (c.subtext) {
      ctx.font = '900 14px system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.95)';
      ctx.lineWidth = 4.5;
      ctx.strokeText(c.subtext, 0, 20);
      ctx.fillStyle = '#67E8F9';
      ctx.fillText(c.subtext, 0, 20);
    }
    ctx.restore();
  }

  ctx.restore();
}
