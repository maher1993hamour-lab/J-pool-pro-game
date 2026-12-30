import {createSeededRng, createStandardDeck, shuffleCards} from '../deck.ts';
import type {
  BotDifficulty,
  CardGameMoveResult,
  CardRank,
  CardSeatPlayer,
  PlayingCard,
  VisibleOrHiddenCard,
} from '../types.ts';

export type PokerStreet = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export interface PokerPlayerSeat {
  seat: number;
  name: string;
  isBot: boolean;
  connected: boolean;
  chips: number;
  holeCards: PlayingCard[];
  currentBet: number;
  totalCommitted: number;
  folded: boolean;
  allIn: boolean;
  actedThisStreet: boolean;
  bestHandNameAr?: string;
  bestHandNameEn?: string;
  wonDelta?: number;
}

export interface EvaluatedPokerHand {
  category: number; // 0..9 (0=High Card, 9=Royal Flush)
  tiebreakers: number[];
  nameAr: string;
  nameEn: string;
}

export interface PokerState {
  phase: PokerStreet;
  handNumber: number;
  smallBlind: number;
  bigBlind: number;
  dealerSeat: number;
  currentTurn: number;
  pot: number;
  deck: PlayingCard[];
  communityCards: PlayingCard[];
  seats: PokerPlayerSeat[];
  players: CardSeatPlayer[];
  highestBet: number;
  minRaiseDelta: number;
  winnerSeats: number[];
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface PokerViewerState extends Omit<PokerState, 'deck' | 'seats'> {
  seats: Array<
    Omit<PokerPlayerSeat, 'holeCards'> & {
      holeCards: VisibleOrHiddenCard[];
    }
  >;
}

export type PokerAction =
  | {type: 'fold'}
  | {type: 'check'}
  | {type: 'call'}
  | {type: 'raise'; raiseTo: number}
  | {type: 'next_hand'};

const HAND_CATEGORIES_AR = [
  'الورقة العليا',
  'زوج واحد',
  'زوجان',
  'ثلاثة من نوع واحد',
  'تسلسل (ستريت)',
  'لون موحد (فلاش)',
  'فول هاوس',
  'أربعة من نوع واحد',
  'ستريت فلاش',
  'رويال فلاش',
];

const HAND_CATEGORIES_EN = [
  'High Card',
  'One Pair',
  'Two Pair',
  'Three of a Kind',
  'Straight',
  'Flush',
  'Full House',
  'Four of a Kind',
  'Straight Flush',
  'Royal Flush',
];

function evaluateFiveCards(cards: readonly PlayingCard[]): EvaluatedPokerHand {
  const ranks = cards.map((c) => c.rank as number).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  // Straight check (including A-2-3-4-5 wheel)
  const uniqueRanks = [...new Set(ranks)];
  let straightHigh = 0;
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0] - uniqueRanks[4] === 4) {
      straightHigh = uniqueRanks[0];
    } else if (
      uniqueRanks[0] === 14 &&
      uniqueRanks[1] === 5 &&
      uniqueRanks[2] === 4 &&
      uniqueRanks[3] === 3 &&
      uniqueRanks[4] === 2
    ) {
      straightHigh = 5;
    }
  }

  let category = 0;
  let tiebreakers: number[] = ranks;

  if (isFlush && straightHigh === 14) {
    category = 9;
    tiebreakers = [14];
  } else if (isFlush && straightHigh > 0) {
    category = 8;
    tiebreakers = [straightHigh];
  } else if (groups[0][1] === 4) {
    category = 7;
    tiebreakers = [groups[0][0], groups[1][0]];
  } else if (groups[0][1] === 3 && groups[1][1] === 2) {
    category = 6;
    tiebreakers = [groups[0][0], groups[1][0]];
  } else if (isFlush) {
    category = 5;
    tiebreakers = ranks;
  } else if (straightHigh > 0) {
    category = 4;
    tiebreakers = [straightHigh];
  } else if (groups[0][1] === 3) {
    category = 3;
    tiebreakers = [groups[0][0], ...groups.slice(1).map((g) => g[0])];
  } else if (groups[0][1] === 2 && groups[1][1] === 2) {
    category = 2;
    const highPair = Math.max(groups[0][0], groups[1][0]);
    const lowPair = Math.min(groups[0][0], groups[1][0]);
    tiebreakers = [highPair, lowPair, groups[2][0]];
  } else if (groups[0][1] === 2) {
    category = 1;
    tiebreakers = [groups[0][0], ...groups.slice(1).map((g) => g[0])];
  }

  return {
    category,
    tiebreakers,
    nameAr: HAND_CATEGORIES_AR[category],
    nameEn: HAND_CATEGORIES_EN[category],
  };
}

