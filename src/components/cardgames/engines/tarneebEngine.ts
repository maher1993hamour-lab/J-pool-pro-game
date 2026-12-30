import {TARNEEB_VARIANT_BY_ID} from '../catalog.ts';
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
  TarneebVariant,
  TrickPlay,
  VisibleOrHiddenCard,
} from '../types.ts';

export type TarneebPhase =
  | 'bidding'
  | 'choose_trump'
  | 'double_phase' // Egyptian Contre/Redouble or Saudi Double
  | 'playing'
  | 'round_end'
  | 'match_end';

export interface TarneebRoundSummary {
  roundNumber: number;
  variant: TarneebVariant;
  trumpSuit: Suit;
  biddingSeat: number;
  highestBid: number;
  multiplier: 1 | 2 | 4;
  teamATricks: number;
  teamBTricks: number;
  playerTricks: [number, number, number, number];
  individualBids: [number | null, number | null, number | null, number | null];
  scoreDeltas: [number, number, number, number];
  noteAr: string;
  noteEn: string;
}

export interface TarneebState {
  variant: TarneebVariant;
  phase: TarneebPhase;
  roundNumber: number;
  dealerSeat: number;
  currentTurn: number;
  players: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer];
  hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]];
  // Partnership scores for classic/egyptian/jordanian/saudi ([0] = Team A [0,2], [1] = Team B [1,3])
  teamScores: [number, number];
  // Individual scores (used directly in Syrian 41)
  individualScores: [number, number, number, number];
  bids: [number | null, number | null, number | null, number | null];
  passed: [boolean, boolean, boolean, boolean];
  highestBid: number;
  highestBidder: number | null;
  trumpSuit: Suit | null;
  multiplier: 1 | 2 | 4; // 1 normal, 2 double/contre, 4 redouble
  doublePromptStep: 'defense' | 'offense' | 'done';
  tricksWon: [number, number, number, number];
  currentTrick: TrickPlay[];
  lastCompletedTrick: {plays: TrickPlay[]; winnerSeat: number} | null;
  winnerLabelAr: string | null;
  winnerLabelEn: string | null;
  lastSummary: TarneebRoundSummary | null;
  redealCount: number;
  statusNoteAr: string;
  statusNoteEn: string;
}

export interface TarneebViewerState extends Omit<TarneebState, 'hands'> {
  hands: [
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
    VisibleOrHiddenCard[],
  ];
}

export type TarneebAction =
  | {type: 'bid'; amount: number} // amount = 0 for pass (only when variant permits passing)
  | {type: 'choose_trump'; suit: Suit}
  | {type: 'double_decision'; decision: 'pass' | 'double' | 'redouble'}
  | {type: 'play_card'; cardId: string}
  | {type: 'next_round'};

function nextSeat(seat: number, direction: 'cw' | 'ccw'): number {
  return direction === 'cw' ? (seat + 1) % 4 : (seat + 3) % 4;
}

function honorPointsForJordanian(hand: readonly PlayingCard[]): number {
  let pts = 0;
  for (const c of hand) {
    if (c.rank === 14) pts += 4;
    else if (c.rank === 13) pts += 3;
    else if (c.rank === 12) pts += 2;
    else if (c.rank === 11) pts += 1;
  }
  return pts;
}

function dealTarneebHands(
  variant: TarneebVariant,
  seed?: number
): {hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]]; redealCount: number} {
  const profile = TARNEEB_VARIANT_BY_ID[variant];
  let redealCount = 0;
  for (let attempt = 0; attempt < 15; attempt++) {
    const rng = seed !== undefined ? createSeededRng(seed + attempt * 997) : undefined;
    const deck = shuffleCards(createStandardDeck({includeJokers: false, decks: 1, faceUp: true}), rng);
    const hands: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]] = [
      sortHandBySuit(deck.slice(0, 13)),
      sortHandBySuit(deck.slice(13, 26)),
      sortHandBySuit(deck.slice(26, 39)),
      sortHandBySuit(deck.slice(39, 52)),
    ];
    if (profile.weakHandRedeal && hands.some((h) => honorPointsForJordanian(h) < 4)) {
      redealCount += 1;
      continue;
    }
    return {hands, redealCount};
  }
  const deck = shuffleCards(createStandardDeck({includeJokers: false, decks: 1, faceUp: true}));
  return {
    hands: [
      sortHandBySuit(deck.slice(0, 13)),
      sortHandBySuit(deck.slice(13, 26)),
      sortHandBySuit(deck.slice(26, 39)),
      sortHandBySuit(deck.slice(39, 52)),
    ],
    redealCount,
  };
}

