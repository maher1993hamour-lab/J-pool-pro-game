import type {
  BotDifficulty,
  CardGameId,
  CardGameMoveResult,
  CardSeatPlayer,
  TarneebVariant,
} from '../types.ts';
import {
  applyBlackjackAction,
  chooseBlackjackBotAction,
  createBlackjackGame,
  redactBlackjackForViewer,
  type BlackjackAction,
  type BlackjackState,
} from './blackjackEngine.ts';
import {
  applyCrazyEightsAction,
  chooseCrazyEightsBotAction,
  createCrazyEightsGame,
  redactCrazyEightsForViewer,
  type CrazyEightsAction,
  type CrazyEightsState,
} from './crazyEightsEngine.ts';
import {
  applyHandAction,
  chooseHandBotAction,
  createHandGame,
  redactHandForViewer,
  type HandAction,
  type HandState,
} from './handEngine.ts';
import {
  applyHeartsAction,
  chooseHeartsBotAction,
  createHeartsGame,
  redactHeartsForViewer,
  type HeartsAction,
  type HeartsState,
} from './heartsEngine.ts';
import {
  applyPokerAction,
  choosePokerBotAction,
  createPokerGame,
  redactPokerForViewer,
  type PokerAction,
  type PokerState,
} from './pokerEngine.ts';
import {
  applySyrianTrexAction,
  chooseSyrianTrexBotAction,
  createSyrianTrexGame,
  redactSyrianTrexForViewer,
  type SyrianTrexAction,
  type SyrianTrexState,
} from './syrianTrexEngine.ts';
import {
  applyTarneebAction,
  chooseTarneebBotAction,
  createTarneebGame,
  redactTarneebForViewer,
  type TarneebAction,
  type TarneebState,
} from './tarneebEngine.ts';

export type MultiplayerCardGameId = Exclude<CardGameId, 'solitaire'>;

export interface MatchConfig {
  gameId: MultiplayerCardGameId;
  tarneebVariant?: TarneebVariant;
  difficulty: BotDifficulty;
  players: CardSeatPlayer[];
  seed?: number;
}

export type AnyCardMatchState =
  | {kind: 'tarneeb'; data: TarneebState}
  | {kind: 'syrian_trex'; data: SyrianTrexState}
  | {kind: 'hearts'; data: HeartsState}
  | {kind: 'blackjack'; data: BlackjackState}
  | {kind: 'poker'; data: PokerState}
  | {kind: 'crazy_eights'; data: CrazyEightsState}
  | {kind: 'hand'; data: HandState};

export function createAuthoritativeMatch(config: MatchConfig): AnyCardMatchState {
  switch (config.gameId) {
    case 'tarneeb':
      return {
        kind: 'tarneeb',
        data: createTarneebGame({
          variant: config.tarneebVariant ?? 'classic',
          players: config.players,
          seed: config.seed,
        }),
      };
    case 'syrian_trex':
      return {
        kind: 'syrian_trex',
        data: createSyrianTrexGame({players: config.players, seed: config.seed}),
      };
    case 'hearts':
      return {
        kind: 'hearts',
        data: createHeartsGame({players: config.players, seed: config.seed}),
      };
    case 'blackjack':
      return {
        kind: 'blackjack',
        data: createBlackjackGame({players: config.players, seed: config.seed}),
      };
    case 'poker':
      return {
        kind: 'poker',
        data: createPokerGame({players: config.players, seed: config.seed}),
      };
    case 'crazy_eights':
      return {
        kind: 'crazy_eights',
        data: createCrazyEightsGame({players: config.players, seed: config.seed}),
      };
    case 'hand':
      return {
        kind: 'hand',
        data: createHandGame({players: config.players, seed: config.seed}),
      };
  }
}

export function applyAuthoritativeAction(
  match: AnyCardMatchState,
  seat: number,
  action: unknown
): CardGameMoveResult<AnyCardMatchState> {
  if (!action || typeof action !== 'object') {
    return {ok: false, state: match, errorAr: 'طلب غير صالح.', errorEn: 'Invalid payload.'};
  }
  switch (match.kind) {
    case 'tarneeb': {
      const res = applyTarneebAction(match.data, seat, action as TarneebAction);
      return {...res, state: {kind: 'tarneeb', data: res.state}};
    }
    case 'syrian_trex': {
      const res = applySyrianTrexAction(match.data, seat, action as SyrianTrexAction);
      return {...res, state: {kind: 'syrian_trex', data: res.state}};
    }
    case 'hearts': {
      const res = applyHeartsAction(match.data, seat, action as HeartsAction);
      return {...res, state: {kind: 'hearts', data: res.state}};
    }
    case 'blackjack': {
      const res = applyBlackjackAction(match.data, seat, action as BlackjackAction);
      return {...res, state: {kind: 'blackjack', data: res.state}};
    }
    case 'poker': {
      const res = applyPokerAction(match.data, seat, action as PokerAction);
      return {...res, state: {kind: 'poker', data: res.state}};
    }
    case 'crazy_eights': {
      const res = applyCrazyEightsAction(match.data, seat, action as CrazyEightsAction);
      return {...res, state: {kind: 'crazy_eights', data: res.state}};
    }
    case 'hand': {
      const res = applyHandAction(match.data, seat, action as HandAction);
      return {...res, state: {kind: 'hand', data: res.state}};
    }
  }
}

