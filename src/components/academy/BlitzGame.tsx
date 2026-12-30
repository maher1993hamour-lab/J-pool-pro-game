import {useEffect, useMemo, useState} from 'react';
import {Flame, RotateCcw, Trophy, Volume2, X, Zap} from 'lucide-react';
import type {AcademyLanguagePack, AcademyVocabItem} from '../../data/languageAcademyData';
import {
  playErrorTone,
  playStageCompleteFanfare,
  playSuccessChime,
  playTickWarning,
  speakPhrase,
} from '../../utils/academyAudio';
import type {Language} from '../../types';

interface BlitzGameProps {
  pack: AcademyLanguagePack;
  lang: Language;
  muted: boolean;
  highScore: number;
  onFinish: (score: number, xpEarned: number, isNewHigh: boolean) => void;
  onExit: () => void;
}

function pickQuestion(allVocab: AcademyVocabItem[]) {
  const item = allVocab[Math.floor(Math.random() * allVocab.length)];
  const others = allVocab.filter((v) => v.id !== item.id);
  const shuffled = [...others].sort(() => Math.random() - 0.5).slice(0, 3);
  const options = [...shuffled, item].sort(() => Math.random() - 0.5);
  const audioMode = Math.random() > 0.45;
  return {item, options, audioMode};
}

