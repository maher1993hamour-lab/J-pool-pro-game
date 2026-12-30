import {createSeededRng, createStandardDeck, shuffleCards} from '../deck.ts';
import type {
  CardGameMoveResult,
  CardSeatPlayer,
  PlayingCard,
  VisibleOrHiddenCard,
} from '../types.ts';

export type BlackjackPhase = 'betting' | 'player_turns' | 'round_end';

export interface BlackjackHandSlot {
  cards: PlayingCard[];
  stake: number;
  stood: boolean;
  busted: boolean;
  isBlackjack: boolean;
  doubled: boolean;
  outcome?: 'blackjack' | 'win' | 'loss' | 'push';
  payoutDelta?: number;
}

export interface BlackjackSeatState {
  seat: number;
  name: string;
  isBot: boolean;
  connected: boolean;
  chips: number;
  betLocked: boolean;
  hands: BlackjackHandSlot[];
  activeHandIndex: number;
}

export interface BlackjackState {
  phase: BlackjackPhase;
  roundNumber: number;
  shoe: PlayingCard[];
  dealerCards: PlayingCard[];
  seats: BlackjackSeatState[];
  players: CardSeatPlayer[];
  currentTurn: number;
  seedCounter: number;
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface BlackjackViewerState extends Omit<BlackjackState, 'shoe' | 'dealerCards'> {
  shoeRemaining: number;
  dealerCards: VisibleOrHiddenCard[];
  dealerVisibleScore: number;
}

export type BlackjackAction =
  | {type: 'place_stake'; stake: number}
  | {type: 'hit'}
  | {type: 'stand'}
  | {type: 'double'}
  | {type: 'split'}
  | {type: 'next_round'}
  | {type: 'refill_points'};

function buildSixDeckShoe(seed?: number): PlayingCard[] {
  const all: PlayingCard[] = [];
  for (let i = 0; i < 6; i++) {
    const deck = createStandardDeck({includeJokers: false, decks: 1, faceUp: true}).map((c) => ({
      ...c,
      id: `shoe${i}_${c.id}`,
    }));
    all.push(...deck);
  }
  const rng = seed !== undefined ? createSeededRng(seed) : undefined;
  return shuffleCards(all, rng);
}

export function evaluateBlackjackHand(cards: readonly PlayingCard[]): {
  total: number;
  isSoft: boolean;
  isBlackjack: boolean;
  isBusted: boolean;
} {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 14) {
      total += 11;
      aces += 1;
    } else if (c.rank >= 10) {
      total += 10;
    } else {
      total += c.rank;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    isSoft: aces > 0,
    isBlackjack: cards.length === 2 && total === 21,
    isBusted: total > 21,
  };
}

function cardPipValue(card: PlayingCard): number {
  if (card.rank === 14) return 11;
  if (card.rank >= 10) return 10;
  return card.rank;
}

export function createBlackjackGame(params?: {
  players?: CardSeatPlayer[];
  initialChips?: number;
  seed?: number;
}): BlackjackState {
  const startChips = params?.initialChips ?? 1500;
  const rawPlayers =
    params?.players && params.players.length >= 1
      ? params.players
      : [{seat: 0, name: 'أنت', isBot: false, connected: true, score: startChips}];

  const seats: BlackjackSeatState[] = rawPlayers.map((p, idx) => ({
    seat: idx,
    name: p.name,
    isBot: p.isBot,
    connected: p.connected,
    chips: p.score > 0 ? p.score : startChips,
    betLocked: false,
    hands: [],
    activeHandIndex: 0,
  }));

  return {
    phase: 'betting',
    roundNumber: 1,
    shoe: buildSixDeckShoe(params?.seed),
    dealerCards: [],
    seats,
    players: seats.map((s) => ({
      seat: s.seat,
      name: s.name,
      isBot: s.isBot,
      connected: s.connected,
      score: s.chips,
    })),
    currentTurn: 0,
    seedCounter: (params?.seed ?? 100) + 1,
    statusNoteAr: 'حدّد نقاط الجولة واضغط توزيع الأوراق (نقاط تدريبية مجانية فقط).',
    statusNoteEn: 'Choose virtual practice points to begin the hand (100% free play).',
  };
}

