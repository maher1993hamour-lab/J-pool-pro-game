import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Snail,
  Volume2,
  XCircle,
} from 'lucide-react';
import {getStoriesForLanguage} from '../../data/academyStories';
import type {AcademyLangId, AcademySpeechCode, InteractiveStory} from '../../data/academyTypes';
import {saveManyWordsToVault} from '../../data/vocabVaultStore';
import {playErrorTone, playStageCompleteFanfare, playSuccessChime, speakPhrase, stopSpeech} from '../../utils/academyAudio';
import type {Language} from '../../types';
import {GermanGenderLegend, GermanText} from './GermanText';
import {SpeakingCoachBar} from './SpeakingCoachBar';

interface InteractiveStoriesViewProps {
  langId: AcademyLangId;
  speechCode: AcademySpeechCode;
  lang: Language;
  muted: boolean;
  onGainXp: (amount: number) => void;
  onNotify: (msg: string) => void;
}

export function InteractiveStoriesView({
  langId,
  speechCode,
  lang,
  muted,
  onGainXp,
  onNotify,
}: InteractiveStoriesViewProps) {
  const isAr = lang === 'ar';
  const stories = useMemo(() => getStoriesForLanguage(langId), [langId]);

  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [unlockedTurnIdx, setUnlockedTurnIdx] = useState(0);
  const [answeredMap, setAnsweredMap] = useState<Record<string, string>>({});
  const [showTranslations, setShowTranslations] = useState(true);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const activeStory: InteractiveStory | null = useMemo(
    () => stories.find((s) => s.id === selectedStoryId) ?? null,
    [stories, selectedStoryId]
  );

  useEffect(() => {
    setSelectedStoryId(null);
    setUnlockedTurnIdx(0);
    setAnsweredMap({});
    setCompleted(false);
    stopSpeech();
  }, [langId]);

  const openStory = (story: InteractiveStory) => {
    stopSpeech();
    setSelectedStoryId(story.id);
    setUnlockedTurnIdx(0);
    setAnsweredMap({});
    setCompleted(false);
    const first = story.turns[0];
    if (first) {
      window.setTimeout(() => {
        speakPhrase(
          first.textTarget,
          speechCode,
          1.0,
          () => setSpeakingKey(first.id),
          () => setSpeakingKey(null)
        );
      }, 240);
    }
  };

  const handleSpeakTurn = (turnId: string, text: string, rate: number) => {
    speakPhrase(
      text,
      speechCode,
      rate,
      () => setSpeakingKey(`${turnId}-${rate}`),
      () => setSpeakingKey(null)
    );
  };

  const handleAnswerQuestion = (
    turnId: string,
    optionId: string,
    isCorrect: boolean
  ) => {
    if (answeredMap[turnId]) {
      const existingCorrect = activeStory?.turns
        .find((t) => t.id === turnId)
        ?.question?.options.find((o) => o.id === answeredMap[turnId])?.isCorrect;
      if (existingCorrect) return;
    }

    setAnsweredMap((prev) => ({...prev, [turnId]: optionId}));
    if (isCorrect) {
      playSuccessChime(muted);
      onGainXp(20);
    } else {
      playErrorTone(muted);
    }
  };

  const handleContinue = () => {
    if (!activeStory) return;
    stopSpeech();
    const nextIdx = unlockedTurnIdx + 1;
    if (nextIdx >= activeStory.turns.length) {
      setCompleted(true);
      playStageCompleteFanfare(muted);
      onGainXp(40);
      const added = saveManyWordsToVault(activeStory.keyVocab, {
        langId,
        cefr: activeStory.cefr,
        unitNumber: 0,
        unitTitleAr: activeStory.titleAr,
        unitTitleEn: activeStory.titleEn,
      });
      onNotify(
        isAr
          ? `أحسنت! أتممت القصة (+40 XP) وحُفظت ${added} كلمة جديدة في خزنتك.`
          : `Story completed (+40 XP) and ${added} new words saved to your Vault.`
      );
      return;
    }
    setUnlockedTurnIdx(nextIdx);
    const nextTurn = activeStory.turns[nextIdx];
    if (nextTurn) {
      window.setTimeout(() => {
        speakPhrase(
          nextTurn.textTarget,
          speechCode,
          1.0,
          () => setSpeakingKey(`${nextTurn.id}-1`),
          () => setSpeakingKey(null)
        );
      }, 220);
    }
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  if (!activeStory) {
    return (
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-slate-100">
              {isAr ? 'القصص الحوارية التفاعلية' : 'Interactive Real-Life Stories'}
            </h3>
            <p className="text-xs text-slate-400 sm:text-sm">
              {isAr
                ? 'استمع إلى حوارات واقعية متتابعة تتوقف في المنتصف لتسألك عن الفهم والرد الأنسب.'
                : 'Follow multi-turn real-world dialogues that pause mid-story for comprehension checkpoints.'}
            </p>
          </div>
          {speechCode === 'de-DE' && <GermanGenderLegend lang={lang} />}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {stories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => openStory(story)}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-700/50 bg-[#0B142C]/85 p-5 text-start transition-all hover:-translate-y-0.5 hover:border-sky-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="text-xl" aria-hidden="true">
                    {story.icon}
                  </span>
                  <span className="font-semibold text-amber-300">{story.cefr}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isAr ? story.durationLabelAr : story.durationLabelEn}</span>
                </div>
                <h4 className="text-base font-bold text-slate-100 group-hover:text-sky-200">
                  {isAr ? story.titleAr : story.titleEn}
                </h4>
                <p className="text-xs leading-relaxed text-slate-400">
                  {isAr ? story.summaryAr : story.summaryEn}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs font-semibold text-sky-300">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{isAr ? 'ابدأ القصة التفاعلية' : 'Start Interactive Story'}</span>
                </span>
                <span aria-hidden="true">{isAr ? '←' : '→'}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const visibleTurns = activeStory.turns.slice(0, unlockedTurnIdx + 1);
  const currentTurn = activeStory.turns[unlockedTurnIdx];
  const currentQuestion = currentTurn?.question;
  const chosenOptionId = currentTurn ? answeredMap[currentTurn.id] : undefined;
  const chosenIsCorrect = currentQuestion?.options.find((o) => o.id === chosenOptionId)?.isCorrect;
  const canContinue = !currentQuestion || Boolean(chosenIsCorrect);

  return (
    <section className="space-y-5 rounded-2xl border border-slate-700/50 bg-[#0B142C]/85 p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setSelectedStoryId(null);
            }}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700/60 bg-slate-950/70 px-3 text-xs font-semibold text-slate-200 hover:border-sky-400/60"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{isAr ? 'كل القصص' : 'All Stories'}</span>
          </button>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {activeStory.icon} {isAr ? activeStory.titleAr : activeStory.titleEn}
            </h3>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {activeStory.cefr} · {isAr ? `المقطع ${unlockedTurnIdx + 1} من ${activeStory.turns.length}` : `Turn ${unlockedTurnIdx + 1} of ${activeStory.turns.length}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowTranslations((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700/60 bg-slate-950/70 px-3 text-xs font-medium text-slate-300 hover:text-slate-100"
        >
          {showTranslations ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span>{showTranslations ? (isAr ? 'إخفاء الترجمة' : 'Hide Translation') : isAr ? 'إظهار الترجمة' : 'Show Translation'}</span>
        </button>
      </div>

      {speechCode === 'de-DE' && <GermanGenderLegend lang={lang} />}

      {/* Story Dialogue Stream */}
      <div className="space-y-4">
        {visibleTurns.map((turn, idx) => {
          const isLearner = turn.speaker === 'learner';
          const q = turn.question;
          const pickedId = answeredMap[turn.id];

          return (
            <div
              key={turn.id}
              className={`rounded-2xl border p-4 sm:p-5 ${
                isLearner
                  ? 'border-amber-400/30 bg-slate-900/75'
                  : 'border-slate-700/50 bg-slate-950/75'
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <span className="text-lg" aria-hidden="true">
                    {turn.avatar}
                  </span>
                  <span>{isAr ? turn.speakerNameAr : turn.speakerNameEn}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSpeakTurn(turn.id, turn.textTarget, 1.0)}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold ${
                      speakingKey === `${turn.id}-1`
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700/60 bg-slate-900 text-slate-300 hover:border-sky-400/60'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>1.0x</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpeakTurn(turn.id, turn.textTarget, 0.65)}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold ${
                      speakingKey === `${turn.id}-0.65`
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700/60 bg-slate-900 text-slate-300 hover:border-amber-400/60'
                    }`}
                  >
                    <Snail className="h-3.5 w-3.5" />
                    <span>0.65x</span>
                  </button>
                </div>
              </div>

              <p className="text-base font-semibold leading-relaxed text-slate-100 sm:text-lg" dir="ltr">
                <GermanText text={turn.textTarget} speechCode={speechCode} />
              </p>

              {showTranslations && (
                <div className="mt-2 space-y-0.5 text-xs text-slate-400">
                  <p className="text-slate-300">{isAr ? turn.textAr : turn.textEn}</p>
                  <p className="text-amber-300/80">{turn.phonetic}</p>
                </div>
              )}

              {isLearner && idx === unlockedTurnIdx && (
                <div className="mt-3 border-t border-slate-800 pt-3">
                  <SpeakingCoachBar
                    targetText={turn.textTarget}
                    speechCode={speechCode}
                    lang={lang}
                    compact
                    onScore={(sc) => {
                      if (sc >= 75) onGainXp(10);
                    }}
                  />
                </div>
              )}

              {/* Mid-story Pause Checkpoint Question */}
              {q && (
                <div className="mt-4 space-y-2.5 border-t border-slate-700/50 pt-4">
                  <p className="text-xs font-bold text-amber-300">
                    {isAr ? 'توقّف تفاعلي: ' : 'Checkpoint: '}
                    {isAr ? q.promptAr : q.promptEn}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt) => {
                      const picked = pickedId === opt.id;
                      const style = picked
                        ? opt.isCorrect
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                          : 'border-rose-400 bg-rose-500/15 text-rose-100'
                        : 'border-slate-700/60 bg-slate-900/70 text-slate-200 hover:border-sky-400/60';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleAnswerQuestion(turn.id, opt.id, opt.isCorrect)}
                          className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-start text-xs font-medium transition-colors ${style}`}
                        >
                          <div className="space-y-1">
                            <p>{isAr ? opt.labelAr : opt.labelEn}</p>
                            {picked && (
                              <p className="text-[11px] opacity-90">
                                {isAr ? opt.explanationAr : opt.explanationEn}
                              </p>
                            )}
                          </div>
                          {picked &&
                            (opt.isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                            ))}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Controls / Completion */}
      {completed ? (
        <div className="space-y-4 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-5 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
          <h4 className="text-lg font-bold text-slate-100">
            {isAr ? 'أتممت القصة الحوارية بنجاح!' : 'Story Completed!'}
          </h4>
          <p className="text-xs text-slate-300">
            {isAr
              ? 'حصلت على +40 XP وتم حفظ الكلمات المفتاحية تلقائياً في خزنة الكلمات.'
              : 'You earned +40 XP and key vocabulary was automatically saved to your Vault.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openStory(activeStory)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-4 text-xs font-semibold text-slate-100 hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isAr ? 'إعادة القصة' : 'Replay Story'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedStoryId(null)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-400 px-5 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>{isAr ? 'استكشف قصة أخرى' : 'Explore Another Story'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs text-slate-400">
            {canContinue
              ? isAr
                ? 'اضغط للمتابعة إلى المقطع التالي.'
                : 'Ready for the next turn.'
              : isAr
                ? 'أجب عن السؤال التفاعلي أولاً لمتابعة القصة.'
                : 'Answer the checkpoint question to unlock the next turn.'}
          </span>
          <button
            type="button"
            disabled={!canContinue}
            onClick={handleContinue}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-400 px-6 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>
              {unlockedTurnIdx + 1 >= activeStory.turns.length
                ? isAr
                  ? 'إنهاء القصة وحفظ الكلمات'
                  : 'Finish & Save Key Words'
                : isAr
                  ? 'المقطع التالي'
                  : 'Next Turn'}
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
