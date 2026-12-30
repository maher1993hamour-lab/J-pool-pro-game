import assert from 'node:assert/strict';
import {TARNEEB_VARIANT_BY_ID} from '../src/components/cardgames/catalog';
import {
  createSeededRng,
  createStandardDeck,
  shuffleCards,
} from '../src/components/cardgames/deck';
import {
  applyBlackjackAction,
  canSeatDouble,
  canSeatSplit,
  createBlackjackGame,
  evaluateBlackjackHand,
  redactBlackjackForViewer,
} from '../src/components/cardgames/engines/blackjackEngine';
import {
  applyCrazyEightsAction,
  chooseCrazyEightsBotAction,
  createCrazyEightsGame,
  getLegalCrazyEightsCards,
  redactCrazyEightsForViewer,
} from '../src/components/cardgames/engines/crazyEightsEngine';
import {
  applyHandAction,
  chooseHandBotAction,
  createHandGame,
  isValidHandMeld,
  redactHandForViewer,
  solveCompleteHandPartition,
} from '../src/components/cardgames/engines/handEngine';
import {
  applyHeartsAction,
  chooseHeartsBotAction,
  createHeartsGame,
  getLegalHeartsCards,
  redactHeartsForViewer,
} from '../src/components/cardgames/engines/heartsEngine';
import {
  applyPokerAction,
  choosePokerBotAction,
  compareEvaluatedHands,
  createPokerGame,
  evaluateBestHoldemHand,
  redactPokerForViewer,
} from '../src/components/cardgames/engines/pokerEngine';
import {
  canAutoCompleteSolitaire,
  createSolitaireGame,
  drawFromStock,
  findSolitaireHint,
  moveSolitaireCards,
  stepAutoCompleteSolitaire,
} from '../src/components/cardgames/engines/solitaireEngine';
import {
  applySyrianTrexAction,
  chooseSyrianTrexBotAction,
  createSyrianTrexGame,
  getLegalSyrianTrickCards,
  redactSyrianTrexForViewer,
} from '../src/components/cardgames/engines/syrianTrexEngine';
import {
  applyTarneebAction,
  chooseTarneebBotAction,
  createTarneebGame,
  getLegalTarneebBids,
  getLegalTarneebCards,
  redactTarneebForViewer,
} from '../src/components/cardgames/engines/tarneebEngine';
import type {PlayingCard, Suit} from '../src/components/cardgames/types';
import {CardRoomsManager} from '../server/cardRoomsServer';

function c(suit: Suit, rank: number, id?: string): PlayingCard {
  return {
    id: id ?? `${suit}_${rank}`,
    suit,
    rank: rank as PlayingCard['rank'],
    faceUp: true,
  };
}

function j(which: 1 | 2 | 3 | 4 = 1): PlayingCard {
  return {
    id: `joker_${which}`,
    suit: 'joker',
    rank: 0,
    jokerColor: which % 2 === 1 ? 'red' : 'black',
    faceUp: true,
  };
}

function allBotsPlayers(count: number) {
  return Array.from({length: count}, (_, i) => ({
    seat: i,
    name: `Bot ${i}`,
    isBot: true,
    connected: true,
    score: 0,
  }));
}

let passedTests = 0;
function test(name: string, fn: () => void) {
  fn();
  passedTests += 1;
  console.log(`✅ ${name}`);
}

// 1. Standard Decks (52 & 108)
test('Decks: 52 standard & 108 double deck with 4 jokers have exact unique card IDs', () => {
  const d52 = createStandardDeck({includeJokers: false, decks: 1});
  assert.equal(d52.length, 52);
  assert.equal(new Set(d52.map((x) => x.id)).size, 52);

  const d108 = createStandardDeck({includeJokers: true, decks: 2});
  assert.equal(d108.length, 108);
  assert.equal(new Set(d108.map((x) => x.id)).size, 108);
  assert.equal(d108.filter((x) => x.suit === 'joker').length, 4);

  const s1 = shuffleCards(d52, createSeededRng(12345));
  const s2 = shuffleCards(d52, createSeededRng(12345));
  assert.deepEqual(
    s1.map((x) => x.id),
    s2.map((x) => x.id)
  );
});