export function createTarneebGame(params: {
  variant: TarneebVariant;
  players?: CardSeatPlayer[];
  seed?: number;
}): TarneebState {
  const profile = TARNEEB_VARIANT_BY_ID[params.variant];
  const defaultPlayers: [CardSeatPlayer, CardSeatPlayer, CardSeatPlayer, CardSeatPlayer] = [
    {seat: 0, name: 'أنت', isBot: false, connected: true, score: 0},
    {seat: 1, name: 'خصم 1', isBot: true, connected: true, score: 0},
    {seat: 2, name: profile.biddingType === 'individual_41' ? 'منافس 2' : 'شريكك', isBot: true, connected: true, score: 0},
    {seat: 3, name: 'خصم 3', isBot: true, connected: true, score: 0},
  ];
  const players = (params.players?.length === 4 ? params.players : defaultPlayers) as [
    CardSeatPlayer,
    CardSeatPlayer,
    CardSeatPlayer,
    CardSeatPlayer,
  ];
  const dealerSeat = 3;
  const firstTurn = nextSeat(dealerSeat, profile.dealDirection);
  const {hands, redealCount} = dealTarneebHands(params.variant, params.seed);

  return {
    variant: params.variant,
    phase: 'bidding',
    roundNumber: 1,
    dealerSeat,
    currentTurn: firstTurn,
    players: players.map((p) => ({...p, score: 0})) as TarneebState['players'],
    hands,
    teamScores: [0, 0],
    individualScores: [0, 0, 0, 0],
    bids: [null, null, null, null],
    passed: [false, false, false, false],
    highestBid: 0,
    highestBidder: null,
    trumpSuit: null,
    multiplier: 1,
    doublePromptStep: 'done',
    tricksWon: [0, 0, 0, 0],
    currentTrick: [],
    lastCompletedTrick: null,
    winnerLabelAr: null,
    winnerLabelEn: null,
    lastSummary: null,
    redealCount,
    statusNoteAr:
      redealCount > 0
        ? `تم كسر الورق لضعف اليد وإعادة التوزيع (${profile.nameAr}). ابدأ المزايدة!`
        : `بدأت المزايدة في ${profile.nameAr}.`,
    statusNoteEn:
      redealCount > 0
        ? `Weak hand redeal triggered (${profile.nameEn}). Start bidding!`
        : `Bidding started in ${profile.nameEn}.`,
  };
}

function startNewTarneebHand(state: TarneebState, sameDealer = false, seed?: number): TarneebState {
  const profile = TARNEEB_VARIANT_BY_ID[state.variant];
  const dealerSeat = sameDealer ? state.dealerSeat : nextSeat(state.dealerSeat, profile.dealDirection);
  const firstTurn = nextSeat(dealerSeat, profile.dealDirection);
  const {hands, redealCount} = dealTarneebHands(state.variant, seed);

  return {
    ...state,
    phase: 'bidding',
    roundNumber: sameDealer ? state.roundNumber : state.roundNumber + 1,
    dealerSeat,
    currentTurn: firstTurn,
    hands,
    bids: [null, null, null, null],
    passed: [false, false, false, false],
    highestBid: 0,
    highestBidder: null,
    trumpSuit: null,
    multiplier: 1,
    doublePromptStep: 'done',
    tricksWon: [0, 0, 0, 0],
    currentTrick: [],
    lastCompletedTrick: null,
    redealCount: state.redealCount + redealCount + (sameDealer ? 1 : 0),
    statusNoteAr: sameDealer
      ? `تمت إعادة التوزيع (${profile.nameAr}).`
      : `جولة ${state.roundNumber + 1} — بدأت المزايدة.`,
    statusNoteEn: sameDealer
      ? `Hand redealt (${profile.nameEn}).`
      : `Round ${state.roundNumber + 1} — Bidding open.`,
  };
}

