export type ArcadeGameId =
  | 'sky_dash'
  | 'brick_breaker'
  | 'cosmic_dodge'
  | 'magnetic_sling'
  | 'traffic_master';

export type ArcadePhase = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAMEOVER' | 'WON';

export interface ArcadeStats {
  skyDashBest: number;
  brickBest: number;
  cosmicBest: number;
  magneticBest: number;
  trafficBest: number;
  gamesPlayed: number;
  muted: boolean;
}

export const ARCADE_STORAGE_KEY = 'juzoor_arcade_v1';

export const DEFAULT_ARCADE_STATS: ArcadeStats = {
  skyDashBest: 0,
  brickBest: 0,
  cosmicBest: 0,
  magneticBest: 0,
  trafficBest: 0,
  gamesPlayed: 0,
  muted: false,
};

export function loadArcadeStats(): ArcadeStats {
  try {
    const raw = window.localStorage.getItem(ARCADE_STORAGE_KEY);
    if (!raw) return DEFAULT_ARCADE_STATS;
    const parsed = JSON.parse(raw) as Partial<ArcadeStats>;
    return {
      skyDashBest:
        typeof parsed.skyDashBest === 'number' && parsed.skyDashBest >= 0
          ? Math.floor(parsed.skyDashBest)
          : 0,
      brickBest:
        typeof parsed.brickBest === 'number' && parsed.brickBest >= 0
          ? Math.floor(parsed.brickBest)
          : 0,
      cosmicBest:
        typeof parsed.cosmicBest === 'number' && parsed.cosmicBest >= 0
          ? Math.floor(parsed.cosmicBest)
          : 0,
      magneticBest:
        typeof parsed.magneticBest === 'number' && parsed.magneticBest >= 0
          ? Math.floor(parsed.magneticBest)
          : 0,
      trafficBest:
        typeof parsed.trafficBest === 'number' && parsed.trafficBest >= 0
          ? Math.floor(parsed.trafficBest)
          : 0,
      gamesPlayed:
        typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0
          ? Math.floor(parsed.gamesPlayed)
          : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_ARCADE_STATS;
  }
}

export function drawRoundedRect(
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
