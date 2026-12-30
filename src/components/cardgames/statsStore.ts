import type {CardGameId, TarneebVariant} from './types';

const STATS_KEY = 'juzoor_card_games_stats_v1';

export interface GameStatRecord {
  played: number;
  wins: number;
  bestScore: number;
  lastPlayedAt: number;
}

export interface CardGamesSaveStats {
  games: Record<CardGameId, GameStatRecord>;
  tarneebVariants: Record<TarneebVariant, {played: number; wins: number}>;
  virtualChipsBlackjack: number;
  virtualChipsPoker: number;
}

const DEFAULT_RECORD = (): GameStatRecord => ({
  played: 0,
  wins: 0,
  bestScore: 0,
  lastPlayedAt: 0,
});

export function createDefaultCardStats(): CardGamesSaveStats {
  return {
    games: {
      solitaire: DEFAULT_RECORD(),
      tarneeb: DEFAULT_RECORD(),
      blackjack: DEFAULT_RECORD(),
      poker: DEFAULT_RECORD(),
      hearts: DEFAULT_RECORD(),
      crazy_eights: DEFAULT_RECORD(),
      hand: DEFAULT_RECORD(),
      syrian_trex: DEFAULT_RECORD(),
    },
    tarneebVariants: {
      classic: {played: 0, wins: 0},
      syrian: {played: 0, wins: 0},
      egyptian: {played: 0, wins: 0},
      jordanian: {played: 0, wins: 0},
      saudi: {played: 0, wins: 0},
    },
    virtualChipsBlackjack: 1500,
    virtualChipsPoker: 2000,
  };
}

export function loadCardStats(): CardGamesSaveStats {
  const base = createDefaultCardStats();
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<CardGamesSaveStats>;
    return {
      games: {...base.games, ...(parsed.games ?? {})},
      tarneebVariants: {...base.tarneebVariants, ...(parsed.tarneebVariants ?? {})},
      virtualChipsBlackjack:
        typeof parsed.virtualChipsBlackjack === 'number' && parsed.virtualChipsBlackjack >= 0
          ? Math.floor(parsed.virtualChipsBlackjack)
          : base.virtualChipsBlackjack,
      virtualChipsPoker:
        typeof parsed.virtualChipsPoker === 'number' && parsed.virtualChipsPoker >= 0
          ? Math.floor(parsed.virtualChipsPoker)
          : base.virtualChipsPoker,
    };
  } catch {
    return base;
  }
}

export function saveCardStats(stats: CardGamesSaveStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function recordCardMatchResult(params: {
  gameId: CardGameId;
  won: boolean;
  score: number;
  tarneebVariant?: TarneebVariant;
}): CardGamesSaveStats {
  const current = loadCardStats();
  const prev = current.games[params.gameId] ?? DEFAULT_RECORD();
  current.games[params.gameId] = {
    played: prev.played + 1,
    wins: prev.wins + (params.won ? 1 : 0),
    bestScore: Math.max(prev.bestScore, Math.round(params.score)),
    lastPlayedAt: Date.now(),
  };
  if (params.gameId === 'tarneeb' && params.tarneebVariant) {
    const vt = current.tarneebVariants[params.tarneebVariant] ?? {played: 0, wins: 0};
    current.tarneebVariants[params.tarneebVariant] = {
      played: vt.played + 1,
      wins: vt.wins + (params.won ? 1 : 0),
    };
  }
  saveCardStats(current);
  return current;
}
