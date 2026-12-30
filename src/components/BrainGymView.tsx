import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Calculator,
  Eye,
  Globe2,
  Grid3X3,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {Language} from '../types';
import {ConfettiBurst} from './academy/ConfettiBurst';
import {BrandCopyrightFooter} from './campaign/BrandCopyrightFooter';
import {useGameExit} from './campaign/GameExitContext';
import {GameModeHeader} from './campaign/GameModeHeader';
import {incrementGameAttempt} from './campaign/ViralChallengeBar';
import {
  CampaignProgress,
  completeCampaignLevel,
  GameMode,
  loadGameCampaign,
  saveGameCampaign,
} from './campaign/campaignTypes';
import {VictoryCelebrationModal} from './campaign/VictoryCelebrationModal';
import {SkinLockerBar} from './campaign/SkinLockerBar';
import {earnGameCoins} from './campaign/gameJuice';
import {
  BRAIN_GYM_STORAGE_KEY,
  loadBrainGymStats,
} from './braingym/brainGymTypes';
import type {BrainGameId, BrainGymStats} from './braingym/brainGymTypes';
import {readDeepLinkFromUrl, syncUrlToGameOrPortal} from '../utils/deepLinks';
import {useUnifiedFullscreen} from '../hooks/useUnifiedFullscreen';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../hooks/useStudioMode';
import {BetaGameBadge} from './common/BetaGameBadge';
import {DeepLinkShareButton} from './common/DeepLinkShareButton';
import {GameChunkFallback} from './common/GameChunkFallback';
import {StudioModeButton} from './common/StudioModeButton';
import {UnifiedFullscreenButton} from './common/UnifiedFullscreenButton';
import {isBetaGame} from '../data/gamesRegistry';
import {markGameStart, trackGameOver} from '../utils/gtagEvents';
import {GameSeoGuideCard} from './seo/GameSeoGuideCard';

const RoyalBladeGame = lazy(() =>
  import('./braingym/blade/RoyalBladeGame').then((m) => ({default: m.RoyalBladeGame}))
);
const SequenceMemoryGame = lazy(() =>
  import('./braingym/SequenceMemoryGame').then((m) => ({default: m.SequenceMemoryGame}))
);
const SpeedMathBlitzGame = lazy(() =>
  import('./braingym/SpeedMathBlitzGame').then((m) => ({default: m.SpeedMathBlitzGame}))
);
const StroopFocusGame = lazy(() =>
  import('./braingym/StroopFocusGame').then((m) => ({default: m.StroopFocusGame}))
);
const ArabicDialectsGame = lazy(() =>
  import('./dialects/ArabicDialectsGame').then((m) => ({default: m.ArabicDialectsGame}))
);

interface BrainGymViewProps {
  lang: Language;
  initialGame?: string | null;
}

const VALID_BRAIN_GAMES = new Set<BrainGameId>([
  'sequence',
  'math',
  'reaction',
  'stroop',
  'arabic_dialects',
]);