export function getLegalTarneebBids(state: TarneebState, seat: number): number[] {
  if (state.phase !== 'bidding' || state.currentTurn !== seat) return [];
  const profile = TARNEEB_VARIANT_BY_ID[state.variant];

  if (profile.biddingType === 'individual_41') {
    // Syrian 41: each player picks 2..13 independently (no pass).
    const out: number[] = [];
    for (let b = 2; b <= 13; b++) out.push(b);
    return out;
  }

  // Team 7..13 bidding
  const passCount = state.passed.filter(Boolean).length;
  const minBid = Math.max(7, state.highestBid + 1);
  const out: number[] = [];
  // Saudi rule: if first 3 passed and no one bid, dealer is forced to bid 7+
  const canPass = !(profile.forcedDealerSeven && passCount === 3 && state.highestBidder === null);
  if (canPass) out.push(0); // 0 = Pass
  for (let b = minBid; b <= 13; b++) out.push(b);
  return out;
}

export function getLegalTarneebCards(state: TarneebState, seat: number): PlayingCard[] {
  if (state.phase !== 'playing' || state.currentTurn !== seat) return [];
  const hand = state.hands[seat];
  if (state.currentTrick.length === 0) return hand;
  const ledSuit = state.currentTrick[0].card.suit;
  const matching = hand.filter((c) => c.suit === ledSuit);
  return matching.length > 0 ? matching : hand;
}

function resolveTrickWinner(plays: readonly TrickPlay[], trumpSuit: Suit | null): number {
  const ledSuit = plays[0].card.suit;
  let winner = plays[0];
  for (let i = 1; i < plays.length; i++) {
    const p = plays[i];
    const wIsTrump = trumpSuit !== null && winner.card.suit === trumpSuit;
    const pIsTrump = trumpSuit !== null && p.card.suit === trumpSuit;
    if (pIsTrump && !wIsTrump) {
      winner = p;
    } else if (pIsTrump && wIsTrump) {
      if (p.card.rank > winner.card.rank) winner = p;
    } else if (!wIsTrump && p.card.suit === ledSuit && p.card.rank > winner.card.rank) {
      winner = p;
    }
  }
  return winner.seat;
}