export function compareEvaluatedHands(a: EvaluatedPokerHand, b: EvaluatedPokerHand): number {
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tiebreakers[i] ?? 0) - (b.tiebreakers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function evaluateBestHoldemHand(cards: readonly PlayingCard[]): EvaluatedPokerHand {
  if (cards.length < 5) {
    const sorted = [...cards].map((c) => c.rank as number).sort((a, b) => b - a);
    return {
      category: 0,
      tiebreakers: sorted,
      nameAr: HAND_CATEGORIES_AR[0],
      nameEn: HAND_CATEGORIES_EN[0],
    };
  }
  if (cards.length === 5) return evaluateFiveCards(cards);

  let best: EvaluatedPokerHand | null = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const candidate = evaluateFiveCards([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || compareEvaluatedHands(candidate, best) > 0) {
              best = candidate;
            }
          }
        }
      }
    }
  }
  return best!;
}

function syncPokerSummary(seats: readonly PokerPlayerSeat[]): CardSeatPlayer[] {
  return seats.map((s) => ({
    seat: s.seat,
    name: s.name,
    isBot: s.isBot,
    connected: s.connected,
    score: s.chips,
  }));
}

function nextActiveSeat(seats: readonly PokerPlayerSeat[], from: number): number {
  const n = seats.length;
  for (let i = 1; i <= n; i++) {
    const idx = (from + i) % n;
    if (!seats[idx].folded && !seats[idx].allIn && seats[idx].chips >= 0) return idx;
  }
  return from;
}

function dealPokerHand(
  seatsInput: PokerPlayerSeat[],
  dealerSeat: number,
  handNumber: number,
  smallBlind: number,
  bigBlind: number,
  seed?: number
): PokerState {
  const rng = seed !== undefined ? createSeededRng(seed) : undefined;
  const deck = shuffleCards(createStandardDeck({includeJokers: false, decks: 1, faceUp: true}), rng);
  const n = seatsInput.length;

  const sbSeat = n === 2 ? dealerSeat : (dealerSeat + 1) % n;
  const bbSeat = (sbSeat + 1) % n;

  let cursor = 0;
  let pot = 0;
  const seats: PokerPlayerSeat[] = seatsInput.map((s, idx) => {
    const baseChips = s.chips < bigBlind ? 1500 : s.chips;
    const holeCards = [deck[cursor++], deck[cursor++]];
    let blind = 0;
    if (idx === sbSeat) blind = Math.min(smallBlind, baseChips);
    else if (idx === bbSeat) blind = Math.min(bigBlind, baseChips);
    pot += blind;
    return {
      ...s,
      chips: baseChips - blind,
      holeCards,
      currentBet: blind,
      totalCommitted: blind,
      folded: false,
      allIn: baseChips - blind === 0,
      actedThisStreet: false,
      bestHandNameAr: undefined,
      bestHandNameEn: undefined,
      wonDelta: undefined,
    };
  });

  const firstTurn = nextActiveSeat(seats, bbSeat);

  return {
    phase: 'preflop',
    handNumber,
    smallBlind,
    bigBlind,
    dealerSeat,
    currentTurn: firstTurn,
    pot,
    deck: deck.slice(cursor),
    communityCards: [],
    seats,
    players: syncPokerSummary(seats),
    highestBet: bigBlind,
    minRaiseDelta: bigBlind,
    winnerSeats: [],
    statusNoteAr: `جولة #${handNumber} (رقائق افتراضية مجانية) — دور ${seats[firstTurn].name}.`,
    statusNoteEn: `Hand #${handNumber} (Free virtual chips) — ${seats[firstTurn].name}'s turn.`,
  };
}

