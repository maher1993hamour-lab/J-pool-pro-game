import {useCallback, useEffect, useRef, useState} from 'react';
import {Pause, Calculator, Flame, Play, RotateCcw, Timer} from 'lucide-react';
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

interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

function makeMathQuestion(
  difficultySeed: number,
  rand: () => number,
  levelOverride?: number
): MathQuestion {
  const tier = levelOverride
    ? levelOverride <= 25
      ? 1
      : levelOverride <= 75
        ? 2
        : 3
    : difficultySeed < 4
      ? 1
      : difficultySeed < 10
        ? 2
        : 3;

  const ops =
    levelOverride && levelOverride <= 20
      ? ['+', '-']
      : levelOverride && levelOverride <= 55
        ? ['+', '-', '×']
        : tier === 1
          ? ['+', '-']
          : ['+', '-', '×', '÷'];

  const op = ops[Math.floor(rand() * ops.length)];

  let a = 0;
  let b = 0;
  let answer = 0;
  const lvlBoost = levelOverride ? Math.floor(levelOverride * 0.65) : 0;

  if (op === '+') {
    const max = (tier === 1 ? 25 : tier === 2 ? 65 : 120) + lvlBoost;
    a = 3 + Math.floor(rand() * max);
    b = 3 + Math.floor(rand() * max);
    answer = a + b;
  } else if (op === '-') {
    const max = (tier === 1 ? 30 : tier === 2 ? 80 : 140) + lvlBoost;
    b = 2 + Math.floor(rand() * Math.floor(max / 2));
    answer = 2 + Math.floor(rand() * Math.floor(max / 2));
    a = b + answer;
  } else if (op === '×') {
    const max = tier === 2 ? 12 : 16 + (levelOverride && levelOverride > 110 ? 4 : 0);
    a = 3 + Math.floor(rand() * (max - 2));
    b = 2 + Math.floor(rand() * 11);
    answer = a * b;
  } else {
    b = 2 + Math.floor(rand() * 10);
    answer = 2 + Math.floor(rand() * (tier === 2 ? 12 : 18));
    a = b * answer;
  }

  const distractors = new Set<number>([answer]);
  while (distractors.size < 4) {
    const delta =
      (rand() < 0.5 ? -1 : 1) * (1 + Math.floor(rand() * (tier === 1 ? 6 : 12)));
    const candidate = answer + delta;
    if (candidate >= 0) {
      distractors.add(candidate);
    }
  }

  const options = Array.from(distractors);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    prompt: `${a} ${op} ${b} = ?`,
    answer,
    options,
  };
}

interface SpeedMathBlitzGameProps {
  lang: Language;
  muted: boolean;
  bestScore: number;
  mode?: GameMode;
  campaignLevel?: number;
  onFinishGame: (score: number) => boolean;
  onCampaignWin?: (level: number) => void;
  onToggleMute?: () => void;
}

