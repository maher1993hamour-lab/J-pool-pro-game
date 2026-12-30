import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Car, Grid3X3, Orbit, Rocket, Sparkles, Trophy, Volume2, VolumeX, Zap} from 'lucide-react';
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
  ARCADE_STORAGE_KEY,
  loadArcadeStats,
} from './arcade/arcadeTypes';
import type {ArcadeGameId, ArcadeStats} from './arcade/arcadeTypes';
import {syncUrlToGameOrPortal} from '../utils/deepLinks';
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

const BrickBreakerCanvas = lazy(() =>
  import('./arcade/BrickBreakerCanvas').then((m) => ({default: m.BrickBreakerCanvas}))
);
const CosmicDodgeCanvas = lazy(() =>
  import('./arcade/CosmicDodgeCanvas').then((m) => ({default: m.CosmicDodgeCanvas}))
);
const MagneticSlingGame = lazy(() =>
  import('./arcade/magnetic/MagneticSlingGame').then((m) => ({default: m.MagneticSlingGame}))
);
const TrafficMasterGame = lazy(() =>
  import('./arcade/traffic/TrafficMasterGame').then((m) => ({default: m.TrafficMasterGame}))
);
const SkyDashCanvas = lazy(() =>
  import('./arcade/SkyDashCanvas').then((m) => ({default: m.SkyDashCanvas}))
);

interface ArcadeViewProps {
  lang: Language;
  initialGame?: string | null;
}

const VALID_ARCADE_GAMES = new Set<ArcadeGameId>([
  'sky_dash',
  'brick_breaker',
  'cosmic_dodge',
  'magnetic_sling',
  'traffic_master',
]);