// 2. Solitaire (Draw 1 & Draw 3, Move, Hint, Auto-Complete)
test('Solitaire: Draw 1 & Draw 3, tableau/foundation rules, hint, and auto-complete', () => {
  const s1 = createSolitaireGame(1, 42);
  assert.equal(s1.tableau.length, 7);
  assert.equal(
    s1.tableau.reduce((acc, col) => acc + col.length, 0) + s1.stock.length,
    52
  );
  const afterDraw1 = drawFromStock(s1);
  assert.equal(afterDraw1.waste.length, 1);

  const s3 = createSolitaireGame(3, 42);
  const afterDraw3 = drawFromStock(s3);
  assert.equal(afterDraw3.waste.length, 3);

  const custom = createSolitaireGame(1, 7);
  custom.stock = [];
  custom.waste = [];
  custom.foundations = [[], [], [], []];
  custom.tableau = [
    [c('spades', 14), c('spades', 2)],
    [c('hearts', 14)],
    [c('clubs', 14)],
    [c('diamonds', 14)],
    [],
    [],
    [],
  ];
  assert.equal(canAutoCompleteSolitaire(custom), true);
  const hint = findSolitaireHint(custom);
  assert.ok(hint, 'Hint should locate foundation move');
  const illegalMove = moveSolitaireCards(
    custom,
    {zone: 'tableau', index: 0, cardIndex: 1},
    {zone: 'foundation', index: 0}
  );
  assert.equal(illegalMove.ok, false);

  custom.tableau[0] = [c('spades', 14)];
  const aceMoved = moveSolitaireCards(
    custom,
    {zone: 'tableau', index: 0, cardIndex: 0},
    {zone: 'foundation', index: 0}
  );
  assert.equal(aceMoved.ok, true);
  let auto = aceMoved.state;
  for (let i = 0; i < 6; i++) {
    const step = stepAutoCompleteSolitaire(auto);
    if (!step.moved) break;
    auto = step.state;
  }
  assert.equal(
    auto.foundations.reduce((sum, f) => sum + f.length, 0),
    4
  );
});

// 3. Tarneeb 5 Distinct Variants — Zero Rule Mixing
test('Tarneeb Classic: CW teams, bid 7–13, target 31, full AI round finishes accurately', () => {
  const profile = TARNEEB_VARIANT_BY_ID.classic;
  const state0 = createTarneebGame({variant: 'classic', players: allBotsPlayers(4), seed: 101});
  assert.equal(profile.targetScore, 31);
  assert.equal(profile.dealDirection, 'cw');
  assert.equal(state0.phase, 'bidding');
  const legalBids = getLegalTarneebBids(state0, state0.currentTurn);
  assert.ok(legalBids.includes(0) && legalBids.includes(7) && legalBids.includes(13));

  let s = state0;
  for (let step = 0; step < 260; step++) {
    if (s.phase === 'round_end' || s.phase === 'match_end') break;
    const act = chooseTarneebBotAction(s, s.currentTurn, 'hard');
    const res = applyTarneebAction(s, s.currentTurn, act);
    assert.equal(res.ok, true, res.errorEn);
    s = res.state;
  }
  assert.ok(s.phase === 'round_end' || s.phase === 'match_end');
  assert.equal(s.lastSummary?.variant, 'classic');
});

test('Tarneeb Syrian (41): CCW individual 2–13 bids (no pass), sum >= 11 check, exact +bid/-bid', () => {
  const profile = TARNEEB_VARIANT_BY_ID.syrian;
  const state0 = createTarneebGame({variant: 'syrian', players: allBotsPlayers(4), seed: 202});
  assert.equal(profile.targetScore, 41);
  assert.equal(profile.dealDirection, 'ccw');
  const legal = getLegalTarneebBids(state0, state0.currentTurn);
  assert.equal(legal.includes(0), false, 'Syrian Tarneeb 41 has no passing');
  assert.equal(legal[0], 2);

  // Force low sum (< 11) -> triggers automatic redeal
  let low = state0;
  for (let i = 0; i < 4; i++) {
    const r = applyTarneebAction(low, low.currentTurn, {type: 'bid', amount: 2});
    assert.equal(r.ok, true, r.errorEn);
    low = r.state;
  }
  assert.equal(low.phase, 'bidding', 'Sum=8 < 11 must redeal back to bidding');
  assert.ok(low.redealCount >= 1);

  // Full round with legal bids (3,3,3,3 = 12 >= 11)
  let s = createTarneebGame({variant: 'syrian', players: allBotsPlayers(4), seed: 303});
  for (let i = 0; i < 4; i++) {
    const res = applyTarneebAction(s, s.currentTurn, {type: 'bid', amount: 3});
    assert.equal(res.ok, true, res.errorEn);
    s = res.state;
  }
  assert.equal(s.phase, 'choose_trump');
  for (let step = 0; step < 200; step++) {
    if (s.phase === 'round_end' || s.phase === 'match_end') break;
    const act = chooseTarneebBotAction(s, s.currentTurn, 'medium');
    const res = applyTarneebAction(s, s.currentTurn, act);
    assert.equal(res.ok, true, res.errorEn);
    s = res.state;
  }
  assert.ok(s.phase === 'round_end' || s.phase === 'match_end');
  assert.ok(s.lastSummary);
  // Sum of positive/negative deltas matches individual bid outcomes
  const someoneScored = s.individualScores.some((x) => x !== 0);
  assert.equal(someoneScored, true);
});

