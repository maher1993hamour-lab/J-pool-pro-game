import {useCallback, useEffect, useRef, useState} from 'react';
import {Eye, Flame, Pause, Play, RotateCcw, Timer} from 'lucide-react';
import {
  playErrorTone,
  playStageCompleteFanfare,
  playSuccessChime,
  playTickWarning,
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

interface ColorItem {
  id: 'red' | 'blue' | 'green' | 'yellow' | 'purple';
  ar: string;
  en: string;
  hex: string;
  shape: string;
}

const STROOP_COLORS: ColorItem[] = [
  {id: 'red', ar: 'أحمر', en: 'RED', hex: '#F87171', shape: '●'},
  {id: 'blue', ar: 'أزرق', en: 'BLUE', hex: '#38BDF8', shape: '▲'},
  {id: 'green', ar: 'أخضر', en: 'GREEN', hex: '#34D399', shape: '■'},
  {id: 'yellow', ar: 'أصفر', en: 'YELLOW', hex: '#FACC15', shape: '◆'},
  {id: 'purple', ar: 'بنفسجي', en: 'PURPLE', hex: '#C084FC', shape: '★'},
];

interface StroopTrial {
  wordColor: ColorItem;
  inkColor: ColorItem;
}

function makeStroopTrial(rand: () => number, incongruentRate = 0.8): StroopTrial {
  const wordColor = STROOP_COLORS[Math.floor(rand() * STROOP_COLORS.length)];
  let inkColor = wordColor;
  if (rand() < incongruentRate) {
    const others = STROOP_COLORS.filter((c) => c.id !== wordColor.id);
    inkColor = others[Math.floor(rand() * others.length)];
  }
  return {wordColor, inkColor};
}

interface StroopFocusGameProps {
  lang: Language;
  muted: boolean;
  bestScore: number;
  mode?: GameMode;
  campaignLevel?: number;
  onFinishGame: (score: number) => boolean;
  onCampaignWin?: (level: number) => void;
  onToggleMute?: () => void;
}

export function StroopFocusGame({
  lang,
  muted,
  bestScore,
  mode: gameMode = 'endless',
  campaignLevel = 1,
  onFinishGame,
  onCampaignWin,
  onToggleMute,
}: StroopFocusGameProps) {
  const isAr = lang === 'ar';
  const isCampaign = gameMode === 'campaign';
  const campaignGoal = getBrainGoal(campaignLevel);
  const incongruentRate = isCampaign ? Math.min(0.95, 0.7 + campaignLevel * 0.002) : 0.8;

  const randRef = useRef<() => number>(Math.random);

  const [phase, setPhase] = useState<'INTRO' | 'PLAYING' | 'PAUSED' | 'SUMMARY'>('INTRO');
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [trial, setTrial] = useState<StroopTrial>(() =>
    makeStroopTrial(Math.random, incongruentRate)
  );
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [mood, setMood] = useState<HeroMood>('idle');

  const {activeSkin} = useSkinStore();
  const palette = getBiomePalette(isCampaign ? campaignLevel : Math.max(1, correctCount * 3));
  const fever = getFeverInfo(streak);

  const startRound = () => {
    const rng = isCampaign ? createSeededRandom(campaignLevel, 1004) : Math.random;
    randRef.current = rng;
    setSecondsLeft(45);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setAttempts(0);
    setIsNewBest(false);
    setMood('idle');
    setIsFullscreen(true);
    setTrial(makeStroopTrial(rng, incongruentRate));
    setPhase('PLAYING');
  };

  const handleExit = () => {
    setIsFullscreen(false);
    setPhase('INTRO');
  };

  const scoreRef = useRef(score);
  const mutedRef = useRef(muted);
  const onFinishGameRef = useRef(onFinishGame);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    onFinishGameRef.current = onFinishGame;
  }, [onFinishGame]);

  useEffect(() => {
    if (phase !== 'PLAYING' || isCampaign) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 6) {
          playTickWarning(mutedRef.current);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, isCampaign]);

  useEffect(() => {
    if (phase === 'PLAYING' && !isCampaign && secondsLeft === 0) {
      playStageCompleteFanfare(mutedRef.current);
      const newBest = onFinishGameRef.current(scoreRef.current);
      setIsNewBest(newBest);
      setIsFullscreen(false);
      setPhase('SUMMARY');
    }
  }, [secondsLeft, phase, isCampaign]);

  useEffect(() => {
    const autoPause = () => {
      setPhase((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev));
    };
    const onVisibility = () => {
      if (document.hidden) autoPause();
    };
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handlePickColor = useCallback(
    (picked: ColorItem) => {
      if (phase !== 'PLAYING') return;
      setAttempts((a) => a + 1);

      if (picked.id === trial.inkColor.id) {
        const nextStreak = streak + 1;
        const bonus = nextStreak >= 8 ? 30 : nextStreak >= 4 ? 20 : 10;
        setScore((s) => s + bonus);
        setStreak(nextStreak);
        setCorrectCount((c) => c + 1);
        setMood(nextStreak >= 3 ? 'fever' : 'happy');
        setFlash('correct');
        window.setTimeout(() => setFlash(null), 150);

        if (isCampaign && nextStreak >= campaignGoal) {
          playStageCompleteFanfare(mutedRef.current);
          setIsFullscreen(false);
          setPhase('INTRO');
          onCampaignWin?.(campaignLevel);
          return;
        }

        playSuccessChime(mutedRef.current);
      } else {
        playErrorTone(mutedRef.current);
        setStreak(0);
        setMood('shock');
        setShakeKey((k) => k + 1);
        setFlash('wrong');
        window.setTimeout(() => setFlash(null), 180);
      }

      setTrial(makeStroopTrial(randRef.current, incongruentRate));
    },
    [phase, trial.inkColor.id, streak, isCampaign, campaignGoal, onCampaignWin, campaignLevel, incongruentRate]
  );

  // Keyboard shortcuts 1-5 for color choices and P/Escape for pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'KeyP' || e.code === 'Escape') && (phase === 'PLAYING' || phase === 'PAUSED')) {
        e.preventDefault();
        setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        return;
      }
      if (phase !== 'PLAYING') return;
      const idx = ['1', '2', '3', '4', '5'].indexOf(e.key);
      if (idx !== -1 && STROOP_COLORS[idx]) {
        handlePickColor(STROOP_COLORS[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handlePickColor]);

  const accuracy = attempts > 0 ? Math.round((correctCount / attempts) * 100) : 0;
  const percentile = Math.min(99, Math.max(15, Math.round(20 + (score / 380) * 76)));

  const shareSummary: BrainGameResultSummary = {
    gameId: 'stroop',
    headlineAr: `تركيزي في تحدي الألوان: ${score} نقطة — أدق من ${percentile}% من اللاعبين على JuzoorPlay!`,
    headlineEn: `My Color Focus Score: ${score} pts — Sharper than ${percentile}% of players on JuzoorPlay!`,
    percentile,
    metricValue: `${score}`,
    metricLabelAr: 'نقطة تركيز (45 ثانية)',
    metricLabelEn: '45s Focus Score',
    isNewBest,
  };

  const progressPct = isCampaign
    ? Math.round((streak / campaignGoal) * 100)
    : Math.round(((45 - secondsLeft) / 45) * 100);

  const phaseContent =
    phase === 'INTRO' ? (
      <div className="space-y-5 rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#151F32] text-[#F59E0B]">
          <Eye className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-[#F8FAFC]">
            {isCampaign
              ? isAr
                ? `تحدي التركيز والألوان — المرحلة ${campaignLevel} / 150`
                : `Stroop Focus — Level ${campaignLevel} / 150`
              : isAr
                ? 'تحدي التركيز والألوان (اختبار ستروب)'
                : 'Stroop Color Focus Test'}
          </h3>
          <p className="mx-auto max-w-lg text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
            {isCampaign
              ? isAr
                ? `اختر لون الحبر الفعلي ${campaignGoal} مرات متتالية بدون خطأ لتجتاز المرحلة!`
                : `Pick ${campaignGoal} consecutive ink colors without an error to clear this stage!`
              : isAr
                ? 'اضغط على لون الحبر الذي كُتبت به الكلمة — وليس معنى الكلمة المكتوبة! معك 45 ثانية لاختبار تركيز دماغك.'
                : 'Tap the COLOR OF THE INK rather than the written word! You have 45 seconds to beat brain interference.'}
          </p>
        </div>

        <button
          type="button"
          onClick={startRound}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F59E0B] px-8 text-sm font-extrabold text-[#0B1120] shadow-lg shadow-[#F59E0B]/20 transition-transform hover:-translate-y-0.5 hover:bg-[#FBBF24]"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>
            {isCampaign
              ? isAr
                ? `ابدأ المرحلة ${campaignLevel} (${campaignGoal} متتالية)`
                : `Start Level ${campaignLevel} (${campaignGoal} Streak)`
              : isAr
                ? 'ابدأ اختبار التركيز (45 ثانية)'
                : 'Start Focus Test (45s)'}
          </span>
        </button>

        {!isCampaign && bestScore > 0 && (
          <p className="font-mono text-xs tabular-nums text-[#7DD3FC]">
            {isAr ? `أفضل نتيجة شخصية: ${bestScore} نقطة` : `Personal Best: ${bestScore} pts`}
          </p>
        )}
      </div>
    ) : phase === 'SUMMARY' ? (
      <div className="animate-soft-reveal rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-center sm:p-8">
        <h3 className="text-2xl font-bold text-[#F8FAFC]">
          {isAr ? 'انتهى اختبار التركيز والألوان!' : 'Color Focus Test Complete!'}
        </h3>
        <p className="mt-1.5 text-xs text-[#CBD5E1] sm:text-sm">
          {isAr
            ? `الإجابات الصحيحة: ${correctCount} من ${attempts} (دقة ${accuracy}%)`
            : `Correct: ${correctCount} / ${attempts} (${accuracy}% accuracy)`}
        </p>

        <ShareScoreCard lang={lang} summary={shareSummary} />

        <div className="mt-5">
          <button
            type="button"
            onClick={startRound}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-6 text-xs font-extrabold text-[#0B1120] transition-colors hover:bg-[#FBBF24]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'تحدٍّ جديد' : 'Play Again'}</span>
          </button>
        </div>
      </div>
    ) : (
      <div
        className={`flex h-full flex-1 flex-col items-center justify-center gap-6 rounded-2xl border bg-gradient-to-br p-5 sm:p-8 ${palette.cssGradient} ${
          fever.isFever ? 'animate-fever-glow border-amber-400/70' : 'border-slate-700/45'
        }`}
      >
        {/* HUD */}
        <div className="flex w-full max-w-xl items-center justify-between gap-3">
          {isCampaign ? (
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#F59E0B]">
              <Flame className="h-4 w-4 text-orange-400" />
              <span>
                {isAr
                  ? `السلسلة الحالية: ${streak} / ${campaignGoal}`
                  : `Streak: ${streak} / ${campaignGoal}`}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 font-mono text-base font-bold tabular-nums">
                <Timer className={`h-4 w-4 ${secondsLeft <= 8 ? 'text-rose-400' : 'text-[#38BDF8]'}`} />
                <span className={secondsLeft <= 8 ? 'text-rose-300' : 'text-[#F8FAFC]'}>
                  {secondsLeft}s
                </span>
              </div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#E6B35A]">
                {score} {isAr ? 'نقطة' : 'pts'}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span
              key={`${mood}-${correctCount}`}
              className="animate-juice-pop inline-flex h-9 w-9 items-center justify-center rounded-xl border text-lg"
              style={{
                borderColor: activeSkin.primary,
                backgroundColor: `${activeSkin.primary}22`,
              }}
              aria-hidden="true"
            >
              {getMoodEmoji(mood, activeSkin)}
            </span>
            <Flame className={`h-4 w-4 ${streak >= 4 ? 'text-orange-400' : 'text-[#7084A3]'}`} />
            <span className="font-mono text-xs font-bold tabular-nums text-orange-200">
              {streak}
            </span>
            <button
              type="button"
              onClick={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
              aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
              className="ms-1 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-600/60 bg-[#070D1F]/80 text-[#CBD5E1] transition-colors hover:border-[#38BDF8] hover:text-white"
            >
              {phase === 'PAUSED' ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {phase === 'PAUSED' ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#1E293B] bg-[#151F32] px-8 py-7 text-center shadow-2xl">
            <p className="text-lg font-extrabold text-[#F8FAFC]">
              {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Paused'}
            </p>
            <button
              type="button"
              onClick={() => setPhase('PLAYING')}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-7 text-sm font-extrabold text-[#0B1120] hover:bg-[#FBBF24]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{isAr ? 'متابعة' : 'Resume'}</span>
            </button>
          </div>
        ) : (
          <>
            {/* Prompt reminder */}
            <p className="text-center text-sm font-semibold text-[#9FB0C9]">
              {isAr
                ? 'اختر لون الحبر (وليس الكلمة المكتوبة):'
                : 'Click the INK COLOR (not the written word):'}
            </p>

            {/* Word Display */}
            <div
              key={`${trial.wordColor.id}-${trial.inkColor.id}-${shakeKey}`}
              className={`w-full max-w-md rounded-2xl border-2 p-8 text-center transition-colors duration-150 sm:p-10 ${
                flash === 'correct'
                  ? 'animate-juice-pop border-emerald-400 bg-emerald-500/20'
                  : flash === 'wrong'
                    ? 'animate-juice-shake border-rose-400 bg-rose-500/20'
                    : fever.isFever
                      ? 'border-amber-400/70 bg-[#070D1F]/90 shadow-lg shadow-amber-500/20'
                      : 'border-slate-700/50 bg-[#070D1F]/85'
              }`}
            >
              <p
                className="select-none text-5xl font-black tracking-wide sm:text-6xl"
                style={{color: trial.inkColor.hex}}
              >
                {isAr ? trial.wordColor.ar : trial.wordColor.en}
              </p>
              <p className="mt-2 font-mono text-xs tracking-widest opacity-60" style={{color: trial.inkColor.hex}} aria-hidden="true">
                {trial.inkColor.shape}
              </p>
            </div>

            {/* 5 Color Choice Buttons with shape indicators for color-blind accessibility */}
            <div className="grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-5">
              {STROOP_COLORS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handlePickColor(c)}
                  className="flex h-16 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-slate-700/55 bg-[#152242]/90 px-2 text-xs font-bold text-[#F8FAFC] transition-transform hover:-translate-y-0.5 hover:border-[#38BDF8] hover:bg-[#1E2F56] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="text-sm leading-none"
                      style={{color: c.hex}}
                    >
                      {c.shape}
                    </span>
                    <span>{isAr ? c.ar : c.en}</span>
                  </div>
                  <span className="text-[10px] font-medium text-[#7084A3]">[{idx + 1}]</span>
                </button>
              ))}
            </div>
          </>
        )}

        {flash === 'wrong' && isCampaign && (
          <p className="text-xs font-bold text-rose-300">
            {isAr
              ? 'خطأ! تم تصفير السلسلة، ركّز على لون الحبر'
              : 'Wrong ink color! Streak reset — focus!'}
          </p>
        )}
      </div>
    );

  return (
    <FullscreenGameShell
      lang={lang}
      gameId="stroop"
      isFullscreen={isFullscreen}
      title={isAr ? 'تحدي التركيز والألوان' : 'Stroop Color Focus'}
      badgeText={
        isCampaign
          ? isAr
            ? `المرحلة ${campaignLevel}/150`
            : `LVL ${campaignLevel}/150`
          : `${secondsLeft}s`
      }
      progressPct={phase === 'INTRO' || phase === 'SUMMARY' ? undefined : progressPct}
      progressLabel={
        phase === 'INTRO' || phase === 'SUMMARY'
          ? undefined
          : isCampaign
            ? `${streak}/${campaignGoal}`
            : `${secondsLeft}s`
      }
      muted={muted}
      accentClass="from-[#F59E0B] to-amber-300"
      feverCombo={phase === 'INTRO' || phase === 'SUMMARY' ? 0 : streak}
      onToggleFullscreen={() => setIsFullscreen((f) => !f)}
      onExitFullscreen={handleExit}
      onRestart={phase === 'INTRO' ? undefined : startRound}
      onToggleMute={onToggleMute}
    >
      {phaseContent}
    </FullscreenGameShell>
  );
}
