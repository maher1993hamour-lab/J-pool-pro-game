import type {PieceColor, PieceType} from './chessPiecesSvg';

export interface ChessPiece {
  color: PieceColor;
  type: PieceType;
}

export interface SquareCoord {
  r: number; // 0 = rank 8 (Black back rank), 7 = rank 1 (White back rank)
  c: number; // 0 = file a, 7 = file h
}

export interface ChessMove {
  from: SquareCoord;
  to: SquareCoord;
  promotion?: PieceType;
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
  captured?: ChessPiece;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  board: Array<Array<ChessPiece | null>>;
  turn: PieceColor;
  castling: CastlingRights;
  enPassant: SquareCoord | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  lastMove: ChessMove | null;
  capturedByWhite: ChessPiece[];
  capturedByBlack: ChessPiece[];
  notationLog: string[];
  positionCounts?: Record<string, number>;
}

export type GameStatus =
  | {kind: 'playing'; inCheck: boolean}
  | {kind: 'checkmate'; winner: PieceColor}
  | {kind: 'stalemate'}
  | {kind: 'draw_50'}
  | {kind: 'draw_insufficient'}
  | {kind: 'draw_repetition'};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function toAlgebraic(coord: SquareCoord): string {
  return `${FILES[coord.c]}${8 - coord.r}`;
}

export function createInitialChessState(): ChessState {
  const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Array<Array<ChessPiece | null>> = Array.from({length: 8}, () =>
    Array.from({length: 8}, () => null)
  );
  for (let c = 0; c < 8; c++) {
    board[0][c] = {color: 'b', type: backRank[c]};
    board[1][c] = {color: 'b', type: 'p'};
    board[6][c] = {color: 'w', type: 'p'};
    board[7][c] = {color: 'w', type: backRank[c]};
  }
  const initialState: ChessState = {
    board,
    turn: 'w',
    castling: {wK: true, wQ: true, bK: true, bQ: true},
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    lastMove: null,
    capturedByWhite: [],
    capturedByBlack: [],
    notationLog: [],
  };
  initialState.positionCounts = {[getPositionKey(initialState)]: 1};
  return initialState;
}

/**
 * Generates a canonical key representing board placement, side to move,
 * castling rights, and en passant square for threefold repetition checks.
 */
export function getPositionKey(state: ChessState): string {
  let key = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          key += empty;
          empty = 0;
        }
        key += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) key += empty;
    if (r < 7) key += '/';
  }
  const castle =
    (state.castling.wK ? 'K' : '') +
    (state.castling.wQ ? 'Q' : '') +
    (state.castling.bK ? 'k' : '') +
    (state.castling.bQ ? 'q' : '');
  const ep = state.enPassant ? toAlgebraic(state.enPassant) : '-';
  return `${key} ${state.turn} ${castle || '-'} ${ep}`;
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function cloneBoard(board: Array<Array<ChessPiece | null>>): Array<Array<ChessPiece | null>> {
  return board.map((row) => row.map((cell) => (cell ? {...cell} : null)));
}

export function findKing(
  board: Array<Array<ChessPiece | null>>,
  color: PieceColor
): SquareCoord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return {r, c};
    }
  }
  return null;
}

