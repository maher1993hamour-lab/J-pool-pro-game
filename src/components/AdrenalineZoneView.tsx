import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Car,
  Flame,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  Zap,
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
  ADRENALINE_STORAGE_KEY,
  loadAdrenalineStats,
} from './adrenaline/adrenalineTypes';
import type {AdrenalineGameId, AdrenalineStats} from './adrenaline/adrenalineTypes';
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

const FloorIsLavaCanvas = lazy(() =>
  import('./adrenaline/FloorIsLavaCanvas').then((m) => ({default: m.FloorIsLavaCanvas}))
);
const FreefallPanicCanvas = lazy(() =>
  import('./adrenaline/FreefallPanicCanvas').then((m) => ({default: m.FreefallPanicCanvas}))
);
const LightningReflexCanvas = lazy(() =>
  import('./adrenaline/LightningReflexCanvas').then((m) => ({default: m.LightningReflexCanvas}))
);
const SmashBlastCanvas = lazy(() =>
  import('./adrenaline/SmashBlastCanvas').then((m) => ({default: m.SmashBlastCanvas}))
);
const RoyalDriftGame = lazy(() =>
  import('./adrenaline/drift/RoyalDriftGame').then((m) => ({default: m.RoyalDriftGame}))
);

interface AdrenalineZoneViewProps {
  lang: Language;
  initialGame?: string | null;
}

const VALID_ADRENALINE_GAMES = new Set<AdrenalineGameId>([
  'freefall_panic',
  'royal_drift',
  'smash_blast',
  'floor_lava',
  'lightning_reflex',
]);

