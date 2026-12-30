import {LUDO_COLOR_META} from './ludoTypes';
import type {LudoColor, LudoDifficulty, LudoPawn, LudoPlayer} from './ludoTypes';

export interface GridCoord {
  col: number; // 0..14
  row: number; // 0..14
}

// Exact 52-square clockwise outer ring on the 15x15 Royal Ludo board
export const LUDO_OUTER_TRACK: GridCoord[] = [
  // 0..4 (Crimson home lane side going right)
  {col: 1, row: 6},
  {col: 2, row: 6},
  {col: 3, row: 6},
  {col: 4, row: 6},
  {col: 5, row: 6},
  // 5..10 (Going up toward Emerald)
  {col: 6, row: 5},
  {col: 6, row: 4},
  {col: 6, row: 3},
  {col: 6, row: 2},
  {col: 6, row: 1},
  {col: 6, row: 0},
  // 11..12 (Top turn)
  {col: 7, row: 0},
  {col: 8, row: 0},
  // 13..17 (Emerald side going down)
  {col: 8, row: 1},
  {col: 8, row: 2},
  {col: 8, row: 3},
  {col: 8, row: 4},
  {col: 8, row: 5},
  // 18..23 (Going right toward Gold)
  {col: 9, row: 6},
  {col: 10, row: 6},
  {col: 11, row: 6},
  {col: 12, row: 6},
  {col: 13, row: 6},
  {col: 14, row: 6},
  // 24..25 (Right turn)
  {col: 14, row: 7},
  {col: 14, row: 8},
  // 26..30 (Gold side going left)
  {col: 13, row: 8},
  {col: 12, row: 8},
  {col: 11, row: 8},
  {col: 10, row: 8},
  {col: 9, row: 8},
  // 31..36 (Going down toward Blue)
  {col: 8, row: 9},
  {col: 8, row: 10},
  {col: 8, row: 11},
  {col: 8, row: 12},
  {col: 8, row: 13},
  {col: 8, row: 14},
  // 37..38 (Bottom turn)
  {col: 7, row: 14},
  {col: 6, row: 14},
  // 39..43 (Blue side going up)
  {col: 6, row: 13},
  {col: 6, row: 12},
  {col: 6, row: 11},
  {col: 6, row: 10},
  {col: 6, row: 9},
  // 44..49 (Going left toward Crimson)
  {col: 5, row: 8},
  {col: 4, row: 8},
  {col: 3, row: 8},
  {col: 2, row: 8},
  {col: 1, row: 8},
  {col: 0, row: 8},
  // 50..51 (Left turn)
  {col: 0, row: 7},
  {col: 0, row: 6},
];

// 5-tile colored home column leading into center crown (indices represent step 51..55)
export const LUDO_HOME_COLUMNS: Record<LudoColor, GridCoord[]> = {
  red: [
    {col: 1, row: 7},
    {col: 2, row: 7},
    {col: 3, row: 7},
    {col: 4, row: 7},
    {col: 5, row: 7},
  ],
  green: [
    {col: 7, row: 1},
    {col: 7, row: 2},
    {col: 7, row: 3},
    {col: 7, row: 4},
    {col: 7, row: 5},
  ],
  yellow: [
    {col: 13, row: 7},
    {col: 12, row: 7},
    {col: 11, row: 7},
    {col: 10, row: 7},
    {col: 9, row: 7},
  ],
  blue: [
    {col: 7, row: 13},
    {col: 7, row: 12},
    {col: 7, row: 11},
    {col: 7, row: 10},
    {col: 7, row: 9},
  ],
};

// Center resting coordinate inside each player's crown triangle (step 56)
export const LUDO_HOME_FINISH: Record<LudoColor, GridCoord[]> = {
  red: [
    {col: 6.18, row: 6.72},
    {col: 6.18, row: 7.28},
    {col: 6.55, row: 6.84},
    {col: 6.55, row: 7.16},
  ],
  green: [
    {col: 6.72, row: 6.18},
    {col: 7.28, row: 6.18},
    {col: 6.84, row: 6.55},
    {col: 7.16, row: 6.55},
  ],
  yellow: [
    {col: 7.82, row: 6.72},
    {col: 7.82, row: 7.28},
    {col: 7.45, row: 6.84},
    {col: 7.45, row: 7.16},
  ],
  blue: [
    {col: 6.72, row: 7.82},
    {col: 7.28, row: 7.82},
    {col: 6.84, row: 7.45},
    {col: 7.16, row: 7.45},
  ],
};