export function createPokerGame(params?: {
  players?: CardSeatPlayer[];
  startingChips?: number;
  seed?: number;
}): PokerState {
  const chips = params?.startingChips ?? 2000;
  const basePlayers: CardSeatPlayer[] =
    params?.players && params.players.length >= 2
      ? params.players
      : [
          {seat: 0, name: 'أنت', isBot: false, connected: true, score: chips},
          {seat: 1, name: 'سامي', isBot: true, connected: true, score: chips},
          {seat: 2, name: 'مايا', isBot: true, connected: true, score: chips},
          {seat: 3, name: 'عمر', isBot: true, connected: true, score: chips},
        ];

  const seats: PokerPlayerSeat[] = basePlayers.map((p, idx) => ({
    seat: idx,
    name: p.name,
    isBot: p.isBot,
    connected: p.connected,
    chips: p.score > 0 ? p.score : chips,
    holeCards: [],
    currentBet: 0,
    totalCommitted: 0,
    folded: false,
    allIn: false,
    actedThisStreet: false,
  }));

  return dealPokerHand(seats, 0, 1, 10, 20, params?.seed);
}

function resolveShowdown(state: PokerState): PokerState {
  const contenders = state.seats.filter((s) => !s.folded);

  if (contenders.length === 1) {
    const sole = contenders[0];
    const seats = state.seats.map((s) =>
      s.seat === sole.seat
        ? {...s, chips: s.chips + state.pot, wonDelta: state.pot - s.totalCommitted}
        : {...s, wonDelta: -s.totalCommitted}
    );
    return {
      ...state,
      phase: 'showdown',
      seats,
      players: syncPokerSummary(seats),
      winnerSeats: [sole.seat],
      statusNoteAr: `فاز ${sole.name} بالوعاء (+${state.pot} رقاقة افتراضية) بعد انسحاب البقية.`,
      statusNoteEn: `${sole.name} wins ${state.pot} chips uncontested.`,
    };
  }

  // Reveal all remaining community cards if all-in early
  const deck = [...state.deck];
  const community = [...state.communityCards];
  while (community.length < 5 && deck.length > 0) {
    community.push(deck.shift()!);
  }

  const evals = new Map<number, EvaluatedPokerHand>();
  for (const s of contenders) {
    evals.set(s.seat, evaluateBestHoldemHand([...s.holeCards, ...community]));
  }

  // Fair side-pot distribution
  const payouts = new Map<number, number>();
  const levels = [...new Set(state.seats.map((s) => s.totalCommitted).filter((v) => v > 0))].sort(
    (a, b) => a - b
  );
  let prevLevel = 0;
  for (const lvl of levels) {
    let slicePot = 0;
    for (const s of state.seats) {
      if (s.totalCommitted > prevLevel) {
        slicePot += Math.min(s.totalCommitted, lvl) - prevLevel;
      }
    }
    const eligible = contenders.filter((s) => s.totalCommitted >= lvl);
    if (eligible.length > 0 && slicePot > 0) {
      let bestEval = evals.get(eligible[0].seat)!;
      let winners = [eligible[0].seat];
      for (let i = 1; i < eligible.length; i++) {
        const cur = evals.get(eligible[i].seat)!;
        const cmp = compareEvaluatedHands(cur, bestEval);
        if (cmp > 0) {
          bestEval = cur;
          winners = [eligible[i].seat];
        } else if (cmp === 0) {
          winners.push(eligible[i].seat);
        }
      }
      const share = Math.floor(slicePot / winners.length);
      let rem = slicePot - share * winners.length;
      for (const w of winners) {
        const extra = rem > 0 ? 1 : 0;
        if (rem > 0) rem -= 1;
        payouts.set(w, (payouts.get(w) ?? 0) + share + extra);
      }
    }
    prevLevel = lvl;
  }

  let bestOverallSeat = contenders[0].seat;
  let maxWon = -1;
  const winnerSeats: number[] = [];
  const nextSeats = state.seats.map((s) => {
    const won = payouts.get(s.seat) ?? 0;
    if (won > 0) winnerSeats.push(s.seat);
    if (won > maxWon) {
      maxWon = won;
      bestOverallSeat = s.seat;
    }
    const ev = evals.get(s.seat);
    return {
      ...s,
      chips: s.chips + won,
      bestHandNameAr: ev?.nameAr,
      bestHandNameEn: ev?.nameEn,
      wonDelta: won - s.totalCommitted,
    };
  });

  const bestHand = evals.get(bestOverallSeat);
  return {
    ...state,
    phase: 'showdown',
    deck,
    communityCards: community,
    seats: nextSeats,
    players: syncPokerSummary(nextSeats),
    winnerSeats,
    statusNoteAr: `الفائز: ${nextSeats[bestOverallSeat].name} بيد (${bestHand?.nameAr ?? ''})!`,
    statusNoteEn: `Winner: ${nextSeats[bestOverallSeat].name} with ${bestHand?.nameEn ?? ''}!`,
  };
}

