import {createSeededRng, createStandardDeck, isRedSuit, shuffleCards} from '../deck.ts';
import type {PlayingCard, Suit} from '../types.ts';

export type SolitaireDrawCount = 1 | 3;

export type SolitairePileRef =
  | {zone: 'waste'}
  | {zone: 'foundation'; index: number}
  | {zone: 'tableau'; index: number; cardIndex?: number};

export interface SolitaireState {
  drawCount: SolitaireDrawCount;
  stock: PlayingCard[];
  waste: PlayingCard[];
  foundations: [PlayingCard[], PlayingCard[], PlayingCard[], PlayingCard[]];
  tableau: [
    PlayingCard[],
    PlayingCard[],
    PlayingCard[],
    PlayingCard[],
    PlayingCard[],
    PlayingCard[],
    PlayingCard[],
  ];
  score: number;
  moves: number;
  won: boolean;
  seed: number;
}

export interface SolitaireHint {
  from: SolitairePileRef;
  to: SolitairePileRef;
  descriptionAr: string;
  descriptionEn: string;
}

function cloneSolitaire(s: SolitaireState): SolitaireState {
  return {
    drawCount: s.drawCount,
    stock: s.stock.map((c) => ({...c})),
    waste: s.waste.map((c) => ({...c})),
    foundations: [
      s.foundations[0].map((c) => ({...c})),
      s.foundations[1].map((c) => ({...c})),
      s.foundations[2].map((c) => ({...c})),
      s.foundations[3].map((c) => ({...c})),
    ],
    tableau: [
      s.tableau[0].map((c) => ({...c})),
      s.tableau[1].map((c) => ({...c})),
      s.tableau[2].map((c) => ({...c})),
      s.tableau[3].map((c) => ({...c})),
      s.tableau[4].map((c) => ({...c})),
      s.tableau[5].map((c) => ({...c})),
      s.tableau[6].map((c) => ({...c})),
    ],
    score: s.score,
    moves: s.moves,
    won: s.won,
    seed: s.seed,
  };
}

function rankValForFoundation(card: PlayingCard): number {
  return card.rank === 14 ? 1 : card.rank;
}

function rankValForTableau(card: PlayingCard): number {
  return card.rank === 14 ? 1 : card.rank;
}

export const FOUNDATION_SUITS: readonly Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export function createSolitaireGame(
  drawCount: SolitaireDrawCount = 1,
  seed?: number
): SolitaireState {
  const actualSeed = seed ?? Math.floor(Date.now() % 1_000_000_000);
  const deck = shuffleCards(
    createStandardDeck({includeJokers: false, decks: 1, faceUp: false}),
    seed !== undefined ? createSeededRng(actualSeed) : undefined
  );

  const tableau: SolitaireState['tableau'] = [[], [], [], [], [], [], []];
  let cursor = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = {...deck[cursor++], faceUp: row === col};
      tableau[col].push(card);
    }
  }
  const stock = deck.slice(cursor).map((c) => ({...c, faceUp: false}));

  return {
    drawCount,
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    score: 0,
    moves: 0,
    won: false,
    seed: actualSeed,
  };
}

export function canPlaceOnFoundation(card: PlayingCard, foundationPile: readonly PlayingCard[]): boolean {
  if (card.suit === 'joker') return false;
  const val = rankValForFoundation(card);
  if (foundationPile.length === 0) {
    return val === 1;
  }
  const top = foundationPile[foundationPile.length - 1];
  return top.suit === card.suit && val === rankValForFoundation(top) + 1;
}

export function canPlaceOnTableau(card: PlayingCard, tableauCol: readonly PlayingCard[]): boolean {
  if (card.suit === 'joker') return false;
  const val = rankValForTableau(card);
  if (tableauCol.length === 0) {
    return val === 13; // Only King on empty column
  }
  const top = tableauCol[tableauCol.length - 1];
  if (!top.faceUp) return false;
  return isRedSuit(card.suit) !== isRedSuit(top.suit) && val === rankValForTableau(top) - 1;
}