export function redactMatchForSeat(match: AnyCardMatchState, viewerSeat: number): unknown {
  switch (match.kind) {
    case 'tarneeb':
      return {kind: 'tarneeb', data: redactTarneebForViewer(match.data, viewerSeat)};
    case 'syrian_trex':
      return {kind: 'syrian_trex', data: redactSyrianTrexForViewer(match.data, viewerSeat)};
    case 'hearts':
      return {kind: 'hearts', data: redactHeartsForViewer(match.data, viewerSeat)};
    case 'blackjack':
      return {kind: 'blackjack', data: redactBlackjackForViewer(match.data)};
    case 'poker':
      return {kind: 'poker', data: redactPokerForViewer(match.data, viewerSeat)};
    case 'crazy_eights':
      return {kind: 'crazy_eights', data: redactCrazyEightsForViewer(match.data, viewerSeat)};
    case 'hand':
      return {kind: 'hand', data: redactHandForViewer(match.data, viewerSeat)};
  }
}

export function getPendingBotSeat(match: AnyCardMatchState): number | null {
  switch (match.kind) {
    case 'tarneeb': {
      const d = match.data;
      if (d.phase === 'round_end' || d.phase === 'match_end') return null;
      return d.players[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
    case 'syrian_trex': {
      const d = match.data;
      if (d.phase === 'hand_end' || d.phase === 'match_end') return null;
      return d.players[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
    case 'hearts': {
      const d = match.data;
      if (d.phase === 'round_end' || d.phase === 'match_end') return null;
      if (d.phase === 'passing') {
        const botIdx = d.players.findIndex((p, idx) => p.isBot && d.selectedPasses[idx] === null);
        return botIdx >= 0 ? botIdx : null;
      }
      return d.players[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
    case 'blackjack': {
      const d = match.data;
      if (d.phase !== 'player_turns') return null;
      return d.players[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
    case 'poker': {
      const d = match.data;
      if (d.phase === 'showdown') return null;
      return d.seats[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
    case 'crazy_eights': {
      const d = match.data;
      if (d.phase === 'round_end' || d.phase === 'match_end') return null;
      return d.players[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
    case 'hand': {
      const d = match.data;
      if (d.phase === 'round_end' || d.phase === 'match_end') return null;
      return d.players[d.currentTurn]?.isBot ? d.currentTurn : null;
    }
  }
}

export function stepBotInMatch(
  match: AnyCardMatchState,
  difficulty: BotDifficulty
): {acted: boolean; state: AnyCardMatchState} {
  const botSeat = getPendingBotSeat(match);
  if (botSeat === null) return {acted: false, state: match};

  let action: unknown;
  switch (match.kind) {
    case 'tarneeb':
      action = chooseTarneebBotAction(match.data, botSeat, difficulty);
      break;
    case 'syrian_trex':
      action = chooseSyrianTrexBotAction(match.data, botSeat, difficulty);
      break;
    case 'hearts':
      action = chooseHeartsBotAction(match.data, botSeat, difficulty);
      break;
    case 'blackjack':
      action = chooseBlackjackBotAction(match.data, botSeat);
      break;
    case 'poker':
      action = choosePokerBotAction(match.data, botSeat, difficulty);
      break;
    case 'crazy_eights':
      action = chooseCrazyEightsBotAction(match.data, botSeat, difficulty);
      break;
    case 'hand':
      action = chooseHandBotAction(match.data, botSeat, difficulty);
      break;
  }

  const res = applyAuthoritativeAction(match, botSeat, action);
  return {acted: res.ok, state: res.state};
}

export function updateMatchPlayerConnection(
  match: AnyCardMatchState,
  seat: number,
  connected: boolean
): AnyCardMatchState {
  const updateList = (arr: CardSeatPlayer[]) =>
    arr.map((p) => (p.seat === seat ? {...p, connected} : p));

  switch (match.kind) {
    case 'tarneeb':
      return {
        kind: 'tarneeb',
        data: {...match.data, players: updateList(match.data.players) as TarneebState['players']},
      };
    case 'syrian_trex':
      return {
        kind: 'syrian_trex',
        data: {
          ...match.data,
          players: updateList(match.data.players) as SyrianTrexState['players'],
        },
      };
    case 'hearts':
      return {
        kind: 'hearts',
        data: {...match.data, players: updateList(match.data.players) as HeartsState['players']},
      };
    case 'blackjack':
      return {
        kind: 'blackjack',
        data: {
          ...match.data,
          seats: match.data.seats.map((s) => (s.seat === seat ? {...s, connected} : s)),
          players: updateList(match.data.players),
        },
      };
    case 'poker':
      return {
        kind: 'poker',
        data: {
          ...match.data,
          seats: match.data.seats.map((s) => (s.seat === seat ? {...s, connected} : s)),
          players: updateList(match.data.players),
        },
      };
    case 'crazy_eights':
      return {
        kind: 'crazy_eights',
        data: {...match.data, players: updateList(match.data.players)},
      };
    case 'hand':
      return {
        kind: 'hand',
        data: {...match.data, players: updateList(match.data.players) as HandState['players']},
      };
  }
}

export function getRequiredSeatLimits(gameId: MultiplayerCardGameId): {minHumans: number; maxSeats: number; fixedSeats: number | null} {
  switch (gameId) {
    case 'tarneeb':
    case 'syrian_trex':
    case 'hearts':
    case 'hand':
      return {minHumans: 1, maxSeats: 4, fixedSeats: 4};
    case 'crazy_eights':
    case 'poker':
      return {minHumans: 1, maxSeats: 4, fixedSeats: null};
    case 'blackjack':
      return {minHumans: 1, maxSeats: 4, fixedSeats: null};
  }
}