function advancePokerStreetOrTurn(state: PokerState): PokerState {
  const nonFolded = state.seats.filter((s) => !s.folded);
  if (nonFolded.length <= 1) {
    return resolveShowdown(state);
  }

  const stillAbleToAct = nonFolded.filter((s) => !s.allIn);
  const bettingDone = stillAbleToAct.every(
    (s) => s.actedThisStreet && s.currentBet === state.highestBet
  );

  if (!bettingDone && stillAbleToAct.length > 0) {
    let nxt = (state.currentTurn + 1) % state.seats.length;
    for (let i = 0; i < state.seats.length; i++) {
      const candidate = state.seats[nxt];
      if (!candidate.folded && !candidate.allIn && (!candidate.actedThisStreet || candidate.currentBet < state.highestBet)) {
        return {...state, currentTurn: nxt};
      }
      nxt = (nxt + 1) % state.seats.length;
    }
  }

  // Advance street
  const deck = [...state.deck];
  const community = [...state.communityCards];
  let nextPhase: PokerStreet = state.phase;

  if (state.phase === 'preflop') {
    nextPhase = 'flop';
    community.push(deck.shift()!, deck.shift()!, deck.shift()!);
  } else if (state.phase === 'flop') {
    nextPhase = 'turn';
    community.push(deck.shift()!);
  } else if (state.phase === 'turn') {
    nextPhase = 'river';
    community.push(deck.shift()!);
  } else {
    return resolveShowdown(state);
  }

  const resetSeats = state.seats.map((s) => ({
    ...s,
    currentBet: 0,
    actedThisStreet: false,
  }));

  if (stillAbleToAct.length <= 1) {
    return resolveShowdown({
      ...state,
      phase: nextPhase,
      deck,
      communityCards: community,
      seats: resetSeats,
      highestBet: 0,
      minRaiseDelta: state.bigBlind,
    });
  }

  const firstPostFlop = nextActiveSeat(resetSeats, state.dealerSeat);
  return {
    ...state,
    phase: nextPhase,
    deck,
    communityCards: community,
    seats: resetSeats,
    highestBet: 0,
    minRaiseDelta: state.bigBlind,
    currentTurn: firstPostFlop,
    statusNoteAr: `مرحلة ${nextPhase.toUpperCase()} — دور ${resetSeats[firstPostFlop].name}.`,
    statusNoteEn: `${nextPhase.toUpperCase()} dealt — ${resetSeats[firstPostFlop].name}'s turn.`,
  };
}