function settleTarneebRound(state: TarneebState): TarneebState {
  const profile = TARNEEB_VARIANT_BY_ID[state.variant];
  const tricks = state.tricksWon;
  const teamATricks = tricks[0] + tricks[2];
  const teamBTricks = tricks[1] + tricks[3];
  const trump = state.trumpSuit ?? 'spades';
  const bidder = state.highestBidder ?? 0;
  const bid = state.highestBid || 7;
  const mult = state.multiplier;

  let teamScores: [number, number] = [...state.teamScores] as [number, number];
  let individualScores: [number, number, number, number] = [...state.individualScores] as [
    number,
    number,
    number,
    number,
  ];
  let scoreDeltas: [number, number, number, number] = [0, 0, 0, 0];
  let noteAr = '';
  let noteEn = '';

  if (state.variant === 'syrian') {
    // Syrian 41: individual scoring per seat
    for (let s = 0; s < 4; s++) {
      const target = state.bids[s] ?? 2;
      const won = tricks[s];
      const delta = won >= target ? target : -target;
      scoreDeltas[s] = delta;
      individualScores[s] += delta;
    }
    const maxInd = Math.max(...individualScores);
    const minInd = Math.min(...individualScores);
    const players = state.players.map((p, idx) => ({
      ...p,
      score: individualScores[idx],
    })) as TarneebState['players'];

    const reached41 = maxInd >= 41;
    let winnerSeat = 0;
    if (reached41) {
      for (let i = 1; i < 4; i++) {
        if (individualScores[i] > individualScores[winnerSeat]) winnerSeat = i;
      }
    }
    void minInd;

    noteAr = `انتهت الجولة (طرنيب سوري 41): النقاط ${scoreDeltas.map((d) => (d >= 0 ? `+${d}` : `${d}`)).join(' / ')}.`;
    noteEn = `Syrian 41 round settled: ${scoreDeltas.map((d) => (d >= 0 ? `+${d}` : `${d}`)).join(' / ')}.`;

    const summary: TarneebRoundSummary = {
      roundNumber: state.roundNumber,
      variant: state.variant,
      trumpSuit: trump,
      biddingSeat: bidder,
      highestBid: bid,
      multiplier: mult,
      teamATricks,
      teamBTricks,
      playerTricks: [...tricks] as [number, number, number, number],
      individualBids: [...state.bids] as TarneebState['bids'],
      scoreDeltas,
      noteAr,
      noteEn,
    };

    return {
      ...state,
      phase: reached41 ? 'match_end' : 'round_end',
      players,
      individualScores,
      winnerLabelAr: reached41 ? `الفائز: ${players[winnerSeat].name} (${individualScores[winnerSeat]} نقطة)` : null,
      winnerLabelEn: reached41 ? `Winner: ${players[winnerSeat].name} (${individualScores[winnerSeat]} pts)` : null,
      lastSummary: summary,
      statusNoteAr: noteAr,
      statusNoteEn: noteEn,
    };
  }

  // Partnership variants: classic, egyptian, jordanian, saudi
  const bidderTeam: 0 | 1 = bidder === 0 || bidder === 2 ? 0 : 1;
  const defTeam: 0 | 1 = bidderTeam === 0 ? 1 : 0;
  const bidderTricks = bidderTeam === 0 ? teamATricks : teamBTricks;
  const defTricks = bidderTeam === 0 ? teamBTricks : teamATricks;
  const made = bidderTricks >= bid;

  let bidDelta = 0;
  let defDelta = 0;

  if (state.variant === 'classic') {
    if (made) {
      bidDelta = bid === 13 ? 26 : bidderTricks;
      defDelta = 0;
    } else {
      bidDelta = -bid;
      defDelta = defTricks;
    }
  } else if (state.variant === 'egyptian') {
    if (made) {
      bidDelta = (bid === 13 ? 16 : bidderTricks) * mult;
      defDelta = 0;
    } else {
      bidDelta = -bid * mult;
      defDelta = defTricks * mult;
    }
  } else if (state.variant === 'jordanian') {
    if (made) {
      if (bid === 13) bidDelta = 26;
      else if (bid >= 10) bidDelta = bid * 2;
      else bidDelta = bidderTricks;
      defDelta = 0;
    } else {
      if (bid === 13) bidDelta = -26;
      else if (bid >= 10) bidDelta = -bid * 2;
      else bidDelta = -bid;
      defDelta = defTricks;
    }
  } else if (state.variant === 'saudi') {
    if (made) {
      bidDelta = (bid === 13 ? 26 : bid) * mult;
      defDelta = 0;
    } else {
      bidDelta = -bid * mult;
      defDelta = defTricks * mult;
    }
  }

  teamScores[bidderTeam] += bidDelta;
  teamScores[defTeam] += defDelta;
  scoreDeltas = [
    teamScores[0] - state.teamScores[0],
    teamScores[1] - state.teamScores[1],
    teamScores[0] - state.teamScores[0],
    teamScores[1] - state.teamScores[1],
  ];

  const players = state.players.map((p, idx) => ({
    ...p,
    score: idx === 0 || idx === 2 ? teamScores[0] : teamScores[1],
  })) as TarneebState['players'];

  const matchEnded =
    teamScores[0] >= profile.targetScore || teamScores[1] >= profile.targetScore;
  const teamAWon = teamScores[0] >= teamScores[1];

  noteAr = made
    ? `نجح ${bidderTeam === 0 ? 'فريقكم' : 'الفريق المنافس'} بتحقيق طلب ${bid} (أخذ ${bidderTricks} لطشة) وسجّل +${bidDelta}.`
    : `سقط طلب ${bid} (أخذ ${bidderTricks} لطشة): ${bidDelta} للفريق الطالب و+${defDelta} للمدافعين.`;
  noteEn = made
    ? `${bidderTeam === 0 ? 'Your team' : 'Opponents'} made bid ${bid} (${bidderTricks} tricks): +${bidDelta}.`
    : `Bid ${bid} failed (${bidderTricks} tricks): ${bidDelta} to bidders, +${defDelta} to defenders.`;

  const summary: TarneebRoundSummary = {
    roundNumber: state.roundNumber,
    variant: state.variant,
    trumpSuit: trump,
    biddingSeat: bidder,
    highestBid: bid,
    multiplier: mult,
    teamATricks,
    teamBTricks,
    playerTricks: [...tricks] as [number, number, number, number],
    individualBids: [...state.bids] as TarneebState['bids'],
    scoreDeltas,
    noteAr,
    noteEn,
  };

  return {
    ...state,
    phase: matchEnded ? 'match_end' : 'round_end',
    players,
    teamScores,
    winnerLabelAr: matchEnded
      ? teamAWon
        ? `فاز فريقكم (${teamScores[0]} مقابل ${teamScores[1]})`
        : `فاز الفريق المنافس (${teamScores[1]} مقابل ${teamScores[0]})`
      : null,
    winnerLabelEn: matchEnded
      ? teamAWon
        ? `Your Team Wins (${teamScores[0]} – ${teamScores[1]})`
        : `Opponents Win (${teamScores[1]} – ${teamScores[0]})`
      : null,
    lastSummary: summary,
    statusNoteAr: noteAr,
    statusNoteEn: noteEn,
  };
}

