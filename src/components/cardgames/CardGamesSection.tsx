import React, {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Coins,
  Crown,
  Gamepad2,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {SeoDetailSection} from '../SeoDetailSection';
import {GameSeoGuideCard} from '../seo/GameSeoGuideCard';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../../hooks/useStudioMode';
import {BetaGameBadge} from '../common/BetaGameBadge';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {GameChunkFallback} from '../common/GameChunkFallback';
import {StudioModeButton} from '../common/StudioModeButton';
import {isBetaGame} from '../../data/gamesRegistry';
import {trackGameOver, trackPlayGame} from '../../utils/gtagEvents';
import {cardAudio} from './audio';
import {
  CARD_GAMES_CATALOG,
  CARD_GAME_BY_ID,
  getSeoPathForCardGame,
  TARNEEB_VARIANTS,
  TARNEEB_VARIANT_BY_ID,
} from './catalog';
import {
  applyAuthoritativeAction,
  createAuthoritativeMatch,
  getPendingBotSeat,
  redactMatchForSeat,
  stepBotInMatch,
  type AnyCardMatchState,
  type MultiplayerCardGameId,
} from './engines/registry';
import type {BlackjackViewerState} from './engines/blackjackEngine';
import type {CrazyEightsViewerState} from './engines/crazyEightsEngine';
import type {HandViewerState} from './engines/handEngine';
import type {HeartsViewerState} from './engines/heartsEngine';
import type {PokerViewerState} from './engines/pokerEngine';
import type {SyrianTrexViewerState} from './engines/syrianTrexEngine';
import type {TarneebViewerState} from './engines/tarneebEngine';
import {MultiplayerModal} from './MultiplayerModal';
import {RulesModal} from './RulesModal';
import {loadCardStats, recordCardMatchResult, type CardGamesSaveStats} from './statsStore';
import type {BotDifficulty, CardGameId, TarneebVariant} from './types';
import {useCardRoom} from './useCardRoom';

const BlackjackTable = lazy(() =>
  import('./tables/BlackjackTable').then((m) => ({default: m.BlackjackTable}))
);
const CrazyEightsTable = lazy(() =>
  import('./tables/CrazyEightsTable').then((m) => ({default: m.CrazyEightsTable}))
);
const HandTable = lazy(() =>
  import('./tables/HandTable').then((m) => ({default: m.HandTable}))
);
const PokerTable = lazy(() =>
  import('./tables/PokerTable').then((m) => ({default: m.PokerTable}))
);
const SolitaireTable = lazy(() =>
  import('./tables/SolitaireTable').then((m) => ({default: m.SolitaireTable}))
);
const TrickCardTable = lazy(() =>
  import('./tables/TrickCardTable').then((m) => ({default: m.TrickCardTable}))
);

interface CardGamesSectionProps {
  lang: 'ar' | 'en';
  initialGame?: CardGameId | null;
  initialTarneebVariant?: TarneebVariant | null;
  initialJoinRoom?: string | null;
  onBackToPortals: () => void;
  onSelectSeoState?: (gameId: CardGameId | null, tarneebVariant?: TarneebVariant) => void;
  onNavigatePath?: (path: string) => void;
}

const DIFFICULTY_LABELS: Record<BotDifficulty, {ar: string; en: string}> = {
  easy: {ar: 'سهل', en: 'Easy'},
  medium: {ar: 'متوسط', en: 'Medium'},
  hard: {ar: 'خبير', en: 'Hard'},
};

export const CardGamesSection: React.FC<CardGamesSectionProps> = ({
  lang,
  initialGame = null,
  initialTarneebVariant = null,
  initialJoinRoom = null,
  onBackToPortals,
  onSelectSeoState,
  onNavigatePath,
}) => {
  const isAr = lang === 'ar';
  const {studioMode} = useStudioMode();
  const [activeGame, setActiveGame] = useState<CardGameId | null>(initialGame);
  const [tarneebVariant, setTarneebVariant] = useState<TarneebVariant>(
    initialTarneebVariant ?? 'classic'
  );
  const [difficulty, setDifficulty] = useState<BotDifficulty>('medium');
  const [localMatch, setLocalMatch] = useState<AnyCardMatchState | null>(() =>
    initialGame && initialGame !== 'solitaire'
      ? createAuthoritativeMatch({
          gameId: initialGame,
          tarneebVariant: initialTarneebVariant ?? 'classic',
          difficulty: 'medium',
          players: [],
        })
      : null
  );

  const [muted, setMuted] = useState<boolean>(() => cardAudio.isMuted());
  const [rulesOpen, setRulesOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState<boolean>(Boolean(initialJoinRoom));
  const [stats, setStats] = useState<CardGamesSaveStats>(() => loadCardStats());
  const recordedMatchKeyRef = useRef<string | null>(null);

  const roomHook = useCardRoom(isAr);
  const isOnlinePlaying =
    Boolean(roomHook.room && roomHook.room.phase === 'playing' && roomHook.match);

  // Sync incoming route props (e.g. clicking an SEO link or browser Back/Forward)
  useEffect(() => {
    setActiveGame(initialGame ?? null);
    if (initialTarneebVariant) {
      setTarneebVariant(initialTarneebVariant);
    }
    if (initialGame && initialGame !== 'solitaire' && !isOnlinePlaying) {
      setLocalMatch(
        createAuthoritativeMatch({
          gameId: initialGame,
          tarneebVariant: initialTarneebVariant ?? tarneebVariant,
          difficulty,
          players: [],
        })
      );
      recordedMatchKeyRef.current = null;
    } else if (!initialGame) {
      setLocalMatch(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialGame, initialTarneebVariant]);

  useEffect(() => {
    if (initialJoinRoom) {
      setMultiplayerOpen(true);
    }
  }, [initialJoinRoom]);

  useEffect(() => {
    if (roomHook.room && roomHook.room.phase === 'playing') {
      setActiveGame(roomHook.room.gameId);
      if (roomHook.room.gameId === 'tarneeb') {
        setTarneebVariant(roomHook.room.tarneebVariant);
      }
    }
  }, [roomHook.room]);

  const startLocalGame = useCallback(
    (gameId: CardGameId, variantOverride?: TarneebVariant) => {
      trackPlayGame(gameId);
      const nextVariant = variantOverride ?? tarneebVariant;
      if (variantOverride) setTarneebVariant(variantOverride);
      setActiveGame(gameId);
      recordedMatchKeyRef.current = null;
      if (gameId !== 'solitaire') {
        setLocalMatch(
          createAuthoritativeMatch({
            gameId,
            tarneebVariant: nextVariant,
            difficulty,
            players: [],
          })
        );
      } else {
        setLocalMatch(null);
      }
      cardAudio.playDeal();
      onSelectSeoState?.(gameId, gameId === 'tarneeb' ? nextVariant : undefined);
    },
    [difficulty, onSelectSeoState, tarneebVariant]
  );

  const returnToHub = () => {
    setActiveGame(null);
    setLocalMatch(null);
    onSelectSeoState?.(null);
  };

  // Drive AI bot steps locally when not in online room
  useEffect(() => {
    if (isOnlinePlaying || !localMatch) return;
    const pendingBot = getPendingBotSeat(localMatch);
    if (pendingBot === null) return;

    const timer = window.setTimeout(() => {
      setLocalMatch((prev) => {
        if (!prev) return prev;
        const step = stepBotInMatch(prev, difficulty);
        return step.acted ? step.state : prev;
      });
    }, 520);
    return () => window.clearTimeout(timer);
  }, [localMatch, difficulty, isOnlinePlaying]);

  // Effective view state (either online room redacted state or locally redacted state for seat 0)
  const effectiveViewerSeat = isOnlinePlaying ? roomHook.yourSeat : 0;
  const displayedMatch = isOnlinePlaying
    ? roomHook.match
    : localMatch
      ? (redactMatchForSeat(localMatch, 0) as AnyCardMatchState)
      : null;

  // Record finished match statistics once
  useEffect(() => {
    if (!displayedMatch) return;
    const {kind, data} = displayedMatch;
    if (kind === 'tarneeb' && data.phase === 'match_end') {
      const key = `tarneeb_${data.variant}_${data.roundNumber}_${data.teamScores.join('_')}_${data.individualScores.join('_')}`;
      if (recordedMatchKeyRef.current !== key) {
        recordedMatchKeyRef.current = key;
        const won =
          data.variant === 'syrian'
            ? data.individualScores[effectiveViewerSeat] === Math.max(...data.individualScores)
            : (effectiveViewerSeat % 2 === 0 ? data.teamScores[0] : data.teamScores[1]) >=
              (effectiveViewerSeat % 2 === 0 ? data.teamScores[1] : data.teamScores[0]);
        const myScore =
          data.variant === 'syrian'
            ? data.individualScores[effectiveViewerSeat]
            : data.teamScores[effectiveViewerSeat % 2];
        if (won) cardAudio.playVictory();
        trackGameOver('tarneeb');
        setStats(recordCardMatchResult({gameId: 'tarneeb', won, score: myScore, tarneebVariant: data.variant}));
      }
    } else if (kind === 'syrian_trex' && data.phase === 'match_end') {
      const key = `trex_${data.players.map((p) => p.score).join('_')}`;
      if (recordedMatchKeyRef.current !== key) {
        recordedMatchKeyRef.current = key;
        const won = data.winnerSeat === effectiveViewerSeat;
        if (won) cardAudio.playVictory();
        trackGameOver('syrian_trex');
        setStats(
          recordCardMatchResult({
            gameId: 'syrian_trex',
            won,
            score: data.players[effectiveViewerSeat]?.score ?? 0,
          })
        );
      }
    } else if (kind === 'hearts' && data.phase === 'match_end') {
      const key = `hearts_${data.roundNumber}_${data.players.map((p) => p.score).join('_')}`;
      if (recordedMatchKeyRef.current !== key) {
        recordedMatchKeyRef.current = key;
        const won = data.winnerSeat === effectiveViewerSeat;
        if (won) cardAudio.playVictory();
        trackGameOver('hearts');
        setStats(
          recordCardMatchResult({
            gameId: 'hearts',
            won,
            score: Math.max(0, 100 - (data.players[effectiveViewerSeat]?.score ?? 0)),
          })
        );
      }
    } else if (kind === 'crazy_eights' && data.phase === 'match_end') {
      const key = `c8_${data.roundNumber}_${data.players.map((p) => p.score).join('_')}`;
      if (recordedMatchKeyRef.current !== key) {
        recordedMatchKeyRef.current = key;
        const won = data.winnerSeat === effectiveViewerSeat;
        if (won) cardAudio.playVictory();
        trackGameOver('crazy_eights');
        setStats(
          recordCardMatchResult({
            gameId: 'crazy_eights',
            won,
            score: data.players[effectiveViewerSeat]?.score ?? 0,
          })
        );
      }
    } else if (kind === 'hand' && data.phase === 'match_end') {
      const key = `hand_${data.roundNumber}_${data.players.map((p) => p.score).join('_')}`;
      if (recordedMatchKeyRef.current !== key) {
        recordedMatchKeyRef.current = key;
        const won = data.winnerSeat === effectiveViewerSeat;
        if (won) cardAudio.playVictory();
        trackGameOver('hand');
        setStats(
          recordCardMatchResult({
            gameId: 'hand',
            won,
            score: data.players[effectiveViewerSeat]?.score ?? 0,
          })
        );
      }
    }
  }, [displayedMatch, effectiveViewerSeat]);

  const dispatchGameAction = useCallback(
    (action: unknown) => {
      if (isOnlinePlaying) {
        void roomHook.sendAction(action);
        return;
      }
      setLocalMatch((prev) => {
        if (!prev) return prev;
        const res = applyAuthoritativeAction(prev, 0, action);
        if (!res.ok) {
          cardAudio.playWarn();
          return prev;
        }
        return res.state;
      });
    },
    [isOnlinePlaying, roomHook]
  );

  const toggleMute = () => {
    const next = !muted;
    cardAudio.setMuted(next);
    setMuted(next);
  };

  const currentSeoPath = activeGame
    ? getSeoPathForCardGame(activeGame, activeGame === 'tarneeb' ? tarneebVariant : undefined)
    : '/cards';

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const activeCatalogItem = activeGame ? CARD_GAME_BY_ID[activeGame] : null;
  const multiplayerGameId: MultiplayerCardGameId =
    activeGame && activeGame !== 'solitaire' ? activeGame : 'tarneeb';

  return (
    <div className="min-h-full overflow-y-auto bg-[#0B1120] text-slate-100 px-3 sm:px-6 pt-4 sm:pt-6 pb-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] sm:pb-16" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Navigation & Controls Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#151F32]/95 border border-[#1E293B] px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={activeGame ? returnToHub : onBackToPortals}
              className="min-h-[42px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-2"
            >
              <BackIcon className="w-4 h-4 text-amber-300" />
              <span>
                {activeGame
                  ? isAr
                    ? 'جميع ألعاب الورق'
                    : 'All Card Games'
                  : isAr
                    ? 'العودة للرئيسية'
                    : 'Back to Home'}
              </span>
            </button>

            <div>
              <h1 className="text-base sm:text-xl font-black text-white flex items-center gap-2">
                <span>{activeCatalogItem ? (isAr ? activeCatalogItem.titleAr : activeCatalogItem.titleEn) : isAr ? 'ألعاب الورق | Card Games 🃏' : 'Card Games | ألعاب الورق 🃏'}</span>
              </h1>
              {activeGame === 'tarneeb' && (
                <p className="text-xs text-amber-300 font-bold">
                  {isAr
                    ? TARNEEB_VARIANT_BY_ID[tarneebVariant].nameAr
                    : TARNEEB_VARIANT_BY_ID[tarneebVariant].nameEn}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeGame && activeGame !== 'solitaire' && !isOnlinePlaying && (
              <select
                aria-label={isAr ? 'صعوبة الذكاء الاصطناعي' : 'AI Difficulty'}
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as BotDifficulty)}
                className="min-h-[40px] rounded-xl bg-white/5 border border-white/15 px-3 text-xs font-bold text-slate-100 focus:outline-none focus:border-amber-400"
              >
                {(['easy', 'medium', 'hard'] as const).map((d) => (
                  <option key={d} value={d} className="bg-slate-900">
                    {isAr ? `الذكاء: ${DIFFICULTY_LABELS[d].ar}` : `AI: ${DIFFICULTY_LABELS[d].en}`}
                  </option>
                ))}
              </select>
            )}

            {(!activeGame || activeCatalogItem?.supportsOnline) && (
              <button
                type="button"
                onClick={() => setMultiplayerOpen(true)}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold text-xs flex items-center gap-1.5"
              >
                <Users className="w-4 h-4" />
                <span>
                  {roomHook.room
                    ? isAr
                      ? `غرفة ${roomHook.room.code}`
                      : `Room ${roomHook.room.code}`
                    : isAr
                      ? 'لعب جماعي أونلاين'
                      : 'Online Room'}
                </span>
              </button>
            )}

            {activeGame && (
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-amber-300 font-bold text-xs flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>{isAr ? 'القواعد' : 'Rules'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-bold text-xs flex items-center gap-1.5"
            >
              <BarChart3 className="w-4 h-4 text-sky-300" />
              <span className="hidden sm:inline">{isAr ? 'الإحصائيات' : 'Stats'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? (isAr ? 'تفعيل الصوت' : 'Unmute sound') : isAr ? 'كتم الصوت' : 'Mute sound'}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-200"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
            </button>

            {activeGame && <StudioModeButton lang={lang} />}

            {activeGame && (
              <DeepLinkShareButton
                lang={lang}
                gameId={
                  activeGame === 'tarneeb' && tarneebVariant !== 'classic'
                    ? `tarneeb_${tarneebVariant}`
                    : activeGame
                }
                roomCode={roomHook.room?.code ?? null}
                compact
                variant="subtle"
                className="h-10 w-10"
              />
            )}

            {activeGame && activeGame !== 'solitaire' && !isOnlinePlaying && (
              <button
                type="button"
                onClick={() => startLocalGame(activeGame)}
                className="min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'مباراة جديدة' : 'New Match'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Independent Tarneeb 5-Variant Selector Bar when inside Tarneeb */}
        {activeGame === 'tarneeb' && !isOnlinePlaying && (
          <div className="rounded-2xl bg-[#151F32] border border-[#1E293B] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-amber-300">
                {isAr
                  ? 'اختر نسخة الطرنيب (قواعد وحساب نقاط مستقلة لكل نسخة):'
                  : 'Select Tarneeb Regional Variant (Distinct Official Rulesets):'}
              </div>
              <span className="text-[11px] text-slate-400">
                {isAr
                  ? TARNEEB_VARIANT_BY_ID[tarneebVariant].playersAr
                  : TARNEEB_VARIANT_BY_ID[tarneebVariant].playersEn}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {TARNEEB_VARIANTS.map((v) => {
                const selected = v.id === tarneebVariant;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => startLocalGame('tarneeb', v.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-black transition text-center ${
                      selected
                        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                        : 'bg-white/[0.04] hover:bg-white/10 text-slate-200 border-white/10'
                    }`}
                  >
                    {isAr ? v.nameAr : v.nameEn}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-300">
              {isAr
                ? TARNEEB_VARIANT_BY_ID[tarneebVariant].summaryAr
                : TARNEEB_VARIANT_BY_ID[tarneebVariant].summaryEn}
            </p>
          </div>
        )}

        {/* Active Room Lobby Banner when waiting in room while browsing */}
        {roomHook.room && roomHook.room.phase === 'lobby' && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-emerald-100">
              {isAr
                ? `أنت في الغرفة الخاصة #${roomHook.room.code} (${roomHook.room.seats.length} لاعبين متصلين)`
                : `Active Lobby #${roomHook.room.code} (${roomHook.room.seats.length} connected seats)`}
            </div>
            <button
              type="button"
              onClick={() => setMultiplayerOpen(true)}
              className="min-h-[38px] px-4 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs"
            >
              {isAr ? 'فتح لوحة الغرفة وبدء اللعب' : 'Open Room Lobby'}
            </button>
          </div>
        )}

        {/* VIEW 1: CARD GAMES HUB */}
        {!activeGame && (
          <div className="space-y-6">
            {/* Hero */}
            <section className="relative overflow-hidden rounded-3xl bg-[#151F32] border border-[#1E293B] p-6 sm:p-8 shadow-2xl">
              <div className="max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-black text-amber-300 uppercase tracking-widest">
                  <Sparkles className="w-4 h-4" />
                  <span>{isAr ? 'قسم ألعاب الورق الاحترافي · JuzoorPlay' : 'JuzoorPlay Card Suite'}</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight">
                  {isAr
                    ? `${CARD_GAMES_CATALOG.length} ألعاب ورق حقيقية بقواعدها الكاملة — ضد ذكاء اصطناعي أو مع الأصدقاء أونلاين`
                    : `${CARD_GAMES_CATALOG.length} Complete Playable Card Games — Smart AI & Authoritative Online Rooms`}
                </h2>
                <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed">
                  {isAr
                    ? 'استمتع بالطرنيب بخمس نسخ عربية مختلفة، تركس السورية بالعقود الخمسة، الهاند بـ 108 أوراق، سوليتير، القلوب، الثمانيات المجنونة، وبلاك جاك وبوكر تكساس هولدم بنقاط افتراضية مجانية 100% دون أي أموال.'
                    : 'Play Classic, Syrian 41, Egyptian, Jordanian & Saudi Tarneeb, Syrian Trex with all 5 contracts, 108-card Hand, Hearts, Crazy Eights, Klondike Solitaire, plus free virtual-chips Blackjack & Hold’em Poker.'}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="inline-flex items-center gap-2 rounded-xl bg-[#0B1120] border border-[#1E293B] px-3 py-2 text-xs">
                    <Bot className="w-4 h-4 text-emerald-300" />
                    <span>{isAr ? 'صعوبة الذكاء:' : 'Bot Level:'}</span>
                    {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        className={`px-2.5 py-1 rounded-lg font-bold ${
                          difficulty === lvl
                            ? 'bg-[#F59E0B] text-[#0B1120]'
                            : 'text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {isAr ? DIFFICULTY_LABELS[lvl].ar : DIFFICULTY_LABELS[lvl].en}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setMultiplayerOpen(true)}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1120] font-black text-xs sm:text-sm flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>{isAr ? 'انضمام أو إنشاء غرفة أونلاين' : 'Create / Join Online Room'}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 8 Games Grid */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CARD_GAMES_CATALOG.map((game) => {
                const rec = stats.games[game.id];
                const isTarneeb = game.id === 'tarneeb';
                return (
                  <article
                    key={game.id}
                    className={`rounded-2xl bg-[#151F32] border border-[#1E293B] hover:border-[#F59E0B]/50 p-5 flex flex-col justify-between gap-4 transition shadow-lg ${
                      isTarneeb ? 'md:col-span-2 lg:col-span-2' : ''
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-lg font-black text-white">
                            {isAr ? game.titleAr : game.titleEn}
                          </h3>
                          <p className="text-xs text-slate-300 mt-0.5">
                            {isAr ? game.subtitleAr : game.subtitleEn}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {isBetaGame(game.id) && <BetaGameBadge lang={lang} />}
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{backgroundColor: game.accentHex}}
                          />
                        </div>
                      </div>

                      <div className="text-[11px] font-bold text-slate-400">
                        {isAr
                          ? `${game.playersLabelAr} · ${game.deckLabelAr}`
                          : `${game.playersLabelEn} · ${game.deckLabelEn}`}
                      </div>

                      {/* Independent 5 Tarneeb Variants Picker right inside the Tarneeb Card */}
                      {isTarneeb && (
                        <div className="pt-2 space-y-2">
                          <div className="text-xs font-bold text-amber-300">
                            {isAr
                              ? 'اختر النسخة المطلوبة من الطرنيب:'
                              : 'Choose Tarneeb Regional Variant:'}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                            {TARNEEB_VARIANTS.map((v) => {
                              const selected = v.id === tarneebVariant;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  onClick={() => setTarneebVariant(v.id)}
                                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-bold transition ${
                                    selected
                                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                                      : 'bg-white/[0.04] hover:bg-white/10 text-slate-200 border-white/10'
                                  }`}
                                >
                                  {isAr ? v.nameAr : v.nameEn}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-xs text-slate-300 bg-black/25 border border-white/5 rounded-xl p-2.5">
                            {isAr
                              ? TARNEEB_VARIANT_BY_ID[tarneebVariant].summaryAr
                              : TARNEEB_VARIANT_BY_ID[tarneebVariant].summaryEn}
                          </p>
                        </div>
                      )}

                      {rec && rec.played > 0 && (
                        <div className="text-xs text-emerald-300 font-bold">
                          {isAr
                            ? `مبارياتك: ${rec.played} · انتصارات: ${rec.wins} · أفضل نقاط: ${rec.bestScore}`
                            : `Played: ${rec.played} · Wins: ${rec.wins} · Best: ${rec.bestScore}`}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => startLocalGame(game.id, isTarneeb ? tarneebVariant : undefined)}
                        className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1120] font-black text-xs sm:text-sm flex items-center justify-center gap-2"
                      >
                        <Gamepad2 className="w-4 h-4" />
                        <span>
                          {game.id === 'solitaire'
                            ? isAr
                              ? 'ابدأ السوليتير'
                              : 'Play Solitaire'
                            : isAr
                              ? 'العب ضد الذكاء الاصطناعي'
                              : 'Play vs Smart AI'}
                        </span>
                      </button>

                      {game.supportsOnline && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveGame(game.id);
                            setMultiplayerOpen(true);
                          }}
                          className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-bold text-xs flex items-center gap-1.5"
                        >
                          <Users className="w-4 h-4" />
                          <span>{isAr ? 'أونلاين' : 'Online'}</span>
                        </button>
                      )}

                      <DeepLinkShareButton
                        lang={lang}
                        gameId={
                          isTarneeb && tarneebVariant !== 'classic'
                            ? `tarneeb_${tarneebVariant}`
                            : game.id
                        }
                        compact
                        variant="card"
                        className="min-h-[44px] w-11"
                      />
                    </div>
                  </article>
                );
              })}
            </section>
          </div>
        )}

        {/* VIEW 2: ACTIVE GAME TABLE */}
        {activeGame && (
          <div
            className={`overflow-x-hidden rounded-2xl transition-all duration-300 ${
              studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
            }`}
          >
            <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[460px]" />}>
            {activeGame === 'solitaire' && (
              <SolitaireTable
                isAr={isAr}
                onSolitaireWin={(score) => {
                  trackGameOver('solitaire');
                  setStats(recordCardMatchResult({gameId: 'solitaire', won: true, score}));
                }}
              />
            )}

        {activeGame && activeGame !== 'solitaire' && displayedMatch && (
          <>
            {displayedMatch.kind === 'tarneeb' && (
              <TrickCardTable
                kind="tarneeb"
                state={displayedMatch.data as unknown as TarneebViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                isOnline={isOnlinePlaying}
                onAction={dispatchGameAction}
                onNewMatch={() => startLocalGame('tarneeb')}
              />
            )}
            {displayedMatch.kind === 'syrian_trex' && (
              <TrickCardTable
                kind="syrian_trex"
                state={displayedMatch.data as unknown as SyrianTrexViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                isOnline={isOnlinePlaying}
                onAction={dispatchGameAction}
                onNewMatch={() => startLocalGame('syrian_trex')}
              />
            )}
            {displayedMatch.kind === 'hearts' && (
              <TrickCardTable
                kind="hearts"
                state={displayedMatch.data as unknown as HeartsViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                isOnline={isOnlinePlaying}
                onAction={dispatchGameAction}
                onNewMatch={() => startLocalGame('hearts')}
              />
            )}
            {displayedMatch.kind === 'blackjack' && (
              <BlackjackTable
                state={displayedMatch.data as unknown as BlackjackViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                onAction={dispatchGameAction}
              />
            )}
            {displayedMatch.kind === 'poker' && (
              <PokerTable
                state={displayedMatch.data as unknown as PokerViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                onAction={dispatchGameAction}
              />
            )}
            {displayedMatch.kind === 'crazy_eights' && (
              <CrazyEightsTable
                state={displayedMatch.data as unknown as CrazyEightsViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                onAction={dispatchGameAction}
                onNewMatch={() => startLocalGame('crazy_eights')}
              />
            )}
            {displayedMatch.kind === 'hand' && (
              <HandTable
                state={displayedMatch.data as unknown as HandViewerState}
                viewerSeat={effectiveViewerSeat}
                isAr={isAr}
                onAction={dispatchGameAction}
                onNewMatch={() => startLocalGame('hand')}
              />
            )}
          </>
        )}
            </Suspense>
          </div>
        )}

        {/* Rich 3-Section SEO Guide beneath active card game (hidden in fullscreen) or Hub SEO Overview */}
        {activeGame ? (
          <GameSeoGuideCard
            gameId={
              activeGame === 'tarneeb' && tarneebVariant !== 'classic'
                ? `tarneeb_${tarneebVariant}`
                : activeGame
            }
            lang={lang}
          />
        ) : (
          <SeoDetailSection
            pagePath={currentSeoPath}
            lang={lang}
            onNavigatePath={onNavigatePath}
          />
        )}
      </div>

      {/* Rules Modal */}
      <RulesModal
        open={rulesOpen && Boolean(activeGame)}
        onClose={() => setRulesOpen(false)}
        gameId={activeGame ?? 'tarneeb'}
        tarneebVariant={tarneebVariant}
        isAr={isAr}
      />

      {/* Online Multiplayer Modal */}
      <MultiplayerModal
        open={multiplayerOpen}
        onClose={() => setMultiplayerOpen(false)}
        isAr={isAr}
        gameId={multiplayerGameId}
        tarneebVariant={tarneebVariant}
        difficulty={difficulty}
        initialJoinCode={initialJoinRoom}
        playerName={roomHook.playerName}
        onChangePlayerName={roomHook.setPlayerName}
        backendReady={roomHook.backendReady}
        status={roomHook.status}
        room={roomHook.room}
        yourSeat={roomHook.yourSeat}
        error={roomHook.error}
        onCreateRoom={roomHook.createRoom}
        onJoinRoom={roomHook.joinRoom}
        onStartMatch={roomHook.startRoomMatch}
        onLeaveRoom={roomHook.leaveRoom}
      />

      {/* Stats Modal */}
      {statsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setStatsOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#0b1727] border border-sky-400/25 p-5 sm:p-6 text-slate-100 shadow-2xl space-y-4"
            dir={isAr ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-amber-300" />
                <h2 className="text-lg font-black text-white">
                  {isAr ? 'إحصائيات ألعاب الورق' : 'Card Games Statistics'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStatsOpen(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CARD_GAMES_CATALOG.map((g) => {
                const rec = stats.games[g.id];
                return (
                  <div
                    key={g.id}
                    className="rounded-xl bg-white/[0.04] border border-white/10 p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{isAr ? g.titleAr : g.titleEn}</div>
                      <div className="text-slate-400 mt-0.5">
                        {isAr ? `الانتصارات: ${rec.wins} / ${rec.played}` : `Wins: ${rec.wins} / ${rec.played}`}
                      </div>
                    </div>
                    <div className="text-amber-300 font-mono font-black">
                      {rec.bestScore}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-2">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Crown className="w-4 h-4" />
                <span>{isAr ? 'سجل نسخ الطرنيب الخمس' : '5 Tarneeb Variants Record'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {TARNEEB_VARIANTS.map((v) => {
                  const vt = stats.tarneebVariants[v.id];
                  return (
                    <div key={v.id} className="rounded-xl bg-black/30 border border-white/10 p-2.5 text-center">
                      <div className="font-bold text-white truncate">{isAr ? v.nameAr : v.nameEn}</div>
                      <div className="text-emerald-300 font-mono mt-1">
                        {vt.wins}/{vt.played}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/20 p-3 text-xs text-slate-300 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                {isAr
                  ? 'تُحفظ نتائجك وإحصائياتك تلقائياً في متصفحك، واللعب مجاني بالكامل بدون أموال.'
                  : 'Stats save locally in your browser. All virtual chips and points are 100% free play.'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
