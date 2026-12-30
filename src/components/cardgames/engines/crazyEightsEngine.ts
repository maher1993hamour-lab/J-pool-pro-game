import {
  createSeededRng,
  createStandardDeck,
  findCard,
  removeCard,
  shuffleCards,
  sortHandBySuit,
  SUITS,
} from '../deck.ts';
import type {
  BotDifficulty,
  CardGameMoveResult,
  CardSeatPlayer,
  PlayingCard,
  Suit,
  VisibleOrHiddenCard,
} from '../types.ts';

export type CrazyEightsPhase = 'playing' | 'choose_suit' | 'round_end' | 'match_end';

export interface CrazyEightsState {
  phase: CrazyEightsPhase;
  roundNumber: number;
  targetScore: number;
  currentTurn: number;
  activeSuit: Suit;
  stock: PlayingCard[];
  discardPile: PlayingCard[];
  players: CardSeatPlayer[];
  hands: PlayingCard[][];
  hasDrawnThisTurn: boolean;
  winnerSeat: number | null;
  lastRoundWinner: number | null;
  lastRoundPoints: number;
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface CrazyEightsViewerState extends Omit<CrazyEightsState, 'stock' | 'hands'> {
  stockCount: number;
  topDiscard: PlayingCard;
  hands: VisibleOrHiddenCard[][];
}

export type CrazyEightsAction =
  | {type: 'play_card'; cardId: string; declaredSuit?: Suit}
  | {type: 'choose_suit'; suit: Suit}
  | {type: 'draw_card'}
  | {type: 'pass_turn'}
  | {type: 'next_round'};

function cardPoints(c: PlayingCard): number {
  if (c.rank === 8) return 50;
  if (c.rank >= 11 && c.rank <= 13) return 10;
  if (c.rank === 14) return 1;
  return c.rank;
}

function dealCrazyEightsRound(
  players: CardSeatPlayer[],
  roundNumber: number,
  targetScore: number,
  seed?: number
): CrazyEightsState {
  const rng = seed !== undefined ? createSeededRng(seed) : undefined;
  const deck = shuffleCards(createStandardDeck({includeJokers: false, decks: 1, faceUp: true}), rng);
  const cardsPerPlayer = players.length === 2 ? 7 : 5;
  const hands: PlayingCard[][] = [];
  let cursor = 0;

  for (let i = 0; i < players.length; i++) {
    hands.push(sortHandBySuit(deck.slice(cursor, cursor + cardsPerPlayer)));
    cursor += cardsPerPlayer;
  }

  const remaining = deck.slice(cursor);
  // Ensure initial discard is not an 8
  let starterIdx = remaining.findIndex((c) => c.rank !== 8);
  if (starterIdx === -1) starterIdx = 0;
  const starter = remaining[starterIdx];
  const stock = [...remaining.slice(0, starterIdx), ...remaining.slice(starterIdx + 1)];

  return {
    phase: 'playing',
    roundNumber,
    targetScore,
    currentTurn: 0,
    activeSuit: starter.suit as Suit,
    stock,
    discardPile: [starter],
    players,
    hands,
    hasDrawnThisTurn: false,
    winnerSeat: null,
    lastRoundWinner: null,
    lastRoundPoints: 0,
    statusNoteAr: `الجولة ${roundNumber}: طابق النوع أو الرقم (الـ 8 برّية).`,
    statusNoteEn: `Round ${roundNumber}: Match active suit or rank (8s are wild).`,
  };
}

export function createCrazyEightsGame(params?: {
  players?: CardSeatPlayer[];
  targetScore?: number;
  seed?: number;
}): CrazyEightsState {
  const players: CardSeatPlayer[] = (
    params?.players && params.players.length >= 2
      ? params.players
      : [
          {seat: 0, name: 'أنت', isBot: false, connected: true, score: 0},
          {seat: 1, name: 'نور', isBot: true, connected: true, score: 0},
          {seat: 2, name: 'خالد', isBot: true, connected: true, score: 0},
          {seat: 3, name: 'سارة', isBot: true, connected: true, score: 0},
        ]
  ).map((p, idx) => ({...p, seat: idx, score: 0}));

  return dealCrazyEightsRound(players, 1, params?.targetScore ?? 100, params?.seed);
}

export function getLegalCrazyEightsCards(state: CrazyEightsState, seat: number): PlayingCard[] {
  if (state.phase !== 'playing' || state.currentTurn !== seat) return [];
  const top = state.discardPile[state.discardPile.length - 1];
  return state.hands[seat].filter(
    (c) => c.rank === 8 || c.suit === state.activeSuit || c.rank === top.rank
  );
}

function finalizeCrazyEightsRound(state: CrazyEightsState, winnerSeat: number): CrazyEightsState {
  let pts = 0;
  for (let s = 0; s < state.hands.length; s++) {
    if (s !== winnerSeat) {
      for (const c of state.hands[s]) pts += cardPoints(c);
    }
  }
  const players = state.players.map((p, idx) =>
    idx === winnerSeat ? {...p, score: p.score + pts} : p
  );
  const matchDone = players[winnerSeat].score >= state.targetScore;
  return {
    ...state,
    phase: matchDone ? 'match_end' : 'round_end',
    players,
    lastRoundWinner: winnerSeat,
    lastRoundPoints: pts,
    winnerSeat: matchDone ? winnerSeat : null,
    statusNoteAr: matchDone
      ? `مبروك! فاز ${players[winnerSeat].name} بالمباراة (${players[winnerSeat].score} نقطة).`
      : `أنهى ${players[winnerSeat].name} يده وحصد +${pts} نقطة!`,
    statusNoteEn: matchDone
      ? `${players[winnerSeat].name} wins the match (${players[winnerSeat].score} pts)!`
      : `${players[winnerSeat].name} goes out for +${pts} points!`,
  };
}

export function applyCrazyEightsAction(
  state: CrazyEightsState,
  seat: number,
  action: CrazyEightsAction
): CardGameMoveResult<CrazyEightsState> {
  if (action.type === 'next_round') {
    if (state.phase !== 'round_end') {
      return {ok: false, state, errorAr: 'الجولة لم تنتهِ.', errorEn: 'Round not ended.'};
    }
    return {
      ok: true,
      state: dealCrazyEightsRound(state.players, state.roundNumber + 1, state.targetScore),
      event: 'deal',
    };
  }

  if (seat !== state.currentTurn) {
    return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
  }

  if (action.type === 'choose_suit') {
    if (state.phase !== 'choose_suit') {
      return {ok: false, state, errorAr: 'لا يوجد اختيار نوع حالياً.', errorEn: 'Not choosing suit.'};
    }
    const nextTurn = (seat + 1) % state.players.length;
    return {
      ok: true,
      state: {
        ...state,
        phase: 'playing',
        activeSuit: action.suit,
        currentTurn: nextTurn,
        hasDrawnThisTurn: false,
        statusNoteAr: `تم تغيير النوع إلى ${action.suit} بفضل ورقة 8!`,
        statusNoteEn: `Wild 8 changed suit to ${action.suit}!`,
      },
      event: 'bid',
    };
  }

  if (state.phase !== 'playing') {
    return {ok: false, state, errorAr: 'المرحلة ليست اللعب.', errorEn: 'Not in play phase.'};
  }

  if (action.type === 'draw_card') {
    if (state.hasDrawnThisTurn) {
      return {ok: false, state, errorAr: 'سحبت ورقة بالفعل في هذا الدور.', errorEn: 'Already drew this turn.'};
    }
    let stock = [...state.stock];
    let discardPile = [...state.discardPile];
    if (stock.length === 0) {
      if (discardPile.length <= 1) {
        const nextTurn = (seat + 1) % state.players.length;
        return {
          ok: true,
          state: {
            ...state,
            currentTurn: nextTurn,
            hasDrawnThisTurn: false,
            statusNoteAr: 'نفد المخزون — انتقل الدور تلقائياً.',
            statusNoteEn: 'Stock empty — turn passed.',
          },
          event: 'play',
        };
      }
      const top = discardPile[discardPile.length - 1];
      stock = shuffleCards(discardPile.slice(0, -1));
      discardPile = [top];
    }

    const drawn = stock.pop()!;
    const hands = state.hands.map((h, idx) =>
      idx === seat ? sortHandBySuit([...h, drawn]) : h
    );
    return {
      ok: true,
      state: {
        ...state,
        stock,
        discardPile,
        hands,
        hasDrawnThisTurn: true,
        statusNoteAr: `سحب ${state.players[seat].name} ورقة من المخزون.`,
        statusNoteEn: `${state.players[seat].name} drew a card.`,
      },
      event: 'play',
    };
  }

  if (action.type === 'pass_turn') {
    if (!state.hasDrawnThisTurn) {
      return {ok: false, state, errorAr: 'اسحب ورقة قبل التمرير.', errorEn: 'Draw a card before passing.'};
    }
    const nextTurn = (seat + 1) % state.players.length;
    return {
      ok: true,
      state: {
        ...state,
        currentTurn: nextTurn,
        hasDrawnThisTurn: false,
        statusNoteAr: `مرّر ${state.players[seat].name} الدور.`,
        statusNoteEn: `${state.players[seat].name} passed.`,
      },
      event: 'play',
    };
  }

  if (action.type === 'play_card') {
    const legal = getLegalCrazyEightsCards(state, seat);
    const chosen = findCard(legal, action.cardId);
    if (!chosen) {
      return {
        ok: false,
        state,
        errorAr: 'هذه الورقة لا تطابق النوع أو الرقم الحالي.',
        errorEn: 'Card does not match active suit or rank.',
      };
    }

    const hands = state.hands.map((h, idx) => (idx === seat ? removeCard(h, chosen.id) : h));
    const discardPile = [...state.discardPile, chosen];
    const baseUpdated: CrazyEightsState = {
      ...state,
      hands,
      discardPile,
      hasDrawnThisTurn: false,
    };

    if (hands[seat].length === 0) {
      return {ok: true, state: finalizeCrazyEightsRound(baseUpdated, seat), event: 'round_end'};
    }

    if (chosen.rank === 8) {
      if (action.declaredSuit) {
        const nextTurn = (seat + 1) % state.players.length;
        return {
          ok: true,
          state: {
            ...baseUpdated,
            activeSuit: action.declaredSuit,
            currentTurn: nextTurn,
            statusNoteAr: `${state.players[seat].name} لعب 8 وغيّر النوع!`,
            statusNoteEn: `${state.players[seat].name} played Wild 8 → ${action.declaredSuit}!`,
          },
          event: 'bid',
        };
      }
      return {
        ok: true,
        state: {
          ...baseUpdated,
          phase: 'choose_suit',
          statusNoteAr: 'اختر النوع الجديد بعد ورقة 8!',
          statusNoteEn: 'Choose the new active suit!',
        },
        event: 'bid',
      };
    }

    const nextTurn = (seat + 1) % state.players.length;
    return {
      ok: true,
      state: {
        ...baseUpdated,
        activeSuit: chosen.suit as Suit,
        currentTurn: nextTurn,
        statusNoteAr: `لعب ${state.players[seat].name} ورقة مطابقة.`,
        statusNoteEn: `${state.players[seat].name} played a card.`,
      },
      event: 'play',
    };
  }

  return {ok: false, state, errorAr: 'إجراء غير صالح.', errorEn: 'Invalid action.'};
}

export function chooseCrazyEightsBotAction(
  state: CrazyEightsState,
  seat: number,
  difficulty: BotDifficulty = 'medium'
): CrazyEightsAction {
  const hand = state.hands[seat];

  // Pick most frequent suit in hand
  let bestSuit: Suit = 'spades';
  let bestCount = -1;
  for (const s of SUITS) {
    const cnt = hand.filter((c) => c.suit === s && c.rank !== 8).length;
    if (cnt > bestCount) {
      bestCount = cnt;
      bestSuit = s;
    }
  }

  if (state.phase === 'choose_suit') {
    return {type: 'choose_suit', suit: bestSuit};
  }

  const legal = getLegalCrazyEightsCards(state, seat);
  if (legal.length === 0) {
    return state.hasDrawnThisTurn ? {type: 'pass_turn'} : {type: 'draw_card'};
  }

  if (difficulty === 'easy') {
    const c = legal[0];
    return c.rank === 8 ? {type: 'play_card', cardId: c.id, declaredSuit: bestSuit} : {type: 'play_card', cardId: c.id};
  }

  // Prefer high-point non-8 cards first to shed penalty risk, save 8s
  const nonEights = legal.filter((c) => c.rank !== 8).sort((a, b) => cardPoints(b) - cardPoints(a));
  if (nonEights.length > 0) {
    return {type: 'play_card', cardId: nonEights[0].id};
  }
  return {type: 'play_card', cardId: legal[0].id, declaredSuit: bestSuit};
}

export function redactCrazyEightsForViewer(
  state: CrazyEightsState,
  viewerSeat: number
): CrazyEightsViewerState {
  const {stock, hands, discardPile, ...rest} = state;
  return {
    ...rest,
    discardPile,
    stockCount: stock.length,
    topDiscard: discardPile[discardPile.length - 1],
    hands: hands.map((h, idx) =>
      idx === viewerSeat
        ? h
        : h.map((_, ci) => ({hidden: true as const, id: `c8_${idx}_${ci}`}))
    ),
  };
}