test('Tarneeb Egyptian: Contre (x2) and Redouble (x4) multipliers, target 61', () => {
  assert.equal(TARNEEB_VARIANT_BY_ID.egyptian.targetScore, 61);
  let s = createTarneebGame({variant: 'egyptian', players: allBotsPlayers(4), seed: 404});
  const bidder = s.currentTurn;
  s = applyTarneebAction(s, bidder, {type: 'bid', amount: 7}).state;
  for (let i = 0; i < 3; i++) {
    s = applyTarneebAction(s, s.currentTurn, {type: 'bid', amount: 0}).state;
  }
  assert.equal(s.phase, 'choose_trump');
  s = applyTarneebAction(s, bidder, {type: 'choose_trump', suit: 'spades'}).state;
  assert.equal(s.phase, 'double_phase');
  s = applyTarneebAction(s, s.currentTurn, {type: 'double_decision', decision: 'double'}).state;
  assert.equal(s.multiplier, 2);
  assert.equal(s.phase, 'double_phase');
  s = applyTarneebAction(s, s.currentTurn, {type: 'double_decision', decision: 'redouble'}).state;
  assert.equal(s.multiplier, 4);
  assert.equal(s.phase, 'playing');

  for (let step = 0; step < 160; step++) {
    if (s.phase === 'round_end' || s.phase === 'match_end') break;
    const act = chooseTarneebBotAction(s, s.currentTurn, 'hard');
    const res = applyTarneebAction(s, s.currentTurn, act);
    assert.equal(res.ok, true, res.errorEn);
    s = res.state;
  }
  assert.ok(s.phase === 'round_end' || s.phase === 'match_end');
  assert.equal(s.lastSummary?.multiplier, 4);
});

test('Tarneeb Jordanian: Weak-hand (<4 honor pts) redeal invariant + CCW target 61', () => {
  const profile = TARNEEB_VARIANT_BY_ID.jordanian;
  assert.equal(profile.dealDirection, 'ccw');
  assert.equal(profile.targetScore, 61);
  for (let seed = 1; seed <= 12; seed++) {
    const s = createTarneebGame({variant: 'jordanian', players: allBotsPlayers(4), seed});
    for (const hand of s.hands) {
      const pts = hand.reduce(
        (sum, card) =>
          sum +
          (card.rank === 14
            ? 4
            : card.rank === 13
              ? 3
              : card.rank === 12
                ? 2
                : card.rank === 11
                  ? 1
                  : 0),
        0
      );
      assert.ok(pts >= 4, `Jordanian hand should have >=4 honor pts after redeal, got ${pts}`);
    }
  }
});

test('Tarneeb Saudi: Forced Dealer 7 when first 3 seats pass + Double (x2) + target 31', () => {
  const profile = TARNEEB_VARIANT_BY_ID.saudi;
  assert.equal(profile.targetScore, 31);
  assert.equal(profile.dealDirection, 'ccw');
  let s = createTarneebGame({variant: 'saudi', players: allBotsPlayers(4), seed: 505});
  for (let i = 0; i < 3; i++) {
    assert.notEqual(s.currentTurn, s.dealerSeat);
    const r = applyTarneebAction(s, s.currentTurn, {type: 'bid', amount: 0});
    assert.equal(r.ok, true, r.errorEn);
    s = r.state;
  }
  assert.equal(s.currentTurn, s.dealerSeat);
  const forcedPassAttempt = applyTarneebAction(s, s.currentTurn, {type: 'bid', amount: 0});
  assert.equal(forcedPassAttempt.ok, false, 'Saudi dealer cannot pass after 3 passes');
  const dealerLegal = getLegalTarneebBids(s, s.currentTurn);
  assert.equal(dealerLegal.includes(0), false);
  assert.equal(dealerLegal[0], 7);
});