export function AdrenalineZoneView({lang, initialGame}: AdrenalineZoneViewProps) {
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
  const [stats, setStats] = useState<AdrenalineStats>(() => loadAdrenalineStats());
  const [activeGame, setActiveGame] = useState<AdrenalineGameId>(() =>
    initialGame && VALID_ADRENALINE_GAMES.has(initialGame as AdrenalineGameId)
      ? (initialGame as AdrenalineGameId)
      : 'smash_blast'
  );
  useEffect(() => {
    if (initialGame && VALID_ADRENALINE_GAMES.has(initialGame as AdrenalineGameId)) {
      setActiveGame(initialGame as AdrenalineGameId);
    }
  }, [initialGame]);
  useEffect(() => {
    syncUrlToGameOrPortal('adrenaline', activeGame);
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
  const [campaignState, setCampaignState] = useState<Record<AdrenalineGameId, CampaignProgress>>(() => ({
    freefall_panic: loadGameCampaign('freefall_panic'),
    royal_drift: loadGameCampaign('royal_drift'),
    smash_blast: loadGameCampaign('smash_blast'),
    floor_lava: loadGameCampaign('floor_lava'),
    lightning_reflex: loadGameCampaign('lightning_reflex'),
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
      window.localStorage.setItem(ADRENALINE_STORAGE_KEY, JSON.stringify(stats));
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

  const handleSmashEnd = (score: number, smashedCount: number): boolean => {
    trackGameOver('smash_blast');
    const isNewBest = score > stats.smashBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(smashedCount / 2)));
    setStats((prev) => ({
      ...prev,
      smashBest: Math.max(prev.smashBest, score),
      totalSmashes: prev.totalSmashes + smashedCount,
    }));

    if (mode === 'endless') {
      setCelebration({
        isOpen: true,
        gameTitle: isAr ? 'تحطيم وتفجير الأهداف' : 'Smash & Blast Mania',
        mode: 'endless',
        scoreText: `${score} ${isAr ? 'نقطة' : 'pts'}`,
        isNewRecord: isNewBest,
      });
    }
    return isNewBest;
  };

  const handleLavaEnd = (meters: number): boolean => {
    trackGameOver('floor_lava');
    const isNewBest = meters > stats.lavaBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(meters / 15)));
    setStats((prev) => ({
      ...prev,
      lavaBest: Math.max(prev.lavaBest, meters),
      totalSmashes: prev.totalSmashes + 1,
    }));

    if (mode === 'endless') {
      setCelebration({
        isOpen: true,
        gameTitle: isAr ? 'الهروب من الحمم البركانية' : 'Floor is Lava — Crazy Jump',
        mode: 'endless',
        scoreText: `${meters}m`,
        isNewRecord: isNewBest,
      });
    }
    return isNewBest;
  };

  const handleLightningEnd = (score: number, hitsCount: number): boolean => {
    trackGameOver('lightning_reflex');
    const isNewBest = score > stats.lightningBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(hitsCount / 2)));
    setStats((prev) => ({
      ...prev,
      lightningBest: Math.max(prev.lightningBest, score),
      totalSmashes: prev.totalSmashes + hitsCount,
    }));

    if (mode === 'endless') {
      setCelebration({
        isOpen: true,
        gameTitle: isAr ? 'ضربة البرق السريعة' : 'Lightning Reflex Smash',
        mode: 'endless',
        scoreText: `${score} ${isAr ? 'نقطة' : 'pts'}`,
        isNewRecord: isNewBest,
      });
    }
    return isNewBest;
  };

  const handleFreefallEnd = (meters: number): boolean => {
    trackGameOver('freefall_panic');
    const isNewBest = meters > stats.freefallBest;
    if (isNewBest) setConfettiKey((k) => k + 1);
    earnGameCoins(isNewBest ? 20 : Math.min(18, 5 + Math.floor(meters / 25)));
    setStats((prev) => ({
      ...prev,
      freefallBest: Math.max(prev.freefallBest, meters),
      totalSmashes: prev.totalSmashes + 1,
    }));
    return isNewBest;
  };

  const games: Array<{
    id: AdrenalineGameId;
    titleAr: string;
    titleEn: string;
    subAr: string;
    subEn: string;
    bestText: string;
    icon: typeof Flame;
    accent: string;
  }> = [
    {
      id: 'freefall_panic',
      titleAr: 'السقوط المرعب (Freefall Panic)',
      titleEn: 'Freefall Panic (Shorts 9:16)',
      subAr: 'سقوط سريع · مخابئ جانبية · تعبيرات مضحكة',
      subEn: 'Vertical Freefall · Hide Zones · Comic Faces',
      bestText: `${stats.freefallBest}m`,
      icon: Wind,
      accent: '#22D3EE',
    },
    {
      id: 'royal_drift',
      titleAr: 'سباق الدريفت الملكي 3D',
      titleEn: 'Royal Neon Drift 3D',
      subAr: '100 مرحلة · قفزات · نيترو · أونلاين',
      subEn: '100 Stages · Ramps · Takedowns · Garage',
      bestText: '3D AAA',
      icon: Car,
      accent: '#F5B942',
    },
    {
      id: 'smash_blast',
      titleAr: 'تحطيم وتفجير الأهداف',
      titleEn: 'Smash & Blast Mania',
      subAr: 'اهتزاز شاشة ومضاعفات x10',
      subEn: 'Exploding Crates · x10 Combo',
      bestText: `${stats.smashBest}`,
      icon: Flame,
      accent: '#F97316',
    },
    {
      id: 'floor_lava',
      titleAr: 'الهروب من الحمم البركانية',
      titleEn: 'Floor is Lava — Crazy Jump',
      subAr: 'قفز عمودي وحمم متصاعدة',
      subEn: 'Crumbling Platforms & Lava',
      bestText: `${stats.lavaBest}m`,
      icon: Sparkles,
      accent: '#FB7185',
    },
    {
      id: 'lightning_reflex',
      titleAr: 'ضربة البرق السريعة',
      titleEn: 'Lightning Reflex Smash',
      subAr: 'تحدي سرعة 30 ثانية',
      subEn: '30s Frantic Target Blitz',
      bestText: `${stats.lightningBest}`,
      icon: Zap,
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
                {isAr ? `القياسي: ${currentGameObj.bestText}` : `Best: ${currentGameObj.bestText}`}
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
                    ? 'تشغيل صوت الانفجارات'
                    : 'Unmute explosion SFX'
                  : isAr
                    ? 'كتم صوت الانفجارات'
                    : 'Mute explosion SFX'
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
        {activeGame === 'royal_drift' ? (
          <div
            className={`rounded-2xl transition-all duration-300 ${
              studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
            }`}
          >
            <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
              <RoyalDriftGame
                lang={lang}
                muted={stats.muted}
              />
            </Suspense>
          </div>
        ) : (
          <>
            <section
              className={`rounded-2xl border border-[#1E293B] bg-[#0B1120]/95 p-3 transition-all duration-300 sm:p-5 ${
                studioMode && activeGame !== 'freefall_panic'
                  ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}`
                  : ''
              }`}
            >
              <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="min-h-[420px]" />}>
              {activeGame === 'smash_blast' && (
                <SmashBlastCanvas
                  key={`smash-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  campaignLevel={currentCampaign.selectedLevel}
                  bestScore={stats.smashBest}
                  muted={stats.muted}
                  onGameOver={handleSmashEnd}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'تحطيم وتفجير الأهداف',
                      'Smash & Blast Mania'
                    )
                  }
                />
              )}
              {activeGame === 'floor_lava' && (
                <FloorIsLavaCanvas
                  key={`lava-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  campaignLevel={currentCampaign.selectedLevel}
                  bestScore={stats.lavaBest}
                  muted={stats.muted}
                  onGameOver={handleLavaEnd}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'الهروب من الحمم البركانية',
                      'Floor is Lava — Crazy Jump'
                    )
                  }
                />
              )}
              {activeGame === 'freefall_panic' && (
                <FreefallPanicCanvas
                  key={`freefall-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  campaignLevel={currentCampaign.selectedLevel}
                  bestScore={stats.freefallBest}
                  muted={stats.muted}
                  onToggleMute={() => setStats((prev) => ({...prev, muted: !prev.muted}))}
                  onGameOver={(meters) => handleFreefallEnd(meters)}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'السقوط المرعب (Freefall Panic)',
                      'Freefall Panic'
                    )
                  }
                />
              )}
              {activeGame === 'lightning_reflex' && (
                <LightningReflexCanvas
                  key={`bolt-${mode}-${currentCampaign.selectedLevel}-${replayKey}`}
                  lang={lang}
                  mode={mode}
                  campaignLevel={currentCampaign.selectedLevel}
                  bestScore={stats.lightningBest}
                  muted={stats.muted}
                  onGameOver={handleLightningEnd}
                  onCampaignWin={(lvl) =>
                    handleCampaignWin(
                      lvl,
                      'ضربة البرق السريعة',
                      'Lightning Reflex Smash'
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
              endlessBestText={currentGameObj.bestText}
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
            <Flame className="h-4 w-4 text-[#F59E0B]" />
            <span>
              {isAr ? 'ألعاب أخرى في منطقة الأدرينالين' : 'More Adrenaline Zone Games'}
            </span>
          </h2>
          <div
            role="tablist"
            aria-label={isAr ? 'ألعاب الأدرينالين' : 'Adrenaline Games'}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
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
                          ? `المرحلة ${camp.unlockedLevel}/150 · قياسي: ${g.bestText}`
                          : `Lvl ${camp.unlockedLevel}/150 · Best: ${g.bestText}`}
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
                      <span className="block font-mono text-sm font-extrabold tabular-nums text-amber-300">
                        {g.bestText}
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
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#F59E0B]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span>
                  {isAr
                    ? 'تحدي الأدرينالين وتفريغ الطاقة 🔥⚡ · مجاني 100%'
                    : 'Adrenaline & Rage Smash Zone 🔥⚡ · 100% Free'}
                </span>
              </div>
              <p className="max-w-2xl text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                {isAr
                  ? 'ألعاب أدرينالين عالية السرعة تعمل بـ 60 إطاراً في الثانية. تجاوز 150 مرحلة تدريجية أو نافس في الوضع اللانهائي!'
                  : 'High-intensity action games running at smooth 60fps. Smash crates, escape lava, and blitz lightning targets across 150 campaign stages or Endless Mode!'}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[#1E293B] bg-[#0B1120] px-3.5 py-2 text-xs">
              <Flame className="h-4 w-4 text-[#F59E0B]" />
              <span className="text-[#CBD5E1]">
                {isAr ? 'إجمالي المحطمات:' : 'Total Smashes:'}
              </span>
              <strong className="font-mono text-base tabular-nums text-amber-300">
                {stats.totalSmashes}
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
