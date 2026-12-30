import {ACTION_GAME_GUIDES} from './guides/actionGuides';
import {CARD_GAME_GUIDES} from './guides/cardGuides';
import {STRATEGY_AND_BRAIN_GUIDES} from './guides/strategyAndBrainGuides';
import type {BilingualGameGuide} from './guides/types';

export type {BilingualGameGuide} from './guides/types';

export const GAME_GUIDES_BY_ID: Record<string, BilingualGameGuide> = {
  ...ACTION_GAME_GUIDES,
  ...STRATEGY_AND_BRAIN_GUIDES,
  ...CARD_GAME_GUIDES,
};

export function getGameGuideById(gameId?: string | null): BilingualGameGuide | null {
  if (!gameId) return null;
  return GAME_GUIDES_BY_ID[gameId] ?? null;
}
