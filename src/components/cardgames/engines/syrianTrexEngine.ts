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
  CardRank,
  CardSeatPlayer,
  PlayingCard,
  Suit,
  SyrianTrexContract,
  TrickPlay,
  VisibleOrHiddenCard,
} from '../types.ts';

export type SyrianTrexPhase =
  | 'choose_contract'
  | 'double_cards' // Optional doubling of Queens (Banat) or K♥ (Sheikh Al-Kibbeh)
  | 'playing'
  | 'hand_end'
  | 'match_end';

export interface TrexLayoutPile {
  suit: Suit;
  low: number | null; // lowest rank placed (down to 2)
  high: number | null; // highest rank placed (up to 14)
}

export interface SyrianTrexState {
  phase: SyrianTrexPhase;
  kingdomIndex: number; // 0..3 (4 kingdoms)
  handIndexInKingdom: number; // 0..4 (5 contracts per kingdom)
  kingSeat: number; // holder of 7♥ on hand 1, rotates CCW
  currentTurn: number;
  players: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer];
  hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]];
  usedContractsByKingdom: [
    SyrianTrexContract[],
    SyrianTrexContract[],
    SyrianTrexContract[],
    SyrianTrexContract[],
  ];
  activeContract: SyrianTrexContract | null;
  doubledCards: string[]; // card IDs doubled (Q or K♥)
  doubledBy: Record<string, number>;
  doublingPassed: [boolean, boolean, boolean, boolean];
  currentTrick: TrickPlay[];
  capturedTricks: [TrickPlay[][], TrickPlay[][], TrickPlay[][], TrickPlay[][]];
  lastCompletedTrick: {plays: TrickPlay[]; winnerSeat: number} | null;
  // Trex shedding state
  trexBoard: Record<Suit, {low: CardRank | null; high: CardRank | null}>;
  trexFinishOrder: number[];
  lastDeltas: [number, number, number, number];
  winnerSeat: number | null;
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface SyrianTrexViewerState extends Omit<SyrianTrexState, 'hands' | 'capturedTricks'> {
  hands: [
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
  ];
  capturedCounts: [number, number, number, number];
}

export type SyrianTrexAction =
  | {type: 'choose_contract'; contract: SyrianTrexContract}
  | {type: 'double_card'; cardId: string | null} // null = pass / done doubling
  | {type: 'play_card'; cardId: string}
  | {type: 'pass_trex'}
  | {type: 'next_hand'};

const ALL_CONTRACTS: readonly SyrianTrexContract[] = [
  'lutoosh',
  'dinari',
  'banat',
  'sheikh_kibbeh',
  'trex',
];

function nextSeatCcw(seat: number): number {
  return (seat + 3) % 4;
}

function dealSyrianHands(seed?: number): {
  hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]];
  sevenHeartsSeat: number;
} {
  const rng = seed !== undefined ? createSeededRng(seed) : undefined;
  const deck = shuffleCards(createStandardDeck({includeJokers: false, decks: 1, faceUp: true}), rng);
  const hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]] = [
    sortHandBySuit(deck.slice(0, 13)),
    sortHandBySuit(deck.slice(13, 26)),
    sortHandBySuit(deck.slice(26, 39)),
    sortHandBySuit(deck.slice(39, 52)),
  ];
  let sevenHeartsSeat = 0;
  for (let s = 0; s < 4; s++) {
    if (hands[s].some((c) => c.suit === 'hearts' && c.rank === 7)) {
      sevenHeartsSeat = s;
      break;
    }
  }
  return {hands, sevenHeartsSeat};
}

function emptyTrexBoard(): SyrianTrexState['trexBoard'] {
  return {
    spades: {low: null, high: null},
    hearts: {low: null, high: null},
    diamonds: {low: null, high: null},
    clubs: {low: null, high: null},
  };
}

