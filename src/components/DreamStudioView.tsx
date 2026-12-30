import {useEffect, useMemo, useState} from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import type {Language} from '../types';
import {
  playStageCompleteFanfare,
  playSuccessChime,
  playTileTap,
} from '../utils/academyAudio';
import {ConfettiBurst} from './academy/ConfettiBurst';
import {DreamAchievedModal} from './dreamstudio/DreamAchievedModal';
import {
  DREAM_BLUEPRINTS,
  instantiateDreamFromBlueprint,
} from './dreamstudio/dreamBlueprints';
import {
  DreamBlueprintModal,
  renderDreamIcon,
} from './dreamstudio/DreamBlueprintModal';
import {DreamJournalSection} from './dreamstudio/DreamJournalSection';
import {DreamReminderPanel} from './dreamstudio/DreamReminderPanel';
import {DreamShareCard} from './dreamstudio/DreamShareCard';
import {
  computeDreamProgress,
  createBlankDream,
  DREAM_STUDIO_STORAGE_KEY,
  DREAM_THEME_STYLES,
  DREAM_UPDATED_EVENT,
  getLast7Days,
  getTodayIsoDate,
  getUnloggedDreamsToday,
  loadDreamStudioStore,
  markDreamCheckedInToday,
  normalizeCheckInHistory,
  saveDreamStudioStore,
} from './dreamstudio/dreamTypes';
import type {
  DreamBoardItem,
  DreamStudioStore,
  DreamThemeId,
} from './dreamstudio/dreamTypes';

import {SeoDetailSection} from './SeoDetailSection';

interface DreamStudioViewProps {
  lang: Language;
  onNavigatePath?: (path: string) => void;
}

const THEME_SWATCHES: Array<{id: DreamThemeId; swatch: string; labelAr: string; labelEn: string}> = [
  {id: 'gold', swatch: 'bg-[#E6B35A]', labelAr: 'ذهبي', labelEn: 'Gold'},
  {id: 'sky', swatch: 'bg-[#38BDF8]', labelAr: 'سماوي', labelEn: 'Sky'},
  {id: 'emerald', swatch: 'bg-emerald-400', labelAr: 'زمردي', labelEn: 'Emerald'},
  {id: 'rose', swatch: 'bg-rose-400', labelAr: 'وردي', labelEn: 'Rose'},
  {id: 'violet', swatch: 'bg-violet-400', labelAr: 'بنفسجي', labelEn: 'Violet'},
];

function MiniProgressRing({
  percent,
  color,
  size = 44,
}: {
  percent: number;
  color: string;
  size?: number;
}) {
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, percent)) / 100) * circumference;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{width: size, height: size}}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={percent === 100 ? '#34D399' : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-extrabold tabular-nums text-[#F8FAFC]">
        {percent}%
      </span>
    </div>
  );
}

