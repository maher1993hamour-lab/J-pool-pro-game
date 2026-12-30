import type {BiomePalette, JuiceParticle, ShakeState} from '../campaign/gameJuice';
import {drawDynamicBackground, drawParticles, updateShake} from '../campaign/gameJuice';
import {drawRoundedBox} from './adrenalineTypes';
import type {
  CoinItem,
  CrumblePiece,
  Ember,
  FloatingText,
  LavaBubble,
  LavaHeroSkin,
  ObstacleItem,
  Platform,
  PowerUpItem,
  ScarfNode,
  TrailPoint,
} from './lavaTypes';

export const SHAFT_W = 440;
export const PLAYER_R = 16;

export interface LavaRenderState {
  px: number;
  py: number;
  vx: number;
  vy: number;
  facing: number;
  cameraY: number;
  lavaY: number;
  lavaFreezeTimer: number;
  wavePhase: number;
  elapsed: number;
  platforms: Platform[];
  powerUps: PowerUpItem[];
  coins: CoinItem[];
  obstacles: ObstacleItem[];
  crumblePieces: CrumblePiece[];
  trail: TrailPoint[];
  scarfNodes: ScarfNode[];
  floatingTexts: FloatingText[];
  embers: Ember[];
  lavaBubbles: LavaBubble[];
  particles: JuiceParticle[];
  shake: ShakeState;
  scaleX: number;
  scaleY: number;
  combo: number;
  blinkDuration: number;
  jetpackPlatformsLeft: number;
  hasShield: boolean;
  magnetTimer: number;
  shieldFlash: number;
}

export interface RenderViewport {
  logicW: number;
  logicH: number;
  shaftLeft: number;
}

