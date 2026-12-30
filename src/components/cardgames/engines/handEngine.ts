import {
  createSeededRng,
  createStandardDeck,
  findCard,
  removeCard,
  shuffleCards,
  sortHandBySuit,
} from '../deck.ts';
import type {
  BotDifficulty,
  CardGameMoveResult,
  CardSeatPlayer,
  PlayingCard,
  Suit,
  VisibleOrHiddenCard,
} from '../types.ts';

export type HandPhase = 'draw' | 'discard' | 'round_end' | 'match_end';

export interface HandMeld {
  kind: 'set' | 'run';
  cards: PlayingCard[];
}

export interface HandState {
  phase: HandPhase;
  roundNumber: number;
  maxRounds: number;
  currentTurn: number;
  stock: PlayingCard[];
  discardPile: PlayingCard[];
  players: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer];
  hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]];
  winningMelds: HandMeld[] | null;
  roundWinner: number | null;
  lastDeltas: [number, number, number, number];
  winnerSeat: number | null;
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface HandViewerState extends Omit<HandState, 'stock' | 'hands'> {
  stockCount: number;
  topDiscard: PlayingCard | null;
  hands: [
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
  ];
}

export type HandAction =
  | {type: 'draw_stock'}
  | {type: 'draw_discard'}
  | {type: 'discard'; cardId: string}
  | {type: 'declare_hand'; discardCardId: string}
  | {type: 'next_round'};

export function isValidHandMeld(cards: readonly PlayingCard[]): HandMeld | null {
  if (cards.length < 3) return null;
  const jokers = cards.filter((c) => c.suit === 'joker');
  const naturals = cards.filter((c) => c.suit !== 'joker');
  if (naturals.length === 0 || jokers.length > 1) return null; // max 1 joker per meld for balanced Hand play

  // Check Set: 3 or 4 cards of same rank with distinct suits
  if (cards.length <= 4) {
    const targetRank = naturals[0].rank;
    const sameRank = naturals.every((c) => c.rank === targetRank);
    const suits = new Set(naturals.map((c) => c.suit));
    if (sameRank && suits.size === naturals.length) {
      return {kind: 'set', cards: [...cards]};
    }
  }

  // Check Run: 3+ consecutive ranks of the same suit (Ace can be 1 or 14)
  const suit = naturals[0].suit as Suit;
  if (!naturals.every((c) => c.suit === suit)) return null;

  const tryRunWithAce = (aceLow: boolean): boolean => {
    const vals = naturals
      .map((c) => (aceLow && c.rank === 14 ? 1 : c.rank))
      .sort((a, b) => a - b);
    // No duplicates
    for (let i = 1; i < vals.length; i++) {
      if (vals[i] === vals[i - 1]) return false;
    }
    const span = vals[vals.length - 1] - vals[0] + 1;
    const neededGaps = span - vals.length;
    return neededGaps <= jokers.length && span <= cards.length;
  };

  if (tryRunWithAce(false) || tryRunWithAce(true)) {
    return {kind: 'run', cards: [...cards]};
  }
  return null;
}

/**
 * Exact solver checking if `cards` (14 cards) can be partitioned completely into valid Hand melds.
 */
export function solveCompleteHandPartition(cards: readonly PlayingCard[]): HandMeld[] | null {
  if (cards.length === 0) return [];
  if (cards.length < 3) return null;

  const first = cards[0];
  const rest = cards.slice(1);
  const maxPick = Math.min(cards.length, 6);

  // Generate candidate melds containing `first`
  const trySize = (pickRemaining: number, startIdx: number, chosen: PlayingCard[]): HandMeld[] | null => {
    if (pickRemaining === 0) {
      const meld = isValidHandMeld(chosen);
      if (!meld) return null;
      const chosenIds = new Set(chosen.map((c) => c.id));
      const leftover = cards.filter((c) => !chosenIds.has(c.id));
      if (leftover.length === 1 || leftover.length === 2) return null;
      const sub = solveCompleteHandPartition(leftover);
      if (sub) return [meld, ...sub];
      return null;
    }
    for (let i = startIdx; i <= rest.length - pickRemaining; i++) {
      const res = trySize(pickRemaining - 1, i + 1, [...chosen, rest[i]]);
      if (res) return res;
    }
    return null;
  };

  for (let size = 3; size <= maxPick; size++) {
    const sol = trySize(size - 1, 0, [first]);
    if (sol) return sol;
  }
  return null;
}

