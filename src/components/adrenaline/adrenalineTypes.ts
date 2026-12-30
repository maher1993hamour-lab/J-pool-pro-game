export type AdrenalineGameId =
  | 'royal_drift'
  | 'smash_blast'
  | 'floor_lava'
  | 'lightning_reflex'
  | 'freefall_panic';

export type AdrenalinePhase = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAMEOVER' | 'WON';

export interface AdrenalineStats {
  smashBest: number;
  lavaBest: number;
  lightningBest: number;
  freefallBest: number;
  totalSmashes: number;
  muted: boolean;
}

export const ADRENALINE_STORAGE_KEY = 'juzoor_adrenaline_v1';

export const DEFAULT_ADRENALINE_STATS: AdrenalineStats = {
  smashBest: 0,
  lavaBest: 0,
  lightningBest: 0,
  freefallBest: 0,
  totalSmashes: 0,
  muted: false,
};

export function loadAdrenalineStats(): AdrenalineStats {
  try {
    const raw = window.localStorage.getItem(ADRENALINE_STORAGE_KEY);
    if (!raw) return DEFAULT_ADRENALINE_STATS;
    const parsed = JSON.parse(raw) as Partial<AdrenalineStats>;
    return {
      smashBest:
        typeof parsed.smashBest === 'number' && parsed.smashBest >= 0
          ? Math.floor(parsed.smashBest)
          : 0,
      lavaBest:
        typeof parsed.lavaBest === 'number' && parsed.lavaBest >= 0
          ? Math.floor(parsed.lavaBest)
          : 0,
      lightningBest:
        typeof parsed.lightningBest === 'number' && parsed.lightningBest >= 0
          ? Math.floor(parsed.lightningBest)
          : 0,
      freefallBest:
        typeof parsed.freefallBest === 'number' && parsed.freefallBest >= 0
          ? Math.floor(parsed.freefallBest)
          : 0,
      totalSmashes:
        typeof parsed.totalSmashes === 'number' && parsed.totalSmashes >= 0
          ? Math.floor(parsed.totalSmashes)
          : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_ADRENALINE_STATS;
  }
}

export function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
