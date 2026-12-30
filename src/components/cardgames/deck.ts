import type {CardRank, PlayingCard, Suit} from './types.ts';

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export const RANKS: readonly CardRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

export const SUIT_SYMBOL: Record<Suit | 'joker', string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  joker: '★',
};

export const SUIT_NAME_AR: Record<Suit | 'joker', string> = {
  spades: 'البستوني (السبيت)',
  hearts: 'الكبة (الهاص)',
  diamonds: 'الديناري',
  clubs: 'السباتي (الشيريا)',
  joker: 'الجوكر',
};

export const SUIT_NAME_EN: Record<Suit | 'joker', string> = {
  spades: 'Spades',
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
  joker: 'Joker',
};

export function formatRank(rank: CardRank | 0): string {
  if (rank === 0) return 'JOKER';
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

export function formatCardShort(card: PlayingCard): string {
  if (card.suit === 'joker') return '★JOKER';
  return `${formatRank(card.rank)}${SUIT_SYMBOL[card.suit]}`;
}

export function isRedSuit(suit: Suit | 'joker'): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function createStandardDeck(options?: {
  includeJokers?: boolean;
  decks?: 1 | 2;
  faceUp?: boolean;
}): PlayingCard[] {
  const decks = options?.decks ?? 1;
  const includeJokers = options?.includeJokers ?? false;
  const faceUp = options?.faceUp ?? true;
  const cards: PlayingCard[] = [];

  for (let d = 0; d < decks; d++) {
    const deckIndex = d as 0 | 1;
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          id: `${d}_${suit}_${rank}`,
          suit,
          rank,
          deckIndex,
          faceUp,
        });
      }
    }
    if (includeJokers) {
      cards.push({
        id: `${d}_joker_red`,
        suit: 'joker',
        rank: 0,
        deckIndex,
        jokerColor: 'red',
        faceUp,
      });
      cards.push({
        id: `${d}_joker_black`,
        suit: 'joker',
        rank: 0,
        deckIndex,
        jokerColor: 'black',
        faceUp,
      });
    }
  }
  return cards;
}

export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCryptoRandomFloat(): number {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function shuffleCards<T>(items: readonly T[], rng?: () => number): T[] {
  const arr = [...items];
  const nextRand = rng ?? getCryptoRandomFloat;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const SUIT_SORT_ORDER: Record<Suit | 'joker', number> = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
  joker: 4,
};

export function sortHandBySuit(hand: readonly PlayingCard[]): PlayingCard[] {
  return [...hand].sort((a, b) => {
    const sd = SUIT_SORT_ORDER[a.suit] - SUIT_SORT_ORDER[b.suit];
    if (sd !== 0) return sd;
    return b.rank - a.rank;
  });
}

export function sortHandByRank(hand: readonly PlayingCard[]): PlayingCard[] {
  return [...hand].sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank;
    return SUIT_SORT_ORDER[a.suit] - SUIT_SORT_ORDER[b.suit];
  });
}

export function findCard(hand: readonly PlayingCard[], cardId: string): PlayingCard | undefined {
  return hand.find((c) => c.id === cardId);
}

export function removeCard(hand: readonly PlayingCard[], cardId: string): PlayingCard[] {
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return [...hand];
  return [...hand.slice(0, idx), ...hand.slice(idx + 1)];
}