function drawVolcanicCavernWalls(
  ctx: CanvasRenderingContext2D,
  vp: RenderViewport,
  cameraY: number,
  elapsed: number,
  frozen: boolean
): void {
  const {logicW, logicH, shaftLeft} = vp;
  const shaftRight = shaftLeft + SHAFT_W;

  // Far parallax volcanic spires behind main cliff edges
  const farStep = 90;
  const farOffset = ((cameraY * 0.36) % farStep + farStep) % farStep;
  ctx.fillStyle = frozen ? 'rgba(12, 34, 62, 0.52)' : 'rgba(28, 10, 18, 0.56)';
  ctx.beginPath();
  ctx.moveTo(0, -farStep);
  for (let y = -farStep; y <= logicH + farStep; y += farStep) {
    const worldRow = Math.floor((y + cameraY * 0.36) / farStep);
    const tooth = 24 + Math.sin(worldRow * 2.1) * 14;
    ctx.lineTo(shaftLeft + tooth, y - farOffset + farStep * 0.5);
    ctx.lineTo(shaftLeft + 8, y - farOffset + farStep);
  }
  ctx.lineTo(0, logicH + farStep);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(logicW, -farStep);
  for (let y = -farStep; y <= logicH + farStep; y += farStep) {
    const worldRow = Math.floor((y + cameraY * 0.36) / farStep);
    const tooth = 24 + Math.cos(worldRow * 2.3) * 14;
    ctx.lineTo(shaftRight - tooth, y - farOffset + farStep * 0.5);
    ctx.lineTo(shaftRight - 8, y - farOffset + farStep);
  }
  ctx.lineTo(logicW, logicH + farStep);
  ctx.closePath();
  ctx.fill();

  // Foreground scrolling jagged basalt cavern walls
  const segH = 64;
  const startRow = Math.floor((cameraY - segH) / segH);
  const endRow = Math.ceil((cameraY + logicH + segH) / segH);

  // Left wall
  const leftGrad = ctx.createLinearGradient(0, 0, Math.max(24, shaftLeft + 22), 0);
  leftGrad.addColorStop(0, '#07040B');
  leftGrad.addColorStop(0.7, '#160B16');
  leftGrad.addColorStop(1, frozen ? '#1E3A5F' : '#2E131B');
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(-20, -20);
  for (let r = startRow; r <= endRow; r++) {
    const sy = r * segH - cameraY;
    const indent = shaftLeft > 30 ? 8 : 0;
    const jag = 10 + Math.sin(r * 1.93) * 7 + Math.cos(r * 3.41) * 4;
    ctx.lineTo(shaftLeft - indent + jag, sy);
  }
  ctx.lineTo(-20, logicH + 30);
  ctx.closePath();
  ctx.fill();

  // Glowing wall fissures (lava orange -> icy blue when frozen)
  const pulse = 0.58 + Math.sin(elapsed * 3.2) * 0.25;
  ctx.strokeStyle = frozen
    ? `rgba(125, 211, 252, ${pulse})`
    : `rgba(251, 146, 60, ${pulse * 0.85})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let r = startRow; r <= endRow; r++) {
    const sy = r * segH - cameraY;
    const indent = shaftLeft > 30 ? 8 : 0;
    const jag = 10 + Math.sin(r * 1.93) * 7 + Math.cos(r * 3.41) * 4;
    const edgeX = shaftLeft - indent + jag;
    if (r === startRow) ctx.moveTo(edgeX, sy);
    else ctx.lineTo(edgeX, sy);
  }
  ctx.stroke();

  // Magma/Ice horizontal rock cracks along left cavern wall
  ctx.strokeStyle = frozen ? 'rgba(56, 189, 248, 0.45)' : 'rgba(249, 115, 22, 0.45)';
  ctx.lineWidth = 1.6;
  for (let r = startRow; r <= endRow; r += 2) {
    const sy = r * segH - cameraY + 18;
    const jag = 10 + Math.sin(r * 1.93) * 7 + Math.cos(r * 3.41) * 4;
    const edgeX = shaftLeft - (shaftLeft > 30 ? 8 : 0) + jag;
    ctx.beginPath();
    ctx.moveTo(edgeX - 2, sy);
    ctx.lineTo(edgeX - 18 - (r % 3) * 7, sy + 8);
    ctx.lineTo(edgeX - 32 - (r % 2) * 10, sy + 3);
    ctx.stroke();
  }

  // Right wall
  const rightGrad = ctx.createLinearGradient(Math.min(logicW - 24, shaftRight - 22), 0, logicW, 0);
  rightGrad.addColorStop(0, frozen ? '#1E3A5F' : '#2E131B');
  rightGrad.addColorStop(0.3, '#160B16');
  rightGrad.addColorStop(1, '#07040B');
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(logicW + 20, -20);
  for (let r = startRow; r <= endRow; r++) {
    const sy = r * segH - cameraY;
    const indent = shaftLeft > 30 ? 8 : 0;
    const jag = 10 + Math.cos(r * 2.07) * 7 + Math.sin(r * 3.17) * 4;
    ctx.lineTo(shaftRight + indent - jag, sy);
  }
  ctx.lineTo(logicW + 20, logicH + 30);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = frozen
    ? `rgba(125, 211, 252, ${pulse})`
    : `rgba(251, 146, 60, ${pulse * 0.85})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let r = startRow; r <= endRow; r++) {
    const sy = r * segH - cameraY;
    const indent = shaftLeft > 30 ? 8 : 0;
    const jag = 10 + Math.cos(r * 2.07) * 7 + Math.sin(r * 3.17) * 4;
    const edgeX = shaftRight + indent - jag;
    if (r === startRow) ctx.moveTo(edgeX, sy);
    else ctx.lineTo(edgeX, sy);
  }
  ctx.stroke();

  ctx.strokeStyle = frozen ? 'rgba(56, 189, 248, 0.45)' : 'rgba(249, 115, 22, 0.45)';
  ctx.lineWidth = 1.6;
  for (let r = startRow + 1; r <= endRow; r += 2) {
    const sy = r * segH - cameraY + 14;
    const jag = 10 + Math.cos(r * 2.07) * 7 + Math.sin(r * 3.17) * 4;
    const edgeX = shaftRight + (shaftLeft > 30 ? 8 : 0) - jag;
    ctx.beginPath();
    ctx.moveTo(edgeX + 2, sy);
    ctx.lineTo(edgeX + 18 + (r % 3) * 7, sy + 9);
    ctx.lineTo(edgeX + 32 + (r % 2) * 10, sy + 2);
    ctx.stroke();
  }
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  pl: Platform,
  sy: number,
  elapsed: number,
  heatFactor: number
): void {
  const extrudeH = 7;

  // Grounded drop shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  drawRoundedBox(ctx, pl.x + 2, sy + extrudeH + 3, pl.w, pl.h, 6);
  ctx.fill();

  // Dynamic volcanic under-glow reflecting from the rising lava below
  if (heatFactor > 0.05) {
    ctx.fillStyle = `rgba(249, 115, 22, ${heatFactor * 0.34})`;
    drawRoundedBox(ctx, pl.x - 2, sy + pl.h - 2, pl.w + 4, extrudeH + 4, 6);
    ctx.fill();
  }

  if (pl.kind === 'boost') {
    // Glowing Emerald Bounce-Spring Pad!
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    drawRoundedBox(ctx, pl.x - 5, sy - 5, pl.w + 10, pl.h + extrudeH + 8, 9);
    ctx.fill();

    ctx.fillStyle = '#064E3B';
    drawRoundedBox(ctx, pl.x, sy + extrudeH, pl.w, pl.h, 6);
    ctx.fill();

    const g = ctx.createLinearGradient(pl.x, sy, pl.x, sy + pl.h);
    g.addColorStop(0, '#A7F3D0');
    g.addColorStop(0.42, '#10B981');
    g.addColorStop(1, '#047857');
    ctx.fillStyle = g;
    drawRoundedBox(ctx, pl.x, sy, pl.w, pl.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#D1FAE5';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Expanding coiled emerald-gold bounce spring
    const padW = 38;
    const padX = pl.x + (pl.w - padW) / 2;
    const springRise = 8 - pl.springCompress * 4.5;
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(padX + 6, sy);
    ctx.lineTo(padX + padW - 6, sy - springRise * 0.48);
    ctx.lineTo(padX + 6, sy - springRise);
    ctx.stroke();

    const capGrad = ctx.createLinearGradient(padX, sy - springRise - 6, padX, sy - springRise);
    capGrad.addColorStop(0, '#6EE7B7');
    capGrad.addColorStop(1, '#059669');
    ctx.fillStyle = capGrad;
    drawRoundedBox(ctx, padX, sy - springRise - 6, padW, 6.5, 3);
    ctx.fill();
    ctx.strokeStyle = '#ECFDF5';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (pl.kind === 'moving') {
    // Moving Magma Slider with animated side thrusters
    const dir = pl.vx >= 0 ? 1 : -1;
    const exhaustX = dir > 0 ? pl.x - 1 : pl.x + pl.w + 1;
    const plumeLen = 11 + Math.sin(elapsed * 42 + pl.pulsePhase) * 4;
    const pGrad = ctx.createLinearGradient(
      exhaustX,
      sy + pl.h / 2,
      exhaustX - dir * plumeLen,
      sy + pl.h / 2
    );
    pGrad.addColorStop(0, '#FEF08A');
    pGrad.addColorStop(0.5, '#F97316');
    pGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(exhaustX, sy + 2);
    ctx.lineTo(exhaustX, sy + pl.h + 1);
    ctx.lineTo(exhaustX - dir * (plumeLen + 6), sy + pl.h / 2 + 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#451A03';
    drawRoundedBox(ctx, pl.x, sy + extrudeH, pl.w, pl.h, 5);
    ctx.fill();

    const g = ctx.createLinearGradient(pl.x, sy, pl.x, sy + pl.h);
    g.addColorStop(0, '#FDE047');
    g.addColorStop(0.38, '#F59E0B');
    g.addColorStop(1, '#9A3412');
    ctx.fillStyle = g;
    drawRoundedBox(ctx, pl.x, sy, pl.w, pl.h, 5);
    ctx.fill();

    ctx.fillStyle = '#334155';
    drawRoundedBox(ctx, pl.x - 2, sy + 1, 10, pl.h + extrudeH - 3, 3);
    ctx.fill();
    drawRoundedBox(ctx, pl.x + pl.w - 8, sy + 1, 10, pl.h + extrudeH - 3, 3);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dir > 0 ? '» »' : '« «', pl.x + pl.w / 2, sy + pl.h / 2 + 0.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  } else if (pl.kind === 'crumble') {
    // Cracked obsidian volcanic slab with glowing magma fissures
    ctx.fillStyle = '#09090B';
    drawRoundedBox(ctx, pl.x, sy + extrudeH, pl.w, pl.h, 5);
    ctx.fill();

    const g = ctx.createLinearGradient(pl.x, sy, pl.x, sy + pl.h);
    g.addColorStop(0, '#3F3F46');
    g.addColorStop(0.4, '#18181B');
    g.addColorStop(1, '#09090B');
    ctx.fillStyle = g;
    drawRoundedBox(ctx, pl.x, sy, pl.w, pl.h, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const crackGlow = 0.72 + Math.sin(elapsed * 8 + pl.pulsePhase) * 0.25;
    ctx.strokeStyle = `rgba(251, 146, 60, ${crackGlow})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pl.x + pl.w * 0.28, sy);
    ctx.lineTo(pl.x + pl.w * 0.36, sy + pl.h * 0.52);
    ctx.lineTo(pl.x + pl.w * 0.3, sy + pl.h + extrudeH * 0.7);
    ctx.moveTo(pl.x + pl.w * 0.68, sy);
    ctx.lineTo(pl.x + pl.w * 0.6, sy + pl.h * 0.45);
    ctx.lineTo(pl.x + pl.w * 0.66, sy + pl.h + extrudeH * 0.8);
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    // 3D-beveled volcanic stone ledge with crisp emerald-teal top
    ctx.fillStyle = '#0F172A';
    drawRoundedBox(ctx, pl.x, sy + extrudeH, pl.w, pl.h, 6);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    drawRoundedBox(ctx, pl.x + 2, sy + extrudeH + 2, pl.w - 4, pl.h - 4, 4);
    ctx.fill();

    const g = ctx.createLinearGradient(pl.x, sy, pl.x, sy + pl.h);
    g.addColorStop(0, '#5EEAD4');
    g.addColorStop(0.35, '#0D9488');
    g.addColorStop(1, '#115E59');
    ctx.fillStyle = g;
    drawRoundedBox(ctx, pl.x, sy, pl.w, pl.h, 6);
    ctx.fill();

    ctx.fillStyle = 'rgba(240, 253, 250, 0.55)';
    drawRoundedBox(ctx, pl.x + 7, sy + 2, pl.w - 14, 3.2, 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.arc(pl.x + 8, sy + pl.h - 4.5, 1.8, 0, Math.PI * 2);
    ctx.arc(pl.x + pl.w - 8, sy + pl.h - 4.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeroCharacter(
  ctx: CanvasRenderingContext2D,
  s: LavaRenderState,
  skin: LavaHeroSkin,
  screenPy: number,
  isDead: boolean,
  isWon: boolean
): void {
  const isJet = s.jetpackPlatformsLeft > 0;
  const isCombo10 = s.combo >= 10;
  const isFalling = s.vy > 190;
  const isRising = s.vy < -100;
  const isBlinking = s.blinkDuration > 0 && !isDead && !isJet;

  const visorGlow = isJet ? '#FDE047' : isCombo10 ? '#FDE047' : skin.visorGlow;
  const armorAccent = skin.primary;
  const capeMain = isJet ? '#F97316' : skin.primary;
  const capeHighlight = skin.secondary;

  // Skin-unique glowing velocity trail
  for (let i = 0; i < s.trail.length; i++) {
    const tp = s.trail[i];
    const sy = tp.y - s.cameraY;
    ctx.save();
    ctx.globalAlpha = tp.alpha;
    ctx.fillStyle = tp.color;
    if (skin.id === 'gold_robot') {
      // Geometric golden sparks
      ctx.translate(tp.x, sy);
      ctx.rotate(s.elapsed * 4 + i);
      ctx.fillRect(-tp.size * 0.7, -tp.size * 0.7, tp.size * 1.4, tp.size * 1.4);
    } else if (skin.id === 'phoenix') {
      // Flame feather teardrops
      ctx.beginPath();
      ctx.ellipse(tp.x, sy, tp.size * 0.72, tp.size * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(tp.x, sy, tp.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Flowing scarf ribbon (highlighted prominently on Cyber Ninja & Phoenix)
  const nodes = s.scarfNodes;
  if (nodes.length >= 2 && (skin.id === 'ninja' || skin.id === 'phoenix' || isJet || isCombo10)) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = capeMain;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y - s.cameraY);
    for (let i = 1; i < nodes.length; i++) {
      ctx.lineTo(nodes[i].x, nodes[i].y - s.cameraY);
    }
    ctx.stroke();

    ctx.globalAlpha = 1;
    for (let i = 0; i < nodes.length - 1; i++) {
      const t = 1 - i / (nodes.length - 1);
      const a = nodes[i];
      const b = nodes[i + 1];
      ctx.strokeStyle = i % 2 === 0 ? capeMain : capeHighlight;
      if (isJet) ctx.strokeStyle = i < 3 ? '#F97316' : '#FACC15';
      ctx.lineWidth = Math.max(2.5, 9 * t + 1.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - s.cameraY);
      ctx.lineTo(b.x, b.y - s.cameraY);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(s.px, screenPy);

  // Subtle dynamic banking tilt with horizontal velocity
  const tilt = Math.max(-0.26, Math.min(0.26, s.vx / 1350));
  ctx.rotate(tilt);

  // Speed-Jump COMBO x10 Electric Aura!
  if (isCombo10 && !isDead) {
    const spin = s.elapsed * 5.2;
    const pulse = 1 + Math.sin(s.elapsed * 14) * 0.1;

    // Outer blazing golden-cyan energy halo
    const aura = ctx.createRadialGradient(0, -2, 6, 0, -2, PLAYER_R * 2.75 * pulse);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    aura.addColorStop(0.55, 'rgba(249, 115, 22, 0.25)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -2, PLAYER_R * 2.75 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rotating double electric ring
    ctx.save();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, -2, PLAYER_R + 12, spin, spin + Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 11]);
    ctx.beginPath();
    ctx.arc(0, -2, PLAYER_R + 17, -spin * 1.2, -spin * 1.2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Rising hyperspeed energy streaks flanking hero
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.lineWidth = 2;
    for (let k = -1; k <= 1; k += 2) {
      const syOff = ((s.elapsed * 85 + (k > 0 ? 14 : 0)) % 28) - 10;
      ctx.beginPath();
      ctx.moveTo(k * (PLAYER_R + 9), syOff);
      ctx.lineTo(k * (PLAYER_R + 9), syOff + 14);
      ctx.stroke();
    }
  }

  // Pulsing Magnet aura rings
  if (s.magnetTimer > 0) {
    const pulse = (s.elapsed * 2.5) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(192, 132, 252, ${0.72 - pulse * 0.56})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R + 13 + pulse * 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.6)';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R + 19, s.elapsed * 3.2, s.elapsed * 3.2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.scale(s.scaleX, s.scaleY);

  // Fire Phoenix articulated fiery wings
  if (skin.id === 'phoenix') {
    const flap = Math.sin(s.elapsed * (isRising ? 24 : 12)) * 0.32;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 9, 1);
      ctx.rotate(dir * (-0.35 + flap));
      const wGrad = ctx.createLinearGradient(0, 0, dir * 18, -10);
      wGrad.addColorStop(0, '#FEF08A');
      wGrad.addColorStop(0.45, '#F97316');
      wGrad.addColorStop(1, '#E11D48');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(dir * 13, -12, dir * 21, -4);
      ctx.quadraticCurveTo(dir * 14, 3, dir * 16, 7);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Jetpack or Astronaut twin thruster pods
  const nozzleOffsets = [-11, 5];
  for (const nx of nozzleOffsets) {
    const podGrad = ctx.createLinearGradient(nx, -4, nx + 7, 11);
    podGrad.addColorStop(0, skin.id === 'gold_robot' ? '#FDE047' : '#64748B');
    podGrad.addColorStop(0.5, skin.id === 'gold_robot' ? '#B45309' : '#334155');
    podGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = podGrad;
    drawRoundedBox(ctx, nx, -4, 7, 14, 2.5);
    ctx.fill();
    ctx.strokeStyle = isJet ? '#FDE047' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (isJet) {
      const flameLen = 24 + Math.sin(s.elapsed * 52 + nx) * 8;
      const fGrad = ctx.createLinearGradient(nx + 3.5, 11, nx + 3.5, 11 + flameLen + 10);
      fGrad.addColorStop(0, '#FFFFFF');
      fGrad.addColorStop(0.25, '#FEF08A');
      fGrad.addColorStop(0.58, '#F97316');
      fGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(nx, 11);
      ctx.lineTo(nx + 7, 11);
      ctx.lineTo(nx + 3.5, 11 + flameLen + 12);
      ctx.closePath();
      ctx.fill();
    } else if (isRising) {
      const miniLen = 7 + Math.sin(s.elapsed * 32 + nx) * 3;
      ctx.fillStyle = skin.trailColors[1];
      ctx.beginPath();
      ctx.moveTo(nx + 1, 11);
      ctx.lineTo(nx + 6, 11);
      ctx.lineTo(nx + 3.5, 11 + miniLen);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Dynamic boots
  const legKick = isJet ? 2 : isRising ? -2.5 : Math.sin(s.elapsed * 18) * (isFalling ? 3 : 1);
  for (const [bx, kick, rot] of [
    [-5.5, legKick, isRising ? -0.18 : 0.12],
    [5.5, -legKick, isRising ? 0.18 : -0.12],
  ] as const) {
    ctx.save();
    ctx.translate(bx, 11 + kick);
    ctx.rotate(rot);
    ctx.fillStyle = skin.id === 'gold_robot' ? '#92400E' : '#1E293B';
    drawRoundedBox(ctx, -3.5, -2, 7, 9, 3);
    ctx.fill();
    ctx.fillStyle = armorAccent;
    ctx.fillRect(-3, 4.2, 6, 2);
    ctx.restore();
  }

  // Torso Armor customized per skin
  const torsoGrad = ctx.createLinearGradient(-10, -2, 10, 13);
  if (skin.id === 'gold_robot') {
    torsoGrad.addColorStop(0, '#FEF08A');
    torsoGrad.addColorStop(0.45, '#F59E0B');
    torsoGrad.addColorStop(1, '#92400E');
  } else if (skin.id === 'astronaut') {
    torsoGrad.addColorStop(0, '#F8FAFC');
    torsoGrad.addColorStop(0.55, '#CBD5E1');
    torsoGrad.addColorStop(1, '#475569');
  } else if (skin.id === 'phoenix') {
    torsoGrad.addColorStop(0, '#FB923C');
    torsoGrad.addColorStop(0.5, '#E11D48');
    torsoGrad.addColorStop(1, '#881337');
  } else {
    torsoGrad.addColorStop(0, '#334155');
    torsoGrad.addColorStop(0.5, '#0F172A');
    torsoGrad.addColorStop(1, '#020617');
  }
  ctx.fillStyle = torsoGrad;
  drawRoundedBox(ctx, -9.5, 0, 19, 13, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Glowing Chest Core
  ctx.fillStyle = visorGlow;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(3.5, 6.5);
  ctx.lineTo(0, 10);
  ctx.lineTo(-3.5, 6.5);
  ctx.closePath();
  ctx.fill();

  // Collar wrap
  ctx.fillStyle = capeMain;
  drawRoundedBox(ctx, -10.5, -2.5, 21, 5, 2.5);
  ctx.fill();

  // Head / Helmet per skin
  const helmGrad = ctx.createRadialGradient(-4, -15, 2, 0, -9, 16);
  if (skin.id === 'gold_robot') {
    helmGrad.addColorStop(0, '#FEF9C3');
    helmGrad.addColorStop(0.35, '#FACC15');
    helmGrad.addColorStop(0.75, '#D97706');
    helmGrad.addColorStop(1, '#78350F');
  } else if (skin.id === 'astronaut') {
    helmGrad.addColorStop(0, '#FFFFFF');
    helmGrad.addColorStop(0.45, '#E2E8F0');
    helmGrad.addColorStop(0.85, '#94A3B8');
    helmGrad.addColorStop(1, '#475569');
  } else if (skin.id === 'phoenix') {
    helmGrad.addColorStop(0, '#FDE047');
    helmGrad.addColorStop(0.4, '#F97316');
    helmGrad.addColorStop(0.8, '#BE123C');
    helmGrad.addColorStop(1, '#4C0519');
  } else {
    helmGrad.addColorStop(0, '#475569');
    helmGrad.addColorStop(0.5, '#1E293B');
    helmGrad.addColorStop(1, '#090D16');
  }

  ctx.fillStyle = helmGrad;
  if (skin.id === 'gold_robot') {
    drawRoundedBox(ctx, -12, -22, 24, 21, 6);
    ctx.fill();
    // Robot antennae
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -22);
    ctx.lineTo(-9, -27);
    ctx.moveTo(7, -22);
    ctx.lineTo(9, -27);
    ctx.stroke();
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(-9, -27.5, 2, 0, Math.PI * 2);
    ctx.arc(9, -27.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, -10, 12.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = isJet ? '#FEF08A' : 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = isJet ? 2 : 1.4;
  ctx.stroke();

  // Skin-specific Helmet Crest / Headband
  if (skin.id === 'phoenix') {
    const fH = 9 + Math.sin(s.elapsed * 16) * 2.5;
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-4, -21);
    ctx.quadraticCurveTo(0, -24 - fH, 4, -21);
    ctx.closePath();
    ctx.fill();
  } else if (skin.id === 'ninja') {
    ctx.fillStyle = '#F43F5E';
    drawRoundedBox(ctx, -12.5, -17.5, 25, 4, 1.5);
    ctx.fill();
  } else if (skin.id === 'astronaut') {
    ctx.fillStyle = '#38BDF8';
    drawRoundedBox(ctx, -2.5, -22.2, 5, 7, 2);
    ctx.fill();
  }

  // Visor Window
  const lookX = Math.max(-2.4, Math.min(2.4, s.vx / 150));
  const lookY = Math.max(-1.6, Math.min(1.6, s.vy / 420));
  ctx.fillStyle = skin.id === 'astronaut' ? '#0C4A6E' : '#020617';
  drawRoundedBox(ctx, -10.2, -14.2, 20.4, 8.8, 4.2);
  ctx.fill();
  ctx.strokeStyle = visorGlow;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Glossy Visor Glare
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-7, -13.2);
  ctx.lineTo(-2.5, -13.2);
  ctx.lineTo(-5.5, -6.2);
  ctx.lineTo(-8.5, -6.2);
  ctx.closePath();
  ctx.fill();

  // Expressive LED Eyes
  ctx.strokeStyle = visorGlow;
  ctx.fillStyle = visorGlow;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.1;

  const eyeY = -9.8 + lookY * 0.65;
  if (isDead) {
    for (const ex of [-4.5, 4.5]) {
      ctx.strokeStyle = '#FB7185';
      ctx.beginPath();
      ctx.moveTo(ex - 2.2, eyeY - 2.2);
      ctx.lineTo(ex + 2.2, eyeY + 2.2);
      ctx.moveTo(ex + 2.2, eyeY - 2.2);
      ctx.lineTo(ex - 2.2, eyeY + 2.2);
      ctx.stroke();
    }
  } else if (isBlinking) {
    for (const ex of [-4.5, 4.5]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.8, eyeY);
      ctx.lineTo(ex + 2.8, eyeY);
      ctx.stroke();
    }
  } else if (isWon) {
    for (const ex of [-4.5, 4.5]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.5, eyeY + 1);
      ctx.lineTo(ex, eyeY - 2.2);
      ctx.lineTo(ex + 2.5, eyeY + 1);
      ctx.stroke();
    }
  } else if (isJet || isCombo10 || skin.id === 'ninja') {
    ctx.beginPath();
    ctx.moveTo(-7.2 + lookX, eyeY - 1.5);
    ctx.lineTo(-1.8 + lookX, eyeY + 0.6);
    ctx.lineTo(-1.8 + lookX, eyeY + 2.1);
    ctx.lineTo(-7.2 + lookX, eyeY + 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(7.2 + lookX, eyeY - 1.5);
    ctx.lineTo(1.8 + lookX, eyeY + 0.6);
    ctx.lineTo(1.8 + lookX, eyeY + 2.1);
    ctx.lineTo(7.2 + lookX, eyeY + 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (isFalling) {
    for (const ex of [-4.5, 4.5]) {
      ctx.beginPath();
      ctx.arc(ex + lookX, eyeY, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (const ex of [-4.5, 4.5]) {
      drawRoundedBox(ctx, ex + lookX - 2.3, eyeY - 2.1, 4.6, 4.2, 1.8);
      ctx.fill();
    }
  }

  // Iridescent Hex Energy Shield Bubble
  if (s.hasShield || s.shieldFlash > 0) {
    const bubbleAlpha = s.shieldFlash > 0 ? 0.92 : 0.72 + Math.sin(s.elapsed * 5.2) * 0.14;
    ctx.save();
    ctx.scale(1 / s.scaleX, 1 / s.scaleY);
    const sGrad = ctx.createRadialGradient(-7, -12, 4, 0, -4, PLAYER_R + 16);
    sGrad.addColorStop(0, `rgba(186, 230, 253, ${bubbleAlpha * 0.2})`);
    sGrad.addColorStop(0.75, `rgba(56, 189, 248, ${bubbleAlpha * 0.28})`);
    sGrad.addColorStop(1, `rgba(125, 211, 252, ${bubbleAlpha})`);
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(0, -4, PLAYER_R + 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(125, 211, 252, ${bubbleAlpha})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.setLineDash([12, 14]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -4, PLAYER_R + 11.5, s.elapsed * 2.1, s.elapsed * 2.1 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function renderLavaScene(
  ctx: CanvasRenderingContext2D,
  s: LavaRenderState,
  vp: RenderViewport,
  palette: BiomePalette,
  skin: LavaHeroSkin,
  isDead: boolean,
  isWon: boolean
): void {
  const {logicW, logicH, shaftLeft} = vp;
  const frozen = s.lavaFreezeTimer > 0;
  const thawBlink = frozen && s.lavaFreezeTimer < 1.2 && Math.sin(s.elapsed * 24) > 0;

  ctx.save();
  const sh = updateShake(s.shake, 0.016);
  if (sh.ox !== 0 || sh.oy !== 0) ctx.translate(sh.ox, sh.oy);

  // Full edge-to-edge animated sky/nebula backdrop
  drawDynamicBackground(ctx, logicW, logicH, palette, s.elapsed, -s.cameraY, 'vertical');

  // Subtle frost vignette tint when Lava Freeze is active
  if (frozen) {
    ctx.fillStyle = thawBlink ? 'rgba(56, 189, 248, 0.06)' : 'rgba(14, 165, 233, 0.12)';
    ctx.fillRect(0, 0, logicW, logicH);
  }

  // Parallax basalt volcanic cavern walls spanning screen edges
  drawVolcanicCavernWalls(ctx, vp, s.cameraY, s.elapsed, frozen);

  const lavaScreenY = s.lavaY - s.cameraY;

  // Rising heat-haze glow (or icy frost mist when frozen!)
  if (lavaScreenY < logicH + 180) {
    const hazeTop = Math.max(0, lavaScreenY - 140);
    const hazeGrad = ctx.createLinearGradient(0, hazeTop, 0, Math.max(hazeTop + 1, lavaScreenY + 24));
    if (frozen) {
      hazeGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      hazeGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)');
      hazeGrad.addColorStop(1, 'rgba(186, 230, 253, 0.34)');
    } else {
      hazeGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
      hazeGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.14)');
      hazeGrad.addColorStop(1, 'rgba(251, 146, 60, 0.36)');
    }
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, hazeTop, logicW, logicH - hazeTop);
  }

  // Drifting glowing embers (or icy diamond snow crystals during Freeze!)
  for (const em of s.embers) {
    const ex = em.xNorm * logicW;
    const ey = em.yNorm * logicH;
    ctx.save();
    ctx.globalAlpha = em.alpha * (0.7 + Math.sin(s.elapsed * 5 + em.phase) * 0.3);
    const eg = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, em.r * 2.4);
    if (frozen) {
      eg.addColorStop(0, '#FFFFFF');
      eg.addColorStop(0.5, '#7DD3FC');
      eg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      eg.addColorStop(0, '#FEF08A');
      eg.addColorStop(0.45, '#F97316');
      eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
    }
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex, ey, em.r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Translate into the centered playable climb shaft [0 .. SHAFT_W]
  ctx.save();
  ctx.translate(shaftLeft, 0);

  // Subtle altitude depth markers inside climb shaft
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1;
  const firstLine = Math.floor(s.cameraY / 140) * 140;
  for (let gy = firstLine; gy < s.cameraY + logicH; gy += 140) {
    const sy = gy - s.cameraY;
    ctx.beginPath();
    ctx.moveTo(16, sy);
    ctx.lineTo(SHAFT_W - 16, sy);
    ctx.stroke();
    const alt = Math.max(0, Math.floor(-gy / 14));
    if (alt > 0) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`${alt}m`, 22, sy - 4);
    }
  }
  ctx.restore();

  // Platforms
  for (const pl of s.platforms) {
    if (pl.broken) continue;
    const sy = pl.y - s.cameraY + pl.springCompress * 4;
    if (sy < -45 || sy > logicH + 55) continue;
    const distToLava = Math.max(0, lavaScreenY - sy);
    const heatFactor = frozen ? 0 : Math.max(0, Math.min(1, 1 - distToLava / 170));
    drawPlatform(ctx, pl, sy, s.elapsed, heatFactor);
  }

  // Shattering obsidian debris pieces
  for (const cp of s.crumblePieces) {
    const sy = cp.y - s.cameraY;
    ctx.save();
    ctx.globalAlpha = cp.alpha;
    ctx.translate(cp.x, sy);
    ctx.rotate(cp.rot);
    ctx.fillStyle = '#18181B';
    drawRoundedBox(ctx, -cp.w / 2, -cp.h / 2, cp.w, cp.h, 3);
    ctx.fill();
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Spinning collectible coins
  for (const cn of s.coins) {
    if (cn.collected) continue;
    const sy = cn.y - s.cameraY + Math.sin(cn.phase) * 4;
    if (sy < -30 || sy > logicH + 30) continue;
    const spinW = Math.max(0.28, Math.abs(Math.cos(cn.phase * 1.4)));
    ctx.save();
    ctx.translate(cn.x, sy);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(spinW, 1);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Power-ups (Jetpack, Shield, Magnet, Freeze Lava)
  for (const pu of s.powerUps) {
    if (pu.collected) continue;
    const sy = pu.y - s.cameraY + Math.sin(pu.bobPhase) * 5;
    if (sy < -40 || sy > logicH + 40) continue;
    ctx.save();
    ctx.translate(pu.x, sy);
    const bgColor =
      pu.kind === 'jetpack'
        ? 'rgba(249, 115, 22, 0.34)'
        : pu.kind === 'shield'
        ? 'rgba(56, 189, 248, 0.34)'
        : pu.kind === 'freeze'
        ? 'rgba(125, 211, 252, 0.42)'
        : 'rgba(192, 132, 252, 0.34)';
    const ringColor =
      pu.kind === 'jetpack'
        ? '#FB923C'
        : pu.kind === 'shield'
        ? '#38BDF8'
        : pu.kind === 'freeze'
        ? '#E0F2FE'
        : '#C084FC';

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(0, 0, 20.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pu.kind === 'freeze' ? '#082F49' : '#0B1220';
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icon =
      pu.kind === 'jetpack'
        ? '🚀'
        : pu.kind === 'shield'
        ? '🛡️'
        : pu.kind === 'freeze'
        ? '❄️'
        : '🧲';
    ctx.fillText(icon, 0, 1);
    ctx.restore();
  }

  // Floating spiky hazard drones
  for (const obs of s.obstacles) {
    if (obs.destroyed) continue;
    const sy = obs.y - s.cameraY;
    if (sy < -50 || sy > logicH + 50) continue;
    ctx.save();
    ctx.translate(obs.x, sy);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, obs.r + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(s.elapsed * 3.4 + obs.phase);
    ctx.fillStyle = '#DC2626';
    for (let i = 0; i < 8; i++) {
      ctx.rotate((Math.PI * 2) / 8);
      ctx.beginPath();
      ctx.moveTo(-4, -obs.r + 3);
      ctx.lineTo(0, -obs.r - 7.5);
      ctx.lineTo(4, -obs.r + 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    const oGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, obs.r);
    oGrad.addColorStop(0, '#475569');
    oGrad.addColorStop(0.55, '#1E293B');
    oGrad.addColorStop(1, '#09090B');
    ctx.fillStyle = oGrad;
    ctx.beginPath();
    ctx.arc(0, 0, obs.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-8, -3);
    ctx.lineTo(-2, -1);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.moveTo(8, -3);
    ctx.lineTo(2, -1);
    ctx.lineTo(6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, s.particles);

  const screenPy = s.py - s.cameraY;
  drawHeroCharacter(ctx, s, skin, screenPy, isDead, isWon);

  // Floating score/power-up callouts
  ctx.save();
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  for (const ft of s.floatingTexts) {
    ctx.globalAlpha = ft.alpha;
    ctx.fillStyle = '#0F172A';
    ctx.fillText(ft.text, ft.x + 1, ft.y - s.cameraY + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y - s.cameraY);
  }
  ctx.restore();

  ctx.restore(); // End playable shaft translation

  // Edge-to-Edge Molten Lava Sea (or Frozen Crystalline Blue Glacier!)
  if (lavaScreenY < logicH + 60) {
    const topY = Math.max(-20, lavaScreenY);

    if (frozen) {
      // Frozen Blue Ice Surface
      ctx.fillStyle = '#075985';
      ctx.beginPath();
      ctx.moveTo(-20, logicH + 30);
      for (let x = -20; x <= logicW + 20; x += 22) {
        const ridge = Math.sin(x * 0.05) * 5 - 8;
        ctx.lineTo(x, topY + ridge);
      }
      ctx.lineTo(logicW + 20, logicH + 30);
      ctx.closePath();
      ctx.fill();

      const iceGrad = ctx.createLinearGradient(0, topY - 4, 0, logicH);
      iceGrad.addColorStop(0, '#FFFFFF');
      iceGrad.addColorStop(0.14, '#BAE6FD');
      iceGrad.addColorStop(0.42, '#0284C7');
      iceGrad.addColorStop(1, '#082F49');
      ctx.fillStyle = iceGrad;
      ctx.beginPath();
      ctx.moveTo(-20, logicH + 30);
      for (let x = -20; x <= logicW + 20; x += 18) {
        const shard = Math.sin(x * 0.08) * 3.5 + (Math.abs(x) % 36 === 0 ? -5 : 1);
        ctx.lineTo(x, topY + shard);
      }
      ctx.lineTo(logicW + 20, logicH + 30);
      ctx.closePath();
      ctx.fill();

      // Jagged glacial crystal crest spikes
      ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= logicW; x += 26) {
        ctx.moveTo(x - 6, topY + 2);
        ctx.lineTo(x, topY - 10 - (x % 3) * 3);
        ctx.lineTo(x + 6, topY + 2);
      }
      ctx.fill();
      ctx.stroke();
    } else {
      // Back molten ridge wave
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.moveTo(-20, logicH + 30);
      for (let x = -20; x <= logicW + 20; x += 20) {
        const wBack = Math.sin(x * 0.032 - s.wavePhase * 0.72) * 8 - 8;
        ctx.lineTo(x, topY + wBack);
      }
      ctx.lineTo(logicW + 20, logicH + 30);
      ctx.closePath();
      ctx.fill();

      // Primary glowing molten magma body
      const lavaGrad = ctx.createLinearGradient(0, topY - 4, 0, logicH);
      lavaGrad.addColorStop(0, '#FEF08A');
      lavaGrad.addColorStop(0.14, '#FB923C');
      lavaGrad.addColorStop(0.45, '#DC2626');
      lavaGrad.addColorStop(1, '#450A0A');
      ctx.fillStyle = lavaGrad;

      ctx.beginPath();
      ctx.moveTo(-20, logicH + 30);
      for (let x = -20; x <= logicW + 20; x += 16) {
        const wave =
          Math.sin(x * 0.042 + s.wavePhase) * 6 +
          Math.cos(x * 0.085 - s.wavePhase * 1.2) * 2.5;
        ctx.lineTo(x, topY + wave);
      }
      ctx.lineTo(logicW + 20, logicH + 30);
      ctx.closePath();
      ctx.fill();

      // Incandescent bright crest stroke
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.88)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = -20; x <= logicW + 20; x += 16) {
        const wave =
          Math.sin(x * 0.042 + s.wavePhase) * 6 +
          Math.cos(x * 0.085 - s.wavePhase * 1.2) * 2.5;
        if (x === -20) ctx.moveTo(x, topY + wave);
        else ctx.lineTo(x, topY + wave);
      }
      ctx.stroke();

      // Cooled floating dark basalt crust patches
      ctx.fillStyle = 'rgba(28, 12, 10, 0.65)';
      const patchCount = Math.max(6, Math.ceil(logicW / 90));
      for (let i = 0; i < patchCount; i++) {
        const cx = ((i * 112 + s.elapsed * (i % 2 === 0 ? 14 : -11)) % (logicW + 80)) - 40;
        const cy = topY + 22 + (i % 3) * 14;
        if (cy < logicH) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 24 + (i % 2) * 10, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Animated bubbling magma domes
      for (const b of s.lavaBubbles) {
        const bx = b.xNorm * logicW;
        const by = topY + Math.sin(bx * 0.042 + s.wavePhase) * 5 - b.r * 0.3;
        if (by > logicH + 10) continue;
        const bGrad = ctx.createRadialGradient(bx - b.r * 0.25, by - b.r * 0.3, 1, bx, by, b.r);
        bGrad.addColorStop(0, '#FEF9C3');
        bGrad.addColorStop(0.55, '#FB923C');
        bGrad.addColorStop(1, '#DC2626');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  ctx.restore();
}