export function BrainGymView({lang, initialGame}: BrainGymViewProps) {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const exitToGames = useGameExit();
  const {studioMode} = useStudioMode();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stageFsRef = useRef<HTMLDivElement | null>(null);
  const [stageFullscreen, setStageFullscreen] = useState(false);
  const stageFs = useUnifiedFullscreen({
    targetRef: stageFsRef,
    isFullscreen: stageFullscreen,
    onChange: setStageFullscreen,
  });
  const [stats, setStats] = useState<BrainGymStats>(() => loadBrainGymStats());
  const [activeGame, setActiveGame] = useState<BrainGameId>(() =>
    initialGame && VALID_BRAIN_GAMES.has(initialGame as BrainGameId)
      ? (initialGame as BrainGameId)
      : 'sequence'
  );
  useEffect(() => {
    if (initialGame && VALID_BRAIN_GAMES.has(initialGame as BrainGameId)) {
      setActiveGame(initialGame as BrainGameId);
    }
  }, [initialGame]);
  useEffect(() => {
    syncUrlToGameOrPortal('brain_gym', activeGame);
    scrollContainerRef.current?.scrollTo({top: 0});
    window.scrollTo(0, 0);
  }, [activeGame]);
  const [mode, setMode] = useState<GameMode>('campaign');
  const [confettiKey, setConfettiKey] = useState(0);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    markGameStart(activeGame);
  }, [activeGame, replayKey]);

  const [campaignState, setCampaignState] = useState<Record<BrainGameId, CampaignProgress>>(() => ({
    sequence: loadGameCampaign('sequence'),
    math: loadGameCampaign('math'),
    reaction: loadGameCampaign('reaction'),
    stroop: loadGameCampaign('stroop'),
    arabic_dialects: loadGameCampaign('arabic_dialects'),
  }));

  const [celebration, setCelebration] = useState<{
    isOpen: boolean;
    gameTitle: string;
    mode: GameMode;
    level?: number;
    scoreText?: string;
    isNewRecord?: boolean;
  }>({
    isOpen: false,
    gameTitle: '',
    mode: 'campaign',
    level: 1,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(BRAIN_GYM_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  const currentCampaign = campaignState[activeGame];

  const handleLevelSelect = (level: number) => {
    setCampaignState((prev) => {
      const updated = {
        ...prev,
        [activeGame]: {
          ...prev[activeGame],
          selectedLevel: level,
        },
      };
      saveGameCampaign(activeGame, updated[activeGame]);
      return updated;
    });
  };

  const handleCampaignWin = (
    clearedLevel: number,
    titleAr: string,
    titleEn: string
  ) => {
    trackGameOver(activeGame);
    setConfettiKey((k) => k + 1);
    const {unlockedNext} = completeCampaignLevel(activeGame, clearedLevel);
    earnGameCoins(25 + Math.floor(clearedLevel * 0.5));

    setStats((prev) => ({
      ...prev,
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));

    setCampaignState((prev) => ({
      ...prev,
      [activeGame]: loadGameCampaign(activeGame),
    }));

    setCelebration({
      isOpen: true,
      gameTitle: isAr ? titleAr : titleEn,
      mode: 'campaign',
      level: clearedLevel,
      isNewRecord: unlockedNext,
    });
  };

  const handleSequenceFinish = (clearedLevel: number): boolean => {
    trackGameOver('sequence');
    const isNewBest = clearedLevel > stats.sequenceBestLevel;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(15, 5 + clearedLevel));
    setStats((prev) => ({
      ...prev,
      sequenceBestLevel: Math.max(prev.sequenceBestLevel, clearedLevel),
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));
    return isNewBest;
  };

  const handleMathFinish = (score: number): boolean => {
    trackGameOver('math');
    const isNewBest = score > stats.mathBestScore;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(15, 5 + Math.floor(score / 3)));
    setStats((prev) => ({
      ...prev,
      mathBestScore: Math.max(prev.mathBestScore, score),
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));
    return isNewBest;
  };

  const handleReactionFinish = (avgMs: number): boolean => {
    trackGameOver('reaction');
    const isNewBest = stats.reactionBestMs === null || avgMs < stats.reactionBestMs;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : 8);
    setStats((prev) => ({
      ...prev,
      reactionBestMs:
        prev.reactionBestMs === null ? avgMs : Math.min(prev.reactionBestMs, avgMs),
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));
    return isNewBest;
  };

  const handleStroopFinish = (score: number): boolean => {
    trackGameOver('stroop');
    const isNewBest = score > stats.stroopBestScore;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(15, 5 + Math.floor(score / 3)));
    setStats((prev) => ({
      ...prev,
      stroopBestScore: Math.max(prev.stroopBestScore, score),
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));
    return isNewBest;
  };

  const handleDialectsFinish = (score: number): boolean => {
    trackGameOver('arabic_dialects');
    const isNewBest = score > stats.dialectsBestScore;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 25 : Math.min(20, 6 + Math.floor(score / 120)));
    setStats((prev) => ({
      ...prev,
      dialectsBestScore: Math.max(prev.dialectsBestScore, score),
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));
    return isNewBest;
  };

  const gameTabs: Array<{
    id: BrainGameId;
    titleAr: string;
    titleEn: string;
    bestText: string;
    icon: typeof Grid3X3;
    accentColor: string;
  }> = [
    {
      id: 'sequence',
      titleAr: 'تسلسل الأرقام والأنماط',
      titleEn: 'Sequence Memory',
      bestText:
        stats.sequenceBestLevel > 0
          ? isAr
            ? `أفضل: ${stats.sequenceBestLevel}`
            : `Best: Lvl ${stats.sequenceBestLevel}`
          : isAr
            ? 'جديد'
            : 'Ready',
      icon: Grid3X3,
      accentColor: '#38BDF8',
    },
    {
      id: 'math',
      titleAr: 'الحساب الذهني السريع',
      titleEn: 'Speed Math Blitz',
      bestText:
        stats.mathBestScore > 0
          ? isAr
            ? `أفضل: ${stats.mathBestScore}`
            : `Best: ${stats.mathBestScore}`
          : isAr
            ? 'جديد'
            : 'Ready',
      icon: Calculator,
      accentColor: '#E6B35A',
    },
    {
      id: 'reaction',
      titleAr: 'تحدي السيوف والجواهر 3D',
      titleEn: 'Royal Blade & Reflex 3D',
      bestText:
        stats.reactionBestMs !== null
          ? `${stats.reactionBestMs} ms`
          : isAr
            ? 'جديد 3D'
            : 'New 3D',
      icon: Swords,
      accentColor: '#F59E0B',
    },
    {
      id: 'stroop',
      titleAr: 'تحدي التركيز والألوان',
      titleEn: 'Stroop Color Focus',
      bestText:
        stats.stroopBestScore > 0
          ? isAr
            ? `أفضل: ${stats.stroopBestScore}`
            : `Best: ${stats.stroopBestScore}`
          : isAr
            ? 'جديد'
            : 'Ready',
      icon: Eye,
      accentColor: '#A78BFA',
    },
    {
      id: 'arabic_dialects',
      titleAr: 'تحدي اللهجات العربية',
      titleEn: 'Arabic Dialects',
      bestText:
        stats.dialectsBestScore > 0
          ? isAr
            ? `أفضل: ${stats.dialectsBestScore}`
            : `Best: ${stats.dialectsBestScore}`
          : isAr
            ? '1040 مصطلح'
            : '1040 Idioms',
      icon: Globe2,
      accentColor: '#FB923C',
    },
  ];

  const currentTab = gameTabs.find((t) => t.id === activeGame) || gameTabs[0];
  const ActiveIcon = currentTab.icon;
  const toggleMute = () => setStats((prev) => ({...prev, muted: !prev.muted}));

  return (
    <div ref={scrollContainerRef} className="min-h-full overflow-y-auto px-3.5 py-4 sm:px-8 sm:py-6">
      <ConfettiBurst triggerKey={confettiKey} />

      <VictoryCelebrationModal
        isOpen={celebration.isOpen}
        lang={lang}
        gameTitle={celebration.gameTitle}
        mode={celebration.mode}
        level={celebration.level}
        scoreText={celebration.scoreText}
        isNewRecord={celebration.isNewRecord}
        onNextLevel={() => {
          if (celebration.level && celebration.level < 150) {
            handleLevelSelect(celebration.level + 1);
          }
          setReplayKey((k) => k + 1);
          setCelebration((prev) => ({...prev, isOpen: false}));
        }}
        onReplay={() => {
          incrementGameAttempt(activeGame);
          setReplayKey((k) => k + 1);
          setCelebration((prev) => ({...prev, isOpen: false}));
        }}
        onClose={() => setCelebration((prev) => ({...prev, isOpen: false}))}
      />

      <div className="mx-auto w-full max-w-5xl space-y-5 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-14">
        {/* Compact Direct Focus Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#1E293B] bg-[#151F32]/95 px-3.5 py-2.5 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2.5">
            {exitToGames && (
              <button
                type="button"
                onClick={exitToGames}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#0B1120] px-3 text-xs font-bold text-[#F59E0B] transition-colors hover:border-[#F59E0B]/60 hover:text-[#FBBF24]"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{isAr ? 'الألعاب' : 'Games'}</span>
              </button>
            )}
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120]"
              style={{color: currentTab.accentColor}}
            >
              <ActiveIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black text-white sm:text-base">
                {isAr ? currentTab.titleAr : currentTab.titleEn}
              </h1>
              <p className="truncate text-[11px] font-semibold text-[#F59E0B]">
                {currentTab.bestText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label={
                stats.muted
                  ? isAr
                    ? 'تشغيل الأصوات'
                    : 'Unmute SFX'
                  : isAr
                    ? 'كتم الأصوات'
                    : 'Mute SFX'
              }
              onClick={toggleMute}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] text-[#CBD5E1] transition-colors hover:border-[#F59E0B]/60 hover:text-white"
            >
              {stats.muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-[#F59E0B]" />}
            </button>
            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={stageFullscreen}
              mode={stageFs.mode}
              supportsNative={stageFs.supportsNative}
              onClick={() => void stageFs.toggle()}
              variant="gold"
              compact
            />
            <StudioModeButton lang={lang} />
          </div>
        </header>

        {/* Active Game Arena — FIRST in viewport with Direct Focus */}
        <div
          ref={stageFsRef}
          data-juzoor-fs-root="true"
          data-juzoor-fs-mode={stageFs.mode}
          className={
            stageFullscreen
              ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x juzoor-fs-safe-bottom flex flex-col overflow-y-auto bg-[#0B1120] p-2 sm:p-4'
              : ''
          }
        >
          {stageFullscreen && (
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  void stageFs.exit();
                  exitToGames?.();
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#0B1120] px-2.5 text-xs font-bold text-[#F59E0B]"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{isAr ? 'الألعاب' : 'Games'}</span>
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E293B] bg-[#0B1120] text-slate-100"
                >
                  {stats.muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-[#F59E0B]" />}
                </button>
                <UnifiedFullscreenButton
                  lang={lang}
                  isFullscreen
                  mode={stageFs.mode}
                  supportsNative={stageFs.supportsNative}
                  onClick={() => void stageFs.exit()}
                  variant="gold"
                  compact
                />
                <StudioModeButton lang={lang} compact />
              </div>
            </div>
          )}
        <section
          className={
            activeGame !== 'arabic_dialects'
              ? `rounded-2xl border border-[#1E293B] bg-[#0B1120]/95 p-3 transition-all duration-300 sm:p-5 ${
                  studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
                }`
              : ''
          }
        >
          <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
          {activeGame === 'sequence' && (
            <SequenceMemoryGame
              key={`sequence-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
              lang={lang}
              muted={stats.muted}
              bestLevel={stats.sequenceBestLevel}
              mode={mode}
              campaignLevel={currentCampaign.selectedLevel}
              onFinishGame={handleSequenceFinish}
              onCampaignWin={(lvl) =>
                handleCampaignWin(lvl, 'تسلسل الأرقام والأنماط', 'Sequence Memory')
              }
              onToggleMute={toggleMute}
            />
          )}
          {activeGame === 'math' && (
            <SpeedMathBlitzGame
              key={`math-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
              lang={lang}
              muted={stats.muted}
              bestScore={stats.mathBestScore}
              mode={mode}
              campaignLevel={currentCampaign.selectedLevel}
              onFinishGame={handleMathFinish}
              onCampaignWin={(lvl) =>
                handleCampaignWin(lvl, 'الحساب الذهني السريع', 'Speed Math Blitz')
              }
              onToggleMute={toggleMute}
            />
          )}
          {activeGame === 'reaction' && (
            <RoyalBladeGame
              key={`reaction-${replayKey}`}
              lang={lang}
              muted={stats.muted}
              bestMs={stats.reactionBestMs}
              campaignLevel={currentCampaign.selectedLevel}
              initialRoom={readDeepLinkFromUrl().room}
              onFinishGame={handleReactionFinish}
              onCampaignWin={(lvl) => {
                setConfettiKey((k) => k + 1);
                completeCampaignLevel('reaction', lvl);
                setStats((prev) => ({
                  ...prev,
                  sessionsCompleted: prev.sessionsCompleted + 1,
                }));
                setCampaignState((prev) => ({
                  ...prev,
                  reaction: loadGameCampaign('reaction'),
                }));
              }}
              onToggleMute={toggleMute}
            />
          )}
          {activeGame === 'stroop' && (
            <StroopFocusGame
              key={`stroop-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
              lang={lang}
              muted={stats.muted}
              bestScore={stats.stroopBestScore}
              mode={mode}
              campaignLevel={currentCampaign.selectedLevel}
              onFinishGame={handleStroopFinish}
              onCampaignWin={(lvl) =>
                handleCampaignWin(lvl, 'تحدي التركيز والألوان', 'Stroop Color Focus')
              }
              onToggleMute={toggleMute}
            />
          )}
          {activeGame === 'arabic_dialects' && (
            <ArabicDialectsGame
              key={`arabic-dialects-${replayKey}`}
              lang={lang}
              muted={stats.muted}
              onToggleMute={toggleMute}
              onFinishGame={handleDialectsFinish}
            />
          )}
          </Suspense>
        </section>
        </div>

        {/* Dual Mode & 150-Level Campaign Header */}
        {activeGame !== 'arabic_dialects' && (
          <GameModeHeader
            lang={lang}
            gameId={activeGame}
            mode={mode}
            unlockedLevel={currentCampaign.unlockedLevel}
            selectedLevel={currentCampaign.selectedLevel}
            completedLevels={currentCampaign.completedLevels}
            endlessBestText={currentTab.bestText}
            accentColor={currentTab.accentColor}
            onModeChange={setMode}
            onSelectLevel={handleLevelSelect}
            onContinueCurrent={() => handleLevelSelect(currentCampaign.unlockedLevel)}
          />
        )}

        {/* Unlockable Skins & Coins Locker */}
        <SkinLockerBar lang={lang} muted={stats.muted} />

        {/* SEO Game Guide Card (Hidden in Fullscreen) */}
        <GameSeoGuideCard gameId={activeGame} lang={lang} />

        {/* Brain Games Selector Cards (Below Active Game) */}
        <section
          role="tablist"
          aria-label={isAr ? 'ألعاب تنشيط الذاكرة' : 'Brain training games'}
          className="space-y-3"
        >
          <h2 className="flex items-center gap-2 text-sm font-black text-slate-200 sm:text-base">
            <Brain className="h-4 w-4 text-[#F59E0B]" />
            <span>
              {isAr ? 'ألعاب أخرى في نادي تنشيط الذاكرة' : 'More Brain & Memory Gym Games'}
            </span>
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {gameTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeGame === tab.id;
              const camp = campaignState[tab.id];
              return (
                <div
                  key={tab.id}
                  role="tab"
                  tabIndex={0}
                  aria-selected={active}
                  onClick={() => setActiveGame(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveGame(tab.id);
                    }
                  }}
                  className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                    active
                      ? 'border-[#F59E0B]/75 bg-[#151F32] shadow-lg shadow-black/30'
                      : 'border-[#1E293B] bg-[#0B1120]/90 hover:border-slate-500/60 hover:bg-[#151F32]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120]"
                      style={{color: tab.accentColor}}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold tabular-nums text-[#7DD3FC]">
                        {tab.bestText}
                      </span>
                      <DeepLinkShareButton
                        lang={lang}
                        gameId={tab.id}
                        compact
                        variant="subtle"
                        className="h-8 w-8"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    {isBetaGame(tab.id) && (
                      <div className="mb-1">
                        <BetaGameBadge lang={lang} />
                      </div>
                    )}
                    <p className="truncate text-sm font-bold text-[#F8FAFC]">
                      {isAr ? tab.titleAr : tab.titleEn}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#9FB0C9]">
                      {tab.id === 'arabic_dialects'
                        ? isAr
                          ? '19 دولة عربية · 8 ثوانٍ'
                          : '19 Countries · 8s Rush'
                        : isAr
                          ? `المرحلة ${camp.unlockedLevel}/150`
                          : `Level ${camp.unlockedLevel}/150`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Zone Overview Footer Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-[#1E293B] bg-[#151F32] p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#7DD3FC]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E6B35A]" />
                <span>
                  {isAr
                    ? 'نادي تنشيط الذاكرة وسرعة البديهة · مجاني 100%'
                    : 'Brain & Memory Gym · 100% Free'}
                </span>
              </div>
              <p className="max-w-xl text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                {isAr
                  ? '5 ألعاب ذهنية وثقافية سريعة لتنشيط الذاكرة، الحساب الذهني، تحدي السيوف 3D، التركيز، وتحدي اللهجات العربية الكوميدي.'
                  : '5 fast-paced cognitive and cultural games to boost memory, mental math, Royal Blade 3D, focus, and Arabic Dialects fluency.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-700/45 bg-[#070D1F]/80 px-4 py-2.5 text-center">
              <div className="flex items-center justify-center gap-1.5 font-mono text-base font-bold tabular-nums text-[#E6B35A]">
                <Trophy className="h-4 w-4" />
                <span>{stats.sessionsCompleted}</span>
              </div>
              <p className="text-[11px] text-[#9FB0C9]">
                {isAr ? 'جولات مكتملة' : 'Games Played'}
              </p>
            </div>
          </div>
        </section>

        <BrandCopyrightFooter lang={lang} />
      </div>
    </div>
  );
}
