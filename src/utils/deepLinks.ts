import type {WorkspaceView} from '../types';
import type {StrategyGameId} from '../components/strategy/strategyTypes';
import type {CardGameId, TarneebVariant} from '../components/cardgames/types';
import {
  ACADEMY_LANG_TO_PATH,
  ACADEMY_SLUG_TO_LANG,
  getSeoPathForState,
  SEO_BY_PATH,
} from '../seo/seoCatalog';

export type QuickGameZone = 'arcade' | 'adrenaline' | 'brain_gym' | 'troll_zone';

export interface ParsedDeepLink {
  view: WorkspaceView;
  gameId: string | null;
  strategyGame: StrategyGameId | null;
  tarneebVariant?: TarneebVariant | null;
  room: string | null;
  langId?: 'de' | 'en' | 'fr' | 'es' | 'tr' | null;
}

export function resolveCardDeepLinkIds(seoOrRawId?: string | null): {
  cardGame: CardGameId | null;
  tarneebVariant: TarneebVariant | null;
} {
  if (!seoOrRawId) return {cardGame: null, tarneebVariant: null};
  switch (seoOrRawId) {
    case 'tarneeb':
      return {cardGame: 'tarneeb', tarneebVariant: 'classic'};
    case 'tarneeb_syrian':
      return {cardGame: 'tarneeb', tarneebVariant: 'syrian'};
    case 'tarneeb_egyptian':
      return {cardGame: 'tarneeb', tarneebVariant: 'egyptian'};
    case 'tarneeb_jordanian':
      return {cardGame: 'tarneeb', tarneebVariant: 'jordanian'};
    case 'tarneeb_saudi':
      return {cardGame: 'tarneeb', tarneebVariant: 'saudi'};
    case 'solitaire':
    case 'blackjack':
    case 'poker':
    case 'hearts':
    case 'crazy_eights':
    case 'hand':
    case 'syrian_trex':
      return {cardGame: seoOrRawId, tarneebVariant: null};
    default:
      return {cardGame: null, tarneebVariant: null};
  }
}

const PORTAL_ALIASES: Record<string, WorkspaceView> = {
  home: 'dashboard',
  dashboard: 'dashboard',
  languages: 'academy',
  language: 'academy',
  academy: 'academy',
  games: 'games_portal',
  games_portal: 'games_portal',
  quick_games: 'games_portal',
  strategy: 'strategy_zone',
  strategy_zone: 'strategy_zone',
  arena: 'strategy_zone',
  pro: 'strategy_zone',
  pro_arena: 'strategy_zone',
  dreams: 'dream_studio',
  dream: 'dream_studio',
  dream_studio: 'dream_studio',
  arcade: 'arcade',
  adrenaline: 'adrenaline',
  brain: 'brain_gym',
  brain_gym: 'brain_gym',
  troll: 'troll_zone',
  troll_zone: 'troll_zone',
  ancient_worlds: 'ancient_worlds',
  'ancient-worlds': 'ancient_worlds',
  archaeology: 'ancient_worlds',
  cards: 'card_games',
  card_games: 'card_games',
  'card-games': 'card_games',
  history: 'history',
};

const GAME_TO_VIEW: Record<
  string,
  {view: WorkspaceView; canonical: string; strategyGame?: StrategyGameId; tarneebVariant?: TarneebVariant}