export function findReadyHandMeldsSummary(hand: readonly PlayingCard[]): {
  matchedIds: Set<string>;
  canGoOutWithDiscardIds: string[];
} {
  const matchedIds = new Set<string>();
  const canGoOutWithDiscardIds: string[] = [];

  if (hand.length === 15) {
    for (const candidateDiscard of hand) {
      const remaining = hand.filter((c) => c.id !== candidateDiscard.id);
      if (solveCompleteHandPartition(remaining)) {
        canGoOutWithDiscardIds.push(candidateDiscard.id);
      }
    }
  }

  // Greedy highlight of ready melds in current hand so players see formed sets/runs live
  let pool = [...hand];
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      for (let k = j + 1; k < pool.length; k++) {
        const trio = [pool[i], pool[j], pool[k]];
        if (isValidHandMeld(trio)) {
          trio.forEach((c) => matchedIds.add(c.id));
        }
      }
    }
  }

  return {matchedIds, canGoOutWithDiscardIds};
}

function handDeadwoodPoints(hand: readonly PlayingCard[]): number {
  let sum = 0;
  for (const c of hand) {
    if (c.suit === 'joker') sum += 25;
    else if (c.rank >= 10) sum += 10;
    else sum += c.rank;
  }
  return sum;
}

function dealHandRound(
  players: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer],
  roundNumber: number,
  maxRounds: number,
  seed?: number
): HandState {
  const rng = seed !== undefined ? createSeededRng(seed) : undefined;
  const deck = shuffleCards(createStandardDeck({includeJokers: true, decks: 2, faceUp: true}), rng);
  // Seat 0 (or rotating dealer+1) gets 15 cards and begins with discard phase
  const starterSeat = (roundNumber - 1) % 4;
  const hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]] = [[], [], [], []];
  let cursor = 0;
  for (let s = 0; s < 4; s++) {
    const count = s === starterSeat ? 15 : 14;
    hands[s] = sortHandBySuit(deck.slice(cursor, cursor + count));
    cursor += count;
  }

  return {
    phase: 'discard',
    roundNumber,
    maxRounds,
    currentTurn: starterSeat,
    stock: deck.slice(cursor),
    discardPile: [],
    players,
    hands,
    winningMelds: null,
    roundWinner: null,
    lastDeltas: [0, 0, 0, 0],
    winnerSeat: null,
    statusNoteAr: `الجولة ${roundNumber}: ابدأ برمي ورقة أو أعلن «فرش الهاند» إن اكتملت الـ 14 ورقة.`,
    statusNoteEn: `Round ${roundNumber}: Discard 1 card to start (or Lay Down Hand if ready).`,
  };
}

export function createHandGame(params?: {
  players?: CardSeatPlayer[];
  maxRounds?: number;
  seed?: number;
}): HandState {
  const base: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer] = (
    params?.players?.length === 4
      ? params.players
      : [
          {seat: 0, name: 'أنت', isBot: false, connected: true, score: 0},
          {seat: 1, name: 'فارس', isBot: true, connected: true, score: 0},
          {seat: 2, name: 'دانا', isBot: true, connected: true, score: 0},
          {seat: 3, name: 'تيم', isBot: true, connected: true, score: 0},
        ]
  ).map((p, idx) => ({...p, seat: idx, score: 0})) as HandState['players'];

  return dealHandRound(base, 1, params?.maxRounds ?? 3, params?.seed);
}

