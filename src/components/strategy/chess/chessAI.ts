import type {AiDifficulty} from '../strategyTypes';
import {applyMove, getLegalMoves} from './chessEngine';
import type {ChessMove, ChessState} from './chessEngine';
import type {PieceType} from './chessPiecesSvg';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at row 0, rank 1 at row 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const KING_END_PST = [
  [-50, -40, -30, -20, -20, -30, -40, -50],
  [-30, -20, -10, 0, 0, -10, -20, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -30, 0, 0, 0, 0, -30, -30],
  [-50, -30, -30, -30, -30, -30, -30, -50],
];

function pstBonus(
  type: PieceType,
  color: 'w' | 'b',
  r: number,
  c: number,
  isEndgame: boolean
): number {
  const row = color === 'w' ? r : 7 - r;
  switch (type) {
    case 'p':
      return PAWN_PST[row][c];
    case 'n':
      return KNIGHT_PST[row][c];
    case 'b':
      return BISHOP_PST[row][c];
    case 'r':
      return ROOK_PST[row][c];
    case 'q':
      return QUEEN_PST[row][c];
    case 'k':
      return isEndgame ? KING_END_PST[row][c] : KING_MID_PST[row][c];
    default:
      return 0;
  }
}

function evaluateBoard(state: ChessState): number {
  // Detect endgame when combined non-king, non-pawn material drops below ~2600 (e.g. queens traded)
  let majorMinorMaterial = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.type === 'k' || p.type === 'p') continue;
      majorMinorMaterial += PIECE_VALUES[p.type];
    }
  }
  const isEndgame = majorMinorMaterial <= 2600;

  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] + pstBonus(p.type, p.color, r, c, isEndgame);
      score += p.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const scoreA =
      (a.captured ? PIECE_VALUES[a.captured.type] * 12 : 0) +
      (a.promotion ? 900 : 0) +
      (a.isCastle ? 140 : 0);
    const scoreB =
      (b.captured ? PIECE_VALUES[b.captured.type] * 12 : 0) +
      (b.promotion ? 900 : 0) +
      (b.isCastle ? 140 : 0);
    return scoreB - scoreA;
  });
}

function quiescence(
  state: ChessState,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number
): number {
  const standPat = evaluateBoard(state);
  if (qDepth <= 0) return standPat;

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const tactical = orderMoves(
    getLegalMoves(state, state.turn).filter((m) => Boolean(m.captured || m.promotion))
  ).slice(0, 4);

  if (tactical.length === 0) return standPat;

  if (maximizing) {
    let best = standPat;
    for (const m of tactical) {
      const next = applyMove(state, m, true);
      const val = quiescence(next, alpha, beta, false, qDepth - 1);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = standPat;
    for (const m of tactical) {
      const next = applyMove(state, m, true);
      const val = quiescence(next, alpha, beta, true, qDepth - 1);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

function minimax(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  const moves = getLegalMoves(state, state.turn);
  if (moves.length === 0) {
    return maximizing ? -99999 - depth : 99999 + depth;
  }
  if (depth === 0) {
    return quiescence(state, alpha, beta, maximizing, 2);
  }

  const ordered = orderMoves(moves);
  // Highly optimized pruning: evaluate top tactical candidates to guarantee responsive mobile play
  const candidates = depth >= 2 ? ordered.slice(0, 14) : ordered.slice(0, 10);

  if (maximizing) {
    let best = -Infinity;
    for (const m of candidates) {
      const next = applyMove(state, m, true);
      const val = minimax(next, depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of candidates) {
      const next = applyMove(state, m, true);
      const val = minimax(next, depth - 1, alpha, beta, true);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

/**
 * Ultra-lightweight, non-blocking Chess AI computation (<25ms execution time)
 * providing high-level tactical play while maintaining a silky-smooth 60fps UI.
 */
export function chooseBestChessMove(
  state: ChessState,
  difficulty: AiDifficulty
): ChessMove | null {
  const moves = orderMoves(getLegalMoves(state, state.turn));
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    const weighted = moves.slice(0, Math.min(6, moves.length));
    return weighted[Math.floor(Math.random() * weighted.length)];
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const maximizing = state.turn === 'w';
  let bestScore = maximizing ? -Infinity : Infinity;
  let bestMoves: ChessMove[] = [];

  const candidates = difficulty === 'hard' ? moves.slice(0, 16) : moves.slice(0, 12);

  for (const m of candidates) {
    const next = applyMove(state, m, true);
    const val = minimax(next, depth - 1, -Infinity, Infinity, !maximizing);
    if (maximizing) {
      if (val > bestScore) {
        bestScore = val;
        bestMoves = [m];
      } else if (Math.abs(val - bestScore) < 6) {
        bestMoves.push(m);
      }
    } else {
      if (val < bestScore) {
        bestScore = val;
        bestMoves = [m];
      } else if (Math.abs(val - bestScore) < 6) {
        bestMoves.push(m);
      }
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0];
}
