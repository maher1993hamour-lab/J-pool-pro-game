export type CardGameId =
  | 'solitaire'
  | 'tarneeb'
  | 'blackjack'
  | 'poker'
  | 'hearts'
  | 'crazy_eights'
  | 'hand'
  | 'syrian_trex';

export type TarneebVariant =
  | 'classic'
  | 'syrian'
  | 'egyptian'
  | 'jordanian'
  | 'saudi';

export type SyrianTrexContract =
  | 'lutoosh'
  | 'dinari'
  | 'banat'
  | 'sheikh_kibbeh'
  | 'trex';

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type CardRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14; // 11=J, 12=Q, 13=K, 14=A
export type JokerColor = 'red' | 'black';

export interface PlayingCard {
  id: string;
  suit: Suit | 'joker';
  rank: CardRank | 0; // 0 for Joker
  deckIndex?: 0 | 1;
  jokerColor?: JokerColor;
  faceUp?: boolean;
}

export interface HiddenCard {
  hidden: true;
  id: string;
}

export type VisibleOrHiddenCard = PlayingCard | HiddenCard;

export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type CardPlayMode = 'ai' | 'online';

export interface CardSeatPlayer {
  seat: number;
  name: string;
  isBot: boolean;
  connected: boolean;
  score: number;
  clientId?: string;
}

export interface TrickPlay {
  seat: number;
  card: PlayingCard;
}

export interface CardGameCatalogItem {
  id: CardGameId;
  seoPath: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  playersLabelAr: string;
  playersLabelEn: string;
  deckLabelAr: string;
  deckLabelEn: string;
  supportsOnline: boolean;
  supportsBot: boolean;
  accentHex: string;
  rulesAr: string[];
  rulesEn: string[];
  scoringAr: string[];
  scoringEn: string[];
}

export interface TarneebVariantInfo {
  id: TarneebVariant;
  seoPath: string;
  nameAr: string;
  nameEn: string;
  playersAr: string;
  playersEn: string;
  targetScore: number;
  dealDirection: 'cw' | 'ccw';
  biddingType: 'team_7_13' | 'individual_41';
  supportsDouble: boolean;
  supportsRedouble: boolean;
  forcedDealerSeven: boolean;
  weakHandRedeal: boolean;
  summaryAr: string;
  summaryEn: string;
  rulesAr: string[];
  rulesEn: string[];
}

export interface SyrianTrexContractInfo {
  id: SyrianTrexContract;
  nameAr: string;
  nameEn: string;
  pointsLabelAr: string;
  pointsLabelEn: string;
  descriptionAr: string;
  descriptionEn: string;
}

export interface CardGameMoveResult<TState> {
  ok: boolean;
  state: TState;
  errorAr?: string;
  errorEn?: string;
  event?: string;
}

export function isHiddenCard(c: VisibleOrHiddenCard): c is HiddenCard {
  return 'hidden' in c && c.hidden === true;
}