export function applyHandAction(
  state: HandState,
  seat: number,
  action: HandAction
): CardGameMoveResult<HandState> {
  if (action.type === 'next_round') {
    if (state.phase !== 'round_end') {
      return {ok: false, state, errorAr: 'الجولة لم تنتهِ.', errorEn: 'Round still active.'};
    }
    return {
      ok: true,
      state: dealHandRound(state.players, state.roundNumber + 1, state.maxRounds),
      event: 'deal',
    };
  }

  if (seat !== state.currentTurn) {
    return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
  }

  if (action.type === 'draw_stock') {
    if (state.phase !== 'draw') {
      return {ok: false, state, errorAr: 'ارمِ ورقة أولاً أو انتظر دور السحب.', errorEn: 'Not in draw phase.'};
    }
    let stock = [...state.stock];
    let discardPile = [...state.discardPile];
    if (stock.length === 0) {
      if (discardPile.length <= 1) {
        return {ok: false, state, errorAr: 'نفد الورق.', errorEn: 'No cards left.'};
      }
      const top = discardPile[discardPile.length - 1];
      stock = shuffleCards(discardPile.slice(0, -1));
      discardPile = [top];
    }
    const card = stock.pop()!;
    const hands = [...state.hands] as HandState['hands'];
    hands[seat] = sortHandBySuit([...hands[seat], card]);
    return {
      ok: true,
      state: {
        ...state,
        phase: 'discard',
        stock,
        discardPile,
        hands,
        statusNoteAr: `سحب ${state.players[seat].name} من المخزون — اختر ورقة للرمي.`,
        statusNoteEn: `${state.players[seat].name} drew from stock — choose 1 card to discard.`,
      },
      event: 'play',
    };
  }

  if (action.type === 'draw_discard') {
    if (state.phase !== 'draw' || state.discardPile.length === 0) {
      return {ok: false, state, errorAr: 'لا توجد ورقة متاحة في الرمي.', errorEn: 'Cannot draw from discard.'};
    }
    const discardPile = [...state.discardPile];
    const card = discardPile.pop()!;
    const hands = [...state.hands] as HandState['hands'];
    hands[seat] = sortHandBySuit([...hands[seat], card]);
    return {
      ok: true,
      state: {
        ...state,
        phase: 'discard',
        discardPile,
        hands,
        statusNoteAr: `أخذ ${state.players[seat].name} الورقة المرمية.`,
        statusNoteEn: `${state.players[seat].name} picked up the discard.`,
      },
      event: 'play',
    };
  }

  if (action.type === 'discard') {
    if (state.phase !== 'discard') {
      return {ok: false, state, errorAr: 'اسحب ورقة أولاً.', errorEn: 'Draw a card first.'};
    }
    const chosen = findCard(state.hands[seat], action.cardId);
    if (!chosen) {
      return {ok: false, state, errorAr: 'الورقة غير موجودة في يدك.', errorEn: 'Card not in hand.'};
    }
    const hands = [...state.hands] as HandState['hands'];
    hands[seat] = removeCard(hands[seat], chosen.id);
    const discardPile = [...state.discardPile, chosen];
    const nextTurn = (seat + 1) % 4;
    return {
      ok: true,
      state: {
        ...state,
        phase: 'draw',
        hands,
        discardPile,
        currentTurn: nextTurn,
        statusNoteAr: `رمى ${state.players[seat].name} ورقة — دور ${state.players[nextTurn].name}.`,
        statusNoteEn: `${state.players[seat].name} discarded — ${state.players[nextTurn].name}'s turn.`,
      },
      event: 'play',
    };
  }

  if (action.type === 'declare_hand') {
    if (state.phase !== 'discard' || state.hands[seat].length !== 15) {
      return {ok: false, state, errorAr: 'يلزم 15 ورقة في مرحلة الرمي لفرش الهاند.', errorEn: 'Must hold 15 cards in discard phase.'};
    }
    const discardCard = findCard(state.hands[seat], action.discardCardId);
    if (!discardCard) {
      return {ok: false, state, errorAr: 'اختر ورقة الرمي الـ 15 الصحيحة.', errorEn: 'Invalid closing discard.'};
    }
    const fourteen = removeCard(state.hands[seat], discardCard.id);
    const melds = solveCompleteHandPartition(fourteen);
    if (!melds) {
      return {
        ok: false,
        state,
        errorAr: 'الـ 14 ورقة المتبقية لا تشكّل سيريات وبروكات كاملة بعد!',
        errorEn: 'The remaining 14 cards do not yet form complete valid melds.',
      };
    }

    const winnerBonus = discardCard.suit === 'joker' ? -60 : -30;
    const deltas: [number, number, number, number] = [0, 0, 0, 0];
    for (let s = 0; s < 4; s++) {
      deltas[s] = s === seat ? winnerBonus : handDeadwoodPoints(state.hands[s]);
    }
    const players = state.players.map((p, idx) => ({
      ...p,
      score: p.score + deltas[idx],
    })) as HandState['players'];

    const matchEnded = state.roundNumber >= state.maxRounds;
    let winnerSeat: number | null = null;
    if (matchEnded) {
      winnerSeat = 0;
      for (let i = 1; i < 4; i++) {
        if (players[i].score < players[winnerSeat].score) winnerSeat = i;
      }
    }

    const hands = [...state.hands] as HandState['hands'];
    hands[seat] = fourteen;

    return {
      ok: true,
      state: {
        ...state,
        phase: matchEnded ? 'match_end' : 'round_end',
        hands,
        discardPile: [...state.discardPile, discardCard],
        players,
        winningMelds: melds,
        roundWinner: seat,
        lastDeltas: deltas,
        winnerSeat,
        statusNoteAr: `فرش هاند! فاز ${players[seat].name} بالجولة (${winnerBonus} نقطة).`,
        statusNoteEn: `HAND! ${players[seat].name} laid down all 14 cards (${winnerBonus} pts).`,
      },
      event: 'round_end',
    };
  }

  return {ok: false, state, errorAr: 'إجراء غير مدعوم.', errorEn: 'Unsupported action.'};
}