export function createSyrianTrexGame(params?: {
  players?: CardSeatPlayer[];
  seed?: number;
}): SyrianTrexState {
  const defaultPlayers: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer] = [
    {seat: 0, name: 'أنت', isBot: false, connected: true, score: 0},
    {seat: 1, name: 'سامر', isBot: true, connected: true, score: 0},
    {seat: 2, name: 'ليلى', isBot: true, connected: true, score: 0},
    {seat: 3, name: 'كريم', isBot: true, connected: true, score: 0},
  ];
  const players = (params?.players?.length === 4 ? params.players : defaultPlayers).map((p) => ({
    ...p,
    score: 0,
  })) as SyrianTrexState['players'];

  const {hands, sevenHeartsSeat} = dealSyrianHands(params?.seed);

  return {
    phase: 'choose_contract',
    kingdomIndex: 0,
    handIndexInKingdom: 0,
    kingSeat: sevenHeartsSeat,
    currentTurn: sevenHeartsSeat,
    players,
    hands,
    usedContractsByKingdom: [[], [], [], []],
    activeContract: null,
    doubledCards: [],
    doubledBy: {},
    doublingPassed: [false, false, false, false],
    currentTrick: [],
    capturedTricks: [[], [], [], []],
    lastCompletedTrick: null,
    trexBoard: emptyTrexBoard(),
    trexFinishOrder: [],
    lastDeltas: [0, 0, 0, 0],
    winnerSeat: null,
    statusNoteAr: `${players[sevenHeartsSeat].name} يحمل 7 الكبة (7♥) ويبدأ كأول ملك — يختار العقد الآن.`,
    statusNoteEn: `${players[sevenHeartsSeat].name} holds 7♥ and starts Kingdom 1 as King — choose a contract.`,
  };
}

export function getAvailableContractsForKing(state: SyrianTrexState): SyrianTrexContract[] {
  const used = new Set(state.usedContractsByKingdom[state.kingdomIndex] ?? []);
  return ALL_CONTRACTS.filter((c) => !used.has(c));
}

export function getDoublableCardsForSeat(state: SyrianTrexState, seat: number): PlayingCard[] {
  if (state.phase !== 'double_cards') return [];
  const hand = state.hands[seat];
  if (state.activeContract === 'banat') {
    return hand.filter((c) => c.rank === 12 && !state.doubledCards.includes(c.id));
  }
  if (state.activeContract === 'sheikh_kibbeh') {
    return hand.filter(
      (c) => c.suit === 'hearts' && c.rank === 13 && !state.doubledCards.includes(c.id)
    );
  }
  return [];
}

export function getLegalTrexShedCards(state: SyrianTrexState, seat: number): PlayingCard[] {
  if (state.phase !== 'playing' || state.activeContract !== 'trex' || state.currentTurn !== seat) {
    return [];
  }
  const hand = state.hands[seat];
  return hand.filter((card) => {
    if (card.suit === 'joker') return false;
    const lane = state.trexBoard[card.suit];
    if (lane.low === null || lane.high === null) {
      return card.rank === 11; // Jacks open each suit
    }
    return card.rank === lane.low - 1 || card.rank === lane.high + 1;
  });
}

export function getLegalSyrianTrickCards(state: SyrianTrexState, seat: number): PlayingCard[] {
  if (state.phase !== 'playing' || state.activeContract === 'trex' || state.currentTurn !== seat) {
    return [];
  }
  const hand = state.hands[seat];
  if (state.currentTrick.length > 0) {
    const ledSuit = state.currentTrick[0].card.suit;
    const matching = hand.filter((c) => c.suit === ledSuit);
    return matching.length > 0 ? matching : hand;
  }
  // Leading rules: in sheikh_kibbeh, cannot lead K♥ unless K♥ is the only card or only hearts remain
  if (state.activeContract === 'sheikh_kibbeh') {
    const nonKh = hand.filter((c) => !(c.suit === 'hearts' && c.rank === 13));
    if (nonKh.length > 0) return nonKh;
  }
  return hand;
}