// 4 circular jewel pedestal positions inside each quadrant's velvet home yard (step -1)
export const LUDO_YARD_SLOTS: Record<LudoColor, GridCoord[]> = {
  red: [
    {col: 1.75, row: 1.75},
    {col: 3.25, row: 1.75},
    {col: 1.75, row: 3.25},
    {col: 3.25, row: 3.25},
  ],
  green: [
    {col: 10.75, row: 1.75},
    {col: 12.25, row: 1.75},
    {col: 10.75, row: 3.25},
    {col: 12.25, row: 3.25},
  ],
  yellow: [
    {col: 10.75, row: 10.75},
    {col: 12.25, row: 10.75},
    {col: 10.75, row: 12.25},
    {col: 12.25, row: 12.25},
  ],
  blue: [
    {col: 1.75, row: 10.75},
    {col: 3.25, row: 10.75},
    {col: 1.75, row: 12.25},
    {col: 3.25, row: 12.25},
  ],
};

// 8 Safe squares: 4 start tiles + 4 golden star safe squares
export const LUDO_STAR_SAFE_INDICES = new Set<number>([8, 21, 34, 47]);
export const LUDO_START_SAFE_INDICES = new Set<number>([0, 13, 26, 39]);
export const LUDO_ALL_SAFE_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const MAX_PAWN_STEP = 56;

