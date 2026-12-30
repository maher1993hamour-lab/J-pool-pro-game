import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Snail,
  Sparkles,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  AcademySpeechCode,
  AcademyStage,
  AcademyVocabItem,
} from '../../data/languageAcademyData';
import {
  playErrorTone,
  playMatchPair,
  playSuccessChime,
  playTileTap,
  speakPhrase,
} from '../../utils/academyAudio';
import type {Language} from '../../types';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface MiniGameBaseProps {
  stage: AcademyStage;
  speechCode: AcademySpeechCode;
  lang: Language;
  muted: boolean;
  onGainXp: (amount: number) => void;
  onGameComplete: (xpBonus: number) => void;
}

/* 1. Audio Listening Challenge */
export function AudioListeningGame({
  stage,
  speechCode,
  lang,
  muted,
  onGainXp,
  onGameComplete,
}: MiniGameBaseProps) {
  const isAr = lang === 'ar';
  const [questionIdx, setQuestionIdx] = useState(0);
  const [speakingRate, setSpeakingRate] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => shuffleArray(stage.vocab), [stage.id]);
  const current = questions[questionIdx];

  const options = useMemo(() => {
    if (!current) return [];
    const distractors = shuffleArray(stage.vocab.filter((v) => v.id !== current.id)).slice(0, 3);
    return shuffleArray([current, ...distractors]);
  }, [current, stage.vocab]);

  useEffect(() => {
    setQuestionIdx(0);
    setSelectedId(null);
    setCorrectCount(0);
    setFinished(false);
  }, [stage.id]);

  const handlePlay = (rate: number) => {
    if (!current) return;
    speakPhrase(
      current.target,
      speechCode,
      rate,
      () => setSpeakingRate(rate),
      () => setSpeakingRate(null)
    );
  };

  useEffect(() => {
    if (!current || finished) return;
    const t = window.setTimeout(() => {
      handlePlay(1.0);
    }, 280);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIdx, stage.id, finished]);

  const handleSelect = (option: AcademyVocabItem) => {
    if (selectedId || !current) return;
    setSelectedId(option.id);
    if (option.id === current.id) {
      setCorrectCount((c) => c + 1);
      playSuccessChime(muted);
      onGainXp(15);
    } else {
      playErrorTone(muted);
    }
  };

  const handleNext = () => {
    if (questionIdx + 1 >= questions.length) {
      setFinished(true);
      onGameComplete(30);
    } else {
      setSelectedId(null);
      setQuestionIdx((i) => i + 1);
    }
  };

  const handleRestart = () => {
    setQuestionIdx(0);
    setSelectedId(null);
    setCorrectCount(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/35 bg-[#0B142C] p-8 text-center">
        <CheckCircle2 className="mb-3 h-12 w-12 text-emerald-400" />
        <h3 className="text-xl font-bold text-[#F8FAFC]">
          {isAr ? 'أداء مذهل في الاستماع!' : 'Listening Round Complete!'}
        </h3>
        <p className="mt-2 font-mono text-lg font-semibold tabular-nums text-[#E6B35A]">
          {correctCount} / {questions.length} · +30 XP Bonus
        </p>
        <button
          type="button"
          onClick={handleRestart}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#38BDF8] px-5 text-xs font-semibold text-[#070D1F] transition-colors hover:bg-[#7DD3FC]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{isAr ? 'أعد اللعب' : 'Play Again'}</span>
        </button>
      </div>
    );
  }

  if (!current) return null;
  const isCorrect = selectedId === current.id;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs text-[#9FB0C9]">
        <span>
          {isAr
            ? `السؤال ${questionIdx + 1} من ${questions.length}`
            : `Question ${questionIdx + 1} of ${questions.length}`}
        </span>
        <span className="font-mono tabular-nums text-[#E6B35A]">
          {correctCount} {isAr ? 'إجابة صحيحة' : 'correct'}
        </span>
      </div>

      {/* Audio Trigger Deck */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-700/45 bg-[#070D1F]/85 p-7 text-center">
        <p className="mb-4 text-sm font-medium text-[#CBD5E1]">
          {isAr ? 'استمع للنطق واختر الترجمة الصحيحة' : 'Listen carefully and choose the right meaning'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handlePlay(1.0)}
            className={`inline-flex h-14 items-center gap-2.5 rounded-2xl px-6 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
              speakingRate === 1.0
                ? 'scale-105 bg-[#38BDF8] text-[#070D1F] shadow-lg shadow-[#38BDF8]/30'
                : 'border border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#7DD3FC] hover:bg-[#38BDF8]/25'
            }`}
          >
            <Volume2 className="h-5 w-5" />
            <span>{isAr ? 'استمع (1.0x عادي)' : 'Listen (1.0x)'}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePlay(0.65)}
            className={`inline-flex h-14 items-center gap-2 rounded-2xl px-5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B35A] ${
              speakingRate === 0.65
                ? 'scale-105 bg-[#E6B35A] text-[#070D1F] shadow-lg shadow-[#E6B35A]/30'
                : 'border border-[#E6B35A]/45 bg-[#E6B35A]/12 text-[#F2CA7D] hover:bg-[#E6B35A]/22'
            }`}
          >
            <Snail className="h-5 w-5" />
            <span>{isAr ? 'بطيء (0.65x)' : 'Slow (0.65x)'}</span>
          </button>
        </div>

        {selectedId && (
          <div className="mt-4 space-y-1">
            <p dir="ltr" className="text-lg font-bold text-[#F8FAFC]">
              {current.target}
            </p>
            <p className="text-xs text-[#E6B35A]">{current.phonetic}</p>
          </div>
        )}
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const picked = selectedId === opt.id;
          const answer = opt.id === current.id;
          let classes =
            'border-slate-700/45 bg-[#0F1A36] text-[#F1F5F9] hover:border-[#38BDF8]/55 hover:bg-[#152242]';
          if (selectedId) {
            if (answer) {
              classes = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
            } else if (picked && !answer) {
              classes = 'border-rose-400 bg-rose-500/20 text-rose-200';
            } else {
              classes = 'border-slate-800 bg-[#070D1F]/60 text-[#7084A3] opacity-70';
            }
          }
          return (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(selectedId)}
              onClick={() => handleSelect(opt)}
              className={`flex min-h-[58px] items-center justify-between gap-2 rounded-xl border px-4 py-3 text-start text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${classes}`}
            >
              <span>{isAr ? opt.ar : opt.en}</span>
              {selectedId && answer && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
              {selectedId && picked && !answer && <XCircle className="h-5 w-5 shrink-0 text-rose-400" />}
            </button>
          );
        })}
      </div>

      {selectedId && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            isCorrect
              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/12 text-rose-200'
          }`}
        >
          <span className="font-semibold">
            {isCorrect
              ? isAr
                ? 'رائع! إجابة صحيحة (+15 XP)'
                : 'Spot on! Correct answer (+15 XP)'
              : isAr
                ? `الإجابة الصحيحة: ${current.ar}`
                : `Correct answer: ${current.ar} (${current.en})`}
          </span>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E6B35A] px-4 text-xs font-semibold text-[#070D1F] hover:bg-[#F2CA7D]"
          >
            <span>{questionIdx + 1 >= questions.length ? (isAr ? 'إنهاء' : 'Finish') : isAr ? 'التالي' : 'Next'}</span>
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  );
}

/* 2. Sentence Builder (Word Tiles) */
export function SentenceBuilderGame({
  stage,
  speechCode,
  lang,
  muted,
  onGainXp,
  onGameComplete,
}: MiniGameBaseProps) {
  const isAr = lang === 'ar';
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [finished, setFinished] = useState(false);

  const current = stage.sentences[sentenceIdx];
  const scrambled = useMemo(() => {
    if (!current) return [];
    const indexed = current.tokens.map((word, idx) => ({word, id: idx}));
    let out = shuffleArray(indexed);
    if (out.map((t) => t.word).join(' ') === current.tokens.join(' ') && out.length > 1) {
      out = [...out.slice(1), out[0]];
    }
    return out;
  }, [current]);

  useEffect(() => {
    setSentenceIdx(0);
    setSelectedIndices([]);
    setStatus('idle');
    setFinished(false);
  }, [stage.id]);

  if (finished) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/35 bg-[#0B142C] p-8 text-center">
        <Sparkles className="mb-3 h-12 w-12 text-[#E6B35A]" />
        <h3 className="text-xl font-bold text-[#F8FAFC]">
          {isAr ? 'أتقنت بناء الجمل!' : 'Sentence Builder Mastered!'}
        </h3>
        <p className="mt-2 font-mono text-lg font-semibold tabular-nums text-[#E6B35A]">
          +35 XP Bonus
        </p>
        <button
          type="button"
          onClick={() => {
            setSentenceIdx(0);
            setSelectedIndices([]);
            setStatus('idle');
            setFinished(false);
          }}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#E6B35A] px-5 text-xs font-semibold text-[#070D1F] hover:bg-[#F2CA7D]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{isAr ? 'أعد التمرين' : 'Practice Again'}</span>
        </button>
      </div>
    );
  }

  if (!current) return null;

  const builtWords = selectedIndices.map((poolIdx) => scrambled[poolIdx]?.word ?? '');
  const allPicked = selectedIndices.length === scrambled.length;

  const handleTapPool = (poolIdx: number) => {
    if (status === 'correct' || selectedIndices.includes(poolIdx)) return;
    playTileTap(muted);
    setStatus('idle');
    setSelectedIndices((prev) => [...prev, poolIdx]);
  };

  const handleRemove = (pos: number) => {
    if (status === 'correct') return;
    playTileTap(muted);
    setStatus('idle');
    setSelectedIndices((prev) => prev.filter((_, idx) => idx !== pos));
  };

  const handleCheck = () => {
    const attempt = builtWords.join(' ').trim().toLowerCase();
    const expected = current.tokens.join(' ').trim().toLowerCase();
    if (attempt === expected) {
      setStatus('correct');
      playSuccessChime(muted);
      onGainXp(20);
      speakPhrase(current.target, speechCode, 0.95);
    } else {
      setStatus('wrong');
      playErrorTone(muted);
    }
  };

  const handleNext = () => {
    if (sentenceIdx + 1 >= stage.sentences.length) {
      setFinished(true);
      onGameComplete(35);
    } else {
      setSentenceIdx((i) => i + 1);
      setSelectedIndices([]);
      setStatus('idle');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs text-[#9FB0C9]">
        <span>
          {isAr
            ? `الجملة ${sentenceIdx + 1} من ${stage.sentences.length}`
            : `Sentence ${sentenceIdx + 1} of ${stage.sentences.length}`}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => speakPhrase(current.target, speechCode, 0.65)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6B35A]/40 bg-[#E6B35A]/10 px-2.5 text-[11px] font-semibold text-[#F2CA7D] hover:bg-[#E6B35A]/20"
          >
            <Snail className="h-3.5 w-3.5" />
            <span>{isAr ? 'تلميح صوتي بطيء' : 'Slow hint'}</span>
          </button>
        </div>
      </div>

      {/* Meaning prompt */}
      <div className="rounded-2xl border border-slate-700/45 bg-[#070D1F]/85 p-5 text-center">
        <p className="text-xs font-medium text-[#7DD3FC]">
          {isAr ? 'رتّب الكلمات لتكوين هذه الجملة:' : 'Tap word tiles to build this sentence:'}
        </p>
        <p className="mt-2 text-lg font-bold text-[#F8FAFC]">
          {isAr ? current.ar : current.en}
        </p>
        <p className="mt-1 text-xs text-[#9FB0C9]">{current.phonetic}</p>
      </div>

      {/* Answer Rail */}
      <div
        dir="ltr"
        className={`flex min-h-[74px] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 transition-colors ${
          status === 'correct'
            ? 'border-emerald-400/75 bg-emerald-500/12'
            : status === 'wrong'
              ? 'border-rose-400/75 bg-rose-500/12'
              : 'border-slate-700/60 bg-[#0B142C]/65'
        }`}
      >
        {selectedIndices.length === 0 ? (
          <span className="text-xs text-[#7084A3]">
            {isAr ? 'اضغط على البطاقات بالأسفل لوضعها هنا' : 'Tap tiles below to arrange your sentence'}
          </span>
        ) : (
          selectedIndices.map((poolIdx, pos) => (
            <button
              key={`${poolIdx}-${pos}`}
              type="button"
              onClick={() => handleRemove(pos)}
              className="rounded-xl border border-[#38BDF8]/55 bg-[#152242] px-4 py-2 text-sm font-semibold text-[#F8FAFC] shadow-sm transition-transform hover:-translate-y-0.5"
            >
              {scrambled[poolIdx]?.word}
            </button>
          ))
        )}
      </div>

      {/* Scrambled Word Tile Bank */}
      <div dir="ltr" className="flex flex-wrap items-center justify-center gap-2.5 py-1">
        {scrambled.map((tile, poolIdx) => {
          const used = selectedIndices.includes(poolIdx);
          return (
            <button
              key={tile.id}
              type="button"
              disabled={used}
              onClick={() => handleTapPool(poolIdx)}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B35A] ${
                used
                  ? 'cursor-default border-slate-800 bg-[#070D1F]/40 text-transparent'
                  : 'border-slate-600/60 bg-[#0F1A36] text-[#F8FAFC] hover:-translate-y-0.5 hover:border-[#E6B35A]/65 hover:bg-[#152242]'
              }`}
            >
              {tile.word}
            </button>
          );
        })}
      </div>

      {/* Actions & Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/35 pt-4">
        <button
          type="button"
          onClick={() => {
            setSelectedIndices([]);
            setStatus('idle');
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/50 bg-[#0B142C] px-4 text-xs font-semibold text-[#CBD5E1] hover:bg-[#152242]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{isAr ? 'مسح' : 'Clear'}</span>
        </button>

        {status === 'correct' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {isAr ? 'ممتاز! (+20 XP)' : 'Perfect! (+20 XP)'}
            </span>
            <button
              type="button"
              onClick={() => speakPhrase(current.target, speechCode, 0.95)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#38BDF8]/50 bg-[#152242] px-3.5 text-xs font-semibold text-[#7DD3FC]"
            >
              <Volume2 className="h-4 w-4" />
              <span>{isAr ? 'استمع للجملة' : 'Hear again'}</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-semibold text-[#070D1F] hover:bg-emerald-400"
            >
              <span>{sentenceIdx + 1 >= stage.sentences.length ? (isAr ? 'إنهاء' : 'Finish') : isAr ? 'التالي' : 'Next'}</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            {status === 'wrong' && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300">
                <XCircle className="h-4 w-4" />
                {isAr ? 'حاول ترتيبها مجدداً' : 'Try a different order'}
              </span>
            )}
            <button
              type="button"
              disabled={!allPicked}
              onClick={handleCheck}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E6B35A] px-6 text-xs font-semibold text-[#070D1F] transition-colors hover:bg-[#F2CA7D] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isAr ? 'تحقق من الجملة' : 'Check Sentence'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* 3. Speed Match Pairs */
export function SpeedMatchGame({
  stage,
  speechCode,
  lang,
  muted,
  onGainXp,
  onGameComplete,
}: MiniGameBaseProps) {
  const isAr = lang === 'ar';
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [roundKey, setRoundKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  const leftItems = useMemo(() => shuffleArray(stage.vocab), [stage.id, roundKey]);
  const rightItems = useMemo(() => shuffleArray(stage.vocab), [stage.id, roundKey]);
  const done = matchedIds.length === stage.vocab.length;

  useEffect(() => {
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds([]);
    setElapsedSec(0);
    setWrongFlash(null);
  }, [stage.id, roundKey]);

  useEffect(() => {
    if (done) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [done, stage.id, roundKey]);

  const completedRoundRef = useRef<number>(-1);

  useEffect(() => {
    if (!done || completedRoundRef.current === roundKey) return;
    completedRoundRef.current = roundKey;
    onGameComplete(Math.max(25, 50 - Math.floor(elapsedSec / 2)));
  }, [done, roundKey, elapsedSec, onGameComplete]);

  useEffect(() => {
    if (!selectedLeft || !selectedRight) return;
    if (selectedLeft === selectedRight) {
      const id = selectedLeft;
      const item = stage.vocab.find((v) => v.id === id);
      playMatchPair(muted);
      if (item) speakPhrase(item.target, speechCode, 1.0);
      setMatchedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      onGainXp(10);
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      playErrorTone(muted);
      setWrongFlash(`${selectedLeft}|${selectedRight}`);
      const t = window.setTimeout(() => {
        setWrongFlash(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 420);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLeft, selectedRight]);

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/35 bg-[#0B142C] p-8 text-center">
        <Timer className="mb-3 h-12 w-12 text-[#38BDF8]" />
        <h3 className="text-xl font-bold text-[#F8FAFC]">
          {isAr ? 'توصيل خاطف! أحسنت!' : 'All Pairs Matched!'}
        </h3>
        <p className="mt-2 font-mono text-lg font-semibold tabular-nums text-[#E6B35A]">
          {elapsedSec}s · +{Math.max(25, 50 - Math.floor(elapsedSec / 2))} XP
        </p>
        <button
          type="button"
          onClick={() => setRoundKey((k) => k + 1)}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#38BDF8] px-5 text-xs font-semibold text-[#070D1F] hover:bg-[#7DD3FC]"
        >
          <Shuffle className="h-4 w-4" />
          <span>{isAr ? 'جولة جديدة أسرع' : 'Beat Your Time'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#9FB0C9]">
        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#7DD3FC]">
          <Timer className="h-4 w-4" />
          {elapsedSec}s
        </span>
        <span className="font-mono tabular-nums text-[#E6B35A]">
          {matchedIds.length} / {stage.vocab.length} {isAr ? 'أزواج' : 'pairs'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* Foreign words column */}
        <div className="space-y-2.5">
          {leftItems.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedLeft === item.id;
            const wrong = wrongFlash?.startsWith(`${item.id}|`);
            return (
              <button
                key={item.id}
                type="button"
                disabled={matched}
                dir="ltr"
                onClick={() => {
                  playTileTap(muted);
                  setSelectedLeft(item.id);
                }}
                className={`flex min-h-[54px] w-full items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition-all ${
                  matched
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300 opacity-50'
                    : wrong
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                      : selected
                        ? 'scale-[1.02] border-[#38BDF8] bg-[#38BDF8]/20 text-[#F8FAFC]'
                        : 'border-slate-700/45 bg-[#0F1A36] text-[#F1F5F9] hover:border-[#38BDF8]/55'
                }`}
              >
                {item.target}
              </button>
            );
          })}
        </div>

        {/* Arabic meanings column */}
        <div className="space-y-2.5">
          {rightItems.map((item) => {
            const matched = matchedIds.includes(item.id);
            const selected = selectedRight === item.id;
            const wrong = wrongFlash?.endsWith(`|${item.id}`);
            return (
              <button
                key={item.id}
                type="button"
                disabled={matched}
                onClick={() => {
                  playTileTap(muted);
                  setSelectedRight(item.id);
                }}
                className={`flex min-h-[54px] w-full items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition-all ${
                  matched
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300 opacity-50'
                    : wrong
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                      : selected
                        ? 'scale-[1.02] border-[#E6B35A] bg-[#E6B35A]/20 text-[#F8FAFC]'
                        : 'border-slate-700/45 bg-[#0F1A36] text-[#F1F5F9] hover:border-[#E6B35A]/55'
                }`}
              >
                {isAr ? item.ar : item.en}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* 4. Interactive Flip Flashcards */
export function FlipFlashcardsGame({
  stage,
  speechCode,
  lang,
  muted,
  onGainXp,
  onGameComplete,
}: MiniGameBaseProps) {
  const isAr = lang === 'ar';
  const [cards, setCards] = useState<AcademyVocabItem[]>(stage.vocab);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);

  useEffect(() => {
    setCards(stage.vocab);
    setIndex(0);
    setFlipped(false);
    setKnownIds([]);
  }, [stage.id, stage.vocab]);

  const current = cards[index];
  if (!current) return null;

  const isKnown = knownIds.includes(current.id);
  const PrevIcon = isAr ? ArrowRight : ArrowLeft;
  const NextIcon = isAr ? ArrowLeft : ArrowRight;

  const handleMarkKnown = () => {
    if (!isKnown) {
      playSuccessChime(muted);
      const next = [...knownIds, current.id];
      setKnownIds(next);
      onGainXp(10);
      if (next.length === cards.length) {
        onGameComplete(25);
      }
    }
    setFlipped(false);
    if (index + 1 < cards.length) {
      setIndex((i) => i + 1);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9FB0C9]">
        <span>
          {isAr
            ? `بطاقة ${index + 1} من ${cards.length}`
            : `Card ${index + 1} of ${cards.length}`}
        </span>
        <div className="flex items-center gap-3">
          <span className="font-mono tabular-nums text-emerald-400">
            {knownIds.length}/{cards.length} {isAr ? 'متقنة' : 'mastered'}
          </span>
          <button
            type="button"
            onClick={() => {
              setCards(shuffleArray(cards));
              setIndex(0);
              setFlipped(false);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-700/50 bg-[#0B142C] px-2.5 text-[11px] text-[#CBD5E1] hover:bg-[#152242]"
          >
            <Shuffle className="h-3 w-3" />
            <span>{isAr ? 'خلط' : 'Shuffle'}</span>
          </button>
        </div>
      </div>

      {/* 3D Flip Card */}
      <button
        type="button"
        onClick={() => {
          playTileTap(muted);
          setFlipped((f) => !f);
        }}
        className="group block w-full cursor-pointer rounded-2xl text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
        style={{perspective: '1200px'}}
      >
        <div
          className="relative min-h-[250px] w-full transition-transform duration-500"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#38BDF8]/40 bg-gradient-to-br from-[#0F1A36] to-[#0B142C] p-7 shadow-xl"
            style={{backfaceVisibility: 'hidden'}}
          >
            <p className="mb-3 text-xs font-medium text-[#7DD3FC]">
              {isAr ? 'اضغط لقلب البطاقة وإظهار المعنى' : 'Tap card to flip & reveal meaning'}
            </p>
            <p dir="ltr" className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
              {current.target}
            </p>
            <p className="mt-3 text-sm font-medium text-[#E6B35A]">{current.phonetic}</p>
            <div className="mt-5 flex items-center gap-2">
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  speakPhrase(current.target, speechCode, 1.0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    speakPhrase(current.target, speechCode, 1.0);
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#38BDF8]/45 bg-[#38BDF8]/15 px-3.5 text-xs font-semibold text-[#7DD3FC] hover:bg-[#38BDF8]/25"
              >
                <Volume2 className="h-4 w-4" />
                1.0x
              </span>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  speakPhrase(current.target, speechCode, 0.65);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    speakPhrase(current.target, speechCode, 0.65);
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6B35A]/45 bg-[#E6B35A]/12 px-3.5 text-xs font-semibold text-[#F2CA7D] hover:bg-[#E6B35A]/22"
              >
                <Snail className="h-4 w-4" />
                0.65x
              </span>
            </div>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#E6B35A]/45 bg-gradient-to-br from-[#152242] to-[#0B142C] p-7 shadow-xl"
            style={{backfaceVisibility: 'hidden', transform: 'rotateY(180deg)'}}
          >
            <p className="text-2xl font-bold text-[#F2CA7D] sm:text-3xl">{current.ar}</p>
            <p className="mt-1 text-sm text-[#9FB0C9]">{current.en}</p>
            <div className="mt-5 w-full max-w-md space-y-1.5 rounded-xl border border-slate-700/45 bg-[#070D1F]/80 p-3.5">
              <p dir="ltr" className="text-sm font-semibold text-[#F8FAFC]">
                {current.exampleTarget}
              </p>
              <p className="text-xs text-[#CBD5E1]">{isAr ? current.exampleAr : current.exampleEn}</p>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  speakPhrase(current.exampleTarget, speechCode, 0.95);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    speakPhrase(current.exampleTarget, speechCode, 0.95);
                  }
                }}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7DD3FC] hover:underline"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {isAr ? 'استمع للمثال' : 'Hear example'}
              </span>
            </div>
          </div>
        </div>
      </button>

      {/* Navigation controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setFlipped(false);
            setIndex((i) => (i - 1 + cards.length) % cards.length);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/50 bg-[#0B142C] px-4 text-xs font-semibold text-[#CBD5E1] hover:bg-[#152242]"
        >
          <PrevIcon className="h-4 w-4" />
          <span>{isAr ? 'السابق' : 'Previous'}</span>
        </button>

        <button
          type="button"
          onClick={handleMarkKnown}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-xs font-semibold text-[#070D1F] transition-colors hover:bg-emerald-400"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{isKnown ? (isAr ? 'تم إتقانها ✓' : 'Mastered ✓') : isAr ? 'أتقنتها! (+10 XP)' : 'Got It! (+10 XP)'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFlipped(false);
            setIndex((i) => (i + 1) % cards.length);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/50 bg-[#0B142C] px-4 text-xs font-semibold text-[#CBD5E1] hover:bg-[#152242]"
        >
          <span>{isAr ? 'التالي' : 'Next'}</span>
          <NextIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
