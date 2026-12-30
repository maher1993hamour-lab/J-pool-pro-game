import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  RotateCcw,
  Snail,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  AcademySpeechCode,
  AcademyStage,
  RoleplayReplyOption,
} from '../../data/languageAcademyData';
import {playErrorTone, playSuccessChime, speakPhrase, stopSpeech} from '../../utils/academyAudio';
import type {Language} from '../../types';

function shuffleOptions(items: RoleplayReplyOption[]): RoleplayReplyOption[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface InteractiveRoleplayGameProps {
  stage: AcademyStage;
  speechCode: AcademySpeechCode;
  lang: Language;
  muted: boolean;
  onGainXp: (amount: number) => void;
  onGameComplete: (xpBonus: number) => void;
}

interface HistoryEntry {
  turnId: string;
  npcTarget: string;
  npcAr: string;
  userTarget: string;
  userAr: string;
  quality: 'best' | 'okay';
}

export function InteractiveRoleplayGame({
  stage,
  speechCode,
  lang,
  muted,
  onGainXp,
  onGameComplete,
}: InteractiveRoleplayGameProps) {
  const isAr = lang === 'ar';
  const scenario = stage.roleplay;
  const turns = scenario.turns;

  const [turnIdx, setTurnIdx] = useState(0);
  const [speakingRate, setSpeakingRate] = useState<number | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [acceptedOption, setAcceptedOption] = useState<RoleplayReplyOption | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    quality: RoleplayReplyOption['quality'];
    textAr: string;
    textEn: string;
  } | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [bestCount, setBestCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentTurn = turns[turnIdx];

  const shuffledOptions = useMemo(() => {
    if (!currentTurn) return [];
    return shuffleOptions(currentTurn.options);
  }, [currentTurn]);

  useEffect(() => {
    setTurnIdx(0);
    setWrongIds([]);
    setAcceptedOption(null);
    setLastFeedback(null);
    setHistory([]);
    setBestCount(0);
    setFinished(false);
  }, [stage.id]);

  const speakLine = (text: string, rate: number) => {
    speakPhrase(
      text,
      speechCode,
      rate,
      () => setSpeakingRate(rate),
      () => setSpeakingRate(null)
    );
  };

  useEffect(() => {
    if (!currentTurn || finished) return;
    const t = window.setTimeout(() => {
      speakLine(currentTurn.npcTarget, 1.0);
    }, 260);
    return () => {
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnIdx, stage.id, finished]);

  const handleChooseOption = (option: RoleplayReplyOption) => {
    if (!currentTurn || acceptedOption) return;
    if (wrongIds.includes(option.id)) return;

    speakLine(option.target, 1.0);
    setLastFeedback({
      quality: option.quality,
      textAr: option.feedbackAr,
      textEn: option.feedbackEn,
    });

    if (option.quality === 'wrong') {
      playErrorTone(muted);
      setWrongIds((prev) => [...prev, option.id]);
      return;
    }

    playSuccessChime(muted);
    const hadWrongAttempt = wrongIds.length > 0;
    const xpEarned = option.quality === 'best' ? (hadWrongAttempt ? 15 : 25) : 15;
    onGainXp(xpEarned);
    if (option.quality === 'best' && !hadWrongAttempt) {
      setBestCount((c) => c + 1);
    }
    setAcceptedOption(option);
  };

  const handleContinue = () => {
    if (!currentTurn || !acceptedOption) return;
    stopSpeech();
    setHistory((prev) => [
      ...prev,
      {
        turnId: currentTurn.id,
        npcTarget: currentTurn.npcTarget,
        npcAr: currentTurn.npcAr,
        userTarget: acceptedOption.target,
        userAr: acceptedOption.ar,
        quality: acceptedOption.quality === 'best' ? 'best' : 'okay',
      },
    ]);

    if (turnIdx + 1 >= turns.length) {
      setFinished(true);
      onGameComplete(40);
    } else {
      setTurnIdx((idx) => idx + 1);
      setWrongIds([]);
      setAcceptedOption(null);
      setLastFeedback(null);
    }
  };

  const handleRestart = () => {
    stopSpeech();
    setTurnIdx(0);
    setWrongIds([]);
    setAcceptedOption(null);
    setLastFeedback(null);
    setHistory([]);
    setBestCount(0);
    setFinished(false);
  };

  const NextArrow = isAr ? ArrowLeft : ArrowRight;

  if (finished) {
    return (
      <div className="animate-soft-reveal rounded-2xl border border-emerald-400/45 bg-[#070D1F]/85 p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-3xl">
          {scenario.characterAvatar}
        </div>
        <h4 className="text-xl font-bold text-[#F8FAFC]">
          {isAr ? 'أحسنت! أتممت المحادثة التفاعلية بنجاح' : 'Dialogue Complete! Well Spoken!'}
        </h4>
        <p className="mt-1.5 text-xs text-[#CBD5E1] sm:text-sm">
          {isAr
            ? `أنهيت سيناريو "${scenario.settingAr}" مع ${scenario.characterNameAr} (${bestCount} من ${turns.length} ردود مثالية)`
            : `Completed "${scenario.settingEn}" with ${scenario.characterNameEn} (${bestCount}/${turns.length} optimal replies)`}
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E6B35A]/45 bg-[#E6B35A]/15 px-4 py-2 text-sm font-bold text-[#F2CA7D]">
          <Sparkles className="h-4 w-4" />
          <span>+40 XP</span>
        </div>

        {history.length > 0 && (
          <div className="mx-auto mt-5 max-w-xl space-y-2 rounded-xl border border-slate-700/45 bg-[#0B142C]/80 p-4 text-start">
            <p className="text-[11px] font-semibold text-[#7DD3FC]">
              {isAr ? 'ملخص الحوار — اضغط للاستماع مجدداً:' : 'Dialogue Recap — Click any line to replay audio:'}
            </p>
            {history.map((item) => (
              <div key={item.turnId} className="space-y-1.5 border-b border-slate-700/30 pb-2 last:border-b-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => speakLine(item.npcTarget, 1.0)}
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1 text-start text-xs text-[#CBD5E1] transition-colors hover:bg-[#152242]"
                >
                  <Volume2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
                  <div>
                    <p dir="ltr" className="font-semibold text-[#F8FAFC]">
                      {item.npcTarget}
                    </p>
                    <p className="text-[11px] text-[#9FB0C9]">{item.npcAr}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => speakLine(item.userTarget, 1.0)}
                  className="flex w-full items-start gap-2 rounded-lg bg-emerald-500/10 px-2 py-1 text-start text-xs text-emerald-200 transition-colors hover:bg-emerald-500/20"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <div>
                    <p dir="ltr" className="font-semibold text-[#F8FAFC]">
                      {item.userTarget}
                    </p>
                    <p className="text-[11px] text-emerald-200/80">{item.userAr}</p>
                  </div>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-700/60 bg-[#152242] px-5 text-xs font-semibold text-[#F8FAFC] hover:bg-[#1E2F56]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'إعادة تمثيل المحادثة' : 'Replay Roleplay'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!currentTurn) return null;

  return (
    <div className="space-y-4">
      {/* Scenario Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/45 bg-[#070D1F]/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#38BDF8]" />
          <span className="text-xs font-bold text-[#F8FAFC]">
            {isAr ? scenario.settingAr : scenario.settingEn}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="font-semibold text-emerald-300">
            {isAr ? 'مجاني 100% · 0 رصيد' : '100% Free · 0 Credits'}
          </span>
          <span className="font-mono font-bold tabular-nums text-[#E6B35A]">
            {turnIdx + 1} / {turns.length}
          </span>
        </div>
      </div>

      {/* Previous Turns Transcript (Compact) */}
      {history.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-slate-700/35 bg-[#070D1F]/55 p-3">
          {history.map((entry) => (
            <div key={entry.turnId} className="space-y-1 text-[11px]">
              <p dir="ltr" className="text-[#9FB0C9]">
                <span className="font-semibold text-[#7DD3FC]">{scenario.characterAvatar}</span>{' '}
                {entry.npcTarget}
              </p>
              <p dir="ltr" className="text-emerald-300">
                <span className="font-semibold">🗣️</span> {entry.userTarget}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Animated NPC Character Card */}
      <div className="rounded-2xl border border-[#38BDF8]/40 bg-gradient-to-br from-[#0F2347]/90 via-[#0B142C] to-[#121D3B] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* Avatar + Animated Wave */}
          <div className="flex items-center gap-3 sm:flex-col sm:items-center">
            <div
              className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 text-3xl transition-transform ${
                speakingRate !== null
                  ? 'scale-105 border-[#38BDF8] bg-[#38BDF8]/20 shadow-lg shadow-[#38BDF8]/25'
                  : 'border-slate-600/60 bg-[#152242]'
              }`}
            >
              <span role="img" aria-hidden="true">
                {scenario.characterAvatar}
              </span>
            </div>

            <div className="flex items-end gap-1 h-4" aria-hidden="true">
              {[0, 1, 2, 3].map((bar) => (
                <span
                  key={bar}
                  className={`w-1 rounded-full transition-all ${
                    speakingRate !== null
                      ? 'animate-pulse bg-[#38BDF8]'
                      : 'bg-slate-600/50'
                  }`}
                  style={{
                    height:
                      speakingRate !== null
                        ? `${bar % 2 === 0 ? 14 : 9}px`
                        : '5px',
                    animationDelay: `${bar * 120}ms`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Speech Bubble + Translations + Audio Buttons */}
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#7DD3FC]">
                {isAr ? scenario.characterNameAr : scenario.characterNameEn}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakLine(currentTurn.npcTarget, 1.0)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                    speakingRate === 1.0
                      ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#F8FAFC]'
                      : 'border-slate-700/50 bg-[#070D1F]/80 text-[#CBD5E1] hover:border-[#38BDF8]/60 hover:text-[#F8FAFC]'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{isAr ? 'استماع 1.0x' : 'Listen 1.0x'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakLine(currentTurn.npcTarget, 0.65)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                    speakingRate === 0.65
                      ? 'border-[#E6B35A] bg-[#E6B35A]/20 text-[#F2CA7D]'
                      : 'border-slate-700/50 bg-[#070D1F]/80 text-[#CBD5E1] hover:border-[#E6B35A]/60 hover:text-[#F2CA7D]'
                  }`}
                >
                  <Snail className="h-3.5 w-3.5 text-[#E6B35A]" />
                  <span>{isAr ? 'بطيء 0.65x' : 'Slow 0.65x'}</span>
                </button>
              </div>
            </div>

            <p dir="ltr" className="text-base font-bold leading-snug text-[#F8FAFC] sm:text-lg">
              “{currentTurn.npcTarget}”
            </p>

            <div className="space-y-1 rounded-xl border border-slate-700/35 bg-[#070D1F]/70 p-3 text-xs">
              <p className="font-medium text-[#E2E8F0]">
                {isAr ? currentTurn.npcAr : `${currentTurn.npcEn} · ${currentTurn.npcAr}`}
              </p>
              <p className="text-[11px] text-[#9FB0C9]">
                {isAr ? 'النطق التقريبي:' : 'Phonetic:'} {currentTurn.npcPhonetic}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Reply Choices */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-[#CBD5E1]">
          {isAr ? 'اختر الرد الأنسب لمواصلة المحادثة:' : 'Pick the best reply to continue the conversation:'}
        </p>

        <div className="grid grid-cols-1 gap-2.5">
          {shuffledOptions.map((option) => {
            const isWrongTried = wrongIds.includes(option.id);
            const isChosenBestOrOkay = acceptedOption?.id === option.id;
            const disabled = Boolean(acceptedOption) || isWrongTried;

            let cardStyle =
              'border-slate-700/45 bg-[#070D1F]/80 hover:border-[#38BDF8]/65 hover:bg-[#152242]';
            if (isChosenBestOrOkay) {
              cardStyle =
                option.quality === 'best'
                  ? 'border-emerald-400/70 bg-emerald-500/15'
                  : 'border-[#38BDF8]/70 bg-[#38BDF8]/15';
            } else if (isWrongTried) {
              cardStyle = 'border-rose-400/45 bg-rose-500/10 opacity-65';
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={disabled}
                onClick={() => handleChooseOption(option)}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${cardStyle}`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p dir="ltr" className="text-sm font-bold text-[#F8FAFC]">
                    {option.target}
                  </p>
                  <p className="text-xs text-[#CBD5E1]">
                    {isAr ? option.ar : option.en}
                  </p>
                  <p className="text-[11px] text-[#9FB0C9]">{option.phonetic}</p>
                </div>

                <div className="mt-0.5 shrink-0">
                  {isChosenBestOrOkay ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : isWrongTried ? (
                    <XCircle className="h-5 w-5 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#7DD3FC]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Instant Coaching Feedback & Next Button */}
      {lastFeedback && (
        <div
          className={`animate-soft-reveal flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
            lastFeedback.quality === 'wrong'
              ? 'border-rose-400/45 bg-rose-500/10 text-rose-100'
              : lastFeedback.quality === 'best'
                ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-100'
                : 'border-[#38BDF8]/45 bg-[#38BDF8]/10 text-sky-100'
          }`}
        >
          <div className="text-xs leading-relaxed">
            <span className="font-bold">
              {lastFeedback.quality === 'best'
                ? isAr
                  ? 'رد مثالي (+25 XP): '
                  : 'Best Reply (+25 XP): '
                : lastFeedback.quality === 'okay'
                  ? isAr
                    ? 'رد مقبول (+15 XP): '
                    : 'Good Reply (+15 XP): '
                  : isAr
                    ? 'جرّب خياراً آخر: '
                    : 'Try another reply: '}
            </span>
            <span>{isAr ? lastFeedback.textAr : lastFeedback.textEn}</span>
          </div>

          {acceptedOption && (
            <button
              type="button"
              onClick={handleContinue}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E6B35A] px-5 text-xs font-bold text-[#070D1F] transition-colors hover:bg-[#F2CA7D]"
            >
              <span>
                {turnIdx + 1 >= turns.length
                  ? isAr
                    ? 'إنهاء المحادثة (+40 XP)'
                    : 'Finish Roleplay (+40 XP)'
                  : isAr
                    ? 'السطر التالي'
                    : 'Next Turn'}
              </span>
              <NextArrow className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