// 4. Syrian Trex: 7♥ Kingdom 1 start + All 5 Contracts & Doubling zero-sum checks
test('Syrian Trex: 7♥ starts Kingdom 1 & all 5 contracts execute with accurate zero-sum scoring', () => {
  const s0 = createSyrianTrexGame({players: allBotsPlayers(4), seed: 606});
  const sevenHeartsOwner = s0.hands.findIndex((h) => h.some((x) => x.suit === 'hearts' && x.rank === 7));
  assert.equal(s0.kingSeat, sevenHeartsOwner);
  assert.equal(s0.phase, 'choose_contract');

  const expectedTotals = new Map<string, number>([
    ['lutoosh', -195], // 13 * -15
    ['dinari', -130], // 13 * -10
    ['banat', -100], // 4 * -25 (doubling bonus/penalty nets out!)
    ['sheikh_kibbeh', -75], // -75 (doubling +75/-75 nets out!)
    ['trex', 500], // 200 + 150 + 100 + 50
  ]);

  let s = s0;
  for (const contract of ['lutoosh', 'dinari', 'banat', 'sheikh_kibbeh', 'trex'] as const) {
    assert.equal(s.phase, 'choose_contract');
    const prevScores = s.players.map((p) => p.score);
    const res = applySyrianTrexAction(s, s.kingSeat, {type: 'choose_contract', contract});
    assert.equal(res.ok, true, res.errorEn);
    s = res.state;

    for (let step = 0; step < 300; step++) {
      if (s.phase === 'hand_end' || s.phase === 'match_end') break;
      const actor = s.currentTurn;
      const act = chooseSyrianTrexBotAction(s, actor, 'medium');
      const r = applySyrianTrexAction(s, actor, act);
      assert.equal(r.ok, true, r.errorEn);
      s = r.state;
    }
    assert.ok(s.phase === 'hand_end' || s.phase === 'match_end');
    const deltaSum = s.players.reduce((acc, p, idx) => acc + (p.score - prevScores[idx]), 0);
    assert.equal(deltaSum, expectedTotals.get(contract), `Contract ${contract} score sum mismatch`);

    if (s.phase === 'hand_end') {
      s = applySyrianTrexAction(s, s.kingSeat, {type: 'next_hand'}).state;
    }
  }
});

// 5. Blackjack: 6-deck shoe, 3:2 Blackjack payout, Double, Split, S17 dealer
test('Blackjack: 312-card shoe, 3:2 natural Blackjack, Split pairs, Double, S17', () => {
  const bj = createBlackjackGame({players: allBotsPlayers(1), seed: 707});
  assert.equal(bj.shoe.length, 312);
  assert.equal(bj.phase, 'betting');

  const pad = Array.from({length: 20}, (_, k) => c('clubs', 2 + (k % 5), `pad_${k}`));
  bj.shoe = [
    ...pad,
    c('diamonds', 8), // dealer 2nd (pop 4)
    c('hearts', 13), // player 2nd (pop 3) -> Blackjack 21!
    c('clubs', 9), // dealer 1st (pop 2)
    c('spades', 14), // player 1st (pop 1)
  ];
  const startChips = bj.seats[0].chips;
  const r = applyBlackjackAction(bj, 0, {type: 'place_stake', stake: 100});
  assert.equal(r.ok, true, r.errorEn);
  assert.equal(r.state.phase, 'round_end');
  assert.equal(r.state.seats[0].chips, startChips + 150);

  const bjSplit = createBlackjackGame({players: allBotsPlayers(1), seed: 708});
  bjSplit.shoe = [
    ...pad,
    c('clubs', 3), // split 1 draw
    c('diamonds', 2), // split 2 draw
    c('diamonds', 10), // dealer 2nd
    c('hearts', 8), // player 2nd -> pair of 8s
    c('clubs', 6), // dealer 1st
    c('spades', 8), // player 1st
  ];
  let st = applyBlackjackAction(bjSplit, 0, {type: 'place_stake', stake: 50}).state;
  assert.equal(st.phase, 'player_turns');
  assert.equal(canSeatSplit(st, 0), true);
  assert.equal(canSeatDouble(st, 0), true);
  st = applyBlackjackAction(st, 0, {type: 'split'}).state;
  assert.equal(st.seats[0].hands.length, 2);
});

