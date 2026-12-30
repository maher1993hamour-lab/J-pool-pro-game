import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Rocket,
  Skull,
  Sparkles,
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
import {loadTrollStats, TROLL_STORAGE_KEY} from './troll/trollTypes';
import type {TrollGameId, TrollStats} from './troll/trollTypes';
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

const GalacticLaserGame = lazy(() =>
  import('./troll/space/GalacticLaserGame').then((m) => ({default: m.GalacticLaserGame}))
);
const ReverseMazeCanvas = lazy(() =>
  import('./troll/ReverseMazeCanvas').then((m) => ({default: m.ReverseMazeCanvas}))
);
const TrollBridgeCanvas = lazy(() =>
  import('./troll/TrollBridgeCanvas').then((m) => ({default: m.TrollBridgeCanvas}))
);

interface TrollZoneViewProps {
  lang: Language;
  initialGame?: string | null;
}

const VALID_TROLL_GAMES = new Set<TrollGameId>(['troll_bridge', 'laser_defender', 'reverse_maze']);

export function TrollZoneView({lang, initialGame}: TrollZoneViewProps) {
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
  const [stats, setStats] = useState<TrollStats>(() => loadTrollStats());
  const [activeGame, setActiveGame] = useState<TrollGameId>(() =>
    initialGame && VALID_TROLL_GAMES.has(initialGame as TrollGameId)
      ? (initialGame as TrollGameId)
      : 'troll_bridge'
  );
  useEffect(() => {
    if (initialGame && VALID_TROLL_GAMES.has(initialGame as TrollGameId)) {
      setActiveGame(initialGame as TrollGameId);
    }
  }, [initialGame]);
  useEffect(() => {
    syncUrlToGameOrPortal('troll_zone', activeGame);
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
  const [campaignState, setCampaignState] = useState<Record<TrollGameId, CampaignProgress>>(() => ({
    troll_bridge: loadGameCampaign('troll_bridge'),
    laser_defender: loadGameCampaign('laser_defender'),
    reverse_maze: loadGameCampaign('reverse_maze'),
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
      window.localStorage.setItem(TROLL_STORAGE_KEY, JSON.stringify(stats));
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

  const recordFail = (field: 'bridgeFails' | 'buttonFails' | 'mazeFails') => {
    setStats((prev) => ({
      ...prev,
      [field]: prev[field] + 1,
      totalFails: prev.totalFails + 1,
    }));
  };

  const handleCampaignWin = (
    clearedLevel: number,
    titleAr: string,
    titleEn: string,
    winField: 'bridgeWins' | 'buttonWins' | 'mazeWins'
  ) => {
    trackGameOver(activeGame);
    setConfettiKey((k) => k + 1);
    const {unlockedNext} = completeCampaignLevel(activeGame, clearedLevel);
    earnGameCoins(25 + Math.floor(clearedLevel * 0.5));

    setStats((prev) => ({
      ...prev,
      [winField]: prev[winField] + 1,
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

  const handleEndlessGameOver = (
    score: number,
    field: 'bridgeEndlessBest' | 'buttonEndlessBest' | 'mazeEndlessBest',
    unit: string,
    titleAr: string,
    titleEn: string
  ) => {
    trackGameOver(activeGame);
    const isNewBest = score > stats[field];
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(15, 5 + Math.floor(score / 10)));
    setStats((prev) => ({
      ...prev,
      [field]: Math.max(prev[field], score),
    }));

    setCelebration({
      isOpen: true,
      gameTitle: isAr ? titleAr : titleEn,
      mode: 'endless',
      scoreText: `${score} ${unit}`,
      isNewRecord: isNewBest,
    });
  };

  const games: Array<{
    id: TrollGameId;
    titleAr: string;
    titleEn: string;
    subAr: string;
    subEn: string;
    fails: number;
    wins: number;
    endlessBest: number;
    endlessUnit: string;
    endlessField: 'bridgeEndlessBest' | 'buttonEndlessBest' | 'mazeEndlessBest';
    icon: typeof Skull;
    accent: string;
  }> = [
    {
      id: 'troll_bridge',
      titleAr: 'الجسر الغدّار',
      titleEn: 'The Troll Bridge',
      subAr: 'بلاط يسقط وعَلَم يهرب منك!',
      subEn: 'Fake floors & runaway flag!',
      fails: stats.bridgeFails,
      wins: stats.bridgeWins,
      endlessBest: stats.bridgeEndlessBest,
      endlessUnit: isAr ? 'متر' : 'm',
      endlessField: 'bridgeEndlessBest',
      icon: Skull,
      accent: '#F472B6',
    },
    {
      id: 'laser_defender',
      titleAr: 'حامي المجرة بالليزر 3D',
      titleEn: 'Galactic Laser Defender 3D',
      subAr: '100 مرحلة · زعماء المجرة · سفن 3D',
      subEn: '100 Stages · Boss Waves · Hangar',
      fails: stats.buttonFails,
      wins: stats.buttonWins,
      endlessBest: stats.buttonEndlessBest,
      endlessUnit: 'pts',
      endlessField: 'buttonEndlessBest',
      icon: Rocket,
      accent: '#F5B942',
    },
    {
      id: 'reverse_maze',
      titleAr: 'المتاهة المقلوبة',
      titleEn: 'Reverse Gravity Maze',
      subAr: 'تحكم ينعكس وجدران متحركة!',
      subEn: 'Controls flip & walls shift!',
      fails: stats.mazeFails,
      wins: stats.mazeWins,
      endlessBest: stats.mazeEndlessBest,
      endlessUnit: isAr ? 'متاهة' : 'chambers',
      endlessField: 'mazeEndlessBest',
      icon: Compass,
      accent: '#38BDF8',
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
                {isAr
                  ? `قياسي: ${currentGameObj.endlessBest} ${currentGameObj.endlessUnit}`
                  : `Best: ${currentGameObj.endlessBest} ${currentGameObj.endlessUnit}`}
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
                    ? 'تفعيل المؤثرات المضحكة'
                    : 'Unmute comic SFX'
                  : isAr
                    ? 'كتم المؤثرات المضحكة'
                    : 'Mute comic SFX'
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

        {/* Active Game Container — FIRST in viewport with Direct Focus */}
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
        {activeGame === 'laser_defender' ? (
          <div
            className={`rounded-2xl transition-all duration-300 ${
              studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
            }`}
          >
            <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
              <GalacticLaserGame lang={lang} muted={stats.muted} />
            </Suspense>
          </div>
        ) : (
          <>
            <section
              className={`rounded-2xl border border-[#1E293B] bg-[#0B1120]/95 p-3 transition-all duration-300 sm:p-5 ${
                studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
              }`}
            >
              <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
              {activeGame === 'troll_bridge' && (
                <TrollBridgeCanvas
                  key={`bridge-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  level={currentCampaign.selectedLevel}
                  fails={stats.bridgeFails}
                  wins={stats.bridgeWins}
                  muted={stats.muted}
                  onFail={() => recordFail('bridgeFails')}
                  onWin={(lvl) =>
                    handleCampaignWin(
                      lvl || currentCampaign.selectedLevel,
                      'الجسر الغدّار',
                      'The Troll Bridge',
                      'bridgeWins'
                    )
                  }
                  onEndlessOver={(score) =>
                    handleEndlessGameOver(
                      score,
                      'bridgeEndlessBest',
                      isAr ? 'متر' : 'm',
                      'الجسر الغدّار',
                      'The Troll Bridge'
                    )
                  }
                />
              )}
              {activeGame === 'reverse_maze' && (
                <ReverseMazeCanvas
                  key={`maze-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  level={currentCampaign.selectedLevel}
                  fails={stats.mazeFails}
                  wins={stats.mazeWins}
                  muted={stats.muted}
                  onFail={() => recordFail('mazeFails')}
                  onWin={(lvl) =>
                    handleCampaignWin(
                      lvl || currentCampaign.selectedLevel,
                      'المتاهة المقلوبة',
                      'Reverse Gravity Maze',
                      'mazeWins'
                    )
                  }
                  onEndlessOver={(score) =>
                    handleEndlessGameOver(
                      score,
                      'mazeEndlessBest',
                      isAr ? 'متاهة' : 'chambers',
                      'المتاهة المقلوبة',
                      'Reverse Gravity Maze'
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
              endlessBestText={`${currentGameObj.endlessBest} ${currentGameObj.endlessUnit}`}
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
            <Skull className="h-4 w-4 text-[#F59E0B]" />
            <span>{isAr ? 'ألعاب أخرى في تحدي الأعصاب' : 'More Troll & Rage Games'}</span>
          </h2>
          <div
            role="tablist"
            aria-label={isAr ? 'الألعاب المستفزة' : 'Troll Games'}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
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
                      <p className="truncate text-sm font-bold text-white">
                        {isAr ? g.titleAr : g.titleEn}
                      </p>
                      <p className="truncate text-[11px] text-[#CBD5E1]">
                        {isAr
                          ? `المرحلة ${camp.unlockedLevel}/150 · قياسي: ${g.endlessBest}${g.endlessUnit}`
                          : `Lvl ${camp.unlockedLevel}/150 · Best: ${g.endlessBest}${g.endlessUnit}`}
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
                      <span className="block font-mono text-sm font-extrabold tabular-nums text-rose-300">
                        {g.fails}
                      </span>
                      <span className="text-[10px] text-[#9FB0C9]">
                        {isAr ? 'خسارة' : 'Fails'}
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
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#F59E0B]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span>
                  {isAr
                    ? 'تحدي الأعصاب والألعاب المستفزة 😂🔥 · مجاني 100%'
                    : 'Troll & Rage Games Zone 😂🔥 · 100% Free'}
                </span>
              </div>
              <p className="max-w-2xl text-xs leading-relaxed text-[#E2E8F0] sm:text-sm">
                {isAr
                  ? 'تعتقد أن أعصابك حديدية؟ اختبر تحملك عبر 150 مرحلة مليئة بالفخاخ والخدع، أو العب الوضع اللانهائي لتحطيم الأرقام القياسية!'
                  : 'Think you have nerves of steel? Progress through 150 escalating levels filled with devious traps, or test your stamina in Endless Mode!'}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#1E293B] bg-[#0B1120] px-3.5 py-2 text-xs">
              <Skull className="h-4 w-4 text-rose-400" />
              <span className="text-[#CBD5E1]">
                {isAr ? 'إجمالي الخسائر:' : 'Total Fails:'}
              </span>
              <strong className="font-mono text-base tabular-nums text-rose-300">
                {stats.totalFails}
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