function settleSyrianHand(state: SyrianTrexState): SyrianTrexState {
  const deltas: [number, number, number, number] = [0, 0, 0, 0];
  const contract = state.activeContract!;

  if (contract === 'trex') {
    const payouts = [200, 150, 100, 50];
    state.trexFinishOrder.forEach((seatIdx, pos) => {
      deltas[seatIdx] += payouts[pos] ?? 0;
    });
  } else if (contract === 'lutoosh') {
    for (let s = 0; s < 4; s++) {
      deltas[s] = state.capturedTricks[s].length * -15;
    }
  } else if (contract === 'dinari') {
    for (let s = 0; s < 4; s++) {
      let count = 0;
      for (const trick of state.capturedTricks[s]) {
        for (const p of trick) {
          if (p.card.suit === 'diamonds') count += 1;
        }
      }
      deltas[s] = count * -10;
    }
  } else if (contract === 'banat') {
    for (let s = 0; s < 4; s++) {
      for (const trick of state.capturedTricks[s]) {
        for (const p of trick) {
          if (p.card.rank === 12) {
            const isDoubled = state.doubledCards.includes(p.card.id);
            const doubler = state.doubledBy[p.card.id];
            if (isDoubled && doubler !== undefined) {
              deltas[s] -= 50;
              deltas[doubler] += 25;
            } else {
              deltas[s] -= 25;
            }
          }
        }
      }
    }
  } else if (contract === 'sheikh_kibbeh') {
    for (let s = 0; s < 4; s++) {
      for (const trick of state.capturedTricks[s]) {
        for (const p of trick) {
          if (p.card.suit === 'hearts' && p.card.rank === 13) {
            const isDoubled = state.doubledCards.includes(p.card.id);
            const doubler = state.doubledBy[p.card.id];
            if (isDoubled && doubler !== undefined) {
              deltas[s] -= 150;
              deltas[doubler] += 75;
            } else {
              deltas[s] -= 75;
            }
          }
        }
      }
    }
  }

  const players = state.players.map((p, idx) => ({
    ...p,
    score: p.score + deltas[idx],
  })) as SyrianTrexState['players'];

  const isVeryLastHand = state.kingdomIndex === 3 && state.handIndexInKingdom === 4;
  let winnerSeat: number | null = null;
  if (isVeryLastHand) {
    winnerSeat = 0;
    for (let i = 1; i < 4; i++) {
      if (players[i].score > players[winnerSeat].score) winnerSeat = i;
    }
  }

  return {
    ...state,
    phase: isVeryLastHand ? 'match_end' : 'hand_end',
    players,
    lastDeltas: deltas,
    winnerSeat,
    statusNoteAr: isVeryLastHand
      ? `انتهت الممالك الأربع! الفائز: ${players[winnerSeat!].name} (${players[winnerSeat!].score} نقطة).`
      : `انتهى عقد ${contract} — النقاط: ${deltas.map((d) => (d >= 0 ? `+${d}` : d)).join(' / ')}.`,
    statusNoteEn: isVeryLastHand
      ? `All 4 Kingdoms complete! Winner: ${players[winnerSeat!].name} (${players[winnerSeat!].score} pts).`
      : `Hand complete (${contract}) — Deltas: ${deltas.map((d) => (d >= 0 ? `+${d}` : d)).join(' / ')}.`,
  };
}

function advanceToNextSyrianHand(state: SyrianTrexState, seed?: number): SyrianTrexState {
  const nextHandInKingdom = state.handIndexInKingdom + 1;
  let kingdomIndex = state.kingdomIndex;
  let handIndexInKingdom = nextHandInKingdom;
  let kingSeat = state.kingSeat;

  if (nextHandInKingdom >= 5) {
    kingdomIndex += 1;
    handIndexInKingdom = 0;
    kingSeat = nextSeatCcw(state.kingSeat);
  }

  const {hands} = dealSyrianHands(seed);
  return {
    ...state,
    phase: 'choose_contract',
    kingdomIndex,
    handIndexInKingdom,
    kingSeat,
    currentTurn: kingSeat,
    hands,
    activeContract: null,
    doubledCards: [],
    doubledBy: {},
    doublingPassed: [false, false, false, false],
    currentTrick: [],
    capturedTricks: [[], [], [], []],
    lastCompletedTrick: null,
    trexBoard: emptyTrexBoard(),
    trexFinishOrder: [],
    statusNoteAr: `المملكة ${kingdomIndex + 1} (العقد ${handIndexInKingdom + 1}/5) — ${state.players[kingSeat].name} يختار العقد.`,
    statusNoteEn: `Kingdom ${kingdomIndex + 1} (Hand ${handIndexInKingdom + 1}/5) — ${state.players[kingSeat].name} chooses contract.`,
  };
}

