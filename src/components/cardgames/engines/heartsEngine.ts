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
  TrickPlay,
  VisibleOrHiddenCard,
} from '../types.ts';

export type HeartsPhase = 'passing' | 'playing' | 'round_end' | 'match_end';
export type PassDirection = 'left' | 'right' | 'across' | 'hold';

export interface HeartsState {
  phase: HeartsPhase;
  roundNumber: number;
  targetScore: number;
  passDirection: PassDirection;
  heartsBroken: boolean;
  trickNumber: number;
  currentTurn: number;
  players: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer];
  hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]];
  selectedPasses: [string[] | null, string[] | null, string[] | null, string[] | null];
  currentTrick: TrickPlay[];
  roundPoints: [number, number, number, number];
  lastCompletedTrick: {plays: TrickPlay[]; winnerSeat: number} | null;
  shotTheMoonSeat: number | null;
  winnerSeat: number | null;
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface HeartsViewerState extends Omit<HeartsState, 'hands' | 'selectedPasses'> {
  hands: [
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
  ];
  passedFlags: [boolean, boolean, boolean, boolean];
  myPassedIds: string[];
}

export type HeartsAction =
  | {type: 'pass_cards'; cardIds: string[]}
  | {type: 'play_card'; cardId: string}
  | {type: 'next_round'};

const PASS_CYCLE: readonly PassDirection[] = ['left', 'right', 'across', 'hold'];

function findTwoClubsSeat(hands: readonly PlayingCard[][]): number {
  for (let s = 0; s < 4; s++) {
    if (hands[s].some((c) => c.suit === 'clubs' && c.rank === 2)) return s;
  }
  return 0;
}

function dealHeartsHands(seed?: number): [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]] {
  const rng = seed !== undefined ? createSeededRng(seed) : undefined;
  const deck = shuffleCards(createStandardDeck({includeJokers: false, decks: 1, faceUp: true}), rng);
  return [
    sortHandBySuit(deck.slice(0, 13)),
    sortHandBySuit(deck.slice(13, 26)),
    sortHandBySuit(deck.slice(26, 39)),
    sortHandBySuit(deck.slice(39, 52)),
  ];
}

export function createHeartsGame(params?: {
  players?: CardSeatPlayer[];
  targetScore?: number;
  seed?: number;
}): HeartsState {
  const defaultPlayers: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer] = [
    {seat: 0, name: 'أنت', isBot: false, connected: true, score: 0},
    {seat: 1, name: 'ريان', isBot: true, connected: true, score: 0},
    {seat: 2, name: 'ندى', isBot: true, connected: true, score: 0},
    {seat: 3, name: 'طارق', isBot: true, connected: true, score: 0},
  ];
  const players = (params?.players?.length === 4 ? params.players : defaultPlayers).map((p) => ({
    ...p,
    score: 0,
  })) as HeartsState['players'];

  const hands = dealHeartsHands(params?.seed);
  const startSeat = findTwoClubsSeat(hands);

  return {
    phase: 'passing',
    roundNumber: 1,
    targetScore: params?.targetScore ?? 100,
    passDirection: 'left',
    heartsBroken: false,
    trickNumber: 1,
    currentTurn: startSeat,
    players,
    hands,
    selectedPasses: [null, null, null, null],
    currentTrick: [],
    roundPoints: [0, 0, 0, 0],
    lastCompletedTrick: null,
    shotTheMoonSeat: null,
    winnerSeat: null,
    statusNoteAr: 'اختر 3 أوراق لتمريرها إلى اللاعب على يسارك.',
    statusNoteEn: 'Select 3 cards to pass to the Left.',
  };
}

function getPassTargetSeat(seat: number, dir: PassDirection): number {
  if (dir === 'left') return (seat + 1) % 4;
  if (dir === 'right') return (seat + 3) % 4;
  if (dir === 'across') return (seat + 2) % 4;
  return seat;
}