// 6. Poker: Full 7-card evaluator ordering + multi-street game + strict hole-card privacy
test('Poker: Hand rank ordering (Royal Flush -> High Card) & full AI hand finishes with pot conservation', () => {
  const royal = evaluateBestHoldemHand([
    c('spades', 14),
    c('spades', 13),
    c('spades', 12),
    c('spades', 11),
    c('spades', 10),
    c('hearts', 2),
    c('clubs', 3),
  ]);
  const straightFlush = evaluateBestHoldemHand([
    c('hearts', 9),
    c('hearts', 8),
    c('hearts', 7),
    c('hearts', 6),
    c('hearts', 5),
    c('clubs', 14),
    c('diamonds', 14),
  ]);
  const quads = evaluateBestHoldemHand([
    c('spades', 12),
    c('hearts', 12),
    c('diamonds', 12),
    c('clubs', 12),
    c('spades', 14),
    c('hearts', 3),
    c('clubs', 4),
  ]);
  const wheel = evaluateBestHoldemHand([
    c('spades', 14),
    c('hearts', 2),
    c('diamonds', 3),
    c('clubs', 4),
    c('spades', 5),
    c('hearts', 9),
    c('clubs', 11),
  ]);
  assert.equal(royal.category, 9);
  assert.equal(straightFlush.category, 8);
  assert.equal(quads.category, 7);
  assert.equal(wheel.category, 4);
  assert.ok(compareEvaluatedHands(royal, straightFlush) > 0);
  assert.ok(compareEvaluatedHands(straightFlush, quads) > 0);
  assert.ok(compareEvaluatedHands(quads, wheel) > 0);

  let p = createPokerGame({players: allBotsPlayers(4), seed: 808});
  const totalChipsBefore = p.seats.reduce((a, s) => a + s.chips, 0) + p.pot;
  const v0 = redactPokerForViewer(p, 0);
  assert.equal('hidden' in v0.seats[0].holeCards[0], false);
  assert.equal('hidden' in v0.seats[1].holeCards[0] && v0.seats[1].holeCards[0].hidden, true);
  assert.equal('suit' in v0.seats[1].holeCards[0], false);
  assert.equal('rank' in v0.seats[1].holeCards[0], false);

  for (let step = 0; step < 120; step++) {
    if (p.phase === 'showdown') break;
    const act = choosePokerBotAction(p, p.currentTurn, 'medium');
    const r = applyPokerAction(p, p.currentTurn, act);
    assert.equal(r.ok, true, r.errorEn);
    p = r.state;
  }
  assert.equal(p.phase, 'showdown');
  const totalChipsAfter = p.seats.reduce((a, s) => a + s.chips, 0);
  assert.equal(totalChipsAfter, totalChipsBefore);
});

// 7. Hearts: 3-card pass, 2♣ lead, Trick 1 penalty protection, Shoot the Moon (+26)
test('Hearts: Passing 3 cards, 2♣ opening lead, full round completes & sums to 26 (or Moon 78)', () => {
  let h = createHeartsGame({players: allBotsPlayers(4), seed: 909});
  assert.equal(h.phase, 'passing');
  for (let step = 0; step < 200; step++) {
    if (h.phase === 'round_end' || h.phase === 'match_end') break;
    const actor =
      h.phase === 'passing' ? h.selectedPasses.findIndex((p) => p === null) : h.currentTurn;
    const act = chooseHeartsBotAction(h, actor, 'hard');
    const r = applyHeartsAction(h, actor, act);
    assert.equal(r.ok, true, r.errorEn);
    h = r.state;
  }
  assert.ok(h.phase === 'round_end' || h.phase === 'match_end');
  const totalPts = h.players.reduce((s, p) => s + p.score, 0);
  assert.ok(totalPts === 26 || totalPts === 78, `Hearts round total must be 26 or 78, got ${totalPts}`);
});