function syncPlayersSummary(seats: readonly BlackjackSeatState[]): CardSeatPlayer[] {
  return seats.map((s) => ({
    seat: s.seat,
    name: s.name,
    isBot: s.isBot,
    connected: s.connected,
    score: s.chips,
  }));
}

function dealCardFromShoe(shoe: PlayingCard[], seedCounter: number): {card: PlayingCard; shoe: PlayingCard[]; seedCounter: number} {
  let working = shoe;
  let counter = seedCounter;
  if (working.length < 15) {
    counter += 1;
    working = buildSixDeckShoe(counter);
  }
  const next = [...working];
  const card = next.pop()!;
  return {card, shoe: next, seedCounter: counter};
}

function finishDealerAndSettle(state: BlackjackState): BlackjackState {
  let shoe = [...state.shoe];
  let seedCounter = state.seedCounter;
  const dealerCards = state.dealerCards.map((c) => ({...c}));

  const anyLiveNonBlackjack = state.seats.some((seat) =>
    seat.hands.some((h) => !h.busted && !h.isBlackjack)
  );

  if (anyLiveNonBlackjack) {
    while (evaluateBlackjackHand(dealerCards).total < 17) {
      const drawn = dealCardFromShoe(shoe, seedCounter);
      dealerCards.push(drawn.card);
      shoe = drawn.shoe;
      seedCounter = drawn.seedCounter;
    }
  }

  const dealerEval = evaluateBlackjackHand(dealerCards);
  const nextSeats = state.seats.map((seat) => {
    let chips = seat.chips;
    const hands = seat.hands.map((hand) => {
      const ev = evaluateBlackjackHand(hand.cards);
      let outcome: BlackjackHandSlot['outcome'] = 'loss';
      let returned = 0;

      if (ev.isBusted) {
        outcome = 'loss';
        returned = 0;
      } else if (hand.isBlackjack && !dealerEval.isBlackjack) {
        outcome = 'blackjack';
        returned = Math.round(hand.stake * 2.5); // 3:2 return
      } else if (dealerEval.isBlackjack && !hand.isBlackjack) {
        outcome = 'loss';
        returned = 0;
      } else if (dealerEval.isBusted || ev.total > dealerEval.total) {
        outcome = 'win';
        returned = hand.stake * 2;
      } else if (ev.total === dealerEval.total) {
        outcome = 'push';
        returned = hand.stake;
      } else {
        outcome = 'loss';
        returned = 0;
      }

      chips += returned;
      return {
        ...hand,
        outcome,
        payoutDelta: returned - hand.stake,
      };
    });
    return {...seat, chips, hands};
  });

  const dealerLabel = dealerEval.isBusted ? 'تجاوز 21!' : `${dealerEval.total}`;
  return {
    ...state,
    phase: 'round_end',
    shoe,
    seedCounter,
    dealerCards,
    seats: nextSeats,
    players: syncPlayersSummary(nextSeats),
    statusNoteAr: `مجموع الموزّع: ${dealerLabel}. تم تسوية نقاط الجولة.`,
    statusNoteEn: `Dealer total: ${dealerEval.isBusted ? 'BUST' : dealerEval.total}. Round settled.`,
  };
}

function advanceBlackjackTurn(state: BlackjackState): BlackjackState {
  for (let s = 0; s < state.seats.length; s++) {
    const seat = state.seats[s];
    for (let h = 0; h < seat.hands.length; h++) {
      const hand = seat.hands[h];
      if (!hand.stood && !hand.busted && !hand.isBlackjack) {
        const nextSeats = state.seats.map((st, idx) =>
          idx === s ? {...st, activeHandIndex: h} : st
        );
        return {
          ...state,
          phase: 'player_turns',
          seats: nextSeats,
          currentTurn: s,
        };
      }
    }
  }
  return finishDealerAndSettle(state);
}