export function applyPokerAction(
  state: PokerState,
  seatIdx: number,
  action: PokerAction
): CardGameMoveResult<PokerState> {
  if (action.type === 'next_hand') {
    if (state.phase !== 'showdown') {
      return {ok: false, state, errorAr: 'الجولة الحالية لم تنتهِ.', errorEn: 'Hand still active.'};
    }
    const nextDealer = (state.dealerSeat + 1) % state.seats.length;
    return {
      ok: true,
      state: dealPokerHand(
        state.seats,
        nextDealer,
        state.handNumber + 1,
        state.smallBlind,
        state.bigBlind
      ),
      event: 'deal',
    };
  }

  if (state.phase === 'showdown' || seatIdx !== state.currentTurn) {
    return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
  }

  const seat = state.seats[seatIdx];
  if (!seat || seat.folded || seat.allIn) {
    return {ok: false, state, errorAr: 'لا يمكن التصرف من هذا المقعد.', errorEn: 'Seat cannot act.'};
  }

  const toCall = Math.max(0, state.highestBet - seat.currentBet);

  if (action.type === 'fold') {
    const seats = state.seats.map((s, idx) =>
      idx === seatIdx ? {...s, folded: true, actedThisStreet: true} : s
    );
    return {
      ok: true,
      state: advancePokerStreetOrTurn({...state, seats}),
      event: 'play',
    };
  }

  if (action.type === 'check') {
    if (toCall > 0) {
      return {ok: false, state, errorAr: 'يجب مجاراة الرهان أو الانسحاب.', errorEn: 'Cannot check when facing a bet.'};
    }
    const seats = state.seats.map((s, idx) =>
      idx === seatIdx ? {...s, actedThisStreet: true} : s
    );
    return {
      ok: true,
      state: advancePokerStreetOrTurn({...state, seats}),
      event: 'play',
    };
  }

  if (action.type === 'call') {
    const paid = Math.min(toCall, seat.chips);
    const seats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            chips: s.chips - paid,
            currentBet: s.currentBet + paid,
            totalCommitted: s.totalCommitted + paid,
            allIn: s.chips - paid === 0,
            actedThisStreet: true,
          }
        : s
    );
    return {
      ok: true,
      state: advancePokerStreetOrTurn({
        ...state,
        pot: state.pot + paid,
        seats,
        players: syncPokerSummary(seats),
      }),
      event: 'bid',
    };
  }

  if (action.type === 'raise') {
    const maxBetPossible = seat.currentBet + seat.chips;
    const targetBet = Math.min(maxBetPossible, Math.floor(action.raiseTo));
    const minValidRaise = Math.min(maxBetPossible, state.highestBet + state.minRaiseDelta);
    if (targetBet <= state.highestBet || (targetBet < minValidRaise && targetBet < maxBetPossible)) {
      return {ok: false, state, errorAr: 'قيمة الزيادة غير صالحة.', errorEn: 'Invalid raise amount.'};
    }
    const paid = targetBet - seat.currentBet;
    const delta = targetBet - state.highestBet;
    const seats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            chips: s.chips - paid,
            currentBet: targetBet,
            totalCommitted: s.totalCommitted + paid,
            allIn: s.chips - paid === 0,
            actedThisStreet: true,
          }
        : {...s, actedThisStreet: s.folded || s.allIn ? s.actedThisStreet : false}
    );
    return {
      ok: true,
      state: advancePokerStreetOrTurn({
        ...state,
        pot: state.pot + paid,
        highestBet: targetBet,
        minRaiseDelta: Math.max(state.minRaiseDelta, delta),
        seats,
        players: syncPokerSummary(seats),
      }),
      event: 'bid',
    };
  }

  return {ok: false, state, errorAr: 'إجراء غير مدعوم.', errorEn: 'Unsupported action.'};
}

export function choosePokerBotAction(
  state: PokerState,
  seatIdx: number,
  difficulty: BotDifficulty = 'medium'
): PokerAction {
  const seat = state.seats[seatIdx];
  const toCall = Math.max(0, state.highestBet - seat.currentBet);
  const ev = evaluateBestHoldemHand([...seat.holeCards, ...state.communityCards]);
  const r1 = seat.holeCards[0]?.rank ?? 2;
  const r2 = seat.holeCards[1]?.rank ?? 2;
  const pocketPair = r1 === r2;
  const preflopStrength = (pocketPair ? 14 + r1 : Math.max(r1, r2) + (r1 >= 10 && r2 >= 10 ? 5 : 0)) / 28;
  const strength = state.communityCards.length === 0 ? preflopStrength : Math.min(1, 0.3 + ev.category * 0.14);

  if (toCall === 0) {
    if (strength >= (difficulty === 'hard' ? 0.62 : 0.72) && seat.chips > state.bigBlind * 2) {
      const raiseTo = Math.min(
        seat.currentBet + seat.chips,
        state.highestBet + Math.max(state.minRaiseDelta, Math.round(state.pot * 0.5))
      );
      if (raiseTo > state.highestBet) return {type: 'raise', raiseTo};
    }
    return {type: 'check'};
  }

  const potOdds = toCall / Math.max(1, state.pot + toCall);
  if (strength + (difficulty === 'easy' ? 0.25 : 0.12) < potOdds && toCall > state.bigBlind * 2) {
    return {type: 'fold'};
  }
  if (strength >= 0.8 && seat.chips > toCall + state.minRaiseDelta && state.highestBet < state.bigBlind * 8) {
    return {
      type: 'raise',
      raiseTo: Math.min(seat.currentBet + seat.chips, state.highestBet + state.minRaiseDelta),
    };
  }
  return {type: 'call'};
}

export function redactPokerForViewer(state: PokerState, viewerSeat: number): PokerViewerState {
  const {deck, seats, ...rest} = state;
  void deck;
  const revealAll = state.phase === 'showdown';
  return {
    ...rest,
    seats: seats.map((s) => ({
      ...s,
      holeCards:
        s.seat === viewerSeat || (revealAll && !s.folded)
          ? s.holeCards
          : s.holeCards.map((_, idx) => ({hidden: true as const, id: `pk_${s.seat}_${idx}`})),
    })),
  };
}

export type {CardRank};