export function chooseHandBotAction(
  state: HandState,
  seat: number,
  difficulty: BotDifficulty = 'medium'
): HandAction {
  const hand = state.hands[seat];
  if (state.phase === 'draw') {
    const top = state.discardPile[state.discardPile.length - 1];
    if (top && difficulty !== 'easy') {
      const sameRank = hand.filter((c) => c.rank === top.rank).length;
      const adjacent = hand.some(
        (c) => c.suit === top.suit && Math.abs(c.rank - top.rank) === 1
      );
      if (top.suit === 'joker' || sameRank >= 2 || adjacent) {
        return {type: 'draw_discard'};
      }
    }
    return {type: 'draw_stock'};
  }

  // Check if bot can immediately go out!
  const ready = findReadyHandMeldsSummary(hand);
  if (ready.canGoOutWithDiscardIds.length > 0) {
    return {type: 'declare_hand', discardCardId: ready.canGoOutWithDiscardIds[0]};
  }

  // Discard highest isolated deadwood card (never discard Joker or matched card unless forced)
  const candidates = hand
    .filter((c) => c.suit !== 'joker' && !ready.matchedIds.has(c.id))
    .sort((a, b) => b.rank - a.rank);

  if (candidates.length > 0) {
    return {type: 'discard', cardId: candidates[0].id};
  }
  const nonJoker = hand.filter((c) => c.suit !== 'joker');
  return {type: 'discard', cardId: (nonJoker[0] ?? hand[0]).id};
}

export function redactHandForViewer(state: HandState, viewerSeat: number): HandViewerState {
  const {stock, hands, discardPile, ...rest} = state;
  return {
    ...rest,
    discardPile,
    stockCount: stock.length,
    topDiscard: discardPile.length > 0 ? discardPile[discardPile.length - 1] : null,
    hands: hands.map((h, idx) =>
      idx === viewerSeat
        ? h
        : h.map((_, ci) => ({hidden: true as const, id: `hnd_${idx}_${ci}`}))
    ) as HandViewerState['hands'],
  };
}