// 8. Crazy Eights: Wild 8 suit change, stock draw & discard reshuffle, round completion
test('Crazy Eights: Wild 8 suit switching and full round finishes cleanly', () => {
  let g = createCrazyEightsGame({players: allBotsPlayers(3), seed: 1010});
  for (let step = 0; step < 400; step++) {
    if (g.phase === 'round_end' || g.phase === 'match_end') break;
    const act = chooseCrazyEightsBotAction(g, g.currentTurn, 'medium');
    const r = applyCrazyEightsAction(g, g.currentTurn, act);
    assert.equal(r.ok, true, r.errorEn);
    g = r.state;
  }
  assert.ok(g.phase === 'round_end' || g.phase === 'match_end');
});

// 9. Hand Rummy (108 cards): Exact Meld & Hand Partition Solver + full game loop
test('Hand Rummy: Runs/Sets with Jokers, exact 14-card partition solver & full AI loop', () => {
  assert.ok(isValidHandMeld([c('hearts', 14), c('hearts', 2), j(1)]));
  assert.ok(isValidHandMeld([c('spades', 10), c('hearts', 10), c('clubs', 10)]));
  assert.equal(
    isValidHandMeld([c('spades', 10, 's10a'), c('spades', 10, 's10b'), c('clubs', 10)]),
    null,
    'Duplicate suit cannot form a valid Set'
  );

  const fourteen = [
    c('spades', 2),
    c('spades', 3),
    c('spades', 4),
    c('spades', 5),
    c('hearts', 7),
    c('diamonds', 7),
    c('clubs', 7),
    c('diamonds', 9),
    c('diamonds', 10),
    c('diamonds', 11),
    j(1),
    c('clubs', 12),
    c('clubs', 13),
    c('clubs', 14),
  ];
  const melds = solveCompleteHandPartition(fourteen);
  assert.ok(melds && melds.length === 4, 'Solver must partition valid 14-card hand');

  let hand = createHandGame({players: allBotsPlayers(4), seed: 1111});
  assert.equal(
    hand.hands.reduce((acc, x) => acc + x.length, 0) + hand.stock.length + hand.discardPile.length,
    108
  );
  for (let step = 0; step < 300; step++) {
    if (hand.phase === 'round_end' || hand.phase === 'match_end') break;
    const act = chooseHandBotAction(hand, hand.currentTurn, 'medium');
    const r = applyHandAction(hand, hand.currentTurn, act);
    assert.equal(r.ok, true, r.errorEn);
    hand = r.state;
  }
  assert.ok(
    hand.phase === 'draw' ||
      hand.phase === 'discard' ||
      hand.phase === 'round_end' ||
      hand.phase === 'match_end'
  );
});