export function BlitzGame({
  pack,
  lang,
  muted,
  highScore,
  onFinish,
  onExit,
}: BlitzGameProps) {
  const isAr = lang === 'ar';
  const allVocab = useMemo(() => pack.stages.flatMap((s) => s.vocab), [pack.id, pack.stages]);

  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [question, setQuestion] = useState(() => pickQuestion(allVocab));
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    if (timeLeft <= 0) {
      setDone(true);
      const isNewHigh = score > highScore;
      playStageCompleteFanfare(muted);
      onFinish(score, Math.max(15, Math.floor(score / 4)), isNewHigh);
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 6 && prev > 1) playTickWarning(muted);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, done]);

  useEffect(() => {
    if (!done && question.audioMode) {
      speakPhrase(question.item.target, pack.speechCode, 1.05);
    }
  }, [question, done, pack.speechCode]);

  const handleAnswer = (choice: AcademyVocabItem) => {
    if (done || flash) return;
    setAnswered((a) => a + 1);
    if (choice.id === question.item.id) {
      const nextCombo = combo + 1;
      const mult = nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
      setCombo(nextCombo);
      setCorrect((c) => c + 1);
      setScore((s) => s + 10 * mult);
      setFlash('ok');
      playSuccessChime(muted);
    } else {
      setCombo(0);
      setFlash('bad');
      playErrorTone(muted);
    }
    window.setTimeout(() => {
      setFlash(null);
      setQuestion(pickQuestion(allVocab));
    }, 220);
  };

  const handleRestart = () => {
    setTimeLeft(60);
    setScore(0);
    setCombo(0);
    setAnswered(0);
    setCorrect(0);
    setFlash(null);
    setDone(false);
    setQuestion(pickQuestion(allVocab));
  };

  const multiplier = combo >= 6 ? 3 : combo >= 3 ? 2 : 1;
  const pct = Math.max(0, (timeLeft / 60) * 100);

  if (done) {
    const isNewRecord = score > highScore && score > 0;
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6B35A]/50 bg-[#0B142C] p-8 text-center">
        <Trophy className={`mb-3 h-14 w-14 ${isNewRecord ? 'text-[#E6B35A]' : 'text-[#38BDF8]'}`} />
        <h3 className="text-2xl font-bold text-[#F8FAFC]">
          {isNewRecord
            ? isAr
              ? 'رقم قياسي جديد في تحدي الـ 60 ثانية!'
              : 'New 60s Blitz High Score!'
            : isAr
              ? 'انتهى الوقت! جولة حماسية!'
              : 'Time Up! Great Blitz Run!'}
        </h3>
        <p className="mt-3 font-mono text-4xl font-bold tabular-nums text-[#F2CA7D]">{score}</p>
        <p className="mt-2 text-xs text-[#9FB0C9]">
          {isAr
            ? `${correct} صحيحة من أصل ${answered} · أعلى نتيجة سابقة: ${highScore}`
            : `${correct} / ${answered} correct · Previous best: ${highScore}`}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#E6B35A] px-6 text-xs font-semibold text-[#070D1F] hover:bg-[#F2CA7D]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'العب مرة أخرى' : 'Play Again'}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700/50 bg-[#070D1F] px-5 text-xs font-semibold text-[#CBD5E1] hover:bg-[#152242]"
          >
            {isAr ? 'العودة إلى المسار' : 'Back to Path'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[#E6B35A]/40 bg-[#0B142C] p-5 sm:p-6">
      {/* Header & Countdown */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-[#E6B35A]" />
          <h3 className="text-base font-bold text-[#F8FAFC]">
            {isAr ? `تحدي الـ 60 ثانية — ${pack.nameAr}` : `60-Second Blitz — ${pack.nameEn}`}
          </h3>
        </div>

        <div className="flex items-center gap-4">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-orange-400">
              <Flame className="h-4 w-4" />
              x{multiplier}
            </span>
          )}
          <span className="font-mono text-base font-bold tabular-nums text-[#F2CA7D]">
            {score}
          </span>
          <span
            className={`font-mono text-base font-bold tabular-nums ${
              timeLeft <= 10 ? 'text-rose-400' : 'text-[#38BDF8]'
            }`}
          >
            {timeLeft}s
          </span>
          <button
            type="button"
            aria-label={isAr ? 'إنهاء التحدي' : 'Exit Blitz'}
            onClick={onExit}
            className="rounded-lg p-1.5 text-[#9FB0C9] hover:bg-[#152242] hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Animated Time Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#070D1F]">
        <div
          className={`h-full transition-all duration-300 ${
            timeLeft <= 10 ? 'bg-rose-500' : timeLeft <= 25 ? 'bg-amber-400' : 'bg-[#38BDF8]'
          }`}
          style={{width: `${pct}%`}}
        />
      </div>

      {/* Prompt Card */}
      <div
        className={`flex min-h-[150px] flex-col items-center justify-center rounded-2xl border p-6 text-center transition-colors ${
          flash === 'ok'
            ? 'border-emerald-400 bg-emerald-500/18'
            : flash === 'bad'
              ? 'border-rose-400 bg-rose-500/18'
              : 'border-slate-700/45 bg-[#070D1F]/85'
        }`}
      >
        <p className="mb-2 text-xs text-[#9FB0C9]">
          {question.audioMode
            ? isAr
              ? 'تحدي استماع سريع'
              : 'Quick Listening Match'
            : isAr
              ? 'اختر المعنى الصحيح بأسرع وقت'
              : 'Pick the correct meaning fast'}
        </p>

        {question.audioMode ? (
          <button
            type="button"
            onClick={() => speakPhrase(question.item.target, pack.speechCode, 1.0)}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#38BDF8]/50 bg-[#38BDF8]/15 px-5 text-sm font-semibold text-[#7DD3FC] hover:bg-[#38BDF8]/25"
          >
            <Volume2 className="h-5 w-5" />
            <span>{isAr ? 'أعد التشغيل' : 'Replay Audio'}</span>
          </button>
        ) : (
          <p dir="ltr" className="text-3xl font-bold text-[#F8FAFC]">
            {question.item.target}
          </p>
        )}
      </div>

      {/* Rapid Options */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleAnswer(opt)}
            className="flex min-h-[56px] items-center justify-center rounded-xl border border-slate-700/50 bg-[#0F1A36] px-4 py-3 text-sm font-semibold text-[#F8FAFC] transition-all hover:-translate-y-0.5 hover:border-[#E6B35A]/70 hover:bg-[#152242]"
          >
            {isAr ? opt.ar : `${opt.ar} · ${opt.en}`}
          </button>
        ))}
      </div>
    </div>
  );
}