export function isSquareAttacked(
  board: Array<Array<ChessPiece | null>>,
  target: SquareCoord,
  byColor: PieceColor
): boolean {
  const {r, c} = target;

  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // pawn attacking (r,c) stands at r + pawnDir
  const pr = r + pawnDir;
  if (inBounds(pr, c - 1)) {
    const p = board[pr][c - 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }
  if (inBounds(pr, c + 1)) {
    const p = board[pr][c + 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }

  // Knight attacks
  const knightDeltas = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightDeltas) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Straight sliders (Rook/Queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Diagonal sliders (Bishop/Queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isInCheck(board: Array<Array<ChessPiece | null>>, color: PieceColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king, color === 'w' ? 'b' : 'w');
}

function generatePseudoMoves(state: ChessState, color: PieceColor): ChessMove[] {
  const {board, castling, enPassant} = state;
  const moves: ChessMove[] = [];
  const enemy: PieceColor = color === 'w' ? 'b' : 'w';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;
      const from = {r, c};

      if (piece.type === 'p') {
        const dir = color === 'w' ? -1 : 1;
        const startRank = color === 'w' ? 6 : 1;
        const promoRank = color === 'w' ? 0 : 7;

        const f1 = r + dir;
        if (inBounds(f1, c) && !board[f1][c]) {
          if (f1 === promoRank) {
            moves.push({from, to: {r: f1, c}, promotion: 'q'});
          } else {
            moves.push({from, to: {r: f1, c}});
            const f2 = r + dir * 2;
            if (r === startRank && !board[f2][c]) {
              moves.push({from, to: {r: f2, c}});
            }
          }
        }

        // Captures + En Passant
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(f1, nc)) continue;
          const target = board[f1][nc];
          if (target && target.color === enemy) {
            if (f1 === promoRank) {
              moves.push({from, to: {r: f1, c: nc}, promotion: 'q', captured: target});
            } else {
              moves.push({from, to: {r: f1, c: nc}, captured: target});
            }
          } else if (enPassant && enPassant.r === f1 && enPassant.c === nc) {
            moves.push({
              from,
              to: {r: f1, c: nc},
              isEnPassant: true,
              captured: {color: enemy, type: 'p'},
            });
          }
        }
      } else if (piece.type === 'n') {
        const deltas = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, dc] of deltas) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const t = board[nr][nc];
          if (!t || t.color === enemy) {
            moves.push({from, to: {r: nr, c: nc}, captured: t || undefined});
          }
        }
      } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
        const dirs: number[][] = [];
        if (piece.type === 'b' || piece.type === 'q') {
          dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }
        if (piece.type === 'r' || piece.type === 'q') {
          dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const t = board[nr][nc];
            if (!t) {
              moves.push({from, to: {r: nr, c: nc}});
            } else {
              if (t.color === enemy) {
                moves.push({from, to: {r: nr, c: nc}, captured: t});
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      } else if (piece.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const t = board[nr][nc];
            if (!t || t.color === enemy) {
              moves.push({from, to: {r: nr, c: nc}, captured: t || undefined});
            }
          }
        }

        // Castling
        const homeRank = color === 'w' ? 7 : 0;
        if (r === homeRank && c === 4 && !isSquareAttacked(board, {r: homeRank, c: 4}, enemy)) {
          const canK = color === 'w' ? castling.wK : castling.bK;
          const canQ = color === 'w' ? castling.wQ : castling.bQ;
          if (
            canK &&
            !board[homeRank][5] &&
            !board[homeRank][6] &&
            board[homeRank][7]?.type === 'r' &&
            board[homeRank][7]?.color === color &&
            !isSquareAttacked(board, {r: homeRank, c: 5}, enemy) &&
            !isSquareAttacked(board, {r: homeRank, c: 6}, enemy)
          ) {
            moves.push({from, to: {r: homeRank, c: 6}, isCastle: 'K'});
          }
          if (
            canQ &&
            !board[homeRank][3] &&
            !board[homeRank][2] &&
            !board[homeRank][1] &&
            board[homeRank][0]?.type === 'r' &&
            board[homeRank][0]?.color === color &&
            !isSquareAttacked(board, {r: homeRank, c: 3}, enemy) &&
            !isSquareAttacked(board, {r: homeRank, c: 2}, enemy)
          ) {
            moves.push({from, to: {r: homeRank, c: 2}, isCastle: 'Q'});
          }
        }
      }
    }
  }

  return moves;
}

export function getLegalMoves(state: ChessState, color: PieceColor = state.turn): ChessMove[] {
  const pseudo = generatePseudoMoves(state, color);
  return pseudo.filter((move) => {
    const nextBoard = cloneBoard(state.board);
    const piece = nextBoard[move.from.r][move.from.c];
    if (!piece) return false;
    nextBoard[move.from.r][move.from.c] = null;
    if (move.isEnPassant) {
      nextBoard[move.from.r][move.to.c] = null;
    }
    if (move.isCastle === 'K') {
      nextBoard[move.from.r][5] = nextBoard[move.from.r][7];
      nextBoard[move.from.r][7] = null;
    } else if (move.isCastle === 'Q') {
      nextBoard[move.from.r][3] = nextBoard[move.from.r][0];
      nextBoard[move.from.r][0] = null;
    }
    nextBoard[move.to.r][move.to.c] = move.promotion
      ? {color, type: move.promotion}
      : piece;
    return !isInCheck(nextBoard, color);
  });
}

function formatMoveNotation(move: ChessMove, piece: ChessPiece, checkSuffix: string): string {
  if (move.isCastle === 'K') return `O-O${checkSuffix}`;
  if (move.isCastle === 'Q') return `O-O-O${checkSuffix}`;
  const sym = piece.type === 'p' ? '' : piece.type.toUpperCase();
  const cap = move.captured ? 'x' : '';
  const fromHint = piece.type === 'p' && move.captured ? FILES[move.from.c] : '';
  const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
  return `${sym}${fromHint}${cap}${toAlgebraic(move.to)}${promo}${checkSuffix}`;
}