> = {
  // Card Games (8 Games + 5 Tarneeb Variants)
  solitaire: {view: 'card_games', canonical: 'solitaire'},
  klondike: {view: 'card_games', canonical: 'solitaire'},
  tarneeb: {view: 'card_games', canonical: 'tarneeb', tarneebVariant: 'classic'},
  'tarneeb-classic': {view: 'card_games', canonical: 'tarneeb', tarneebVariant: 'classic'},
  'tarneeb-syrian': {view: 'card_games', canonical: 'tarneeb_syrian', tarneebVariant: 'syrian'},
  tarneeb_syrian: {view: 'card_games', canonical: 'tarneeb_syrian', tarneebVariant: 'syrian'},
  'tarneeb-41': {view: 'card_games', canonical: 'tarneeb_syrian', tarneebVariant: 'syrian'},
  'tarneeb-egyptian': {view: 'card_games', canonical: 'tarneeb_egyptian', tarneebVariant: 'egyptian'},
  tarneeb_egyptian: {view: 'card_games', canonical: 'tarneeb_egyptian', tarneebVariant: 'egyptian'},
  'tarneeb-jordanian': {view: 'card_games', canonical: 'tarneeb_jordanian', tarneebVariant: 'jordanian'},
  tarneeb_jordanian: {view: 'card_games', canonical: 'tarneeb_jordanian', tarneebVariant: 'jordanian'},
  'tarneeb-saudi': {view: 'card_games', canonical: 'tarneeb_saudi', tarneebVariant: 'saudi'},
  tarneeb_saudi: {view: 'card_games', canonical: 'tarneeb_saudi', tarneebVariant: 'saudi'},
  blackjack: {view: 'card_games', canonical: 'blackjack'},
  poker: {view: 'card_games', canonical: 'poker'},
  holdem: {view: 'card_games', canonical: 'poker'},
  hearts: {view: 'card_games', canonical: 'hearts'},
  'crazy-eights': {view: 'card_games', canonical: 'crazy_eights'},
  crazy_eights: {view: 'card_games', canonical: 'crazy_eights'},
  crazy8: {view: 'card_games', canonical: 'crazy_eights'},
  hand: {view: 'card_games', canonical: 'hand'},
  'syrian-trex': {view: 'card_games', canonical: 'syrian_trex'},
  syrian_trex: {view: 'card_games', canonical: 'syrian_trex'},
  trex: {view: 'card_games', canonical: 'syrian_trex'},
  // Ancient Worlds 3D Archaeology
  ancient_worlds: {view: 'ancient_worlds', canonical: 'ancient_worlds'},
  'ancient-worlds': {view: 'ancient_worlds', canonical: 'ancient_worlds'},
  ancientworlds: {view: 'ancient_worlds', canonical: 'ancient_worlds'},
  archaeology: {view: 'ancient_worlds', canonical: 'ancient_worlds'},
  // Portal 5 — Pro Strategy & Online Arena
  pool: {view: 'strategy_zone', canonical: 'pool', strategyGame: 'pool'},
  '8ball': {view: 'strategy_zone', canonical: 'pool', strategyGame: 'pool'},
  '8-ball': {view: 'strategy_zone', canonical: 'pool', strategyGame: 'pool'},
  billiards: {view: 'strategy_zone', canonical: 'pool', strategyGame: 'pool'},
  chess: {view: 'strategy_zone', canonical: 'chess', strategyGame: 'chess'},
  ludo: {view: 'strategy_zone', canonical: 'ludo', strategyGame: 'ludo'},
  'royal-ludo': {view: 'strategy_zone', canonical: 'ludo', strategyGame: 'ludo'},
  connect4: {view: 'strategy_zone', canonical: 'ludo', strategyGame: 'ludo'},
  'connect-4': {view: 'strategy_zone', canonical: 'ludo', strategyGame: 'ludo'},
  c4: {view: 'strategy_zone', canonical: 'ludo', strategyGame: 'ludo'},
  archery: {view: 'strategy_zone', canonical: 'archery', strategyGame: 'archery'},
  darts: {view: 'strategy_zone', canonical: 'archery', strategyGame: 'archery'},
  bow: {view: 'strategy_zone', canonical: 'archery', strategyGame: 'archery'},
  battleship: {view: 'strategy_zone', canonical: 'archery', strategyGame: 'archery'},
  helix: {view: 'strategy_zone', canonical: 'helix', strategyGame: 'helix'},
  helix_smash: {view: 'strategy_zone', canonical: 'helix', strategyGame: 'helix'},
  'helix-smash': {view: 'strategy_zone', canonical: 'helix', strategyGame: 'helix'},
  smash_tower: {view: 'strategy_zone', canonical: 'helix', strategyGame: 'helix'},
  // Arcade
  sky_dash: {view: 'arcade', canonical: 'sky_dash'},
  neon_runner: {view: 'arcade', canonical: 'sky_dash'},
  'neon-runner': {view: 'arcade', canonical: 'sky_dash'},
  brick_breaker: {view: 'arcade', canonical: 'brick_breaker'},
  cosmic_dodge: {view: 'arcade', canonical: 'cosmic_dodge'},
  magnetic_sling: {view: 'arcade', canonical: 'magnetic_sling'},
  neon_magnetic_sling: {view: 'arcade', canonical: 'magnetic_sling'},
  magnetic: {view: 'arcade', canonical: 'magnetic_sling'},
  sling: {view: 'arcade', canonical: 'magnetic_sling'},
  orbit: {view: 'arcade', canonical: 'magnetic_sling'},
  traffic_master: {view: 'arcade', canonical: 'traffic_master'},
  'traffic-master': {view: 'arcade', canonical: 'traffic_master'},
  traffic: {view: 'arcade', canonical: 'traffic_master'},
  traffic_3d: {view: 'arcade', canonical: 'traffic_master'},
  // Adrenaline
  royal_drift: {view: 'adrenaline', canonical: 'royal_drift'},
  drift: {view: 'adrenaline', canonical: 'royal_drift'},
  racing: {view: 'adrenaline', canonical: 'royal_drift'},
  race: {view: 'adrenaline', canonical: 'royal_drift'},
  asphalt: {view: 'adrenaline', canonical: 'royal_drift'},
  car: {view: 'adrenaline', canonical: 'royal_drift'},
  smash_blast: {view: 'adrenaline', canonical: 'smash_blast'},
  floor_lava: {view: 'adrenaline', canonical: 'floor_lava'},
  lava_escape: {view: 'adrenaline', canonical: 'floor_lava'},
  lightning_reflex: {view: 'adrenaline', canonical: 'lightning_reflex'},
  freefall_panic: {view: 'adrenaline', canonical: 'freefall_panic'},
  'freefall-panic': {view: 'adrenaline', canonical: 'freefall_panic'},
  freefall: {view: 'adrenaline', canonical: 'freefall_panic'},
  panic: {view: 'adrenaline', canonical: 'freefall_panic'},
  // Brain Gym
  sequence: {view: 'brain_gym', canonical: 'sequence'},
  math: {view: 'brain_gym', canonical: 'math'},
  reaction: {view: 'brain_gym', canonical: 'reaction'},
  royal_blade: {view: 'brain_gym', canonical: 'reaction'},
  blade: {view: 'brain_gym', canonical: 'reaction'},
  sword: {view: 'brain_gym', canonical: 'reaction'},
  stroop: {view: 'brain_gym', canonical: 'stroop'},
  arabic_dialects: {view: 'brain_gym', canonical: 'arabic_dialects'},
  'arabic-dialects': {view: 'brain_gym', canonical: 'arabic_dialects'},
  dialects: {view: 'brain_gym', canonical: 'arabic_dialects'},
  arabic_dialects_challenge: {view: 'brain_gym', canonical: 'arabic_dialects'},
  // Troll & Space Zone
  troll_bridge: {view: 'troll_zone', canonical: 'troll_bridge'},
  laser_defender: {view: 'troll_zone', canonical: 'laser_defender'},
  galactic_laser: {view: 'troll_zone', canonical: 'laser_defender'},
  galaxy_defender: {view: 'troll_zone', canonical: 'laser_defender'},
  space_shooter: {view: 'troll_zone', canonical: 'laser_defender'},
  mega_beam: {view: 'troll_zone', canonical: 'laser_defender'},
  reverse_maze: {view: 'troll_zone', canonical: 'reverse_maze'},
};