export function applyTarneebAction(
  state: TarneebState,
  seat: number,
  action: TarneebAction
): CardGameMoveResult<TarneebState> {
  const profile = TARNEEB_VARIANT_BY_ID[state.variant];

  if (action.type === 'next_round') {
    if (state.phase !== 'round_end') {
      return {ok: false, state, errorAr: 'الجولة لم تنتهِ بعد.', errorEn: 'Round is not finished.'};
    }
    return {ok: true, state: startNewTarneebHand(state, false), event: 'deal'};
  }

  if (seat !== state.currentTurn) {
    return {ok: false, state, errorAr: 'ليس دورك الآن.', errorEn: 'Not your turn.'};
  }

  if (action.type === 'bid') {
    const legal = getLegalTarneebBids(state, seat);
    if (!legal.includes(action.amount)) {
      return {ok: false, state, errorAr: 'طلب غير قانوني.', errorEn: 'Invalid bid.'};
    }

    const bids = [...state.bids] as TarneebState['bids'];
    const passed = [...state.passed] as TarneebState['passed'];

    if (profile.biddingType === 'individual_41') {
      bids[seat] = action.amount;
      let highestBid = state.highestBid;
      let highestBidder = state.highestBidder;
      if (action.amount > highestBid || highestBidder === null) {
        highestBid = action.amount;
        highestBidder = seat;
      }
      const allBid = bids.every((b) => b !== null);
      if (allBid) {
        const sum = bids.reduce<number>((acc, b) => acc + (b ?? 0), 0);
        const minSum = state.individualScores.some((s) => s >= 30) ? 12 : 11;
        if (sum < minSum) {
          const redealt = startNewTarneebHand(state, true);
          return {
            ok: true,
            state: {
              ...redealt,
              statusNoteAr: `مجموع الطلبات ${sum} أقل من الحد الأدنى (${minSum}) — أُعيد توزيع الورق.`,
              statusNoteEn: `Total bids ${sum} below ${minSum} — hand redealt.`,
            },
            event: 'redeal',
          };
        }
        return {
          ok: true,
          state: {
            ...state,
            bids,
            highestBid,
            highestBidder,
            phase: 'choose_trump',
            currentTurn: highestBidder!,
            statusNoteAr: `أعلى طلب (${highestBid}) يختار نوع الطرنيب.`,
            statusNoteEn: `Highest bidder (${highestBid}) picks Trump suit.`,
          },
          event: 'bid',
        };
      }
      return {
        ok: true,
        state: {
          ...state,
          bids,
          highestBid,
          highestBidder,
          currentTurn: nextSeat(seat, profile.dealDirection),
          statusNoteAr: `طلب ${state.players[seat].name}: ${action.amount} لطوش.`,
          statusNoteEn: `${state.players[seat].name} bid ${action.amount}.`,
        },
        event: 'bid',
      };
    }

    // Standard partnership 7..13 bidding
    let highestBid = state.highestBid;
    let highestBidder = state.highestBidder;
    if (action.amount === 0) {
      passed[seat] = true;
    } else {
      bids[seat] = action.amount;
      highestBid = action.amount;
      highestBidder = seat;
    }

    const doneCount = passed.filter(Boolean).length;
    const allPass = doneCount === 4 && highestBidder === null;
    if (allPass) {
      const redealt = startNewTarneebHand(state, true);
      return {
        ok: true,
        state: {
          ...redealt,
          statusNoteAr: 'مرّر الجميع — تمت إعادة التوزيع.',
          statusNoteEn: 'All passed — hand redealt.',
        },
        event: 'redeal',
      };
    }

    const biddingFinished =
      highestBid === 13 ||
      (highestBidder !== null && doneCount === 3);

    if (biddingFinished && highestBidder !== null) {
      return {
        ok: true,
        state: {
          ...state,
          bids,
          passed,
          highestBid,
          highestBidder,
          phase: 'choose_trump',
          currentTurn: highestBidder,
          statusNoteAr: `فاز ${state.players[highestBidder].name} بالطلب (${highestBid}) — يختار الطرنيب الآن.`,
          statusNoteEn: `${state.players[highestBidder].name} won bid ${highestBid} — choose Trump.`,
        },
        event: 'bid',
      };
    }

    // Find next non-passed seat
    let nxt = nextSeat(seat, profile.dealDirection);
    for (let i = 0; i < 4; i++) {
      if (!passed[nxt] && nxt !== highestBidder) break;
      if (!passed[nxt] && doneCount < 3) break;
      nxt = nextSeat(nxt, profile.dealDirection);
    }

    return {
      ok: true,
      state: {
        ...state,
        bids,
        passed,
        highestBid,
        highestBidder,
        currentTurn: nxt,
        statusNoteAr:
          action.amount === 0
            ? `${state.players[seat].name}: بس / تمرير.`
            : `${state.players[seat].name} طلب ${action.amount}.`,
        statusNoteEn:
          action.amount === 0
            ? `${state.players[seat].name} passed.`
            : `${state.players[seat].name} bid ${action.amount}.`,
      },
      event: 'bid',
    };
  }

  if (action.type === 'choose_trump') {
    if (state.phase !== 'choose_trump' || seat !== state.highestBidder) {
      return {ok: false, state, errorAr: 'لا يمكنك اختيار الحكم الآن.', errorEn: 'Cannot choose trump now.'};
    }
    if (profile.supportsDouble) {
      const defSeat = nextSeat(seat, profile.dealDirection);
      return {
        ok: true,
        state: {
          ...state,
          trumpSuit: action.suit,
          phase: 'double_phase',
          doublePromptStep: 'defense',
          currentTurn: defSeat,
          statusNoteAr: `الطرنيب: ${action.suit}. هل يعلن المدافعون تدبيل (كونترا ×2)؟`,
          statusNoteEn: `Trump chosen. Defenders may Double (×2) or pass.`,
        },
        event: 'bid',
      };
    }
    return {
      ok: true,
      state: {
        ...state,
        trumpSuit: action.suit,
        phase: 'playing',
        currentTurn: seat,
        statusNoteAr: `بدء اللعب — الفائز بالطلب يبدأ أول ورقة.`,
        statusNoteEn: `Play begins — highest bidder leads.`,
      },
      event: 'bid',
    };
  }

  if (action.type === 'double_decision') {
    if (state.phase !== 'double_phase' || !profile.supportsDouble) {
      return {ok: false, state, errorAr: 'لا توجد مرحلة تدبيل حالياً.', errorEn: 'Not in double phase.'};
    }
    const bidder = state.highestBidder ?? 0;
    if (state.doublePromptStep === 'defense') {
      if (action.decision === 'double') {
        if (profile.supportsRedouble) {
          return {
            ok: true,
            state: {
              ...state,
              multiplier: 2,
              doublePromptStep: 'offense',
              currentTurn: bidder,
              statusNoteAr: 'أُعلِنَت الكونترا (×2)! هل يردّ الطالب بـ ريكو (×4)؟',
              statusNoteEn: 'Contre (×2) called! Bidder may Redouble (×4) or start.',
            },
            event: 'bid',
          };
        }
        return {
          ok: true,
          state: {
            ...state,
            multiplier: 2,
            phase: 'playing',
            doublePromptStep: 'done',
            currentTurn: bidder,
            statusNoteAr: 'تم التدبيل (×2)! يبدأ اللعب الآن.',
            statusNoteEn: 'Doubled (×2)! Play begins.',
          },
          event: 'bid',
        };
      }
      return {
        ok: true,
        state: {
          ...state,
          phase: 'playing',
          doublePromptStep: 'done',
          currentTurn: bidder,
          statusNoteAr: 'بدون تدبيل — يبدأ اللعب الآن.',
          statusNoteEn: 'No double — play begins.',
        },
        event: 'play',
      };
    }
    if (state.doublePromptStep === 'offense') {
      const nextMult: 2 | 4 = action.decision === 'redouble' && profile.supportsRedouble ? 4 : 2;
      return {
        ok: true,
        state: {
          ...state,
          multiplier: nextMult,
          phase: 'playing',
          doublePromptStep: 'done',
          currentTurn: bidder,
          statusNoteAr: nextMult === 4 ? 'ريكو (×4)! اللعب حاسم الآن.' : 'بدء اللعب على الكونترا (×2).',
          statusNoteEn: nextMult === 4 ? 'Redouble (×4)! Play begins.' : 'Playing on Contre (×2).',
        },
        event: 'bid',
      };
    }
  }

  if (action.type === 'play_card') {
    if (state.phase !== 'playing') {
      return {ok: false, state, errorAr: 'المرحلة الحالية ليست اللعب.', errorEn: 'Not in play phase.'};
    }
    const legal = getLegalTarneebCards(state, seat);
    const chosen = findCard(legal, action.cardId);
    if (!chosen) {
      return {
        ok: false,
        state,
        errorAr: 'ورقة غير مسموحة — يجب متابعة نوع اللطشة إن وجد.',
        errorEn: 'Illegal card — you must follow the led suit.',
      };
    }

    const hands = [...state.hands] as TarneebState['hands'];
    hands[seat] = removeCard(hands[seat], chosen.id);
    const currentTrick = [...state.currentTrick, {seat, card: chosen}];

    if (currentTrick.length < 4) {
      return {
        ok: true,
        state: {
          ...state,
          hands,
          currentTrick,
          currentTurn: nextSeat(seat, profile.dealDirection),
        },
        event: 'play',
      };
    }

    // Complete 4-card trick
    const winnerSeat = resolveTrickWinner(currentTrick, state.trumpSuit);
    const tricksWon = [...state.tricksWon] as TarneebState['tricksWon'];
    tricksWon[winnerSeat] += 1;

    const handFinished = hands.every((h) => h.length === 0);
    const updated: TarneebState = {
      ...state,
      hands,
      tricksWon,
      currentTrick: [],
      lastCompletedTrick: {plays: currentTrick, winnerSeat},
      currentTurn: winnerSeat,
      statusNoteAr: `فاز ${state.players[winnerSeat].name} باللطشة.`,
      statusNoteEn: `${state.players[winnerSeat].name} won the trick.`,
    };

    if (handFinished) {
      return {ok: true, state: settleTarneebRound(updated), event: 'round_end'};
    }
    return {ok: true, state: updated, event: 'trick'};
  }

  return {ok: false, state, errorAr: 'إجراء غير مدعوم.', errorEn: 'Unsupported action.'};
}