function checkSolitaireWon(state: SolitaireState): boolean {
  return state.foundations.every((f) => f.length === 13);
}

export function drawFromStock(state: SolitaireState): SolitaireState {
  if (state.won) return state;
  const next = cloneSolitaire(state);
  if (next.stock.length > 0) {
    const count = Math.min(next.drawCount, next.stock.length);
    for (let i = 0; i < count; i++) {
      const c = next.stock.pop()!;
      c.faceUp = true;
      next.waste.push(c);
    }
    next.moves += 1;
    return next;
  }
  if (next.waste.length > 0) {
    // Recycle waste back to stock preserving order
    next.stock = next.waste.reverse().map((c) => ({...c, faceUp: false}));
    next.waste = [];
    next.score = Math.max(0, next.score - (next.drawCount === 1 ? 20 : 0));
    next.moves += 1;
  }
  return next;
}

export function moveSolitaireCards(
  state: SolitaireState,
  from: SolitairePileRef,
  to: SolitairePileRef
): {ok: boolean; state: SolitaireState} {
  if (state.won) return {ok: false, state};
  const next = cloneSolitaire(state);

  let moving: PlayingCard[] = [];
  if (from.zone === 'waste') {
    if (next.waste.length === 0) return {ok: false, state};
    moving = [next.waste[next.waste.length - 1]];
  } else if (from.zone === 'foundation') {
    const pile = next.foundations[from.index];
    if (!pile || pile.length === 0) return {ok: false, state};
    moving = [pile[pile.length - 1]];
  } else if (from.zone === 'tableau') {
    const col = next.tableau[from.index];
    if (!col || col.length === 0) return {ok: false, state};
    const startIdx = from.cardIndex ?? col.length - 1;
    if (startIdx < 0 || startIdx >= col.length || !col[startIdx].faceUp) {
      return {ok: false, state};
    }
    moving = col.slice(startIdx);
  }

  if (moving.length === 0) return {ok: false, state};
  const lead = moving[0];

  if (to.zone === 'foundation') {
    if (moving.length !== 1) return {ok: false, state};
    if (from.zone === 'foundation' && from.index === to.index) return {ok: false, state};
    const targetPile = next.foundations[to.index];
    if (!targetPile || !canPlaceOnFoundation(lead, targetPile)) return {ok: false, state};
    targetPile.push({...lead, faceUp: true});
    if (from.zone !== 'foundation') next.score += 10;
  } else if (to.zone === 'tableau') {
    if (from.zone === 'tableau' && from.index === to.index) return {ok: false, state};
    const targetCol = next.tableau[to.index];
    if (!targetCol || !canPlaceOnTableau(lead, targetCol)) return {ok: false, state};
    targetCol.push(...moving.map((c) => ({...c, faceUp: true})));
    if (from.zone === 'waste') next.score += 5;
    if (from.zone === 'foundation') next.score = Math.max(0, next.score - 15);
  } else {
    return {ok: false, state};
  }

  // Remove from source
  if (from.zone === 'waste') {
    next.waste.pop();
  } else if (from.zone === 'foundation') {
    next.foundations[from.index].pop();
  } else if (from.zone === 'tableau') {
    const col = next.tableau[from.index];
    const startIdx = from.cardIndex ?? col.length - 1;
    col.splice(startIdx);
    if (col.length > 0 && !col[col.length - 1].faceUp) {
      col[col.length - 1].faceUp = true;
      next.score += 5;
    }
  }

  next.moves += 1;
  next.won = checkSolitaireWon(next);
  return {ok: true, state: next};
}