export function applySyrianTrexAction(
  state: SyrianTrexState,
  seat: number,
  action: SyrianTrexAction
): CardGameMoveResult<SyrianTrexState> {
  if (action.type === 'next_hand') {
    if (state.phase !== 'hand_end') {
      return {ok: false, state, errorAr: 'العقد لم ينتهِ بعد.', errorEn: 'Hand is still active.'};
    }
    return {ok: true, state: advanceToNextSyrianHand(state), event: 'deal'};
  }

  if (seat !== state.currentTurn) {
    return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
  }

  if (action.type === 'choose_contract') {
    if (state.phase !== 'choose_contract' || seat !== state.kingSeat) {
      return {ok: false, state, errorAr: 'الملك فقط يختار العقد.', errorEn: 'Only the King chooses.'};
    }
    const available = getAvailableContractsForKing(state);
    if (!available.includes(action.contract)) {
      return {ok: false, state, errorAr: 'هذا العقد استُخدم بالفعل في هذه المملكة.', errorEn: 'Contract already used.'};
    }

    const used = state.usedContractsByKingdom.map((arr, idx) =>
      idx === state.kingdomIndex ? [...arr, action.contract] : arr
    ) as SyrianTrexState['usedContractsByKingdom'];

    if (action.contract === 'banat' || action.contract === 'sheikh_kibbeh') {
      // Check if any player has doublable cards
      const anyDoublable = [0, 1, 2, 3].some((s) =>
        action.contract === 'banat'
          ? state.hands[s].some((c) => c.rank === 12)
          : state.hands[s].some((c) => c.suit === 'hearts' && c.rank === 13)
      );
      if (anyDoublable) {
        return {
          ok: true,
          state: {
            ...state,
            usedContractsByKingdom: used,
            activeContract: action.contract,
            phase: 'double_cards',
            doublingPassed: [false, false, false, false],
            currentTurn: state.kingSeat,
            statusNoteAr:
              action.contract === 'banat'
                ? 'عقد البنات: يمكن لحاملي البنات تدبيلها أو التخطي.'
                : 'عقد شيخ الكبة: يمكن لحامل K♥ تدبيله أو التخطي.',
            statusNoteEn:
              action.contract === 'banat'
                ? 'Queens contract: holders may Double Queens or pass.'
                : 'Sheikh Al-Kibbeh: holder of K♥ may Double it or pass.',
          },
          event: 'bid',
        };
      }
    }

    return {
      ok: true,
      state: {
        ...state,
        usedContractsByKingdom: used,
        activeContract: action.contract,
        phase: 'playing',
        currentTurn: state.kingSeat,
        statusNoteAr: `تم اختيار عقد ${action.contract} — ${state.players[state.kingSeat].name} يبدأ اللعب.`,
        statusNoteEn: `Contract ${action.contract} active — ${state.players[state.kingSeat].name} leads.`,
      },
      event: 'bid',
    };
  }

  if (action.type === 'double_card') {
    if (state.phase !== 'double_cards') {
      return {ok: false, state, errorAr: 'لا توجد مرحلة تدبيل.', errorEn: 'Not in double phase.'};
    }
    const doubledCards = [...state.doubledCards];
    const doubledBy = {...state.doubledBy};
    const doublingPassed = [...state.doublingPassed] as SyrianTrexState['doublingPassed'];

    if (action.cardId !== null) {
      const options = getDoublableCardsForSeat(state, seat);
      if (!options.some((c) => c.id === action.cardId)) {
        return {ok: false, state, errorAr: 'ورقة غير قابلة للتدبيل.', errorEn: 'Card cannot be doubled.'};
      }
      doubledCards.push(action.cardId);
      doubledBy[action.cardId] = seat;
      const remaining = options.filter((c) => c.id !== action.cardId);
      if (remaining.length > 0) {
        return {
          ok: true,
          state: {...state, doubledCards, doubledBy},
          event: 'bid',
        };
      }
    }

    doublingPassed[seat] = true;
    if (doublingPassed.every(Boolean)) {
      return {
        ok: true,
        state: {
          ...state,
          doubledCards,
          doubledBy,
          doublingPassed,
          phase: 'playing',
          currentTurn: state.kingSeat,
          statusNoteAr:
            doubledCards.length > 0
              ? `اكتمل التدبيل (${doubledCards.length}) — يبدأ اللعب الآن.`
              : 'بدون تدبيل — يبدأ اللعب الآن.',
          statusNoteEn:
            doubledCards.length > 0
              ? `Doubling set (${doubledCards.length}) — play begins.`
              : 'No doubles — play begins.',
        },
        event: 'bid',
      };
    }

    return {
      ok: true,
      state: {
        ...state,
        doubledCards,
        doubledBy,
        doublingPassed,
        currentTurn: nextSeatCcw(seat),
      },
      event: 'bid',
    };
  }

  if (action.type === 'pass_trex') {
    if (state.phase !== 'playing' || state.activeContract !== 'trex') {
      return {ok: false, state, errorAr: 'التمرير متاح في عقد التركس فقط.', errorEn: 'Pass only valid in Trex.'};
    }
    const legal = getLegalTrexShedCards(state, seat);
    if (legal.length > 0) {
      return {ok: false, state, errorAr: 'لديك أوراق متاحة للتنزيل.', errorEn: 'You have playable Trex cards.'};
    }
    let nxt = nextSeatCcw(seat);
    for (let i = 0; i < 4; i++) {
      if (state.hands[nxt].length > 0) break;
      nxt = nextSeatCcw(nxt);
    }
    return {
      ok: true,
      state: {
        ...state,
        currentTurn: nxt,
        statusNoteAr: `${state.players[seat].name}: تمرير في تركس.`,
        statusNoteEn: `${state.players[seat].name} passed.`,
      },
      event: 'play',
    };
  }

  if (action.type === 'play_card') {
    if (state.phase !== 'playing') {
      return {ok: false, state, errorAr: 'المرحلة ليست اللعب.', errorEn: 'Not playing.'};
    }

    // Trex shedding play
    if (state.activeContract === 'trex') {
      const legal = getLegalTrexShedCards(state, seat);
      const chosen = findCard(legal, action.cardId);
      if (!chosen || chosen.suit === 'joker') {
        return {ok: false, state, errorAr: 'ورقة غير صالحة للتنزيل في التركس.', errorEn: 'Invalid Trex card.'};
      }
      const hands = [...state.hands] as SyrianTrexState['hands'];
      hands[seat] = removeCard(hands[seat], chosen.id);

      const trexBoard = {
        ...state.trexBoard,
        [chosen.suit]: {...state.trexBoard[chosen.suit]},
      };
      const lane = trexBoard[chosen.suit];
      if (chosen.rank !== 0) {
        if (lane.low === null || lane.high === null) {
          lane.low = 11;
          lane.high = 11;
        } else if (chosen.rank === lane.low - 1) {
          lane.low = chosen.rank;
        } else {
          lane.high = chosen.rank;
        }
      }

      const trexFinishOrder = [...state.trexFinishOrder];
      if (hands[seat].length === 0 && !trexFinishOrder.includes(seat)) {
        trexFinishOrder.push(seat);
      }

      const remainingPlayers = [0, 1, 2, 3].filter((s) => hands[s].length > 0);
      if (remainingPlayers.length <= 1) {
        for (const rem of remainingPlayers) {
          if (!trexFinishOrder.includes(rem)) trexFinishOrder.push(rem);
        }
        const finished = settleSyrianHand({
          ...state,
          hands,
          trexBoard,
          trexFinishOrder,
        });
        return {ok: true, state: finished, event: 'round_end'};
      }

      let nxt = nextSeatCcw(seat);
      for (let i = 0; i < 4; i++) {
        if (hands[nxt].length > 0) break;
        nxt = nextSeatCcw(nxt);
      }

      return {
        ok: true,
        state: {
          ...state,
          hands,
          trexBoard,
          trexFinishOrder,
          currentTurn: nxt,
          statusNoteAr: `نزّل ${state.players[seat].name} ورقة على طاولة التركس.`,
          statusNoteEn: `${state.players[seat].name} placed a card in Trex.`,
        },
        event: 'play',
      };
    }

    // Standard trick-taking negative contracts (lutoosh, dinari, banat, sheikh_kibbeh)
    const legal = getLegalSyrianTrickCards(state, seat);
    const chosen = findCard(legal, action.cardId);
    if (!chosen) {
      return {
        ok: false,
        state,
        errorAr: 'ورقة غير مسموحة — التزم بنوع اللطشة.',
        errorEn: 'Illegal card — must follow suit.',
      };
    }
    const hands = [...state.hands] as SyrianTrexState['hands'];
    hands[seat] = removeCard(hands[seat], chosen.id);
    const currentTrick = [...state.currentTrick, {seat, card: chosen}];

    if (currentTrick.length < 4) {
      return {
        ok: true,
        state: {
          ...state,
          hands,
          currentTrick,
          currentTurn: nextSeatCcw(seat),
        },
        event: 'play',
      };
    }

    // Trick complete — no trump in negative contracts
    const ledSuit = currentTrick[0].card.suit;
    let winner = currentTrick[0];
    for (let i = 1; i < currentTrick.length; i++) {
      if (currentTrick[i].card.suit === ledSuit && currentTrick[i].card.rank > winner.card.rank) {
        winner = currentTrick[i];
      }
    }

    const capturedTricks = state.capturedTricks.map((list, idx) =>
      idx === winner.seat ? [...list, currentTrick] : list
    ) as SyrianTrexState['capturedTricks'];

    const handDone = hands.every((h) => h.length === 0);
    const updated: SyrianTrexState = {
      ...state,
      hands,
      capturedTricks,
      currentTrick: [],
      lastCompletedTrick: {plays: currentTrick, winnerSeat: winner.seat},
      currentTurn: winner.seat,
      statusNoteAr: `أخذ ${state.players[winner.seat].name} اللطشة.`,
      statusNoteEn: `${state.players[winner.seat].name} captured the trick.`,
    };

    if (handDone) {
      return {ok: true, state: settleSyrianHand(updated), event: 'round_end'};
    }
    return {ok: true, state: updated, event: 'trick'};
  }

  return {ok: false, state, errorAr: 'إجراء غير معروف.', errorEn: 'Unknown action.'};
}