export function getSeatsForCount(count: 2 | 3 | 4): LudoColor[] {
  if (count === 2) return ['red', 'yellow']; // opposite corners for balanced play
  if (count === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}

export function createLudoPlayers(
  count: 2 | 3 | 4,
  humanSeats: number[],
  aiDifficulty: LudoDifficulty,
  names: string[]
): LudoPlayer[] {
  const colors = getSeatsForCount(count);
  return colors.map((color, seat) => ({
    seat,
    color,
    name: names[seat] || LUDO_COLOR_META[color].nameEn,
    isAi: !humanSeats.includes(seat),
    difficulty: aiDifficulty,
    finishedRank: null,
    captures: 0,
    sixesRolled: 0,
    pawns: [0, 1, 2, 3].map((idx) => ({
      id: `${color}_${idx}`,
      color,
      index: idx,
      step: -1,
    })),
  }));
}

export function getTrackIndex(color: LudoColor, step: number): number | null {
  if (step < 0 || step > 50) return null;
  return (LUDO_COLOR_META[color].startIndex + step) % 52;
}

export function isSafeStep(color: LudoColor, step: number): boolean {
  if (step >= 51) return true; // home column & center are completely safe
  const idx = getTrackIndex(color, step);
  return idx !== null && LUDO_ALL_SAFE_INDICES.has(idx);
}

export function getPawnGridCoord(pawn: LudoPawn): GridCoord {
  if (pawn.step < 0) return LUDO_YARD_SLOTS[pawn.color][pawn.index];
  if (pawn.step <= 50) {
    const idx = (LUDO_COLOR_META[pawn.color].startIndex + pawn.step) % 52;
    return LUDO_OUTER_TRACK[idx];
  }
  if (pawn.step <= 55) {
    return LUDO_HOME_COLUMNS[pawn.color][pawn.step - 51];
  }
  return LUDO_HOME_FINISH[pawn.color][pawn.index];
}

export function getValidPawnIndices(player: LudoPlayer, roll: number): number[] {
  if (player.finishedRank !== null) return [];
  const valid: number[] = [];
  for (const p of player.pawns) {
    if (p.step === MAX_PAWN_STEP) continue;
    if (p.step === -1) {
      if (roll === 6) valid.push(p.index);
    } else if (p.step + roll <= MAX_PAWN_STEP) {
      valid.push(p.index);
    }
  }
  return valid;
}

export interface LudoMoveOutcome {
  pawnIndex: number;
  fromStep: number;
  toStep: number;
  leftYard: boolean;
  reachedHome: boolean;
  landedSafeStar: boolean;
  captured: Array<{color: LudoColor; pawnIndex: number; trackIdx: number}>;
  bonusTurn: boolean;
  pathCoords: GridCoord[];
  playerFinishedAll: boolean;
}

export function applyLudoMove(
  players: LudoPlayer[],
  seat: number,
  pawnIndex: number,
  roll: number
): {nextPlayers: LudoPlayer[]; outcome: LudoMoveOutcome} {
  const nextPlayers: LudoPlayer[] = players.map((pl) => ({
    ...pl,
    pawns: pl.pawns.map((pw) => ({...pw})),
  }));

  const mover = nextPlayers[seat];
  const pawn = mover.pawns[pawnIndex];
  const fromStep = pawn.step;
  const toStep = fromStep === -1 ? 0 : fromStep + roll;
  const leftYard = fromStep === -1;

  // Build step-by-step path for smooth arc-hopping animation
  const pathCoords: GridCoord[] = [];
  if (leftYard) {
    pathCoords.push(getPawnGridCoord({...pawn, step: 0}));
  } else {
    for (let s = fromStep + 1; s <= toStep; s++) {
      pathCoords.push(getPawnGridCoord({...pawn, step: s}));
    }
  }

  pawn.step = toStep;

  const reachedHome = toStep === MAX_PAWN_STEP;
  const destTrackIdx = getTrackIndex(mover.color, toStep);
  const landedSafeStar = destTrackIdx !== null && LUDO_STAR_SAFE_INDICES.has(destTrackIdx);
  const captured: LudoMoveOutcome['captured'] = [];

  if (destTrackIdx !== null && !LUDO_ALL_SAFE_INDICES.has(destTrackIdx)) {
    for (const opp of nextPlayers) {
      if (opp.color === mover.color) continue;
      for (const op of opp.pawns) {
        if (op.step >= 0 && op.step <= 50) {
          const oi = getTrackIndex(op.color, op.step);
          if (oi === destTrackIdx) {
            op.step = -1;
            mover.captures += 1;
            captured.push({color: opp.color, pawnIndex: op.index, trackIdx: destTrackIdx});
          }
        }
      }
    }
  }

  const playerFinishedAll = mover.pawns.every((p) => p.step === MAX_PAWN_STEP);
  if (playerFinishedAll && mover.finishedRank === null) {
    const alreadyDone = nextPlayers.filter((p) => p.finishedRank !== null).length;
    mover.finishedRank = alreadyDone + 1;
  }

  const bonusTurn =
    !playerFinishedAll && (roll === 6 || captured.length > 0 || reachedHome);

  return {
    nextPlayers,
    outcome: {
      pawnIndex,
      fromStep,
      toStep,
      leftYard,
      reachedHome,
      landedSafeStar,
      captured,
      bonusTurn,
      pathCoords,
      playerFinishedAll,
    },
  };
}

// Smart tactical AI selector (Easy / Medium / Hard)
export function pickBestAiPawn(
  players: LudoPlayer[],
  seat: number,
  roll: number
): number {
  const player = players[seat];
  const valid = getValidPawnIndices(player, roll);
  if (valid.length <= 1) return valid[0] ?? 0;

  if (player.difficulty === 'easy' && Math.random() < 0.42) {
    return valid[Math.floor(Math.random() * valid.length)];
  }

  const threatIndices = new Set<number>();
  for (const opp of players) {
    if (opp.color === player.color) continue;
    for (const op of opp.pawns) {
      if (op.step >= 0 && op.step <= 50) {
        const oi = getTrackIndex(op.color, op.step);
        if (oi !== null) {
          for (let d = 1; d <= 6; d++) {
            threatIndices.add((oi + d) % 52);
          }
        }
      }
    }
  }

  let bestIdx = valid[0];
  let bestScore = -9999;

  for (const pIdx of valid) {
    const pawn = player.pawns[pIdx];
    const fromStep = pawn.step;
    const toStep = fromStep === -1 ? 0 : fromStep + roll;
    let score = 0;

    // Prioritize leaving home yard
    if (fromStep === -1) score += 74;

    // Reaching home finish crown
    if (toStep === MAX_PAWN_STEP) score += 160;

    // Entering protected home lane
    if (fromStep <= 50 && toStep >= 51) score += 62;

    const fromTrack = getTrackIndex(player.color, fromStep);
    const toTrack = getTrackIndex(player.color, toStep);

    // Capturing an opponent!
    if (toTrack !== null && !LUDO_ALL_SAFE_INDICES.has(toTrack)) {
      for (const opp of players) {
        if (opp.color === player.color) continue;
        for (const op of opp.pawns) {
          if (op.step >= 0 && op.step <= 50 && getTrackIndex(op.color, op.step) === toTrack) {
            score += 135 + op.step * 1.1; // prefer knocking back advanced enemies!
          }
        }
      }
    }

    // Safe star square bonus
    if (toTrack !== null && LUDO_ALL_SAFE_INDICES.has(toTrack)) {
      score += 42;
    }

    // Escaping immediate enemy threat
    if (
      fromTrack !== null &&
      !LUDO_ALL_SAFE_INDICES.has(fromTrack) &&
      threatIndices.has(fromTrack)
    ) {
      score += 48;
    }

    // Avoiding landing in danger zone
    if (
      toTrack !== null &&
      !LUDO_ALL_SAFE_INDICES.has(toTrack) &&
      threatIndices.has(toTrack)
    ) {
      score -= player.difficulty === 'hard' ? 36 : 16;
    }

    // Prefer advancing pawns closer to victory
    score += toStep * 0.65;

    if (player.difficulty === 'medium') {
      score += (Math.random() - 0.5) * 18;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = pIdx;
    }
  }

  return bestIdx;
}