function evaluateHandSuitStrength(hand: readonly PlayingCard[]): {bestSuit: Suit; estimatedTricks: number} {
  let bestSuit: Suit = 'spades';
  let bestScore = -1;
  let totalEst = 1.5;

  for (const suit of SUITS) {
    const cards = hand.filter((c) => c.suit === suit);
    let score = cards.length * 1.4;
    for (const c of cards) {
      if (c.rank === 14) {
        score += 3;
        totalEst += 0.9;
      } else if (c.rank === 13) {
        score += 2.2;
        totalEst += 0.7;
      } else if (c.rank === 12) {
        score += 1.4;
        totalEst += 0.45;
      } else if (c.rank === 11) {
        score += 0.8;
        totalEst += 0.25;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestSuit = suit;
    }
  }
  const trumpBonus = Math.max(0, hand.filter((c) => c.suit === bestSuit).length - 3) * 0.65;
  return {
    bestSuit,
    estimatedTricks: Math.min(13, Math.max(2, Math.round(totalEst + trumpBonus))),
  };
}

export function chooseTarneebBotAction(
  state: TarneebState,
  seat: number,
  difficulty: BotDifficulty = 'medium'
): TarneebAction {
  const hand = state.hands[seat];
  const {bestSuit, estimatedTricks} = evaluateHandSuitStrength(hand);
  const profile = TARNEEB_VARIANT_BY_ID[state.variant];

  if (state.phase === 'bidding') {
    const legal = getLegalTarneebBids(state, seat);
    if (profile.biddingType === 'individual_41') {
      const target = Math.min(9, Math.max(2, estimatedTricks - 1));
      return {type: 'bid', amount: legal.includes(target) ? target : legal[0]};
    }
    const maxSafe = difficulty === 'hard' ? Math.min(11, estimatedTricks + 2) : Math.min(10, estimatedTricks + 2);
    const desired = legal.filter((b) => b >= 7 && b <= maxSafe);
    if (desired.length > 0 && (state.highestBid === 0 || desired[0] <= maxSafe)) {
      return {type: 'bid', amount: desired[0]};
    }
    return {type: 'bid', amount: legal.includes(0) ? 0 : legal[0]};
  }

  if (state.phase === 'choose_trump') {
    return {type: 'choose_trump', suit: bestSuit};
  }

  if (state.phase === 'double_phase') {
    if (state.doublePromptStep === 'defense') {
      const shouldDouble = difficulty === 'hard' && estimatedTricks >= 5 && state.highestBid >= 9;
      return {type: 'double_decision', decision: shouldDouble ? 'double' : 'pass'};
    }
    return {type: 'double_decision', decision: estimatedTricks >= 6 ? 'redouble' : 'pass'};
  }

  const legal = getLegalTarneebCards(state, seat);
  if (difficulty === 'easy') {
    return {type: 'play_card', cardId: legal[0].id};
  }

  const trump = state.trumpSuit;
  const sortedAsc = [...legal].sort((a, b) => a.rank - b.rank);
  const sortedDesc = [...legal].sort((a, b) => b.rank - a.rank);

  if (state.currentTrick.length === 0) {
    // Lead highest non-trump Ace/King or lowest safe card
    const ace = sortedDesc.find((c) => c.rank === 14 && c.suit !== trump);
    if (ace) return {type: 'play_card', cardId: ace.id};
    const nonTrump = sortedAsc.filter((c) => c.suit !== trump);
    return {type: 'play_card', cardId: (nonTrump[0] ?? sortedAsc[0]).id};
  }

  // Check if partner (in partnership variants) is currently winning
  const currentWinnerSeat = resolveTrickWinner(state.currentTrick, trump);
  const isPartnership = profile.biddingType === 'team_7_13';
  const partnerWinning = isPartnership && (currentWinnerSeat % 2 === seat % 2);
  if (partnerWinning) {
    return {type: 'play_card', cardId: sortedAsc[0].id};
  }

  // Try to beat current winner cheaply
  for (const cand of sortedAsc) {
    const testWinner = resolveTrickWinner([...state.currentTrick, {seat, card: cand}], trump);
    if (testWinner === seat) {
      return {type: 'play_card', cardId: cand.id};
    }
  }
  return {type: 'play_card', cardId: sortedAsc[0].id};
}

export function redactTarneebForViewer(state: TarneebState, viewerSeat: number): TarneebViewerState {
  return {
    ...state,
    hands: state.hands.map((hand, idx) =>
      idx === viewerSeat
        ? hand
        : hand.map((_, cardIdx) => ({hidden: true as const, id: `h_${idx}_${cardIdx}`}))
    ) as TarneebViewerState['hands'],
  };
}