export function getLegalHeartsCards(state: HeartsState, seat: number): PlayingCard[] {
  if (state.phase !== 'playing' || state.currentTurn !== seat) return [];
  const hand = state.hands[seat];

  if (state.trickNumber === 1 && state.currentTrick.length === 0) {
    const twoClubs = hand.find((c) => c.suit === 'clubs' && c.rank === 2);
    if (twoClubs) return [twoClubs];
  }

  if (state.currentTrick.length === 0) {
    if (state.heartsBroken) return hand;
    const nonHearts = hand.filter((c) => c.suit !== 'hearts');
    return nonHearts.length > 0 ? nonHearts : hand;
  }

  const ledSuit = state.currentTrick[0].card.suit;
  const matching = hand.filter((c) => c.suit === ledSuit);
  if (matching.length > 0) return matching;

  // Trick 1 restriction: cannot dump Hearts or Q♠ unless forced
  if (state.trickNumber === 1) {
    const safe = hand.filter(
      (c) => c.suit !== 'hearts' && !(c.suit === 'spades' && c.rank === 12)
    );
    if (safe.length > 0) return safe;
  }
  return hand;
}

function scoreHeartsCard(card: PlayingCard): number {
  if (card.suit === 'hearts') return 1;
  if (card.suit === 'spades' && card.rank === 12) return 13;
  return 0;
}

function settleHeartsRound(state: HeartsState): HeartsState {
  let pts = [...state.roundPoints] as [number, number, number, number];
  let shotMoonSeat: number | null = null;

  for (let s = 0; s < 4; s++) {
    if (pts[s] === 26) {
      shotMoonSeat = s;
      pts = [26, 26, 26, 26];
      pts[s] = 0;
      break;
    }
  }

  const players = state.players.map((p, idx) => ({
    ...p,
    score: p.score + pts[idx],
  })) as HeartsState['players'];

  const maxScore = Math.max(...players.map((p) => p.score));
  const matchEnded = maxScore >= state.targetScore;
  let winnerSeat: number | null = null;
  if (matchEnded) {
    winnerSeat = 0;
    for (let i = 1; i < 4; i++) {
      if (players[i].score < players[winnerSeat].score) winnerSeat = i;
    }
  }

  return {
    ...state,
    phase: matchEnded ? 'match_end' : 'round_end',
    roundPoints: pts,
    players,
    shotTheMoonSeat: shotMoonSeat,
    winnerSeat,
    statusNoteAr:
      shotMoonSeat !== null
        ? `ضرب القمر! ${players[shotMoonSeat].name} سجل 0 ومنح +26 للبقية.`
        : matchEnded
          ? `انتهت المباراة! الفائز بأقل نقاط: ${players[winnerSeat!].name}.`
          : `انتهت الجولة ${state.roundNumber}.`,
    statusNoteEn:
      shotMoonSeat !== null
        ? `Shot the Moon! ${players[shotMoonSeat].name} scored 0 and gave +26 to everyone else.`
        : matchEnded
          ? `Match over! Lowest score wins: ${players[winnerSeat!].name}.`
          : `Round ${state.roundNumber} finished.`,
  };
}