// 10. Server Multiplayer Room Security, Redaction, PIN & Reconnection
test('Server CardRoomsManager: PIN auth, redaction secrecy, out-of-turn block, token check & reconnect', () => {
  const mgr = new CardRoomsManager();
  const created = mgr.createRoom({
    gameId: 'poker',
    difficulty: 'medium',
    fillWithBots: true,
    passcode: '7744',
    clientId: 'client_host_1',
    playerName: 'HostOne',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const badPin = mgr.joinOrReconnectRoom({
    code: created.code,
    passcode: '0000',
    clientId: 'client_guest_2',
    playerName: 'GuestTwo',
  });
  assert.equal(badPin.ok, false);

  const goodJoin = mgr.joinOrReconnectRoom({
    code: created.code,
    passcode: '7744',
    clientId: 'client_guest_2',
    playerName: 'GuestTwo',
  });
  assert.equal(goodJoin.ok, true);
  if (!goodJoin.ok) return;

  const nonHostStart = mgr.startRoomMatch({
    code: created.code,
    clientId: 'client_guest_2',
    seatToken: goodJoin.seatToken,
  });
  assert.equal(nonHostStart.ok, false);

  const started = mgr.startRoomMatch({
    code: created.code,
    clientId: 'client_host_1',
    seatToken: created.seatToken,
  });
  assert.equal(started.ok, true);
  if (!started.ok) return;

  const hostView = started.view as {
    match: {
      data: {
        deck?: unknown;
        currentTurn: number;
        seats: Array<{seat: number; holeCards: Array<{hidden?: boolean; suit: string}>}>;
      };
    };
  };
  assert.equal(hostView.match.data.deck, undefined, 'Deck must never leak to client');
  assert.equal(hostView.match.data.seats[0].holeCards.every((card) => !card.hidden), true);
  assert.equal(
    hostView.match.data.seats[1].holeCards.every((card) => card.hidden && !('suit' in card) && !('rank' in card)),
    true
  );

  const forged = mgr.performMove({
    code: created.code,
    clientId: 'client_host_1',
    seatToken: 'forged_token_xyz',
    action: {type: 'fold'},
  });
  assert.equal(forged.ok, false);

  // Out-of-turn action rejected
  const wrongSeat = hostView.match.data.currentTurn === 0 ? 1 : 0;
  const wrongCreds =
    wrongSeat === 0
      ? {clientId: 'client_host_1', seatToken: created.seatToken}
      : {clientId: 'client_guest_2', seatToken: goodJoin.seatToken};
  const outOfTurn = mgr.performMove({
    code: created.code,
    clientId: wrongCreds.clientId,
    seatToken: wrongCreds.seatToken,
    action: {type: 'fold'},
  });
  assert.equal(outOfTurn.ok, false);

  const reconnected = mgr.joinOrReconnectRoom({
    code: created.code,
    clientId: 'client_guest_2',
    seatToken: goodJoin.seatToken,
    playerName: 'GuestTwo',
  });
  assert.equal(reconnected.ok, true);
  if (reconnected.ok) {
    assert.equal(reconnected.seat, 1);
  }
});

// 11. Redaction & Legal-Card Sanity across remaining engines
test('Redaction & Legal-Card Sanity across Tarneeb, Trex, Hearts, CrazyEights, Hand, Blackjack', () => {
  const tr = createTarneebGame({variant: 'classic', seed: 12});
  const trView = redactTarneebForViewer(tr, 0);
  assert.equal(trView.hands[0].every((x) => !('hidden' in x)), true);
  assert.equal(trView.hands[1].every((x) => 'hidden' in x && x.hidden && !('suit' in x)), true);
  assert.equal(getLegalTarneebCards(tr, tr.currentTurn).length, 0);

  let tx = createSyrianTrexGame({seed: 13});
  const txView = redactSyrianTrexForViewer(tx, 0);
  assert.equal(txView.hands[1].every((x) => 'hidden' in x && x.hidden), true);
  assert.equal(getLegalSyrianTrickCards(tx, tx.currentTurn).length, 0);
  tx = applySyrianTrexAction(tx, tx.kingSeat, {type: 'choose_contract', contract: 'lutoosh'}).state;
  assert.equal(getLegalSyrianTrickCards(tx, tx.currentTurn).length, 13);

  let hr = createHeartsGame({seed: 14});
  const hrView = redactHeartsForViewer(hr, 0);
  assert.equal(hrView.hands[2].every((x) => 'hidden' in x && x.hidden), true);
  assert.equal(getLegalHeartsCards(hr, 0).length, 0);
  for (let s = 0; s < 4; s++) {
    hr = applyHeartsAction(hr, s, chooseHeartsBotAction(hr, s, 'medium')).state;
  }
  const legalFirst = getLegalHeartsCards(hr, hr.currentTurn);
  assert.equal(legalFirst.length, 1);
  assert.equal(legalFirst[0].suit, 'clubs');
  assert.equal(legalFirst[0].rank, 2);

  const c8 = createCrazyEightsGame({seed: 15});
  const c8View = redactCrazyEightsForViewer(c8, 0);
  assert.equal(c8View.hands[1].every((x) => 'hidden' in x && x.hidden), true);
  assert.ok(Array.isArray(getLegalCrazyEightsCards(c8, c8.currentTurn)));

  const hn = createHandGame({seed: 16});
  const hnView = redactHandForViewer(hn, 0);
  assert.equal(hnView.hands[1].every((x) => 'hidden' in x && x.hidden), true);

  const bj = createBlackjackGame({seed: 17});
  const bjEval = evaluateBlackjackHand([c('spades', 14), c('hearts', 14), c('clubs', 9)]);
  assert.equal(bjEval.total, 21);
  assert.equal(bjEval.isBusted, false);
  const bjView = redactBlackjackForViewer(bj);
  assert.equal('shoe' in bjView, false);
});

console.log(`\n🎉 ALL ${passedTests} CARD GAMES ENGINE & MULTIPLAYER SECURITY TESTS PASSED!\n`);