export function DreamStudioView({
  lang,
  onNavigatePath,
}: DreamStudioViewProps) {
  const isAr = lang === 'ar';

  const [store, setStore] = useState<DreamStudioStore>(() => {
    const existing = loadDreamStudioStore();
    if (existing.dreams.length > 0) return existing;

    try {
      const raw = window.localStorage.getItem(DREAM_STUDIO_STORAGE_KEY);
      if (raw === null) {
        const starterBp = DREAM_BLUEPRINTS.find((b) => b.id === 'study_reading') ?? DREAM_BLUEPRINTS[0];
        const starterDream = instantiateDreamFromBlueprint(starterBp, lang);
        return {
          dreams: [
            {
              ...starterDream,
              checkInHistory: normalizeCheckInHistory(starterDream),
              journalEntries: [],
              achievedAt: null,
            },
          ],
          activeDreamId: starterDream.id,
        };
      }
    } catch {
      // Ignore storage error
    }
    return existing;
  });

  const [muted, setMuted] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(null);
  const [achievedModalOpen, setAchievedModalOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Quick custom dream creation bar (zero API cost)
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickDreamTitle, setQuickDreamTitle] = useState('');
  const [quickDreamDate, setQuickDreamDate] = useState('');

  // Inline editing state
  const [editingWhy, setEditingWhy] = useState(false);
  const [whyDraft, setWhyDraft] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [newStepInputs, setNewStepInputs] = useState<Record<number, string>>({});
  const [editingStep, setEditingStep] = useState<{phaseIndex: number; stepId: string; text: string} | null>(
    null
  );

  // Persist to localStorage & notify global nudge banner
  useEffect(() => {
    saveDreamStudioStore(store);
  }, [store]);

  // Listen for check-ins done from the global nudge banner
  useEffect(() => {
    const syncFromExternal = () => {
      const latest = loadDreamStudioStore();
      setStore((prev) => {
        const prevStr = JSON.stringify(prev);
        const latestStr = JSON.stringify(latest);
        return prevStr === latestStr ? prev : latest;
      });
    };
    window.addEventListener(DREAM_UPDATED_EVENT, syncFromExternal);
    window.addEventListener('storage', syncFromExternal);
    return () => {
      window.removeEventListener(DREAM_UPDATED_EVENT, syncFromExternal);
      window.removeEventListener('storage', syncFromExternal);
    };
  }, []);

  const activeDream = useMemo(
    () =>
      store.dreams.find((d) => d.id === store.activeDreamId) ?? store.dreams[0] ?? null,
    [store]
  );

  const summaryStats = useMemo(() => {
    let achievedCount = 0;
    let bestStreak = 0;
    for (const d of store.dreams) {
      const prog = computeDreamProgress(d);
      if (prog.total > 0 && prog.percent === 100) achievedCount += 1;
      if (d.checkInStreak > bestStreak) bestStreak = d.checkInStreak;
    }
    return {total: store.dreams.length, achievedCount, bestStreak};
  }, [store.dreams]);

  const unloggedTodayCount = useMemo(
    () => getUnloggedDreamsToday(store.dreams).length,
    [store.dreams]
  );

  const last7Days = useMemo(() => getLast7Days(), []);

  const updateActiveDream = (updater: (dream: DreamBoardItem) => DreamBoardItem) => {
    if (!activeDream) return;
    setStore((prev) => ({
      ...prev,
      dreams: prev.dreams.map((d) => (d.id === activeDream.id ? updater(d) : d)),
    }));
  };

  const handleCreateDream = (dream: DreamBoardItem) => {
    const normalized: DreamBoardItem = {
      ...dream,
      checkInHistory: normalizeCheckInHistory(dream),
      journalEntries: Array.isArray(dream.journalEntries) ? dream.journalEntries : [],
      achievedAt: null,
    };
    setStore((prev) => ({
      dreams: [normalized, ...prev.dreams],
      activeDreamId: normalized.id,
    }));
    setEditingWhy(false);
    setEditingTitle(false);
    playSuccessChime(muted);
  };

  const handleQuickCreateDream = () => {
    const trimmed = quickDreamTitle.trim();
    if (!trimmed) return;
    const dream = createBlankDream(trimmed, {
      lang,
      targetDate: quickDreamDate || undefined,
      theme: 'gold',
      icon: 'target',
    });
    handleCreateDream(dream);
    setQuickDreamTitle('');
    setQuickDreamDate('');
    setShowQuickAdd(false);
  };

  const handleDeleteDream = (dreamId: string) => {
    setStore((prev) => {
      const remaining = prev.dreams.filter((d) => d.id !== dreamId);
      const nextActive =
        prev.activeDreamId === dreamId ? remaining[0]?.id ?? null : prev.activeDreamId;
      return {dreams: remaining, activeDreamId: nextActive};
    });
  };

  const triggerCelebration = (message: string) => {
    setConfettiKey((k) => k + 1);
    setCelebrationBanner(message);
    playStageCompleteFanfare(muted);
    window.setTimeout(() => {
      setCelebrationBanner((curr) => (curr === message ? null : curr));
    }, 4500);
  };

  const handleToggleStep = (phaseIdx: 0 | 1 | 2 | 3, stepId: string) => {
    if (!activeDream) return;
    const prevDreamProgress = computeDreamProgress(activeDream);
    const targetPhase = activeDream.phases[phaseIdx];
    const wasPhaseComplete =
      targetPhase.steps.length > 0 && targetPhase.steps.every((s) => s.done);

    const nextPhases = activeDream.phases.map((p) => {
      if (p.phaseIndex !== phaseIdx) return p;
      return {
        ...p,
        steps: p.steps.map((s) => (s.id === stepId ? {...s, done: !s.done} : s)),
      };
    }) as DreamBoardItem['phases'];

    const nextDreamTemp: DreamBoardItem = {...activeDream, phases: nextPhases};
    const nextDreamProgress = computeDreamProgress(nextDreamTemp);
    const isNowDreamAchieved = nextDreamProgress.total > 0 && nextDreamProgress.percent === 100;
    const wasDreamAchieved = prevDreamProgress.total > 0 && prevDreamProgress.percent === 100;

    const updatedPhase = nextPhases[phaseIdx];
    const isNowPhaseComplete =
      updatedPhase.steps.length > 0 && updatedPhase.steps.every((s) => s.done);

    updateActiveDream((d) => ({
      ...d,
      phases: nextPhases,
      achievedAt: isNowDreamAchieved ? d.achievedAt || getTodayIsoDate() : null,
    }));

    if (!wasDreamAchieved && isNowDreamAchieved) {
      setConfettiKey((k) => k + 1);
      playStageCompleteFanfare(muted);
      setAchievedModalOpen(true);
    } else if (!wasPhaseComplete && isNowPhaseComplete) {
      const phaseTitle =
        updatedPhase.customTitle ||
        (isAr ? updatedPhase.titleAr : updatedPhase.titleEn);
      triggerCelebration(
        isAr
          ? `🎉 أحسنت! أتممت ${phaseTitle} بنجاح!`
          : `🎉 Awesome! You completed ${phaseTitle}!`
      );
    } else {
      playTileTap(muted);
    }
  };

  const handleAddStep = (phaseIdx: 0 | 1 | 2 | 3) => {
    const rawText = (newStepInputs[phaseIdx] ?? '').trim();
    if (!rawText || !activeDream) return;
    const nextStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: rawText,
      done: false,
    };

    updateActiveDream((d) => ({
      ...d,
      achievedAt: null,
      phases: d.phases.map((p) =>
        p.phaseIndex === phaseIdx ? {...p, steps: [...p.steps, nextStep]} : p
      ) as DreamBoardItem['phases'],
    }));
    setNewStepInputs((prev) => ({...prev, [phaseIdx]: ''}));
    playTileTap(muted);
  };

  const handleSaveEditedStep = () => {
    if (!editingStep || !activeDream) return;
    const trimmed = editingStep.text.trim();
    if (!trimmed) return;
    updateActiveDream((d) => ({
      ...d,
      phases: d.phases.map((p) =>
        p.phaseIndex === editingStep.phaseIndex
          ? {
              ...p,
              steps: p.steps.map((s) =>
                s.id === editingStep.stepId ? {...s, text: trimmed} : s
              ),
            }
          : p
      ) as DreamBoardItem['phases'],
    }));
    setEditingStep(null);
  };

  const handleDeleteStep = (phaseIdx: 0 | 1 | 2 | 3, stepId: string) => {
    if (!activeDream) return;
    updateActiveDream((d) => ({
      ...d,
      phases: d.phases.map((p) =>
        p.phaseIndex === phaseIdx
          ? {...p, steps: p.steps.filter((s) => s.id !== stepId)}
          : p
      ) as DreamBoardItem['phases'],
    }));
  };

  const handleDailyFocusCheckIn = () => {
    if (!activeDream) return;
    const today = getTodayIsoDate();
    if (activeDream.lastCheckInDate === today) return;

    updateActiveDream((d) => markDreamCheckedInToday(d));
    setConfettiKey((k) => k + 1);
    playSuccessChime(muted);
    setCelebrationBanner(
      isAr
        ? `🔥 أحسنت! تم تسجيل إنجاز اليوم لـ "${activeDream.title}"`
        : `🔥 Great job! Today's progress logged for "${activeDream.title}"`
    );
    window.setTimeout(() => {
      setCelebrationBanner(null);
    }, 3200);
  };

  const handleAddJournalEntry = (note: string, date: string) => {
    if (!activeDream) return;
    const entry = {
      id: `jr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date,
      note,
      createdAt: Date.now(),
    };
    updateActiveDream((d) => ({
      ...d,
      journalEntries: [entry, ...(d.journalEntries ?? [])],
    }));
    playTileTap(muted);
  };

  const handleDeleteJournalEntry = (entryId: string) => {
    if (!activeDream) return;
    updateActiveDream((d) => ({
      ...d,
      journalEntries: (d.journalEntries ?? []).filter((e) => e.id !== entryId),
    }));
  };

  const todayIso = getTodayIsoDate();
  const checkedInToday = activeDream?.lastCheckInDate === todayIso;
  const activeHistorySet = useMemo(
    () => new Set(activeDream ? normalizeCheckInHistory(activeDream) : []),
    [activeDream]
  );

  const activeStyle = activeDream
    ? DREAM_THEME_STYLES[activeDream.theme]
    : DREAM_THEME_STYLES.gold;
  const activeProgress = activeDream ? computeDreamProgress(activeDream) : null;
  const isDreamAchieved =
    activeProgress !== null && activeProgress.total > 0 && activeProgress.percent === 100;

  const ringRadius = 29;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = activeProgress
    ? ringCircumference - (activeProgress.percent / 100) * ringCircumference
    : ringCircumference;

  return (
    <div className="relative min-h-full overflow-y-auto px-4 py-6 sm:px-8">
      <ConfettiBurst triggerKey={confettiKey} />

      <div className="mx-auto w-full max-w-6xl space-y-6 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-14">
        {/* Top Studio Banner */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6B35A]/45 bg-gradient-to-r from-[#231B0E] via-[#121D3D] to-[#0D283B] p-5 shadow-xl shadow-black/25 sm:p-6 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-300">
              <Sparkles className="h-4 w-4 text-[#E6B35A]" />
              <span>
                {isAr
                  ? 'نظام الأحلام والعادات والتذكير اليومي · حفظ محلي · 0 رصيد'
                  : 'Multi-Dream Habit, Streak & Daily Reminder System · 0 Credits'}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[#F8FAFC] sm:text-2xl">
              {isAr ? 'حلمك · متتبع الأحلام والعادات' : 'Dream & Goal Tracker'}
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
              {isAr
                ? 'أدر عدة أحلام في وقت واحد، سجّل إنجازك اليومي مع سلسلة الالتزام الأسبوعية، فعّل تذكير الإشعارات اليومية، ودوّن يوميات رحلتك.'
                : 'Track multiple dreams with progress rings, build your 7-day habit streak, enable daily PWA reminders, and keep a dated reflection journal.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              title={isAr ? (muted ? 'تفعيل الصوت' : 'كتم الصوت') : muted ? 'Unmute' : 'Mute'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-600/50 bg-[#070D1F]/70 text-[#CBD5E1] transition-colors hover:border-[#38BDF8]/60 hover:text-[#F8FAFC]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#38BDF8]" />}
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 text-xs font-bold text-[#070D1F] shadow-lg shadow-emerald-500/20 transition-transform hover:-translate-y-0.5 sm:text-sm"
            >
              <Compass className="h-4 w-4" />
              <span>{isAr ? '+ 25 مساراً جاهزاً مجاناً' : '+ 25 Free Blueprints'}</span>
            </button>
          </div>
        </section>

        {/* Celebration Toast */}
        {celebrationBanner && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/60 bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-200 shadow-lg">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 shrink-0 text-[#E6B35A]" />
              <span>{celebrationBanner}</span>
            </div>
          </div>
        )}

        {/* Daily Reminder & Notification System */}
        <DreamReminderPanel
          lang={lang}
          activeDream={activeDream}
          unloggedCount={unloggedTodayCount}
        />

        {/* Multi-Dream Manager (أحلامي) */}
        <section
          aria-label={isAr ? 'أحلامي' : 'My Dreams Manager'}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E2E8F0]">
                {isAr
                  ? `أحلامي ومشاريعي (${summaryStats.total})`
                  : `My Dreams (${summaryStats.total})`}
              </h3>
              {summaryStats.achievedCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E6B35A]/45 bg-[#E6B35A]/15 px-2 py-0.5 text-[10px] font-bold text-[#FDE68A]">
                  <Trophy className="h-3 w-3" />
                  <span>
                    {isAr
                      ? `${summaryStats.achievedCount} مُنجز`
                      : `${summaryStats.achievedCount} achieved`}
                  </span>
                </span>
              )}
              {summaryStats.bestStreak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/40 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-200">
                  <Flame className="h-3 w-3 text-orange-400" />
                  <span>
                    {isAr
                      ? `أعلى التزام: ${summaryStats.bestStreak}`
                      : `Best streak: ${summaryStats.bestStreak}`}
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowQuickAdd((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#38BDF8]/45 bg-[#38BDF8]/12 px-3 text-xs font-bold text-[#7DD3FC] transition hover:bg-[#38BDF8]/20"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'حلم جديد سريع' : 'Quick Dream'}</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                <Compass className="h-3.5 w-3.5 text-emerald-300" />
                <span>{isAr ? 'مسارات جاهزة' : 'Blueprints'}</span>
              </button>
            </div>
          </div>

          {/* Quick Blank Dream Creator */}
          {showQuickAdd && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#38BDF8]/40 bg-[#0B142C]/90 p-3.5 sm:flex-row sm:items-center">
              <input
                type="text"
                dir="auto"
                value={quickDreamTitle}
                onChange={(e) => setQuickDreamTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleQuickCreateDream();
                }}
                placeholder={
                  isAr
                    ? 'اكتب اسم حلمك أو مشروعك الجديد…'
                    : 'Enter your new dream or project title…'
                }
                className="h-10 flex-1 rounded-xl border border-slate-700/50 bg-[#070D1F] px-3 text-xs text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/70 focus:outline-none sm:text-sm"
              />
              <input
                type="date"
                dir="ltr"
                value={quickDreamDate}
                onChange={(e) => setQuickDreamDate(e.target.value)}
                className="h-10 rounded-xl border border-slate-700/50 bg-[#070D1F] px-3 font-mono text-xs text-[#F8FAFC] focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleQuickCreateDream}
                  disabled={!quickDreamTitle.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-extrabold text-[#070D1F] transition hover:bg-emerald-300 disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isAr ? 'إنشاء' : 'Create'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(false)}
                  className="h-10 rounded-xl border border-slate-700/50 px-3 text-xs font-semibold text-[#9FB0C9] hover:text-white"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </div>
          )}

          {/* Cards Grid with Progress Rings */}
          {store.dreams.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {store.dreams.map((dream) => {
                const isSelected = activeDream?.id === dream.id;
                const dStyle = DREAM_THEME_STYLES[dream.theme];
                const prog = computeDreamProgress(dream);
                const cardAchieved = prog.total > 0 && prog.percent === 100;
                const cardLoggedToday = dream.lastCheckInDate === todayIso;

                return (
                  <div
                    key={dream.id}
                    className={`group relative flex items-center justify-between gap-2.5 rounded-xl border bg-gradient-to-br p-3.5 transition-all ${
                      dStyle.gradient
                    } ${
                      isSelected
                        ? `${cardAchieved ? 'border-[#E6B35A]' : dStyle.border} ring-2 ring-[#E6B35A]/70 shadow-lg`
                        : 'border-slate-700/45 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setStore((prev) => ({...prev, activeDreamId: dream.id}));
                        setEditingWhy(false);
                        setEditingTitle(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-start"
                    >
                      <MiniProgressRing percent={prog.percent} color={dStyle.accentHex} size={46} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="truncate text-sm font-bold text-[#F8FAFC]">
                            {dream.title}
                          </h4>
                          {cardAchieved && (
                            <Trophy className="h-3.5 w-3.5 shrink-0 text-[#E6B35A]" />
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#9FB0C9]">
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Flame className="h-3 w-3 text-orange-400" />
                            <span className="font-mono font-bold">{dream.checkInStreak}</span>
                          </span>
                          <span>·</span>
                          <span className={cardLoggedToday ? 'font-semibold text-emerald-300' : 'text-[#9FB0C9]'}>
                            {cardLoggedToday
                              ? isAr
                                ? 'سُجّل اليوم ✓'
                                : 'Logged today ✓'
                              : isAr
                                ? `${prog.completed}/${prog.total} خطوة`
                                : `${prog.completed}/${prog.total} steps`}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setStore((prev) => ({...prev, activeDreamId: dream.id}));
                          setTitleDraft(dream.title);
                          setEditingTitle(true);
                        }}
                        aria-label={isAr ? 'تعديل الحلم' : 'Edit dream'}
                        className="rounded-lg p-1 text-[#9FB0C9] opacity-70 transition-colors hover:bg-white/10 hover:text-white group-hover:opacity-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDream(dream.id)}
                        aria-label={isAr ? 'حذف الحلم' : 'Delete dream'}
                        className="rounded-lg p-1 text-[#7084A3] opacity-70 transition-colors hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Dream Workspace OR Empty State */}
        {!activeDream || !activeProgress ? (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-700/45 bg-[#0B142C]/70 px-6 py-16 text-center">
            <Compass className="mb-3 h-10 w-10 text-[#E6B35A]" />
            <h3 className="text-lg font-bold text-[#F8FAFC]">
              {isAr ? 'ابدأ أول بطاقة حلم الآن مجاناً!' : 'Start Your First Dream Card Free!'}
            </h3>
            <p className="mt-1.5 max-w-md text-xs text-[#9FB0C9] sm:text-sm">
              {isAr
                ? 'اختر من 25 مساراً جاهزاً أو أنشئ حلمك الخاص فوراً بدون أي رصيد.'
                : 'Pick from 25 ready blueprints or create your own custom dream with 0 credits.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowQuickAdd(true)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#38BDF8] to-emerald-300 px-5 text-xs font-bold text-[#070D1F]"
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? 'حلم جديد سريع' : 'Quick New Dream'}</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-5 text-xs font-bold text-emerald-200"
              >
                <Compass className="h-4 w-4" />
                <span>{isAr ? 'تصفح 25 مساراً مجانياً' : 'Browse 25 Blueprints'}</span>
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Active Dream Hero + Streak + 7-Day Weekly Habit Dots */}
            <section
              className={`space-y-4 rounded-2xl border ${
                isDreamAchieved ? 'border-[#E6B35A]/80 ring-1 ring-[#E6B35A]/25' : activeStyle.border
              } bg-gradient-to-br ${activeStyle.gradient} p-5 shadow-xl shadow-black/25 sm:p-6`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${activeStyle.badgeBg}`}
                  >
                    {isDreamAchieved ? (
                      <Trophy className="h-6 w-6 text-[#E6B35A]" />
                    ) : (
                      renderDreamIcon(activeDream.icon, 'h-6 w-6')
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    {editingTitle ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          dir="auto"
                          value={titleDraft}
                          onChange={(e) => setTitleDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && titleDraft.trim()) {
                              updateActiveDream((d) => ({...d, title: titleDraft.trim()}));
                              setEditingTitle(false);
                            }
                          }}
                          className="h-9 min-w-[220px] flex-1 rounded-lg border border-[#38BDF8]/60 bg-[#070D1F] px-3 text-sm font-bold text-[#F8FAFC] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (titleDraft.trim()) {
                              updateActiveDream((d) => ({...d, title: titleDraft.trim()}));
                            }
                            setEditingTitle(false);
                          }}
                          className="h-9 rounded-lg bg-emerald-400 px-3 text-xs font-bold text-[#070D1F]"
                        >
                          {isAr ? 'حفظ' : 'Save'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-lg font-bold text-[#F8FAFC] sm:text-xl">
                          {activeDream.title}
                        </h3>
                        {isDreamAchieved && (
                          <button
                            type="button"
                            onClick={() => setAchievedModalOpen(true)}
                            className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#E6B35A] to-emerald-300 px-2.5 py-0.5 text-[11px] font-extrabold text-[#070D1F] transition hover:brightness-110"
                          >
                            <Trophy className="h-3 w-3" />
                            <span>{isAr ? 'حلم مُنجز 100%!' : 'Achieved 100%!'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setTitleDraft(activeDream.title);
                            setEditingTitle(true);
                          }}
                          aria-label={isAr ? 'تعديل العنوان' : 'Edit title'}
                          className="rounded-md p-1 text-[#9FB0C9] hover:bg-white/10 hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Target date + Theme switcher inline */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
                      <label className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#7DD3FC]" />
                        <span>{isAr ? 'الهدف:' : 'Target:'}</span>
                        <input
                          type="date"
                          dir="ltr"
                          value={activeDream.targetDate}
                          onChange={(e) =>
                            updateActiveDream((d) => ({...d, targetDate: e.target.value}))
                          }
                          className="rounded-md border border-slate-600/50 bg-[#070D1F]/70 px-2 py-0.5 text-[11px] text-[#F8FAFC]"
                        />
                      </label>

                      <div className="flex items-center gap-1.5">
                        {THEME_SWATCHES.map((sw) => (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() => updateActiveDream((d) => ({...d, theme: sw.id}))}
                            title={isAr ? sw.labelAr : sw.labelEn}
                            className={`h-4 w-4 rounded-full ${sw.swatch} transition-transform ${
                              activeDream.theme === sw.id
                                ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#070D1F]'
                                : 'opacity-60 hover:opacity-100'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Circular Progress + Prominent Log Today's Progress Button */}
                <div className="flex flex-wrap items-center gap-3.5">
                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#070D1F]/55 px-3.5 py-2">
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
                        <circle
                          cx="36"
                          cy="36"
                          r={ringRadius}
                          fill="none"
                          stroke="rgba(148,163,184,0.2)"
                          strokeWidth="6"
                        />
                        <circle
                          cx="36"
                          cy="36"
                          r={ringRadius}
                          fill="none"
                          stroke={isDreamAchieved ? '#34D399' : activeStyle.accentHex}
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                          className="transition-all duration-500"
                        />
                      </svg>
                      <span className="absolute font-mono text-xs font-extrabold tabular-nums text-[#F8FAFC]">
                        {activeProgress.percent}%
                      </span>
                    </div>

                    <div className="text-xs">
                      <div className="font-bold text-[#F8FAFC]">
                        {isAr
                          ? `${activeProgress.completed}/${activeProgress.total} خطوة`
                          : `${activeProgress.completed}/${activeProgress.total} Steps`}
                      </div>
                      <div className="text-[11px] text-[#9FB0C9]">
                        {isAr
                          ? `${activeProgress.completedPhases}/4 مراحل مكتملة`
                          : `${activeProgress.completedPhases}/4 Phases Done`}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDailyFocusCheckIn}
                    disabled={checkedInToday}
                    className={`inline-flex h-14 items-center gap-2.5 rounded-2xl border px-5 text-xs font-extrabold transition-all sm:text-sm ${
                      checkedInToday
                        ? 'cursor-default border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-orange-300/80 bg-gradient-to-r from-orange-500 via-amber-400 to-[#E6B35A] text-[#070D1F] shadow-lg shadow-orange-500/25 hover:scale-[1.03] active:scale-[0.98]'
                    }`}
                  >
                    <Flame
                      className={`h-5 w-5 ${checkedInToday ? 'text-emerald-300' : 'text-[#070D1F]'}`}
                    />
                    <div className="text-start leading-tight">
                      <div>
                        {checkedInToday
                          ? isAr
                            ? 'تم تسجيل إنجاز اليوم ✓'
                            : "Today's Progress Logged ✓"
                          : isAr
                            ? 'سجّل إنجاز اليوم 🔥'
                            : "Log Today's Progress 🔥"}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] font-bold opacity-90">
                        {isAr
                          ? `سلسلة الالتزام: ${activeDream.checkInStreak} ${
                              activeDream.checkInStreak === 1
                                ? 'يوم'
                                : activeDream.checkInStreak >= 2 && activeDream.checkInStreak <= 10
                                  ? 'أيام'
                                  : 'يوم'
                            }`
                          : `Streak: ${activeDream.checkInStreak} day${activeDream.checkInStreak === 1 ? '' : 's'}`}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 7-Day Weekly Habit Dots Tracker */}
              <div className="rounded-xl border border-white/10 bg-[#070D1F]/65 px-4 py-3">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#E2E8F0]">
                    <Flame className="h-4 w-4 text-orange-400" />
                    <span>
                      {isAr
                        ? 'سلسلة الالتزام الأسبوعية (آخر 7 أيام)'
                        : 'Weekly Habit Tracker (Last 7 Days)'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-3">
                    {last7Days.map((day) => {
                      const done = activeHistorySet.has(day.iso);
                      return (
                        <div
                          key={day.iso}
                          title={`${day.iso} — ${done ? (isAr ? 'مكتمل' : 'Logged') : isAr ? 'غير مسجل' : 'Pending'}`}
                          className="flex flex-col items-center gap-1"
                        >
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all ${
                              done
                                ? 'border-emerald-300 bg-gradient-to-br from-emerald-400 to-teal-300 text-[#070D1F] shadow-md shadow-emerald-500/30'
                                : day.isToday
                                  ? 'animate-pulse border-amber-400/80 bg-amber-500/15 text-amber-300'
                                  : 'border-slate-700 bg-slate-900/70 text-slate-600'
                            }`}
                          >
                            {done ? (
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-semibold ${
                              day.isToday ? 'text-[#FDE68A]' : 'text-[#9FB0C9]'
                            }`}
                          >
                            {isAr ? day.labelAr : day.labelEn}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pinned "Why I Started" Personal Motivation Banner */}
              <div className="rounded-xl border border-white/12 bg-[#070D1F]/65 p-3.5 sm:p-4">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#F2CA7D]">
                    {isAr ? '✨ لماذا بدأت هذا الحلم؟' : '✨ Why I Started'}
                  </span>
                  {!editingWhy && (
                    <button
                      type="button"
                      onClick={() => {
                        setWhyDraft(activeDream.whyStarted);
                        setEditingWhy(true);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7DD3FC] hover:underline"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>
                  )}
                </div>

                {editingWhy ? (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      dir="auto"
                      value={whyDraft}
                      onChange={(e) => setWhyDraft(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-[#38BDF8]/60 bg-[#0B142C] px-3 text-xs text-[#F8FAFC] focus:outline-none sm:text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateActiveDream((d) => ({
                            ...d,
                            whyStarted: whyDraft.trim() || d.whyStarted,
                          }));
                          setEditingWhy(false);
                        }}
                        className="h-9 rounded-lg bg-emerald-400 px-3 text-xs font-bold text-[#070D1F]"
                      >
                        {isAr ? 'حفظ' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingWhy(false)}
                        className="h-9 rounded-lg border border-slate-600/60 px-3 text-xs text-[#CBD5E1]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-[#E2E8F0] sm:text-sm">
                    “{activeDream.whyStarted}”
                  </p>
                )}
              </div>
            </section>

            {/* 4-Phase Visual Path Connector */}
            <section aria-label={isAr ? 'مسار المراحل الأربع' : '4-Phase Milestone Path'} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {activeDream.phases.map((phase, idx) => {
                  const total = phase.steps.length;
                  const done = phase.steps.filter((s) => s.done).length;
                  const complete = total > 0 && done === total;
                  const title =
                    phase.customTitle || (isAr ? phase.titleAr : phase.titleEn);
                  return (
                    <div
                      key={phase.phaseIndex}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 transition-colors ${
                        complete
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700/45 bg-[#0B142C]/80 text-[#CBD5E1]'
                      }`}
                    >
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-extrabold ${
                          complete
                            ? 'bg-emerald-400 text-[#070D1F]'
                            : 'bg-[#152242] text-[#7DD3FC]'
                        }`}
                      >
                        {complete ? <Check className="h-4 w-4" /> : idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold">{title}</div>
                        <div className="font-mono text-[10px] opacity-80">
                          {done}/{total}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 4 Interactive Phase Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeDream.phases.map((phase) => {
                  const total = phase.steps.length;
                  const done = phase.steps.filter((s) => s.done).length;
                  const isComplete = total > 0 && done === total;
                  const title =
                    phase.customTitle || (isAr ? phase.titleAr : phase.titleEn);
                  const draftStep = newStepInputs[phase.phaseIndex] ?? '';

                  return (
                    <div
                      key={phase.phaseIndex}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors sm:p-5 ${
                        isComplete
                          ? 'border-emerald-400/55 bg-gradient-to-br from-emerald-950/40 via-[#0B142C] to-[#0B142C]'
                          : 'border-slate-700/45 bg-[#0B142C]/80'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-700/35 pb-2.5">
                          <div className="flex items-center gap-2">
                            {isComplete ? (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                            ) : (
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#152242] font-mono text-[11px] font-bold text-[#7DD3FC]">
                                {phase.phaseIndex + 1}
                              </span>
                            )}
                            <h4 className="text-sm font-bold text-[#F8FAFC]">{title}</h4>
                          </div>
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                              isComplete
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-[#152242] text-[#9FB0C9]'
                            }`}
                          >
                            {done}/{total}
                          </span>
                        </div>

                        <ul className="space-y-2">
                          {phase.steps.map((step) => {
                            const isEditingThis =
                              editingStep?.phaseIndex === phase.phaseIndex &&
                              editingStep.stepId === step.id;

                            return (
                              <li
                                key={step.id}
                                className={`group flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors sm:text-[13px] ${
                                  step.done
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-[#9FB0C9]'
                                    : 'border-slate-700/35 bg-[#070D1F]/70 text-[#E2E8F0] hover:border-slate-600/60'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleToggleStep(phase.phaseIndex, step.id)}
                                  aria-label={
                                    step.done
                                      ? isAr
                                        ? 'إلغاء إتمام الخطوة'
                                        : 'Mark incomplete'
                                      : isAr
                                        ? 'إتمام الخطوة'
                                        : 'Mark complete'
                                  }
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                    step.done
                                      ? 'border-emerald-400 bg-emerald-400 text-[#070D1F]'
                                      : 'border-slate-500 hover:border-[#38BDF8]'
                                  }`}
                                >
                                  {step.done && <Check className="h-3 w-3 stroke-[3]" />}
                                </button>

                                {isEditingThis ? (
                                  <div className="flex flex-1 items-center gap-1.5">
                                    <input
                                      type="text"
                                      dir="auto"
                                      value={editingStep.text}
                                      onChange={(e) =>
                                        setEditingStep({
                                          ...editingStep,
                                          text: e.target.value,
                                        })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleSaveEditedStep();
                                        if (e.key === 'Escape') setEditingStep(null);
                                      }}
                                      className="h-7 flex-1 rounded border border-[#38BDF8]/60 bg-[#0B142C] px-2 text-xs text-[#F8FAFC] focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={handleSaveEditedStep}
                                      className="rounded bg-emerald-400 px-2 py-1 text-[10px] font-bold text-[#070D1F]"
                                    >
                                      {isAr ? 'حفظ' : 'Save'}
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <span
                                      onClick={() => handleToggleStep(phase.phaseIndex, step.id)}
                                      className={`flex-1 cursor-pointer leading-relaxed ${
                                        step.done ? 'line-through opacity-75' : ''
                                      }`}
                                    >
                                      {step.text}
                                    </span>

                                    <div className="flex shrink-0 items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingStep({
                                            phaseIndex: phase.phaseIndex,
                                            stepId: step.id,
                                            text: step.text,
                                          })
                                        }
                                        aria-label={isAr ? 'تعديل الخطوة' : 'Edit step'}
                                        className="rounded p-1 text-[#7084A3] hover:bg-[#152242] hover:text-[#7DD3FC]"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteStep(phase.phaseIndex, step.id)}
                                        aria-label={isAr ? 'حذف الخطوة' : 'Delete step'}
                                        className="rounded p-1 text-[#7084A3] hover:bg-rose-500/15 hover:text-rose-300"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <div className="mt-3 flex items-center gap-2 pt-2">
                        <input
                          type="text"
                          dir="auto"
                          value={draftStep}
                          onChange={(e) =>
                            setNewStepInputs((prev) => ({
                              ...prev,
                              [phase.phaseIndex]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddStep(phase.phaseIndex);
                          }}
                          placeholder={
                            isAr ? 'أضف خطوة جديدة مجاناً…' : 'Add custom step free…'
                          }
                          className="h-9 flex-1 rounded-lg border border-slate-700/50 bg-[#070D1F] px-3 text-xs text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/60 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddStep(phase.phaseIndex)}
                          disabled={!draftStep.trim()}
                          aria-label={isAr ? 'إضافة خطوة' : 'Add step'}
                          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#38BDF8]/45 bg-[#152242] px-3 text-xs font-bold text-[#7DD3FC] transition-colors hover:bg-[#1E2F56] disabled:opacity-45"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isAr ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quick Daily Journal (يوميات الحلم) */}
            <DreamJournalSection
              lang={lang}
              entries={activeDream.journalEntries ?? []}
              onAddEntry={handleAddJournalEntry}
              onDeleteEntry={handleDeleteJournalEntry}
            />

            {/* Share Dream Progress / 100% Achievement Card */}
            <DreamShareCard
              lang={lang}
              dream={activeDream}
              onOpenAchievedModal={() => setAchievedModalOpen(true)}
            />
          </>
        )}

        <SeoDetailSection pagePath="/dreams" lang={lang} onNavigatePath={onNavigatePath} />

        {/* General Self-Organization Disclaimer */}
        <footer className="rounded-xl border border-slate-700/35 bg-[#0B142C]/55 px-4 py-3 text-center text-[11px] leading-relaxed text-[#9FB0C9]">
          {isAr
            ? 'ملاحظة: جميع المسارات والأحلام محفوظة محلياً على جهازك فقط (0 رصيد وبدون خادم).'
            : 'Note: All dreams, streaks, reminders, and journal notes are saved locally on your device only (0 credits, zero server cost).'}
        </footer>
      </div>

      <DreamBlueprintModal
        open={modalOpen}
        lang={lang}
        onClose={() => setModalOpen(false)}
        onCreateDream={handleCreateDream}
      />

      <DreamAchievedModal
        open={achievedModalOpen}
        lang={lang}
        dream={activeDream}
        onClose={() => setAchievedModalOpen(false)}
      />
    </div>
  );
}