export function ArcadeView({lang, initialGame}: ArcadeViewProps) {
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
  const [stats, setStats] = useState<ArcadeStats>(() => loadArcadeStats());
  const [activeGame, setActiveGame] = useState<ArcadeGameId>(() =>
    initialGame && VALID_ARCADE_GAMES.has(initialGame as ArcadeGameId)
      ? (initialGame as ArcadeGameId)
      : 'sky_dash'
  );
  useEffect(() => {
    if (initialGame && VALID_ARCADE_GAMES.has(initialGame as ArcadeGameId)) {
      setActiveGame(initialGame as ArcadeGameId);
    }
  }, [initialGame]);
  useEffect(() => {
    syncUrlToGameOrPortal('arcade', activeGame);
    scrollContainerRef.current?.scrollTo({top: 0});
    window.scrollTo(0, 0);
  }, [activeGame]);
  const [mode, setMode] = useState<GameMode>('campaign');
  const [confettiKey, setConfettiKey] = useState(0);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    markGameStart(activeGame);
  }, [activeGame, replayKey]);

  // Campaign Progress State per Game
  const [campaignState, setCampaignState] = useState<Record<ArcadeGameId, CampaignProgress>>(() => ({
    sky_dash: loadGameCampaign('sky_dash'),
    brick_breaker: loadGameCampaign('brick_breaker'),
    cosmic_dodge: loadGameCampaign('cosmic_dodge'),
    magnetic_sling: loadGameCampaign('magnetic_sling'),
    traffic_master: loadGameCampaign('traffic_master'),
  }));

  // Victory Celebration Modal State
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
      window.localStorage.setItem(ARCADE_STORAGE_KEY, JSON.stringify(stats));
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

  const handleCampaignWin = (clearedLevel: number, titleAr: string, titleEn: string) => {
    trackGameOver(activeGame);
    setConfettiKey((k) => k + 1);
    const {unlockedNext} = completeCampaignLevel(activeGame, clearedLevel);
    earnGameCoins(25 + Math.floor(clearedLevel * 0.5));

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

  const handleSkyDashEnd = (score: number): boolean => {
    trackGameOver('sky_dash');
    const isNewBest = score > stats.skyDashBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(score / 40)));
    setStats((prev) => ({
      ...prev,
      skyDashBest: Math.max(prev.skyDashBest, score),
      gamesPlayed: prev.gamesPlayed + 1,
    }));

    if (mode === 'endless') {
      setCelebration({
        isOpen: true,
        gameTitle: isAr ? 'عدّاء السماء اللانهائي' : 'JuzoorPlay Sky Dash',
        mode: 'endless',
        scoreText: `${score} ${isAr ? 'نقطة' : 'pts'}`,
        isNewRecord: isNewBest,
      });
    }
    return isNewBest;
  };

  const handleBrickEnd = (score: number): boolean => {
    trackGameOver('brick_breaker');
    const isNewBest = score > stats.brickBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(score / 80)));
    setStats((prev) => ({
      ...prev,
      brickBest: Math.max(prev.brickBest, score),
      gamesPlayed: prev.gamesPlayed + 1,
    }));

    if (mode === 'endless') {
      setCelebration({
        isOpen: true,
        gameTitle: isAr ? 'تحطيم المكعبات' : 'Neon Brick Breaker',
        mode: 'endless',
        scoreText: `${score} ${isAr ? 'نقطة' : 'pts'}`,
        isNewRecord: isNewBest,
      });
    }
    return isNewBest;
  };

  const handleCosmicEnd = (score: number): boolean => {
    trackGameOver('cosmic_dodge');
    const isNewBest = score > stats.cosmicBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(score / 60)));
    setStats((prev) => ({
      ...prev,
      cosmicBest: Math.max(prev.cosmicBest, score),
      gamesPlayed: prev.gamesPlayed + 1,
    }));

    if (mode === 'endless') {
      setCelebration({
        isOpen: true,
        gameTitle: isAr ? 'حارس الفضاء السريع' : 'Cosmic Dodge & Laser',
        mode: 'endless',
        scoreText: `${score} ${isAr ? 'نقطة' : 'pts'}`,
        isNewRecord: isNewBest,
      });
    }
    return isNewBest;
  };

  const games: Array<{
    id: ArcadeGameId;
    titleAr: string;
    titleEn: string;
    subAr: string;
    subEn: string;
    best: number;
    icon: typeof Zap;
    accent: string;
  }> = [
    {
      id: 'sky_dash',
      titleAr: 'عدّاء السماء اللانهائي',
      titleEn: 'JuzoorPlay Sky Dash',
      subAr: 'قفز مزدوج وجمع نجوم',
      subEn: 'Double-Jump Runner',
      best: stats.skyDashBest,
      icon: Zap,
      accent: '#38BDF8',
    },
    {
      id: 'brick_breaker',
      titleAr: 'تحطيم المكعبات',
      titleEn: 'Neon Brick Breaker',
      subAr: 'مكعبات نيون ومستويات',
      subEn: 'Multi-Hit Neon Levels',
      best: stats.brickBest,
      icon: Grid3X3,
      accent: '#E6B35A',
    },
    {
      id: 'cosmic_dodge',
      titleAr: 'حارس الفضاء السريع',
      titleEn: 'Cosmic Dodge & Laser',
      subAr: 'مناورة وليزر وموجات',
      subEn: 'Asteroids & Laser Waves',
      best: stats.cosmicBest,
      icon: Rocket,
      accent: '#A78BFA',
    },
    {
      id: 'magnetic_sling',
      titleAr: 'المغناطيس المداري 3D',
      titleEn: 'Neon Magnetic Sling 3D',
      subAr: 'دوران مداري وإطلاق فضائي',
      subEn: '3D Orbital Gravity Slingshot',
      best: stats.magneticBest,
      icon: Orbit,
      accent: '#22D3EE',
    },
    {
      id: 'traffic_master',
      titleAr: 'سيد المرور 3D',
      titleEn: 'Traffic Master 3D',
      subAr: 'تنظيم التقاطعات والسيارات 3D',
      subEn: '3D Intersection Traffic Control',
      best: stats.trafficBest,
      icon: Car,
      accent: '#FBBF24',
    },
  ];

  const currentGameObj = games.find((g) => g.id === activeGame) || games[0];
  const ActiveIcon = currentGameObj.icon;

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
              style={{color: currentGameObj.accent}}
            >
              <ActiveIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black text-white sm:text-base">
                {isAr ? currentGameObj.titleAr : currentGameObj.titleEn}
              </h1>
              <p className="truncate text-[11px] font-semibold text-[#F59E0B]">
                {isAr ? `القياسي: ${currentGameObj.best}` : `Best: ${currentGameObj.best}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStats((prev) => ({...prev, muted: !prev.muted}))}
              aria-label={
                stats.muted
                  ? isAr
                    ? 'تشغيل الصوت'
                    : 'Unmute audio'
                  : isAr
                    ? 'كتم الصوت'
                    : 'Mute audio'
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] text-[#F1F5F9] transition-colors hover:border-[#F59E0B]/60 hover:text-white"
            >
              {stats.muted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#F59E0B]" />
              )}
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

        {/* Active Game Stage — FIRST in viewport with Direct Focus */}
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
                  onClick={() => setStats((prev) => ({...prev, muted: !prev.muted}))}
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
        {activeGame === 'magnetic_sling' ? (
          <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
            <MagneticSlingGame
              lang={lang}
              muted={stats.muted}
              onScoreUpdate={(best) => {
                setStats((prev) => ({
                  ...prev,
                  magneticBest: Math.max(prev.magneticBest, best),
                  gamesPlayed: prev.gamesPlayed + 1,
                }));
              }}
            />
          </Suspense>
        ) : activeGame === 'traffic_master' ? (
          <div
            className={`rounded-2xl transition-all duration-300 ${
              studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
            }`}
          >
            <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
              <TrafficMasterGame
                lang={lang}
                muted={stats.muted}
                onScoreUpdate={(best) => {
                  setStats((prev) => ({
                    ...prev,
                    trafficBest: Math.max(prev.trafficBest, best),
                    gamesPlayed: prev.gamesPlayed + 1,
                  }));
                }}
              />
            </Suspense>
          </div>
        ) : (
          <>
            {/* Active Game Canvas Container */}
            <section
              className={`rounded-2xl border border-[#1E293B] bg-[#0B1120]/95 p-3 transition-all duration-300 sm:p-5 ${
                studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
              }`}
            >
              <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
              {activeGame === 'sky_dash' && (
                <SkyDashCanvas
                  key={`sky-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  level={currentCampaign.selectedLevel}
                  bestScore={stats.skyDashBest}
                  muted={stats.muted}
                  onGameOver={handleSkyDashEnd}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'عدّاء السماء اللانهائي',
                      'JuzoorPlay Sky Dash'
                    )
                  }
                />
              )}
              {activeGame === 'brick_breaker' && (
                <BrickBreakerCanvas
                  key={`brick-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  campaignLevel={currentCampaign.selectedLevel}
                  bestScore={stats.brickBest}
                  muted={stats.muted}
                  onGameOver={handleBrickEnd}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'تحطيم المكعبات',
                      'Neon Brick Breaker'
                    )
                  }
                />
              )}
              {activeGame === 'cosmic_dodge' && (
                <CosmicDodgeCanvas
                  key={`cosmic-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  campaignLevel={currentCampaign.selectedLevel}
                  bestScore={stats.cosmicBest}
                  muted={stats.muted}
                  onGameOver={handleCosmicEnd}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'حارس الفضاء السريع',
                      'Cosmic Dodge & Laser'
                    )
                  }
                />
              )}
              </Suspense>
            </section>

            {/* Dual Mode & Level Campaign Header */}
            <GameModeHeader
              lang={lang}
              gameId={activeGame}
              mode={mode}
              unlockedLevel={currentCampaign.unlockedLevel}
              selectedLevel={currentCampaign.selectedLevel}
              completedLevels={currentCampaign.completedLevels}
              endlessBestText={`${currentGameObj.best} ${isAr ? 'نقطة' : 'pts'}`}
              accentColor={currentGameObj.accent}
              onModeChange={setMode}
              onSelectLevel={handleLevelSelect}
              onContinueCurrent={() => handleLevelSelect(currentCampaign.unlockedLevel)}
            />

            {/* Unlockable Skins & Coins Locker */}
            <SkinLockerBar lang={lang} muted={stats.muted} />
          </>
        )}
        </div>

        {/* SEO Game Guide Card (Hidden in Fullscreen) */}
        <GameSeoGuideCard gameId={activeGame} lang={lang} />

        {/* Game Selector Tabs (Below Active Game) */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-black text-slate-200 sm:text-base">
            <Zap className="h-4 w-4 text-[#F59E0B]" />
            <span>{isAr ? 'ألعاب أخرى في قسم الأركيد' : 'More Arcade Action Games'}</span>
          </h2>
          <div
            role="tablist"
            aria-label={isAr ? 'ألعاب الأركيد' : 'Arcade Games'}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {games.map((g) => {
              const Icon = g.icon;
              const active = activeGame === g.id;
              const camp = campaignState[g.id];
              return (
                <div
                  key={g.id}
                  role="tab"
                  tabIndex={0}
                  aria-selected={active}
                  onClick={() => setActiveGame(g.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveGame(g.id);
                    }
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl border p-4 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                    active
                      ? 'border-[#F59E0B]/70 bg-[#151F32] shadow-lg shadow-[#F59E0B]/10'
                      : 'border-[#1E293B] bg-[#0B1120]/90 hover:border-slate-500/60 hover:bg-[#151F32]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120]"
                      style={{color: g.accent}}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#F8FAFC]">
                        {isAr ? g.titleAr : g.titleEn}
                      </p>
                      <p className="truncate text-[11px] text-[#9FB0C9]">
                        {isAr
                          ? `المرحلة ${camp.unlockedLevel}/150 · قياسي: ${g.best}`
                          : `Lvl ${camp.unlockedLevel}/150 · Best: ${g.best}`}
                      </p>
                      {isBetaGame(g.id) && (
                        <div className="mt-1">
                          <BetaGameBadge lang={lang} />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-end">
                      <span className="block font-mono text-sm font-extrabold tabular-nums text-[#E6B35A]">
                        {g.best}
                      </span>
                      <span className="text-[10px] text-[#9FB0C9]">
                        {isAr ? 'الأفضل' : 'Best'}
                      </span>
                    </div>
                    <DeepLinkShareButton
                      lang={lang}
                      gameId={g.id}
                      compact
                      variant="subtle"
                      className="h-8 w-8"
                    />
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
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#E6B35A]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E6B35A]" />
                <span>
                  {isAr
                    ? 'ألعاب الأركيد والتحدي 🕹️ · مجاني 100%'
                    : 'Arcade Action Games 🕹️ · 100% Free'}
                </span>
              </div>
              <p className="max-w-2xl text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                {isAr
                  ? 'ألعاب حركة سريعة وممتعة تعمل بسلاسة 60 إطاراً في الثانية. تقدم عبر 150 مرحلة أو نافس على أعلى رقم قياسي!'
                  : 'Fast-paced HTML5 mini-games running at silky 60fps. Conquer 150 progressive stages or compete in Endless Mode!'}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/50 bg-[#070D1F]/80 px-3.5 py-2 text-xs">
              <Trophy className="h-4 w-4 text-[#E6B35A]" />
              <span className="text-[#CBD5E1]">
                {isAr ? 'إجمالي الجولات:' : 'Total Runs:'}
              </span>
              <strong className="font-mono text-base tabular-nums text-[#F8FAFC]">
                {stats.gamesPlayed}
              </strong>
            </div>
          </div>
        </section>

        {/* Brand Copyright Footer */}
        <BrandCopyrightFooter lang={lang} />
      </div>
    </div>
  );
}