const VIEW_TO_PORTAL_PARAM: Record<WorkspaceView, string | null> = {
  dashboard: null,
  academy: 'languages',
  games_portal: 'games',
  strategy_zone: 'games',
  card_games: 'cards',
  ancient_worlds: 'ancient_worlds',
  dream_studio: 'dreams',
  arcade: 'games',
  adrenaline: 'games',
  brain_gym: 'games',
  troll_zone: 'games',
  history: 'history',
};

const VALID_WORKSPACE_VIEWS = new Set<string>([
  'dashboard',
  'games_portal',
  'academy',
  'brain_gym',
  'arcade',
  'adrenaline',
  'troll_zone',
  'strategy_zone',
  'card_games',
  'ancient_worlds',
  'dream_studio',
  'history',
]);

export function hasSupabaseAuthCallback(): boolean {
  try {
    const search = window.location.search || '';
    const hash = window.location.hash || '';
    const params = new URLSearchParams(search);
    if (
      params.has('code') ||
      params.has('error') ||
      params.has('error_description') ||
      params.has('token_hash')
    ) {
      return true;
    }
    const rawHash = hash.replace(/^#/, '');
    if (
      rawHash.includes('access_token=') ||
      rawHash.includes('refresh_token=') ||
      rawHash.includes('error=') ||
      rawHash.includes('error_description=') ||
      rawHash.includes('type=recovery') ||
      rawHash.includes('type=signup') ||
      rawHash.includes('type=magiclink')
    ) {
      return true;
    }
  } catch {
    // Ignore URL errors
  }
  return false;
}

export function readDeepLinkFromUrl(): ParsedDeepLink {
  try {
    if (hasSupabaseAuthCallback()) {
      return {
        view: 'dashboard',
        gameId: null,
        strategyGame: null,
        room: null,
        langId: null,
      };
    }

    const params = new URLSearchParams(window.location.search);
    const rawPortal = params.get('portal')?.trim().toLowerCase() || '';
    const rawGame = params.get('game')?.trim().toLowerCase() || '';
    const rawLang = params.get('lang')?.trim().toLowerCase() || '';
    const rawRoom = params.get('room')?.replace(/\D/g, '').slice(0, 6) || null;
    const room = rawRoom && rawRoom.length >= 4 && rawRoom.length <= 6 ? rawRoom : null;

    // 0. Highest priority: Clean SEO pathname (e.g. /games/chess, /cards, /games/tarneeb-syrian, /languages/german)
    const rawPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (rawPath !== '/') {
      const seoMatch = SEO_BY_PATH.get(rawPath.toLowerCase());
      if (seoMatch) {
        const cardResolved =
          seoMatch.view === 'card_games' ? resolveCardDeepLinkIds(seoMatch.gameId) : null;
        return {
          view: seoMatch.view as WorkspaceView,
          gameId: seoMatch.gameId ?? null,
          strategyGame:
            seoMatch.gameZone === 'strategy_zone' && seoMatch.gameId
              ? (seoMatch.gameId as StrategyGameId)
              : null,
          tarneebVariant: cardResolved?.tarneebVariant ?? null,
          room,
          langId: seoMatch.langId ?? null,
        };
      }
      // Flexible subpath fallbacks (/games/<alias>, /languages/<slug>)
      const segments = rawPath.toLowerCase().split('/').filter(Boolean);
      if (segments[0] === 'games' && segments[1]) {
        const slug = segments[1].replace(/-/g, '_');
        const gm = GAME_TO_VIEW[segments[1]] || GAME_TO_VIEW[slug];
        if (gm) {
          return {
            view: gm.view,
            gameId: gm.canonical,
            strategyGame: gm.strategyGame ?? null,
            tarneebVariant: gm.tarneebVariant ?? null,
            room,
            langId: null,
          };
        }
      }
      if ((segments[0] === 'languages' || segments[0] === 'academy') && segments[1]) {
        const lId = ACADEMY_SLUG_TO_LANG[segments[1]];
        if (lId) {
          return {
            view: 'academy',
            gameId: null,
            strategyGame: null,
            room: null,
            langId: lId,
          };
        }
      }
    }

    // 1. Legacy query param: valid game parameter opens the exact game immediately
    if (rawGame && GAME_TO_VIEW[rawGame]) {
      const match = GAME_TO_VIEW[rawGame];
      return {
        view: match.view,
        gameId: match.canonical,
        strategyGame: match.strategyGame ?? null,
        tarneebVariant: match.tarneebVariant ?? null,
        room,
        langId: null,
      };
    }

    // 2. Portal query param
    if (rawPortal) {
      const mapped =
        PORTAL_ALIASES[rawPortal] ||
        (VALID_WORKSPACE_VIEWS.has(rawPortal) ? (rawPortal as WorkspaceView) : null);
      if (mapped) {
        return {
          view: mapped,
          gameId: null,
          strategyGame: null,
          room,
          langId: mapped === 'academy' && ACADEMY_SLUG_TO_LANG[rawLang] ? ACADEMY_SLUG_TO_LANG[rawLang] : null,
        };
      }
    }

    // 4. Fallback to legacy #hash view
    const rawHash = window.location.hash.replace(/^#/, '').trim();
    if (rawHash && VALID_WORKSPACE_VIEWS.has(rawHash)) {
      return {
        view: rawHash as WorkspaceView,
        gameId: null,
        strategyGame: null,
        room,
        langId: null,
      };
    }
  } catch {
    // Ignore URL parsing errors
  }

  return {
    view: 'dashboard',
    gameId: null,
    strategyGame: null,
    room: null,
    langId: null,
  };
}

export function buildUrlForDeepLink(
  view: WorkspaceView,
  gameId?: string | null,
  room?: string | null,
  langId?: string | null
): string {
  try {
    if (view === 'dashboard') {
      return '/';
    }
    if (view === 'history') {
      return '/?portal=history';
    }
    const cleanPath = getSeoPathForState(view, gameId, langId);
    const params = new URLSearchParams();
    if (room && /^\d{4,6}$/.test(room)) {
      params.set('room', room);
    }
    const query = params.toString();
    return `${cleanPath}${query ? `?${query}` : ''}`;
  } catch {
    return window.location.pathname;
  }
}

export function emitRouteChangeEvent(
  view: WorkspaceView,
  gameId?: string | null,
  langId?: string | null
): void {
  try {
    window.dispatchEvent(
      new CustomEvent('juzoor:routechange', {
        detail: {
          view,
          gameId: gameId ?? null,
          langId: langId ?? null,
        },
      })
    );
  } catch {
    // Ignore custom event errors
  }
}

export function syncUrlToGameOrPortal(
  view: WorkspaceView,
  gameId?: string | null,
  room?: string | null,
  langId?: string | null
): void {
  try {
    // Never overwrite active Supabase OAuth / magic-link callback URLs
    if (hasSupabaseAuthCallback()) return;
    const nextUrl = buildUrlForDeepLink(view, gameId, room, langId);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
    emitRouteChangeEvent(view, gameId, langId);
  } catch {
    // Ignore History API restrictions
  }
}

export function syncUrlToAcademyLang(langId: 'de' | 'en' | 'fr' | 'es' | 'tr'): void {
  try {
    if (hasSupabaseAuthCallback()) return;
    const nextUrl = ACADEMY_LANG_TO_PATH[langId] || '/languages';
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
    emitRouteChangeEvent('academy', null, langId);
  } catch {
    // Ignore History API restrictions
  }
}

export function buildDirectInviteUrl(gameId: string, room?: string | null): string {
  try {
    const match = GAME_TO_VIEW[gameId.toLowerCase()];
    const canonical = match ? match.canonical : gameId;
    const params = new URLSearchParams();
    params.set('game', canonical);
    if (room && /^\d{4,6}$/.test(room)) {
      params.set('room', room);
    }
    return `${window.location.origin}/?${params.toString()}`;
  } catch {
    return `${window.location.origin}/?game=${encodeURIComponent(gameId)}`;
  }
}
