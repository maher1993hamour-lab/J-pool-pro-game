import {useCallback, useEffect, useRef, useState} from 'react';
import {Grid3X3, Hash, Pause, Play, RotateCcw, Sparkles} from 'lucide-react';
import {
  playErrorTone,
  playSequenceNote,
  playStageCompleteFanfare,
  playSuccessChime,
} from '../../utils/academyAudio';
import type {Language} from '../../types';
import {
  createSeededRandom,
  GameMode,
  getBrainGoal,
} from '../campaign/campaignTypes';
import {FullscreenGameShell} from '../campaign/FullscreenGameShell';
import {
  getBiomePalette,
  getFeverInfo,
  getMoodEmoji,
  type HeroMood,
  useSkinStore,
} from '../campaign/gameJuice';
import type {BrainGameResultSummary} from './brainGymTypes';
import {ShareScoreCard} from './ShareScoreCard';

type SequenceMode = 'tiles' | 'numbers';
type GamePhase = 'INTRO' | 'SHOWING' | 'INPUT' | 'LEVEL_CLEAR' | 'FAILED' | 'SUMMARY';

const MAX_ENDLESS_LEVEL = 15;

interface SequenceMemoryGameProps {
  lang: Language;
  muted: boolean;
  bestLevel: number;
  mode?: GameMode;
  campaignLevel?: number;
  onFinishGame: (clearedLevel: number) => boolean;
  onCampaignWin?: (level: number) => void;
  onToggleMute?: () => void;
}

