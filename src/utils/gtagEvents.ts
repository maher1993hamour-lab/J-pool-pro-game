declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

const gameStartTimestamps = new Map<string, number>();
const lastGameOverAt = new Map<string, number>();

function sendGtagEvent(eventName: string, params: Record<string, string | number>): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return;
  }
  try {
    window.gtag('event', eventName, params);
  } catch {
    // Never disrupt gameplay if analytics fails
  }
}

export function markGameStart(gameName: string): void {
  if (!gameName) return;
  gameStartTimestamps.set(gameName, Date.now());
}

export function trackPlayGame(gameName: string): void {
  if (!gameName) return;
  markGameStart(gameName);
  sendGtagEvent('play_game', {
    game_name: gameName,
  });
}

export function trackGameOver(gameName: string, explicitDurationSeconds?: number): void {
  if (!gameName) return;
  const now = Date.now();
  const prevEnd = lastGameOverAt.get(gameName);
  if (prevEnd && now - prevEnd < 400) {
    return;
  }
  lastGameOverAt.set(gameName, now);

  let durationSeconds = 0;
  if (typeof explicitDurationSeconds === 'number' && Number.isFinite(explicitDurationSeconds)) {
    durationSeconds = Math.max(0, Math.round(explicitDurationSeconds));
  } else {
    const startMs = gameStartTimestamps.get(gameName);
    if (typeof startMs === 'number') {
      durationSeconds = Math.max(0, Math.round((now - startMs) / 1000));
    }
  }

  gameStartTimestamps.set(gameName, now);
  sendGtagEvent('game_over', {
    game_name: gameName,
    duration_seconds: durationSeconds,
  });
}