export function SpeedMathBlitzGame({
  lang,
  muted,
  bestScore,
  mode: gameMode = 'endless',
  campaignLevel = 1,
  onFinishGame,
  onCampaignWin,
  onToggleMute,
}: SpeedMathBlitzGameProps) {
  const isAr = lang === 'ar';
  const isCampaign = gameMode === 'campaign';
  const campaignGoal = getBrainGoal(campaignLevel);

  const randRef = useRef<() => number>(Math.random);

  const [phase, setPhase] = useState<'INTRO' | 'PLAYING' | 'PAUSED' | 'SUMMARY'>('INTRO');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [question, setQuestion] = useState<MathQuestion>(() =>
    makeMathQuestion(0, Math.random, isCampaign ? campaignLevel : undefined)
  );
  const [flashState, setFlashState] = useState<'correct' | 'wrong' | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [mood, setMood] = useState<HeroMood>('idle');

  const {activeSkin} = useSkinStore();
  const palette = getBiomePalette(isCampaign ? campaignLevel : Math.max(1, correctCount * 3));
  const fever = getFeverInfo(streak);

  const startRound = () => {
    const rng = isCampaign ? createSeededRandom(campaignLevel, 1002) : Math.random;
    randRef.current = rng;
    setSecondsLeft(60);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAttempts(0);
    setIsNewBest(false);
    setMood('idle');
    setIsFullscreen(true);
    setQuestion(makeMathQuestion(0, rng, isCampaign ? campaignLevel : undefined));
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

  const multiplier = streak >= 10 ? 4 : streak >= 6 ? 3 : streak >= 3 ? 2 : 1;

  const handleAnswer = useCallback(
    (chosen: number) => {
      if (phase !== 'PLAYING') return;
      setAttempts((a) => a + 1);

      if (chosen === question.answer) {
        const nextStreak = streak + 1;
        const nextMult = nextStreak >= 10 ? 4 : nextStreak >= 6 ? 3 : nextStreak >= 3 ? 2 : 1;
        setScore((s) => s + 10 * nextMult);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setCorrectCount((c) => c + 1);
        setMood(nextStreak >= 3 ? 'fever' : 'happy');
        setFlashState('correct');
        window.setTimeout(() => setFlashState(null), 160);

        if (isCampaign && nextStreak >= campaignGoal) {
          playStageCompleteFanfare(muted);
          setIsFullscreen(false);
          setPhase('INTRO');
          onCampaignWin?.(campaignLevel);
          return;
        }

        playSuccessChime(muted);
        setQuestion(
          makeMathQuestion(nextStreak, randRef.current, isCampaign ? campaignLevel : undefined)
        );
      } else {
        playErrorTone(muted);
        setStreak(0);
        setMood('shock');
        setShakeKey((k) => k + 1);
        setFlashState('wrong');
        window.setTimeout(() => setFlashState(null), 180);
        setQuestion(
          makeMathQuestion(0, randRef.current, isCampaign ? campaignLevel : undefined)
        );
      }
    },
    [phase, question.answer, streak, muted, isCampaign, campaignGoal, campaignLevel, onCampaignWin]
  );

  // Allow keyboard 1-4 quick selection and P/Escape pause toggle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'KeyP' || e.code === 'Escape') && (phase === 'PLAYING' || phase === 'PAUSED')) {
        e.preventDefault();
        setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        return;
      }
      if (phase !== 'PLAYING') return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && question.options[idx] !== undefined) {
        handleAnswer(question.options[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, question.options, handleAnswer]);

  const accuracy = attempts > 0 ? Math.round((correctCount / attempts) * 100) : 0;
  const percentile = Math.min(99, Math.max(15, Math.round(20 + (score / 420) * 76)));

  const shareSummary: BrainGameResultSummary = {
    gameId: 'math',
    headlineAr: `نقاطي في الحساب الذهني: ${score} — أسرع من ${percentile}% من اللاعبين على JuzoorPlay!`,
    headlineEn: `My Speed Math Score: ${score} — Faster than ${percentile}% of players on JuzoorPlay!`,
    percentile,
    metricValue: `${score}`,
    metricLabelAr: 'نقطة في 60 ثانية',
    metricLabelEn: '60s Math Score',
    isNewBest,
  };

  const progressPct = isCampaign
    ? Math.round((streak / campaignGoal) * 100)
    : Math.round(((60 - secondsLeft) / 60) * 100);

  const phaseContent =
    phase === 'INTRO' ? (
      <div className="space-y-5 rounded-2xl border border-[#1E293B] bg-[#0B1120] p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#151F32] text-[#F59E0B]">
          <Calculator className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-[#F8FAFC]">
            {isCampaign
              ? isAr
                ? `الحساب الذهني — المرحلة ${campaignLevel} / 150`
                : `Speed Math — Level ${campaignLevel} / 150`
              : isAr
                ? 'الحساب الذهني السريع (60 ثانية)'
                : 'Speed Math Blitz (60 Seconds)'}
          </h3>
          <p className="mx-auto max-w-lg text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
            {isCampaign
              ? isAr
                ? `حلّ ${campaignGoal} معادلات صحيحة متتالية بدون خطأ لتجتاز هذه المرحلة!`
                : `Solve ${campaignGoal} consecutive math equations without a mistake to clear this stage!`
              : isAr
                ? 'حلّ أكبر عدد من المعادلات الذهنية خلال 60 ثانية! الإجابات المتتالية تضاعف نقاطك حتى x4.'
                : 'Solve as many mental math equations as possible in 60 seconds! Consecutive streaks multiply points up to 4x.'}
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
                ? 'ابدأ عدّاد الـ 60 ثانية'
                : 'Start 60s Math Blitz'}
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
          {isAr ? 'انتهى الوقت! نتيجة الحساب الذهني' : "Time's Up! Speed Math Results"}
        </h3>
        <div className="mx-auto mt-4 flex max-w-md justify-center gap-6 text-xs text-[#CBD5E1]">
          <div>
            <p className="font-mono text-lg font-bold tabular-nums text-emerald-300">
              {correctCount}/{attempts}
            </p>
            <p>{isAr ? `دقة ${accuracy}%` : `${accuracy}% accuracy`}</p>
          </div>
          <div>
            <p className="font-mono text-lg font-bold tabular-nums text-orange-300">
              {bestStreak}
            </p>
            <p>{isAr ? 'أطول سلسلة صحيحة' : 'Best Streak'}</p>
          </div>
        </div>

        <ShareScoreCard lang={lang} summary={shareSummary} />

        <div className="mt-5">
          <button
            type="button"
            onClick={startRound}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F59E0B] px-6 text-xs font-extrabold text-[#0B1120] transition-colors hover:bg-[#FBBF24]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'جرّب تحطيم رقمك' : 'Play Again'}</span>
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
        <div className="flex w-full max-w-lg items-center justify-between gap-3">
          {isCampaign ? (
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-300">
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
                <Timer className={`h-4 w-4 ${secondsLeft <= 10 ? 'text-rose-400' : 'text-[#38BDF8]'}`} />
                <span className={secondsLeft <= 10 ? 'text-rose-300' : 'text-[#F8FAFC]'}>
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
            <Flame className={`h-4 w-4 ${streak >= 3 ? 'text-orange-400' : 'text-[#7084A3]'}`} />
            <span className="font-mono text-xs font-bold tabular-nums text-orange-200">
              x{multiplier} ({streak})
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

        {phase === 'PAUSED' && (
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
        )}

        {phase === 'PLAYING' && (
          <>
            {/* Equation Box */}
            <div
              key={`${question.prompt}-${shakeKey}`}
              className={`w-full max-w-lg rounded-2xl border-2 p-8 text-center transition-colors duration-150 sm:p-10 ${
                flashState === 'correct'
                  ? 'animate-juice-pop border-emerald-400 bg-emerald-500/20'
                  : flashState === 'wrong'
                    ? 'animate-juice-shake border-rose-400 bg-rose-500/20'
                    : fever.isFever
                      ? 'border-amber-400/70 bg-[#070D1F]/90 shadow-lg shadow-amber-500/20'
                      : 'border-slate-700/50 bg-[#070D1F]/85'
              }`}
            >
              <p
                dir="ltr"
                className="font-mono text-4xl font-black tracking-wide tabular-nums text-[#F8FAFC] sm:text-5xl"
              >
                {question.prompt}
              </p>
            </div>

            {/* 4 Answer Options */}
            <div dir="ltr" className="grid w-full max-w-lg grid-cols-2 gap-3 sm:gap-4">
              {question.options.map((opt, idx) => (
                <button
                  key={`${question.prompt}-${opt}`}
                  type="button"
                  onClick={() => handleAnswer(opt)}
                  className="flex h-18 touch-manipulation items-center justify-center gap-2 rounded-xl border-2 border-slate-700/55 bg-[#152242]/90 font-mono text-2xl font-extrabold tabular-nums text-[#F8FAFC] transition-transform hover:-translate-y-0.5 hover:border-[#38BDF8] hover:bg-[#1E2F56] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] sm:h-20"
                >
                  <span>{opt}</span>
                  <span className="text-[11px] font-medium text-[#7084A3]">[{idx + 1}]</span>
                </button>
              ))}
            </div>
          </>
        )}

        {flashState === 'wrong' && isCampaign && (
          <p className="text-xs font-bold text-rose-300">
            {isAr
              ? 'إجابة خاطئة! تم تصفير السلسلة، حاول مجدداً'
              : 'Wrong answer! Streak reset — keep going!'}
          </p>
        )}
      </div>
    );

  return (
    <FullscreenGameShell
      lang={lang}
      gameId="math"
      isFullscreen={isFullscreen}
      title={isAr ? 'الحساب الذهني السريع' : 'Speed Math Blitz'}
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
      accentClass="from-amber-400 to-emerald-400"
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