export function canSeatDouble(state: BlackjackState, seatIdx: number): boolean {
  if (state.phase !== 'player_turns' || state.currentTurn !== seatIdx) return false;
  const seat = state.seats[seatIdx];
  const hand = seat?.hands[seat.activeHandIndex];
  if (!hand || hand.cards.length !== 2 || hand.stood || hand.busted || hand.isBlackjack) return false;
  return seat.chips >= hand.stake;
}

export function canSeatSplit(state: BlackjackState, seatIdx: number): boolean {
  if (state.phase !== 'player_turns' || state.currentTurn !== seatIdx) return false;
  const seat = state.seats[seatIdx];
  if (!seat || seat.hands.length >= 2) return false; // max 1 split -> 2 hands cleanly on screen
  const hand = seat.hands[seat.activeHandIndex];
  if (!hand || hand.cards.length !== 2) return false;
  return (
    cardPipValue(hand.cards[0]) === cardPipValue(hand.cards[1]) &&
    seat.chips >= hand.stake
  );
}

export function applyBlackjackAction(
  state: BlackjackState,
  seatIdx: number,
  action: BlackjackAction
): CardGameMoveResult<BlackjackState> {
  if (action.type === 'refill_points') {
    const nextSeats = state.seats.map((s, idx) =>
      idx === seatIdx ? {...s, chips: Math.max(s.chips, 1000)} : s
    );
    return {
      ok: true,
      state: {
        ...state,
        seats: nextSeats,
        players: syncPlayersSummary(nextSeats),
        statusNoteAr: 'تمت إعادة شحن رصيد النقاط التدريبية مجاناً.',
        statusNoteEn: 'Practice points refilled for free.',
      },
      event: 'bid',
    };
  }

  if (action.type === 'next_round') {
    if (state.phase !== 'round_end') {
      return {ok: false, state, errorAr: 'الجولة ما زالت جارية.', errorEn: 'Round active.'};
    }
    const nextSeats = state.seats.map((s) => ({
      ...s,
      chips: s.chips < 10 ? 1000 : s.chips, // auto refill so never stuck
      betLocked: false,
      hands: [],
      activeHandIndex: 0,
    }));
    const shoe = state.shoe.length < 52 ? buildSixDeckShoe(state.seedCounter + 1) : state.shoe;
    return {
      ok: true,
      state: {
        ...state,
        phase: 'betting',
        roundNumber: state.roundNumber + 1,
        shoe,
        dealerCards: [],
        seats: nextSeats,
        players: syncPlayersSummary(nextSeats),
        currentTurn: 0,
        statusNoteAr: 'جولة جديدة — حدد نقاطك المجانية للتوزيع.',
        statusNoteEn: 'New hand — place practice points to deal.',
      },
      event: 'deal',
    };
  }

  if (action.type === 'place_stake') {
    if (state.phase !== 'betting') {
      return {ok: false, state, errorAr: 'انتهت مرحلة اختيار النقاط.', errorEn: 'Not in betting phase.'};
    }
    const seat = state.seats[seatIdx];
    if (!seat || seat.betLocked) {
      return {ok: false, state, errorAr: 'تم تأكيد نقاطك بالفعل.', errorEn: 'Stake already locked.'};
    }
    const stake = Math.floor(action.stake);
    if (!Number.isFinite(stake) || stake < 10 || stake > 500 || stake > seat.chips) {
      return {ok: false, state, errorAr: 'قيمة نقاط غير صالحة.', errorEn: 'Invalid stake amount.'};
    }

    let nextSeats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            chips: s.chips - stake,
            betLocked: true,
            hands: [
              {
                cards: [],
                stake,
                stood: false,
                busted: false,
                isBlackjack: false,
                doubled: false,
              },
            ],
            activeHandIndex: 0,
          }
        : s
    );

    if (nextSeats.every((s) => s.betLocked || s.isBot)) {
      // Bots lock default stakes too
      nextSeats = nextSeats.map((s) => {
        if (s.betLocked) return s;
        const botStake = Math.min(50, Math.max(10, s.chips));
        return {
          ...s,
          chips: s.chips - botStake,
          betLocked: true,
          hands: [
            {cards: [], stake: botStake, stood: false, busted: false, isBlackjack: false, doubled: false},
          ],
          activeHandIndex: 0,
        };
      });

      let shoe = [...state.shoe];
      let seedCounter = state.seedCounter;
      const dealerCards: PlayingCard[] = [];

      // Deal 2 cards each + 2 to dealer
      for (let pass = 0; pass < 2; pass++) {
        nextSeats = nextSeats.map((s) => {
          const d = dealCardFromShoe(shoe, seedCounter);
          shoe = d.shoe;
          seedCounter = d.seedCounter;
          const hand = {...s.hands[0], cards: [...s.hands[0].cards, d.card]};
          return {...s, hands: [hand]};
        });
        const dd = dealCardFromShoe(shoe, seedCounter);
        shoe = dd.shoe;
        seedCounter = dd.seedCounter;
        dealerCards.push(dd.card);
      }

      nextSeats = nextSeats.map((s) => {
        const ev = evaluateBlackjackHand(s.hands[0].cards);
        return {
          ...s,
          hands: [{...s.hands[0], isBlackjack: ev.isBlackjack, stood: ev.isBlackjack}],
        };
      });

      const dealerEv = evaluateBlackjackHand(dealerCards);
      const dealt: BlackjackState = {
        ...state,
        shoe,
        seedCounter,
        dealerCards,
        seats: nextSeats,
        players: syncPlayersSummary(nextSeats),
        statusNoteAr: 'تم التوزيع — اسحب (Hit) أو توقف (Stand).',
        statusNoteEn: 'Cards dealt — Hit, Stand, Double, or Split.',
      };

      if (dealerEv.isBlackjack) {
        return {ok: true, state: finishDealerAndSettle(dealt), event: 'round_end'};
      }
      return {ok: true, state: advanceBlackjackTurn(dealt), event: 'deal'};
    }

    return {
      ok: true,
      state: {...state, seats: nextSeats, players: syncPlayersSummary(nextSeats)},
      event: 'bid',
    };
  }

  // Player turn actions
  if (state.phase !== 'player_turns' || state.currentTurn !== seatIdx) {
    return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
  }
  const seat = state.seats[seatIdx];
  const hand = seat.hands[seat.activeHandIndex];
  if (!hand || hand.stood || hand.busted) {
    return {ok: false, state, errorAr: 'لا يمكن اللعب على هذه اليد.', errorEn: 'Hand already finished.'};
  }

  if (action.type === 'stand') {
    const nextSeats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            hands: s.hands.map((h, hi) =>
              hi === seat.activeHandIndex ? {...h, stood: true} : h
            ),
          }
        : s
    );
    return {
      ok: true,
      state: advanceBlackjackTurn({...state, seats: nextSeats}),
      event: 'play',
    };
  }

  if (action.type === 'hit') {
    const d = dealCardFromShoe(state.shoe, state.seedCounter);
    const nextCards = [...hand.cards, d.card];
    const ev = evaluateBlackjackHand(nextCards);
    const nextSeats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            hands: s.hands.map((h, hi) =>
              hi === seat.activeHandIndex
                ? {...h, cards: nextCards, busted: ev.isBusted, stood: ev.total === 21}
                : h
            ),
          }
        : s
    );
    return {
      ok: true,
      state: advanceBlackjackTurn({
        ...state,
        shoe: d.shoe,
        seedCounter: d.seedCounter,
        seats: nextSeats,
      }),
      event: ev.isBusted ? 'warn' : 'play',
    };
  }

  if (action.type === 'double') {
    if (!canSeatDouble(state, seatIdx)) {
      return {ok: false, state, errorAr: 'المضاعفة غير متاحة الآن.', errorEn: 'Double not allowed.'};
    }
    const d = dealCardFromShoe(state.shoe, state.seedCounter);
    const nextCards = [...hand.cards, d.card];
    const ev = evaluateBlackjackHand(nextCards);
    const nextSeats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            chips: s.chips - hand.stake,
            hands: s.hands.map((h, hi) =>
              hi === seat.activeHandIndex
                ? {
                    ...h,
                    cards: nextCards,
                    stake: h.stake * 2,
                    doubled: true,
                    busted: ev.isBusted,
                    stood: !ev.isBusted,
                  }
                : h
            ),
          }
        : s
    );
    return {
      ok: true,
      state: advanceBlackjackTurn({
        ...state,
        shoe: d.shoe,
        seedCounter: d.seedCounter,
        seats: nextSeats,
        players: syncPlayersSummary(nextSeats),
      }),
      event: ev.isBusted ? 'warn' : 'play',
    };
  }

  if (action.type === 'split') {
    if (!canSeatSplit(state, seatIdx)) {
      return {ok: false, state, errorAr: 'لا يمكن التقسيم الآن.', errorEn: 'Split not allowed.'};
    }
    const d1 = dealCardFromShoe(state.shoe, state.seedCounter);
    const d2 = dealCardFromShoe(d1.shoe, d1.seedCounter);
    const handA: BlackjackHandSlot = {
      cards: [hand.cards[0], d1.card],
      stake: hand.stake,
      stood: false,
      busted: false,
      isBlackjack: false,
      doubled: false,
    };
    const handB: BlackjackHandSlot = {
      cards: [hand.cards[1], d2.card],
      stake: hand.stake,
      stood: false,
      busted: false,
      isBlackjack: false,
      doubled: false,
    };
    const nextSeats = state.seats.map((s, idx) =>
      idx === seatIdx
        ? {
            ...s,
            chips: s.chips - hand.stake,
            hands: [handA, handB],
            activeHandIndex: 0,
          }
        : s
    );
    return {
      ok: true,
      state: advanceBlackjackTurn({
        ...state,
        shoe: d2.shoe,
        seedCounter: d2.seedCounter,
        seats: nextSeats,
        players: syncPlayersSummary(nextSeats),
        statusNoteAr: 'تم تقسيم الزوج إلى يدين!',
        statusNoteEn: 'Pair split into two hands!',
      }),
      event: 'deal',
    };
  }

  return {ok: false, state, errorAr: 'إجراء غير مدعوم.', errorEn: 'Unsupported action.'};
}