export function applyMove(
  state: ChessState,
  move: ChessMove,
  moveIsSearchOnly = false
): ChessState {
  const board = cloneBoard(state.board);
  const piece = board[move.from.r][move.from.c];
  if (!piece) return state;

  const capturedPiece: ChessPiece | null = move.isEnPassant
    ? board[move.from.r][move.to.c]
    : board[move.to.r][move.to.c];

  board[move.from.r][move.from.c] = null;
  if (move.isEnPassant) {
    board[move.from.r][move.to.c] = null;
  }
  if (move.isCastle === 'K') {
    board[move.from.r][5] = board[move.from.r][7];
    board[move.from.r][7] = null;
  } else if (move.isCastle === 'Q') {
    board[move.from.r][3] = board[move.from.r][0];
    board[move.from.r][0] = null;
  }

  board[move.to.r][move.to.c] = move.promotion
    ? {color: piece.color, type: move.promotion}
    : piece;

  const castling = {...state.castling};
  if (piece.type === 'k') {
    if (piece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (move.from.r === 7 && move.from.c === 0) castling.wQ = false;
  if (move.from.r === 7 && move.from.c === 7) castling.wK = false;
  if (move.from.r === 0 && move.from.c === 0) castling.bQ = false;
  if (move.from.r === 0 && move.from.c === 7) castling.bK = false;
  if (move.to.r === 7 && move.to.c === 0) castling.wQ = false;
  if (move.to.r === 7 && move.to.c === 7) castling.wK = false;
  if (move.to.r === 0 && move.to.c === 0) castling.bQ = false;
  if (move.to.r === 0 && move.to.c === 7) castling.bK = false;

  const enPassant: SquareCoord | null =
    piece.type === 'p' && Math.abs(move.to.r - move.from.r) === 2
      ? {r: (move.from.r + move.to.r) / 2, c: move.from.c}
      : null;

  const capturedByWhite = capturedPiece && piece.color === 'w'
    ? [...state.capturedByWhite, capturedPiece]
    : state.capturedByWhite;
  const capturedByBlack = capturedPiece && piece.color === 'b'
    ? [...state.capturedByBlack, capturedPiece]
    : state.capturedByBlack;

  const isIrreversible = piece.type === 'p' || Boolean(capturedPiece);
  const nextTurn: PieceColor = state.turn === 'w' ? 'b' : 'w';
  const nextState: ChessState = {
    board,
    turn: nextTurn,
    castling,
    enPassant,
    halfMoveClock: isIrreversible ? 0 : state.halfMoveClock + 1,
    fullMoveNumber: state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber,
    lastMove: {...move, captured: capturedPiece || undefined},
    capturedByWhite,
    capturedByBlack,
    notationLog: state.notationLog,
  };

  if (state.positionCounts && !moveIsSearchOnly) {
    const posKey = getPositionKey(nextState);
    if (isIrreversible) {
      nextState.positionCounts = {[posKey]: 1};
    } else {
      const nextCounts = {...state.positionCounts};
      nextCounts[posKey] = (nextCounts[posKey] || 0) + 1;
      nextState.positionCounts = nextCounts;
    }
  } else if (!moveIsSearchOnly) {
    // Backwards compatibility for deserialized states without positionCounts
    nextState.positionCounts = {[getPositionKey(nextState)]: 1};
  }

  const status = getGameStatus(nextState);
  const checkSuffix =
    status.kind === 'checkmate'
      ? '#'
      : status.kind === 'playing' && status.inCheck
        ? '+'
        : '';

  nextState.notationLog = [
    ...state.notationLog,
    formatMoveNotation({...move, captured: capturedPiece || undefined}, piece, checkSuffix),
  ];

  return nextState;
}

function hasInsufficientMaterial(board: Array<Array<ChessPiece | null>>): boolean {
  const pieces: ChessPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k') pieces.push(p);
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
  return false;
}

export function getGameStatus(state: ChessState): GameStatus {
  const legal = getLegalMoves(state, state.turn);
  const inCheck = isInCheck(state.board, state.turn);
  if (legal.length === 0) {
    if (inCheck) return {kind: 'checkmate', winner: state.turn === 'w' ? 'b' : 'w'};
    return {kind: 'stalemate'};
  }
  if (state.halfMoveClock >= 100) return {kind: 'draw_50'};
  if (hasInsufficientMaterial(state.board)) return {kind: 'draw_insufficient'};
  if (state.positionCounts) {
    const posKey = getPositionKey(state);
    if ((state.positionCounts[posKey] || 0) >= 3) return {kind: 'draw_repetition'};
  }
  return {kind: 'playing', inCheck};
}

export function getMaterialScore(pieces: ChessPiece[]): number {
  const values: Record<PieceType, number> = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 0};
  return pieces.reduce((sum, p) => sum + values[p.type], 0);
}