export function applyHeartsAction(
  state: HeartsState,
  seat: number,
  action: HeartsAction
): CardGameMoveResult<HeartsState> {
  if (action.type === 'next_round') {
    if (state.phase !== 'round_end') {
      return {ok: false, state, errorAr: 'الجولة لم تنتهِ.', errorEn: 'Round not ended.'};
    }
    const nextRound = state.roundNumber + 1;
    const passDirection = PASS_CYCLE[(nextRound - 1) % 4];
    const hands = dealHeartsHands();
    const twoClubsSeat = findTwoClubsSeat(hands);
    return {
      ok: true,
      state: {
        ...state,
        phase: passDirection === 'hold' ? 'playing' : 'passing',
        roundNumber: nextRound,
        passDirection,
        heartsBroken: false,
        trickNumber: 1,
        currentTurn: twoClubsSeat,
        hands,
        selectedPasses: [null, null, null, null],
        currentTrick: [],
        roundPoints: [0, 0, 0, 0],
        lastCompletedTrick: null,
        shotTheMoonSeat: null,
        statusNoteAr:
          passDirection === 'hold'
            ? `جولة ${nextRound} بدون تمرير — حامل 2♣ يبدأ.`
            : `جولة ${nextRound} — مرّر 3 أوراق (${passDirection}).`,
        statusNoteEn:
          passDirection === 'hold'
            ? `Round ${nextRound} (Hold — no pass). 2♣ leads.`
            : `Round ${nextRound} — pass 3 cards (${passDirection}).`,
      },
      event: 'deal',
    };
  }

  if (action.type === 'pass_cards') {
    if (state.phase !== 'passing' || state.passDirection === 'hold') {
      return {ok: false, state, errorAr: 'لا يوجد تمرير حالياً.', errorEn: 'Not in passing phase.'};
    }
    const uniqueIds = [...new Set(action.cardIds)];
    if (uniqueIds.length !== 3) {
      return {ok: false, state, errorAr: 'اختر 3 أوراق مختلفة.', errorEn: 'Pick exactly 3 unique cards.'};
    }
    const hand = state.hands[seat];
    for (const id of uniqueIds) {
      if (!findCard(hand, id)) {
        return {ok: false, state, errorAr: 'الورقة غير موجودة في يدك.', errorEn: 'Card not in hand.'};
      }
    }

    const selectedPasses = [...state.selectedPasses] as HeartsState['selectedPasses'];
    selectedPasses[seat] = uniqueIds;

    if (selectedPasses.every((p) => p !== null)) {
      const nextHands = state.hands.map((h) => [...h]) as HeartsState['hands'];
      for (let s = 0; s < 4; s++) {
        const passIds = selectedPasses[s]!;
        const target = getPassTargetSeat(s, state.passDirection);
        for (const id of passIds) {
          const card = findCard(nextHands[s], id)!;
          nextHands[s] = removeCard(nextHands[s], id);
          nextHands[target].push(card);
        }
      }
      for (let s = 0; s < 4; s++) {
        nextHands[s] = sortHandBySuit(nextHands[s]);
      }
      const starter = findTwoClubsSeat(nextHands);
      return {
        ok: true,
        state: {
          ...state,
          phase: 'playing',
          hands: nextHands,
          selectedPasses: [null, null, null, null],
          currentTurn: starter,
          statusNoteAr: `اكتمل التمرير! ${state.players[starter].name} يبدأ بـ 2♣.`,
          statusNoteEn: `Cards passed! ${state.players[starter].name} leads 2♣.`,
        },
        event: 'deal',
      };
    }

    return {ok: true, state: {...state, selectedPasses}, event: 'play'};
  }

  if (action.type === 'play_card') {
    if (state.phase !== 'playing' || seat !== state.currentTurn) {
      return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
    }
    const legal = getLegalHeartsCards(state, seat);
    const chosen = findCard(legal, action.cardId);
    if (!chosen) {
      return {ok: false, state, errorAr: 'ورقة غير قانونية.', errorEn: 'Illegal card.'};
    }

    const hands = [...state.hands] as HeartsState['hands'];
    hands[seat] = removeCard(hands[seat], chosen.id);
    const heartsBroken = state.heartsBroken || chosen.suit === 'hearts';
    const currentTrick = [...state.currentTrick, {seat, card: chosen}];

    if (currentTrick.length < 4) {
      return {
        ok: true,
        state: {
          ...state,
          hands,
          heartsBroken,
          currentTrick,
          currentTurn: (seat + 1) % 4,
        },
        event: 'play',
      };
    }

    const ledSuit = currentTrick[0].card.suit;
    let winner = currentTrick[0];
    let trickPts = 0;
    for (const play of currentTrick) {
      trickPts += scoreHeartsCard(play.card);
      if (play.card.suit === ledSuit && play.card.rank > winner.card.rank) {
        winner = play;
      }
    }

    const roundPoints = [...state.roundPoints] as [number, number, number, number];
    roundPoints[winner.seat] += trickPts;

    const handDone = hands.every((h) => h.length === 0);
    const updated: HeartsState = {
      ...state,
      hands,
      heartsBroken,
      roundPoints,
      currentTrick: [],
      trickNumber: state.trickNumber + 1,
      lastCompletedTrick: {plays: currentTrick, winnerSeat: winner.seat},
      currentTurn: winner.seat,
      statusNoteAr:
        trickPts > 0
          ? `أخذ ${state.players[winner.seat].name} اللطشة (+${trickPts} نقطة).`
          : `أخذ ${state.players[winner.seat].name} اللطشة.`,
      statusNoteEn:
        trickPts > 0
          ? `${state.players[winner.seat].name} won the trick (+${trickPts} pts).`
          : `${state.players[winner.seat].name} won the trick.`,
    };

    if (handDone) {
      return {ok: true, state: settleHeartsRound(updated), event: 'round_end'};
    }
    return {ok: true, state: updated, event: 'trick'};
  }

  return {ok: false, state, errorAr: 'إجراء غير صالح.', errorEn: 'Invalid action.'};
}