export function chooseSyrianTrexBotAction(
  state: SyrianTrexState,
  seat: number,
  difficulty: BotDifficulty = 'medium'
): SyrianTrexAction {
  const hand = state.hands[seat];

  if (state.phase === 'choose_contract') {
    const available = getAvailableContractsForKing(state);
    if (difficulty === 'easy') {
      return {type: 'choose_contract', contract: available[0]};
    }
    const diamondsCount = hand.filter((c) => c.suit === 'diamonds').length;
    const queensCount = hand.filter((c) => c.rank === 12).length;
    const hasKh = hand.some((c) => c.suit === 'hearts' && c.rank === 13);
    const jacksCount = hand.filter((c) => c.rank === 11).length;

    if (available.includes('trex') && jacksCount >= 2) {
      return {type: 'choose_contract', contract: 'trex'};
    }
    if (available.includes('sheikh_kibbeh') && !hasKh) {
      return {type: 'choose_contract', contract: 'sheikh_kibbeh'};
    }
    if (available.includes('dinari') && diamondsCount <= 2) {
      return {type: 'choose_contract', contract: 'dinari'};
    }
    if (available.includes('banat') && queensCount === 0) {
      return {type: 'choose_contract', contract: 'banat'};
    }
    return {type: 'choose_contract', contract: available[0]};
  }

  if (state.phase === 'double_cards') {
    const doublable = getDoublableCardsForSeat(state, seat);
    if (doublable.length > 0 && difficulty === 'hard') {
      const card = doublable[0];
      const suitCards = hand.filter((c) => c.suit === card.suit).length;
      if (suitCards >= 4) {
        return {type: 'double_card', cardId: card.id};
      }
    }
    return {type: 'double_card', cardId: null};
  }

  if (state.activeContract === 'trex') {
    const legal = getLegalTrexShedCards(state, seat);
    if (legal.length === 0) return {type: 'pass_trex'};
    // Prefer extreme ranks (A, K, 2, 3) to free middle cards, or Jack if needed
    const prioritized = [...legal].sort((a, b) => Math.abs(b.rank - 8) - Math.abs(a.rank - 8));
    return {type: 'play_card', cardId: prioritized[0].id};
  }

  const legal = getLegalSyrianTrickCards(state, seat);
  if (difficulty === 'easy') {
    return {type: 'play_card', cardId: legal[0].id};
  }

  // Negative contracts: dump dangerous high penalty cards when void, else play highest safe below winner
  if (state.currentTrick.length > 0) {
    const ledSuit = state.currentTrick[0].card.suit;
    const isVoid = !legal.some((c) => c.suit === ledSuit);
    if (isVoid) {
      const kh = legal.find((c) => c.suit === 'hearts' && c.rank === 13);
      if (kh && (state.activeContract === 'sheikh_kibbeh' || state.activeContract === 'lutoosh')) {
        return {type: 'play_card', cardId: kh.id};
      }
      const q = legal.find((c) => c.rank === 12);
      if (q && state.activeContract === 'banat') return {type: 'play_card', cardId: q.id};
      if (state.activeContract === 'dinari') {
        const highDiam = [...legal].filter((c) => c.suit === 'diamonds').sort((a, b) => b.rank - a.rank)[0];
        if (highDiam) return {type: 'play_card', cardId: highDiam.id};
      }
      const highest = [...legal].sort((a, b) => b.rank - a.rank)[0];
      return {type: 'play_card', cardId: highest.id};
    }
    // Follow suit: play highest card still under led winner, else lowest card
    const maxLedRank = Math.max(
      ...state.currentTrick.filter((p) => p.card.suit === ledSuit).map((p) => p.card.rank)
    );
    const under = legal.filter((c) => c.rank < maxLedRank).sort((a, b) => b.rank - a.rank);
    if (under.length > 0) return {type: 'play_card', cardId: under[0].id};
    return {type: 'play_card', cardId: [...legal].sort((a, b) => a.rank - b.rank)[0].id};
  }

  // Lead lowest card
  const safe = [...legal].sort((a, b) => a.rank - b.rank);
  return {type: 'play_card', cardId: safe[0].id};
}

export function redactSyrianTrexForViewer(
  state: SyrianTrexState,
  viewerSeat: number
): SyrianTrexViewerState {
  const {capturedTricks, hands, ...rest} = state;
  return {
    ...rest,
    hands: hands.map((hand, idx) =>
      idx === viewerSeat
        ? hand
        : hand.map((_, cardIdx) => ({hidden: true as const, id: `stx_${idx}_${cardIdx}`}))
    ) as SyrianTrexViewerState['hands'],
    capturedCounts: [
      capturedTricks[0].length,
      capturedTricks[1].length,
      capturedTricks[2].length,
      capturedTricks[3].length,
    ],
  };
}

export {SUITS};