export function SequenceMemoryGame({
  lang,
  muted,
  bestLevel,
  mode: gameMode = 'endless',
  campaignLevel = 1,
  onFinishGame,
  onCampaignWin,
  onToggleMute,
}: SequenceMemoryGameProps) {
  const isAr = lang === 'ar';
  const isCampaign = gameMode === 'campaign';

  // Expanding grid in campaign tiles mode: 3x3 (L1-35) -> 4x4 (L36-95) -> 5x5 (L96-150)
  const gridDim = isCampaign
    ? campaignLevel >= 96
      ? 5
      : campaignLevel >= 36
        ? 4
        : 3
    : 3;
  const tileCount = gridDim * gridDim;
  const campaignGoal = getBrainGoal(campaignLevel);

  const [seqMode, setSeqMode] = useState<SequenceMode>('tiles');
  const [phase, setPhase] = useState<GamePhase>('INTRO');
  const [level, setLevel] = useState(1);
  const [sequence, setSequence] = useState<number[]>([]);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [activeFlashIdx, setActiveFlashIdx] = useState<number | null>(null);
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);
  const [clearedLevel, setClearedLevel] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [combo, setCombo] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [mood, setMood] = useState<HeroMood>('idle');
  const [paused, setPaused] = useState(false);
  const wasShowingOnPauseRef = useRef(false);

  const {activeSkin} = useSkinStore();
  const palette = getBiomePalette(isCampaign ? campaignLevel : level);
  const fever = getFeverInfo(combo);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const generateSequence = (lvl: number, targetMode: SequenceMode): number[] => {
    const length = isCampaign ? campaignGoal : lvl + 2;
    const maxVal = targetMode === 'tiles' ? tileCount : 10;
    const rand = isCampaign ? createSeededRandom(campaignLevel, 1001) : Math.random;
    const arr: number[] = [];
    for (let i = 0; i < length; i++) {
      let next = Math.floor(rand() * maxVal);
      if (i > 0 && next === arr[i - 1]) {
        next = (next + 1 + Math.floor(rand() * (maxVal - 1))) % maxVal;
      }
      arr.push(next);
    }
    return arr;
  };

  const playSequencePlayback = useCallback(
    (seq: number[], lvl: number) => {
      clearTimers();
      setPhase('SHOWING');
      setUserInput([]);
      setActiveFlashIdx(null);

    const speedFactor = isCampaign ? campaignLevel * 2 : lvl * 18;
    const stepInterval = Math.max(300, 680 - speedFactor);
    const holdDuration = Math.max(190, stepInterval - 130);

    seq.forEach((item, stepIdx) => {
      const startDelay = 380 + stepIdx * stepInterval;
      const showId = window.setTimeout(() => {
        setActiveFlashIdx(item);
        playSequenceNote(item % 10, muted);
      }, startDelay);

      const hideId = window.setTimeout(() => {
        setActiveFlashIdx(null);
      }, startDelay + holdDuration);

      timersRef.current.push(showId, hideId);
    });

    const readyDelay = 380 + seq.length * stepInterval + 80;
    const readyId = window.setTimeout(() => {
      setActiveFlashIdx(null);
      setPhase('INPUT');
    }, readyDelay);
      timersRef.current.push(readyId);
    },
    [clearTimers, isCampaign, campaignLevel, muted]
  );

  const startNewRun = (selectedMode: SequenceMode = seqMode) => {
    clearTimers();
    setPaused(false);
    wasShowingOnPauseRef.current = false;
    setLevel(isCampaign ? campaignLevel : 1);
    setClearedLevel(0);
    setIsNewBest(false);
    setCombo(0);
    setMood('idle');
    setIsFullscreen(true);
    const startLvl = isCampaign ? campaignLevel : 1;
    const seq = generateSequence(startLvl, selectedMode);
    setSequence(seq);
    playSequencePlayback(seq, startLvl);
  };

  const advanceToLevel = (nextLvl: number) => {
    setLevel(nextLvl);
    const seq = generateSequence(nextLvl, seqMode);
    setSequence(seq);
    playSequencePlayback(seq, nextLvl);
  };

  const handleExit = () => {
    clearTimers();
    setPaused(false);
    wasShowingOnPauseRef.current = false;
    setIsFullscreen(false);
    setPhase('INTRO');
  };

  const pauseGame = useCallback(() => {
    if (paused) return;
    if (phase === 'SHOWING' || phase === 'INPUT') {
      if (phase === 'SHOWING') {
        wasShowingOnPauseRef.current = true;
        clearTimers();
        setActiveFlashIdx(null);
      }
      setPaused(true);
    }
  }, [clearTimers, paused, phase]);

  const resumeGame = useCallback(() => {
    if (!paused) return;
    setPaused(false);
    if (wasShowingOnPauseRef.current) {
      wasShowingOnPauseRef.current = false;
      playSequencePlayback(sequence, level);
    }
  }, [level, paused, playSequencePlayback, sequence]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) pauseGame();
    };
    window.addEventListener('blur', pauseGame);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', pauseGame);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pauseGame]);

  const handleTileTap = (value: number) => {
    if (phase !== 'INPUT' || paused) return;

    playSequenceNote(value % 10, muted);
    setPressedIdx(value);
    const pressTimer = window.setTimeout(() => setPressedIdx(null), 160);
    timersRef.current.push(pressTimer);

    const stepIndex = userInput.length;
    const expected = sequence[stepIndex];

    if (value !== expected) {
      playErrorTone(muted);
      setCombo(0);
      setMood('shock');
      setShakeKey((k) => k + 1);
      if (isCampaign) {
        setPhase('FAILED');
        return;
      }
      const finalCleared = level - 1;
      setClearedLevel(finalCleared);
      const newBest = onFinishGame(finalCleared);
      setIsNewBest(newBest);
      setIsFullscreen(false);
      setPhase('SUMMARY');
      return;
    }

    const nextCombo = combo + 1;
    setCombo(nextCombo);
    setMood(nextCombo >= 3 ? 'fever' : 'happy');

    const nextInput = [...userInput, value];
    setUserInput(nextInput);

    if (nextInput.length === sequence.length) {
      setMood('win');
      if (isCampaign) {
        playStageCompleteFanfare(muted);
        setIsFullscreen(false);
        setPhase('INTRO');
        onCampaignWin?.(campaignLevel);
        return;
      }

      setClearedLevel(level);
      if (level >= MAX_ENDLESS_LEVEL) {
        playStageCompleteFanfare(muted);
        const newBest = onFinishGame(MAX_ENDLESS_LEVEL);
        setIsNewBest(newBest);
        setIsFullscreen(false);
        setPhase('SUMMARY');
      } else {
        playSuccessChime(muted);
        setPhase('LEVEL_CLEAR');
        const nextTimer = window.setTimeout(() => {
          advanceToLevel(level + 1);
        }, 720);
        timersRef.current.push(nextTimer);
      }
    }
  };

  const handleTileTapRef = useRef(handleTileTap);
  handleTileTapRef.current = handleTileTap;

  // Keyboard shortcuts: 1-9 (tiles 3x3 or numbers), 0 (numbers), P/Escape (pause)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'KeyP' || e.code === 'Escape') && (phase === 'SHOWING' || phase === 'INPUT' || paused)) {
        e.preventDefault();
        if (paused) resumeGame();
        else pauseGame();
        return;
      }
      if (phase !== 'INPUT' || paused) return;
      if (seqMode === 'numbers' && e.key >= '0' && e.key <= '9') {
        handleTileTapRef.current(Number(e.key));
      } else if (seqMode === 'tiles' && gridDim === 3 && e.key >= '1' && e.key <= '9') {
        handleTileTapRef.current(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gridDim, pauseGame, paused, phase, resumeGame, seqMode]);

  const percentile = Math.min(99, Math.max(12, 22 + clearedLevel * 6));

  const shareSummary: BrainGameResultSummary = {
    gameId: 'sequence',
    headlineAr: `مستوى ذاكرتي: ${clearedLevel} — أسرع من ${percentile}% من اللاعبين على JuzoorPlay!`,
    headlineEn: `My Memory Level: ${clearedLevel} — Smarter than ${percentile}% of players on JuzoorPlay!`,
    percentile,
    metricValue: `${clearedLevel} / ${MAX_ENDLESS_LEVEL}`,
    metricLabelAr: 'أعلى مستوى ذاكرة',
    metricLabelEn: 'Memory Level',
    isNewBest,
  };

  const progressPct =
    sequence.length > 0 ? Math.round((userInput.length / sequence.length) * 100) : 0;

  const gridColsClass =
    gridDim === 5 ? 'grid-cols-5 max-w-md' : gridDim === 4 ? 'grid-cols-4 max-w-sm' : 'grid-cols-3 max-w-xs sm:max-w-sm';

  const phaseContent =
    phase === 'INTRO' ? (
      <div className="space-y-5 rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#151F32] text-[#F59E0B]">
          <Grid3X3 className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-bold text-[#F8FAFC]">
            {isCampaign
              ? isAr
                ? `تحدي الذاكرة — المرحلة ${campaignLevel} / 150`
                : `Sequence Memory — Level ${campaignLevel} / 150`
              : isAr
                ? 'تحدي تسلسل الأرقام والأنماط'
                : 'Sequence Memory Challenge'}
          </h3>
          <p className="mx-auto max-w-lg text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
            {isCampaign
              ? isAr
                ? `احفظ تسلسلاً من ${campaignGoal} خطوات على لوحة ${gridDim}×${gridDim} وأعد إدخاله بالترتيب الصحيح لتجتاز المرحلة.`
                : `Memorize a unique ${campaignGoal}-step sequence on a ${gridDim}×${gridDim} board and repeat it in exact order to clear this stage.`
              : isAr
                ? 'احفظ تسلسل المربعات المضيئة أو الأرقام وأعد إدخاله بالترتيب الصحيح. يزداد الطول في كل مستوى من 1 إلى 15!'
                : 'Watch the glowing sequence and repeat it in exact order. Each level adds one step from Level 1 up to Level 15!'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mx-auto inline-flex rounded-xl border border-[#1E293B] bg-[#151F32] p-1">
          <button
            type="button"
            onClick={() => setSeqMode('tiles')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              seqMode === 'tiles'
                ? 'bg-[#F59E0B] text-[#0B1120]'
                : 'text-[#9FB0C9] hover:text-[#F8FAFC]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>
              {isAr
                ? `نمط المربعات (${gridDim}×${gridDim})`
                : `Glowing Tiles (${gridDim}×${gridDim})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSeqMode('numbers')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              seqMode === 'numbers'
                ? 'bg-[#F59E0B] text-[#0B1120]'
                : 'text-[#9FB0C9] hover:text-[#F8FAFC]'
            }`}
          >
            <Hash className="h-3.5 w-3.5" />
            <span>{isAr ? 'تسلسل الأرقام' : 'Number Digits'}</span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => startNewRun(seqMode)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F59E0B] px-8 text-sm font-extrabold text-[#0B1120] shadow-lg shadow-[#F59E0B]/20 transition-transform hover:-translate-y-0.5 hover:bg-[#FBBF24]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {isCampaign
                ? isAr
                  ? `ابدأ المرحلة ${campaignLevel} (${campaignGoal} خطوات)`
                  : `Start Level ${campaignLevel} (${campaignGoal} Steps)`
                : isAr
                  ? 'ابدأ التحدي (المستوى 1)'
                  : 'Start Challenge (Level 1)'}
            </span>
          </button>

          {!isCampaign && bestLevel > 0 && (
            <p className="font-mono text-xs tabular-nums text-[#7DD3FC]">
              {isAr
                ? `أفضل مستوى شخصي: ${bestLevel} / ${MAX_ENDLESS_LEVEL}`
                : `Personal Best: Level ${bestLevel} / ${MAX_ENDLESS_LEVEL}`}
            </p>
          )}
        </div>
      </div>
    ) : phase === 'SUMMARY' ? (
      <div className="animate-soft-reveal rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#F59E0B]/50 bg-[#151F32] text-[#F59E0B]">
          <Sparkles className="h-7 w-7" />
        </div>
        <h3 className="text-2xl font-bold text-[#F8FAFC]">
          {clearedLevel >= MAX_ENDLESS_LEVEL
            ? isAr
              ? 'أسطوري! أتممت جميع المستويات الـ 15!'
              : 'Legendary! All 15 Levels Conquered!'
            : isAr
              ? `انتهت الجولة — المستوى المحقق: ${clearedLevel}`
              : `Round Over — Cleared Level ${clearedLevel}`}
        </h3>
        <p className="mt-1.5 text-xs text-[#CBD5E1] sm:text-sm">
          {isAr
            ? `أعلى رقم قياسي شخصي لك الآن: المستوى ${Math.max(bestLevel, clearedLevel)}`
            : `Your personal best memory level is now Level ${Math.max(bestLevel, clearedLevel)}`}
        </p>

        <ShareScoreCard lang={lang} summary={shareSummary} />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => startNewRun(seqMode)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-6 text-xs font-extrabold text-[#0B1120] transition-colors hover:bg-[#FBBF24]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'العب مرة أخرى' : 'Play Again'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPhase('INTRO')}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#1E293B] bg-[#151F32] px-5 text-xs font-semibold text-[#CBD5E1] hover:border-[#F59E0B]/50"
          >
            <span>{isAr ? 'تغيير النمط' : 'Switch Mode'}</span>
          </button>
        </div>
      </div>
    ) : (
      <div
        key={shakeKey}
        className={`relative flex h-full flex-1 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl border bg-gradient-to-br p-4 sm:p-7 ${palette.cssGradient} ${
          fever.isFever
            ? 'animate-fever-glow border-amber-400/70'
            : 'border-slate-700/45'
        } ${shakeKey > 0 && phase === 'FAILED' ? 'animate-juice-shake' : ''}`}
      >
        {/* Expressive Mascot & Status */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2.5">
            <span
              key={`${mood}-${userInput.length}`}
              className="animate-juice-pop inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 text-2xl shadow-lg"
              style={{
                borderColor: activeSkin.primary,
                backgroundColor: `${activeSkin.primary}22`,
                boxShadow: `0 0 18px ${activeSkin.glow}55`,
              }}
              aria-hidden="true"
            >
              {getMoodEmoji(mood, activeSkin)}
            </span>
            {combo >= 2 && (
              <span className="animate-juice-pop rounded-full border border-amber-300/60 bg-amber-500/20 px-2.5 py-0.5 font-mono text-xs font-black text-amber-200">
                {fever.isFever ? fever.label : `⚡ x${fever.mult}`}
              </span>
            )}
            {(phase === 'SHOWING' || phase === 'INPUT' || paused) && (
              <button
                type="button"
                onClick={() => (paused ? resumeGame() : pauseGame())}
                aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-600/60 bg-[#070D1F]/80 text-[#CBD5E1] transition-colors hover:border-[#38BDF8] hover:text-white"
              >
                {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
          <span
            className={`text-sm font-extrabold sm:text-base ${
              paused
                ? 'text-amber-300'
                : phase === 'SHOWING'
                  ? 'text-[#7DD3FC]'
                  : phase === 'LEVEL_CLEAR'
                    ? 'text-emerald-300'
                    : phase === 'FAILED'
                      ? 'text-rose-300'
                      : 'text-[#E6B35A]'
            }`}
          >
            {paused
              ? isAr
                ? 'متوقف مؤقتاً'
                : 'Paused'
              : phase === 'SHOWING'
                ? isAr
                  ? 'شاهد التسلسل بتركيز…'
                  : 'Watch closely…'
                : phase === 'LEVEL_CLEAR'
                  ? isAr
                    ? 'ممتاز! جاري الانتقال للمستوى التالي…'
                    : 'Level Cleared! Next up…'
                  : phase === 'FAILED'
                    ? isAr
                      ? 'خطأ في الترتيب! أعد المحاولة الآن'
                      : 'Wrong tile! Try this stage again'
                    : isAr
                      ? `دورك الآن (${userInput.length}/${sequence.length})`
                      : `Your Turn (${userInput.length}/${sequence.length})`}
          </span>
        </div>

        {/* Paused overlay or Failed retry prompt inside fullscreen */}
        {paused ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#1E293B] bg-[#151F32] px-8 py-7 text-center shadow-2xl">
            <p className="text-lg font-extrabold text-[#F8FAFC]">
              {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Paused'}
            </p>
            {wasShowingOnPauseRef.current && (
              <p className="text-xs text-[#9FB0C9]">
                {isAr ? 'سيُعاد عرض التسلسل عند المتابعة' : 'Sequence will replay on resume'}
              </p>
            )}
            <button
              type="button"
              onClick={resumeGame}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-7 text-sm font-extrabold text-[#0B1120] hover:bg-[#FBBF24]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{isAr ? 'متابعة' : 'Resume'}</span>
            </button>
          </div>
        ) : phase === 'FAILED' ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <button
              type="button"
              onClick={() => startNewRun(seqMode)}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F59E0B] px-8 text-sm font-extrabold text-[#0B1120] shadow-lg transition hover:bg-[#FBBF24] active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isAr ? 'إعادة المرحلة' : 'Retry Stage'}</span>
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="rounded-xl border border-[#1E293B] bg-[#151F32] px-5 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500"
            >
              {isAr ? 'رجوع' : 'Back'}
            </button>
          </div>
        ) : seqMode === 'tiles' ? (
          <div className={`mx-auto grid w-full gap-2.5 sm:gap-3 ${gridColsClass}`}>
            {Array.from({length: tileCount}, (_, idx) => {
              const isHighlighted = activeFlashIdx === idx || pressedIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={phase !== 'INPUT'}
                  onClick={() => handleTileTap(idx)}
                  style={
                    isHighlighted
                      ? {
                          background: `linear-gradient(135deg, ${activeSkin.primary}, ${activeSkin.secondary})`,
                          borderColor: activeSkin.accent,
                          boxShadow: `0 0 24px ${activeSkin.glow}`,
                        }
                      : undefined
                  }
                  className={`flex aspect-square touch-manipulation items-center justify-center rounded-2xl border-2 font-mono font-extrabold tabular-nums transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                    gridDim === 5 ? 'text-lg sm:text-xl' : gridDim === 4 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                  } ${
                    isHighlighted
                      ? 'scale-95 text-[#070D1F]'
                      : phase === 'INPUT'
                        ? 'border-slate-700/60 bg-[#152242]/90 text-[#CBD5E1] hover:border-[#38BDF8]/70 hover:bg-[#1C2D56] active:scale-90'
                        : 'border-slate-800/80 bg-[#070D1F]/70 text-[#475569]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto w-full max-w-md space-y-5">
            {/* Number Flash Display */}
            <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-slate-700/50 bg-[#070D1F]">
              {phase === 'SHOWING' ? (
                activeFlashIdx !== null ? (
                  <span className="font-mono text-6xl font-black tabular-nums text-[#38BDF8]">
                    {activeFlashIdx}
                  </span>
                ) : (
                  <span className="text-xs text-[#7084A3]">•••</span>
                )
              ) : phase === 'LEVEL_CLEAR' ? (
                <span className="text-lg font-bold text-emerald-300">
                  {isAr ? 'صحيح 100%!' : '100% Accurate!'}
                </span>
              ) : (
                <div className="space-y-1 text-center">
                  <p
                    dir="ltr"
                    className="font-mono text-3xl font-bold tracking-widest tabular-nums text-[#E6B35A]"
                  >
                    {userInput.length > 0 ? userInput.join(' ') : '—'}
                  </p>
                  <p className="text-[11px] text-[#9FB0C9]">
                    {isAr ? 'أدخل الأرقام بالترتيب الذي شاهدته' : 'Tap the digits in order'}
                  </p>
                </div>
              )}
            </div>

            {/* Numeric Keypad */}
            <div dir="ltr" className="grid grid-cols-5 gap-2.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit) => {
                const isPressed = pressedIdx === digit;
                return (
                  <button
                    key={digit}
                    type="button"
                    disabled={phase !== 'INPUT'}
                    onClick={() => handleTileTap(digit)}
                    style={
                      isPressed
                        ? {
                            background: `linear-gradient(135deg, ${activeSkin.primary}, ${activeSkin.secondary})`,
                            borderColor: activeSkin.accent,
                          }
                        : undefined
                    }
                    className={`flex h-16 touch-manipulation items-center justify-center rounded-xl border-2 font-mono text-xl font-bold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                      isPressed
                        ? 'scale-90 text-[#070D1F]'
                        : phase === 'INPUT'
                          ? 'border-slate-700/60 bg-[#152242]/90 text-[#F8FAFC] hover:border-[#38BDF8]/70 hover:bg-[#1E2F56] active:scale-90'
                          : 'border-slate-800/80 bg-[#070D1F]/70 text-[#475569]'
                    }`}
                  >
                    {digit}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );

  return (
    <FullscreenGameShell
      lang={lang}
      gameId="sequence"
      isFullscreen={isFullscreen}
      title={isAr ? 'تسلسل الأرقام والأنماط' : 'Sequence Memory'}
      badgeText={
        isCampaign
          ? isAr
            ? `المرحلة ${campaignLevel}/150`
            : `LVL ${campaignLevel}/150`
          : isAr
            ? `المستوى ${level}/${MAX_ENDLESS_LEVEL}`
            : `LVL ${level}/${MAX_ENDLESS_LEVEL}`
      }
      progressPct={phase === 'INTRO' || phase === 'SUMMARY' ? undefined : progressPct}
      progressLabel={
        phase === 'INTRO' || phase === 'SUMMARY' ? undefined : `${userInput.length}/${sequence.length}`
      }
      muted={muted}
      accentClass="from-[#F59E0B] to-amber-300"
      feverCombo={phase === 'INTRO' || phase === 'SUMMARY' ? 0 : combo}
      onToggleFullscreen={() => setIsFullscreen((f) => !f)}
      onExitFullscreen={handleExit}
      onRestart={phase === 'INTRO' ? undefined : () => startNewRun(seqMode)}
      onToggleMute={onToggleMute}
    >
      {phaseContent}
    </FullscreenGameShell>
  );
}