export function chooseHeartsBotAction(
  state: HeartsState,
  seat: number,
  difficulty: BotDifficulty = 'medium'
): HeartsAction {
  const hand = state.hands[seat];
  if (state.phase === 'passing') {
    // Pass highest dangerous cards (Q♠, high spades, high hearts)
    const ranked = [...hand].sort((a, b) => {
      const scoreCard = (c: PlayingCard) => {
        if (c.suit === 'spades' && c.rank === 12) return 100;
        if (c.suit === 'spades' && c.rank >= 13) return 85 + c.rank;
        if (c.suit === 'hearts') return 50 + c.rank;
        return c.rank;
      };
      return scoreCard(b) - scoreCard(a);
    });
    return {type: 'pass_cards', cardIds: ranked.slice(0, 3).map((c) => c.id)};
  }

  const legal = getLegalHeartsCards(state, seat);
  if (difficulty === 'easy') {
    return {type: 'play_card', cardId: legal[0].id};
  }

  if (state.currentTrick.length > 0) {
    const ledSuit = state.currentTrick[0].card.suit;
    const isVoid = !legal.some((c) => c.suit === ledSuit);
    if (isVoid) {
      const qSpades = legal.find((c) => c.suit === 'spades' && c.rank === 12);
      if (qSpades) return {type: 'play_card', cardId: qSpades.id};
      const highHeart = [...legal].filter((c) => c.suit === 'hearts').sort((a, b) => b.rank - a.rank)[0];
      if (highHeart) return {type: 'play_card', cardId: highHeart.id};
      const highCard = [...legal].sort((a, b) => b.rank - a.rank)[0];
      return {type: 'play_card', cardId: highCard.id};
    }
    const maxLed = Math.max(
      ...state.currentTrick.filter((p) => p.card.suit === ledSuit).map((p) => p.card.rank)
    );
    const safeUnder = legal.filter((c) => c.rank < maxLed).sort((a, b) => b.rank - a.rank);
    if (safeUnder.length > 0) return {type: 'play_card', cardId: safeUnder[0].id};
    // Avoid taking Q♠ if safe
    const noQ = legal.filter((c) => !(c.suit === 'spades' && c.rank === 12));
    const pool = noQ.length > 0 ? noQ : legal;
    return {type: 'play_card', cardId: [...pool].sort((a, b) => a.rank - b.rank)[0].id};
  }

  // Lead lowest card
  return {type: 'play_card', cardId: [...legal].sort((a, b) => a.rank - b.rank)[0].id};
}

export function redactHeartsForViewer(state: HeartsState, viewerSeat: number): HeartsViewerState {
  const {hands, selectedPasses, ...rest} = state;
  return {
    ...rest,
    hands: hands.map((hand, idx) =>
      idx === viewerSeat
        ? hand
        : hand.map((_, cardIdx) => ({hidden: true as const, id: `hrt_${idx}_${cardIdx}`}))
    ) as HeartsViewerState['hands'],
    passedFlags: [
      selectedPasses[0] !== null,
      selectedPasses[1] !== null,
      selectedPasses[2] !== null,
      selectedPasses[3] !== null,
    ],
    myPassedIds: selectedPasses[viewerSeat] ?? [],
  };
}