export function tryAutoMoveCard(
  state: SolitaireState,
  from: SolitairePileRef
): {ok: boolean; state: SolitaireState} {
  // 1. Prefer matching foundation first (for single top cards)
  for (let f = 0; f < 4; f++) {
    const res = moveSolitaireCards(state, from, {zone: 'foundation', index: f});
    if (res.ok) return res;
  }
  // 2. Otherwise try tableau columns (prefer non-empty before empty)
  for (let t = 0; t < 7; t++) {
    if (state.tableau[t].length === 0) continue;
    const res = moveSolitaireCards(state, from, {zone: 'tableau', index: t});
    if (res.ok) return res;
  }
  for (let t = 0; t < 7; t++) {
    if (state.tableau[t].length !== 0) continue;
    const res = moveSolitaireCards(state, from, {zone: 'tableau', index: t});
    if (res.ok) return res;
  }
  return {ok: false, state};
}

export function canAutoCompleteSolitaire(state: SolitaireState): boolean {
  if (state.won) return false;
  if (state.stock.length > 0 || state.waste.length > 0) return false;
  return state.tableau.every((col) => col.every((c) => c.faceUp));
}

export function stepAutoCompleteSolitaire(state: SolitaireState): {moved: boolean; state: SolitaireState} {
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    if (pile.length === 0) continue;
    for (let f = 0; f < 4; f++) {
      const res = moveSolitaireCards(state, {zone: 'tableau', index: col}, {zone: 'foundation', index: f});
      if (res.ok) return {moved: true, state: res.state};
    }
  }
  return {moved: false, state};
}

export function findSolitaireHint(state: SolitaireState): SolitaireHint | null {
  if (state.won) return null;

  // Check waste -> foundation
  if (state.waste.length > 0) {
    for (let f = 0; f < 4; f++) {
      if (canPlaceOnFoundation(state.waste[state.waste.length - 1], state.foundations[f])) {
        return {
          from: {zone: 'waste'},
          to: {zone: 'foundation', index: f},
          descriptionAr: 'انقل الورقة المسحوبة إلى الأساس.',
          descriptionEn: 'Move top Waste card to Foundation.',
        };
      }
    }
  }

  // Check tableau top -> foundation
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    if (pile.length === 0) continue;
    const top = pile[pile.length - 1];
    for (let f = 0; f < 4; f++) {
      if (canPlaceOnFoundation(top, state.foundations[f])) {
        return {
          from: {zone: 'tableau', index: col, cardIndex: pile.length - 1},
          to: {zone: 'foundation', index: f},
          descriptionAr: `انقل أعلى ورقة من العمود ${col + 1} إلى الأساس.`,
          descriptionEn: `Move top card of column ${col + 1} to Foundation.`,
        };
      }
    }
  }

  // Check tableau runs that reveal a hidden card or vacate a meaningful column
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    const firstFaceUpIdx = pile.findIndex((c) => c.faceUp);
    if (firstFaceUpIdx === -1) continue;
    const lead = pile[firstFaceUpIdx];
    for (let target = 0; target < 7; target++) {
      if (target === col) continue;
      // Avoid moving a King from an already empty-below column to another empty column
      if (firstFaceUpIdx === 0 && rankValForTableau(lead) === 13 && state.tableau[target].length === 0) {
        continue;
      }
      if (canPlaceOnTableau(lead, state.tableau[target])) {
        return {
          from: {zone: 'tableau', index: col, cardIndex: firstFaceUpIdx},
          to: {zone: 'tableau', index: target},
          descriptionAr: `حرّك السلسلة من العمود ${col + 1} إلى العمود ${target + 1}.`,
          descriptionEn: `Move sequence from column ${col + 1} to column ${target + 1}.`,
        };
      }
    }
  }

  // Check waste -> tableau
  if (state.waste.length > 0) {
    const top = state.waste[state.waste.length - 1];
    for (let target = 0; target < 7; target++) {
      if (canPlaceOnTableau(top, state.tableau[target])) {
        return {
          from: {zone: 'waste'},
          to: {zone: 'tableau', index: target},
          descriptionAr: `انقل الورقة المسحوبة إلى العمود ${target + 1}.`,
          descriptionEn: `Move top Waste card to column ${target + 1}.`,
        };
      }
    }
  }

  return null;
}