export function chooseBlackjackBotAction(state: BlackjackState, seatIdx: number): BlackjackAction {
  if (state.phase === 'betting') {
    const chips = state.seats[seatIdx]?.chips ?? 50;
    return {type: 'place_stake', stake: Math.min(50, Math.max(10, chips))};
  }
  const seat = state.seats[seatIdx];
  const hand = seat?.hands[seat.activeHandIndex];
  if (!hand) return {type: 'stand'};
  const ev = evaluateBlackjackHand(hand.cards);
  const dealerUp = state.dealerCards[0] ? cardPipValue(state.dealerCards[0]) : 10;

  if (ev.total === 11 && canSeatDouble(state, seatIdx)) return {type: 'double'};
  if (ev.total < 17 && (dealerUp >= 7 || ev.total < 12 || ev.isSoft)) return {type: 'hit'};
  return {type: 'stand'};
}

export function redactBlackjackForViewer(state: BlackjackState): BlackjackViewerState {
  const {shoe, dealerCards, ...rest} = state;
  const hideHole = state.phase === 'player_turns' && dealerCards.length >= 2;
  const visibleDealerCards: VisibleOrHiddenCard[] = dealerCards.map((c, idx) =>
    hideHole && idx === 1 ? {hidden: true as const, id: `bj_dealer_hole`} : c
  );
  const visibleForScore = hideHole ? dealerCards.slice(0, 1) : dealerCards;
  return {
    ...rest,
    shoeRemaining: shoe.length,
    dealerCards: visibleDealerCards,
    dealerVisibleScore: evaluateBlackjackHand(visibleForScore).total,
  };
}
