import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Flame,
  Globe2,
  GraduationCap,
  Headphones,
  Layers,
  MessageCircle,
  MessageSquare,
  Mic,
  Puzzle,
  Share2,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {AcademyCefrLevel, AcademyLangId, AcademyStage} from '../data/academyTypes';
import {getFlagshipLanguage, getFlagshipLanguages} from '../data/flagshipPacksBuilder';
import {CEFR_LEVEL_META, CEFR_ORDER} from '../data/flagshipTopics';
import {loadVocabVault, saveManyWordsToVault, saveWordToVault, subscribeVaultChanges} from '../data/vocabVaultStore';
import {playStageCompleteFanfare, stopSpeech} from '../utils/academyAudio';
import {AchievementCardModal} from './academy/AchievementCardModal';
import {BlitzGame} from './academy/BlitzGame';
import {ConfettiBurst} from './academy/ConfettiBurst';
import {GermanGenderBadge, GermanGenderLegend, GermanText} from './academy/GermanText';
import {InteractiveRoleplayGame} from './academy/InteractiveRoleplayGame';
import {InteractiveStoriesView} from './academy/InteractiveStoriesView';
import {
  AudioListeningGame,
  FlipFlashcardsGame,
  SentenceBuilderGame,
  SpeedMatchGame,
} from './academy/MiniGames';
import {SpeakingCoachBar} from './academy/SpeakingCoachBar';
import {VocabVaultView} from './academy/VocabVaultView';
import {ArabicDialectsGame} from './dialects/ArabicDialectsGame';
import {SeoDetailSection} from './SeoDetailSection';
import {ACADEMY_LANG_TO_PATH} from '../seo/seoCatalog';
import {syncUrlToAcademyLang} from '../utils/deepLinks';
import type {Language} from '../types';

const PROGRESS_KEY = 'juzoor_academy_progress_v1';

type AcademySectionTab = 'curriculum' | 'stories' | 'vault' | 'dialects';
type MiniGameId = 'lesson' | 'listening' | 'builder' | 'match' | 'flashcards' | 'roleplay';

interface LangProgress {
  completedStages: string[];
  stageGamesDone: Record<string, MiniGameId[]>;
  blitzHighScore: number;
}

interface AcademyProgressState {
  selectedLang: AcademyLangId;
  xp: number;
  streak: number;
  lastStudyDate: string;
  muted: boolean;
  byLang: Record<AcademyLangId, LangProgress>;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getYesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function emptyLang(): LangProgress {
  return {completedStages: [], stageGamesDone: {}, blitzHighScore: 0};
}

function defaultProgress(): AcademyProgressState {
  return {
    selectedLang: 'de',
    xp: 0,
    streak: 1,
    lastStudyDate: getTodayIso(),
    muted: false,
    byLang: {
      de: emptyLang(),
      en: emptyLang(),
      fr: emptyLang(),
      es: emptyLang(),
      tr: emptyLang(),
    },
  };
}

function loadProgress(): AcademyProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<AcademyProgressState>;
    const base = defaultProgress();
    const validLang =
      parsed.selectedLang === 'de' ||
      parsed.selectedLang === 'en' ||
      parsed.selectedLang === 'fr' ||
      parsed.selectedLang === 'es' ||
      parsed.selectedLang === 'tr'
        ? parsed.selectedLang
        : 'de';
    return {
      selectedLang: validLang,
      xp:
        typeof parsed.xp === 'number' && Number.isFinite(parsed.xp)
          ? Math.max(0, Math.floor(parsed.xp))
          : 0,
      streak:
        typeof parsed.streak === 'number' && Number.isFinite(parsed.streak)
          ? Math.max(1, Math.floor(parsed.streak))
          : 1,
      lastStudyDate:
        typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : base.lastStudyDate,
      muted: Boolean(parsed.muted),
      byLang: {
        de: {...emptyLang(), ...(parsed.byLang?.de ?? {})},
        en: {...emptyLang(), ...(parsed.byLang?.en ?? {})},
        fr: {...emptyLang(), ...(parsed.byLang?.fr ?? {})},
        es: {...emptyLang(), ...(parsed.byLang?.es ?? {})},
        tr: {...emptyLang(), ...(parsed.byLang?.tr ?? {})},
      },
    };
  } catch {
    return defaultProgress();
  }
}

interface LanguageAcademyViewProps {
  lang: Language;
  initialLang?: AcademyLangId | null;
  onNavigatePath?: (path: string) => void;
}

export function LanguageAcademyView({
  lang,
  initialLang = null,
  onNavigatePath,
}: LanguageAcademyViewProps) {
  const isAr = lang === 'ar';
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const allLanguages = useMemo(() => getFlagshipLanguages(), []);

  const [progress, setProgress] = useState<AcademyProgressState>(() => {
    const base = loadProgress();
    if (initialLang && ['de', 'en', 'fr', 'es', 'tr'].includes(initialLang)) {
      return {...base, selectedLang: initialLang};
    }
    return base;
  });
  const [sectionTab, setSectionTab] = useState<AcademySectionTab>('curriculum');
  const [selectedCefr, setSelectedCefr] = useState<AcademyCefrLevel>('A1');
  const [activeStageId, setActiveStageId] = useState<string | null>(null);
  const [activeGame, setActiveGame] = useState<MiniGameId>('lesson');
  const [blitzOpen, setBlitzOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [vaultKeys, setVaultKeys] = useState<Set<string>>(() => {
    const list = loadVocabVault();
    return new Set(list.map((e) => `${e.langId}:${e.target.toLowerCase()}`));
  });
  const [vaultCount, setVaultCount] = useState<number>(() => loadVocabVault().length);

  const pack = useMemo(() => getFlagshipLanguage(progress.selectedLang), [progress.selectedLang]);
  const langState = progress.byLang[progress.selectedLang];

  const activeStage: AcademyStage | null = useMemo(() => {
    if (!activeStageId) return null;
    return pack.stages.find((s) => s.id === activeStageId) ?? null;
  }, [activeStageId, pack.stages]);

  const cefrUnits = useMemo(
    () => pack.stages.filter((s) => s.cefr === selectedCefr),
    [pack.stages, selectedCefr]
  );

  useEffect(() => {
    if (initialLang && ['de', 'en', 'fr', 'es', 'tr'].includes(initialLang)) {
      setProgress((prev) =>
        prev.selectedLang === initialLang ? prev : {...prev, selectedLang: initialLang}
      );
    }
  }, [initialLang]);

  useEffect(() => {
    syncUrlToAcademyLang(progress.selectedLang);
  }, [progress.selectedLang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }, [progress]);

  useEffect(() => {
    return subscribeVaultChanges(() => {
      const list = loadVocabVault();
      setVaultCount(list.length);
      setVaultKeys(new Set(list.map((e) => `${e.langId}:${e.target.toLowerCase()}`)));
    });
  }, []);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({top: 0});
    window.scrollTo(0, 0);
  }, [sectionTab, blitzOpen, activeStageId]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const level = Math.floor(progress.xp / 150) + 1;
  const xpInLevel = progress.xp % 150;
  const xpPct = Math.round((xpInLevel / 150) * 100);

  const addXp = (amount: number) => {
    if (amount <= 0) return;
    const today = getTodayIso();
    const yesterday = getYesterdayIso();
    setProgress((prev) => {
      let nextStreak = prev.streak;
      if (prev.lastStudyDate !== today) {
        nextStreak = prev.lastStudyDate === yesterday ? prev.streak + 1 : 1;
      }
      return {
        ...prev,
        xp: prev.xp + amount,
        streak: nextStreak,
        lastStudyDate: today,
      };
    });
  };

  const handleCompleteActivity = (stage: AcademyStage, gameId: MiniGameId, xpBonus: number) => {
    addXp(xpBonus);
    // Auto-save unit vocabulary into the personal Vocabulary Vault on activity completion
    saveManyWordsToVault(stage.vocab, {
      langId: pack.id,
      cefr: stage.cefr,
      unitNumber: stage.number,
      unitTitleAr: stage.titleAr,
      unitTitleEn: stage.titleEn,
    });

    setProgress((prev) => {
      const lp = prev.byLang[prev.selectedLang];
      const existingGames = lp.stageGamesDone[stage.id] ?? [];
      const nextGames = existingGames.includes(gameId) ? existingGames : [...existingGames, gameId];
      const alreadyDoneStage = lp.completedStages.includes(stage.id);
      const nextCompleted = !alreadyDoneStage
        ? [...lp.completedStages, stage.id]
        : lp.completedStages;

      if (!alreadyDoneStage) {
        playStageCompleteFanfare(prev.muted);
        setConfettiKey((k) => k + 1);
        showToast(
          isAr
            ? `أتممت الوحدة ${stage.number}: "${stage.titleAr}" وحُفظت كلماتها في خزنتك!`
            : `Completed Unit ${stage.number}: "${stage.titleEn}" and saved words to Vault!`
        );
      }

      return {
        ...prev,
        byLang: {
          ...prev.byLang,
          [prev.selectedLang]: {
            ...lp,
            stageGamesDone: {...lp.stageGamesDone, [stage.id]: nextGames},
            completedStages: nextCompleted,
          },
        },
      };
    });
  };

  const handleBlitzFinish = (score: number, xpEarned: number, isNewHigh: boolean) => {
    addXp(xpEarned);
    if (isNewHigh && score > 0) {
      setConfettiKey((k) => k + 1);
      showToast(
        isAr
          ? `رقم قياسي جديد: ${score} نقطة! (+${xpEarned} XP)`
          : `New 60s Blitz Best: ${score}! (+${xpEarned} XP)`
      );
    }
    setProgress((prev) => {
      const lp = prev.byLang[prev.selectedLang];
      return {
        ...prev,
        byLang: {
          ...prev.byLang,
          [prev.selectedLang]: {
            ...lp,
            blitzHighScore: Math.max(lp.blitzHighScore, score),
          },
        },
      };
    });
  };

  const handleSelectLanguage = (id: AcademyLangId) => {
    stopSpeech();
    setActiveStageId(null);
    setBlitzOpen(false);
    setProgress((prev) => ({...prev, selectedLang: id}));
  };

  const handleSaveUnitWords = (stage: AcademyStage) => {
    const added = saveManyWordsToVault(stage.vocab, {
      langId: pack.id,
      cefr: stage.cefr,
      unitNumber: stage.number,
      unitTitleAr: stage.titleAr,
      unitTitleEn: stage.titleEn,
    });
    showToast(
      added > 0
        ? isAr
          ? `تم حفظ ${added} كلمة في خزنة الكلمات!`
          : `Saved ${added} words to your Vault!`
        : isAr
          ? 'جميع كلمات هذه الوحدة محفوظة مسبقاً في خزنتك.'
          : 'All words from this unit are already saved in your Vault.'
    );
  };

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const gameTabs: Array<{
    id: MiniGameId;
    labelAr: string;
    labelEn: string;
    icon: typeof Headphones;
  }> = [
    {id: 'lesson', labelAr: 'الدرس والنطق', labelEn: 'Lesson & Speak', icon: Mic},
    {id: 'listening', labelAr: 'استماع', labelEn: 'Listening', icon: Headphones},
    {id: 'builder', labelAr: 'بناء الجمل', labelEn: 'Word Tiles', icon: Puzzle},
    {id: 'match', labelAr: 'توصيل سريع', labelEn: 'Speed Match', icon: Timer},
    {id: 'flashcards', labelAr: 'بطاقات', labelEn: 'Flashcards', icon: Layers},
    {id: 'roleplay', labelAr: 'محادثة', labelEn: 'Roleplay', icon: MessageSquare},
  ];

  return (
    <div ref={scrollContainerRef} className="min-h-full overflow-y-auto px-4 py-6 sm:px-8">
      <ConfettiBurst triggerKey={confettiKey} />

      <div className="mx-auto w-full max-w-6xl space-y-6 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-14">
        {/* Celebration Toast */}
        {toast && (
          <div className="animate-soft-reveal fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-400/55 bg-[#0B142C]/95 px-5 py-3 text-xs font-semibold text-amber-200 shadow-2xl shadow-black/60 backdrop-blur-md">
            <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Flagship Academy Hero & Selectors (Hidden in Direct Focus Dialects/Blitz views) */}
        {!blitzOpen && sectionTab !== 'dialects' && (
          <>
        <section className="rounded-2xl border border-slate-700/50 bg-[#0B142C]/90 p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-emerald-300">
                  {isAr ? 'مجاني 100% · 0 رصيد' : '100% Free · 0 Credits'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? '5 لغات' : '5 Languages'}</span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? '50 وحدة لكل لغة (A1–C1)' : '50 Units / Language (A1–C1)'}</span>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                {isAr
                  ? 'أكاديمية JuzoorPlay للغات'
                  : 'JuzoorPlay Flagship Language Academy'}
              </h2>
              <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {isAr
                  ? 'منهج كامل عبر 5 مستويات (A1 إلى C1) مع مدرب نطق بالذكاء الصوتي للمتصفح، تلوين جنس الأسماء الألمانية، قصص حوارية تفاعلية، وخزنة كلمات ببطاقات 3D.'
                  : 'Complete A1–C1 curriculum with browser speech recognition coaching, color-coded German genders, interactive real-life stories, and a 3D flip-card vocabulary vault.'}
              </p>
            </div>

            {/* Clean Progress HUD */}
            <div className="grid shrink-0 grid-cols-2 gap-3 sm:flex sm:items-center">
              <div className="min-w-[146px] rounded-xl border border-slate-700/50 bg-slate-950/75 p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{isAr ? `المستوى ${level}` : `Level ${level}`}</span>
                  <span className="font-mono font-bold tabular-nums text-amber-300">
                    {progress.xp} XP
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-sky-400 transition-all duration-300"
                    style={{width: `${xpPct}%`}}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-700/50 bg-slate-950/75 px-4 py-3">
                <Flame className="h-5 w-5 shrink-0 text-orange-400" />
                <div>
                  <p className="font-mono text-base font-bold leading-none tabular-nums text-slate-100">
                    {progress.streak}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                    {isAr ? 'أيام متتالية' : 'Day Streak'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                setActiveStageId(null);
                setSectionTab('curriculum');
                setBlitzOpen(true);
              }}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
            >
              <Zap className="h-4 w-4" />
              <span>{isAr ? 'تحدي الـ 60 ثانية' : '60s Blitz'}</span>
              {langState.blitzHighScore > 0 && (
                <span className="font-mono text-[11px] tabular-nums opacity-80">
                  · {langState.blitzHighScore}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setBlitzOpen(false);
                setActiveStageId(null);
                setSectionTab('dialects');
              }}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-orange-400/50 bg-orange-500/15 px-4 text-xs font-black text-orange-200 transition-all hover:bg-orange-500/25"
            >
              <Globe2 className="h-4 w-4" />
              <span>{isAr ? 'تحدي اللهجات العربية (1040)' : 'Arabic Dialects (1040)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-700/60 bg-slate-900 px-4 text-xs font-semibold text-sky-300 hover:border-sky-400/50"
            >
              <Share2 className="h-4 w-4" />
              <span>{isAr ? 'بطاقة الإنجاز' : 'Share Card'}</span>
            </button>

            <button
              type="button"
              aria-label={progress.muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
              onClick={() => setProgress((prev) => ({...prev, muted: !prev.muted}))}
              className="ms-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-950/80 text-slate-300 hover:text-white"
            >
              {progress.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </section>

        {/* 5 Languages Selector */}
        <section
          aria-label={isAr ? 'اختر اللغة' : 'Choose a language'}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          {allLanguages.map((item) => {
            const active = item.id === progress.selectedLang;
            const doneCount = progress.byLang[item.id].completedStages.length;
            const pct = Math.round((doneCount / item.stages.length) * 100);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectLanguage(item.id)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-amber-400/70 bg-[#152242]'
                    : 'border-slate-700/45 bg-[#0B142C]/75 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl leading-none" role="img" aria-label={item.nameEn}>
                    {item.flag}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-sky-300">
                    {doneCount}/50
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="text-sm font-bold text-slate-100">
                    {isAr ? item.nameAr : item.nameEn}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {item.nativeName} · {item.speechCode}
                  </p>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-950">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{width: `${pct}%`, backgroundColor: item.accentHex}}
                  />
                </div>
              </button>
            );
          })}
        </section>

        {/* Primary 4-Tab Navigation */}
        <nav
          aria-label={isAr ? 'أقسام الأكاديمية' : 'Academy sections'}
          className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-700/50 bg-slate-950/70 p-1.5 sm:grid-cols-4"
        >
          {[
            {
              id: 'curriculum' as const,
              icon: GraduationCap,
              labelAr: 'المنهج (50 وحدة)',
              labelEn: 'Curriculum (50)',
            },
            {
              id: 'stories' as const,
              icon: BookOpen,
              labelAr: 'القصص التفاعلية',
              labelEn: 'Interactive Stories',
            },
            {
              id: 'vault' as const,
              icon: Layers,
              labelAr: `خزنة الكلمات (${vaultCount})`,
              labelEn: `Vocab Vault (${vaultCount})`,
            },
            {
              id: 'dialects' as const,
              icon: Globe2,
              labelAr: 'تحدي اللهجات 🧭',
              labelEn: 'Arabic Dialects 🧭',
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = sectionTab === tab.id && !blitzOpen;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stopSpeech();
                  setBlitzOpen(false);
                  setActiveStageId(null);
                  setSectionTab(tab.id);
                }}
                className={`flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 sm:text-sm ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{isAr ? tab.labelAr : tab.labelEn}</span>
              </button>
            );
          })}
        </nav>
          </>
        )}

        {/* Active Section */}
        {blitzOpen ? (
          <BlitzGame
            pack={pack}
            lang={lang}
            muted={progress.muted}
            highScore={langState.blitzHighScore}
            onFinish={handleBlitzFinish}
            onExit={() => setBlitzOpen(false)}
          />
        ) : sectionTab === 'stories' ? (
          <InteractiveStoriesView
            langId={pack.id}
            speechCode={pack.speechCode}
            lang={lang}
            muted={progress.muted}
            onGainXp={addXp}
            onNotify={showToast}
          />
        ) : sectionTab === 'vault' ? (
          <VocabVaultView
            langId={pack.id}
            speechCode={pack.speechCode}
            lang={lang}
            muted={progress.muted}
            onGainXp={addXp}
            onNotify={showToast}
          />
        ) : sectionTab === 'dialects' ? (
          <section className="space-y-4 rounded-2xl border border-amber-400/35 bg-[#0B142C]/90 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-black text-amber-200">
                  <Globe2 className="h-5 w-5 text-amber-400" />
                  <span>
                    {isAr
                      ? 'تحدي اللهجات العربية (19 دولة · 1040 مصطلحاً)'
                      : 'Arabic Dialects Challenge (19 Countries · 1040 Idioms)'}
                  </span>
                </h3>
                <p className="text-xs text-slate-300">
                  {isAr
                    ? 'اختر دولة أو كل الوطن العربي، استمع للنطق، واكسب نقاط XP لأكاديميتك!'
                    : 'Filter by country or play the whole Arab world to earn Academy XP!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSectionTab('curriculum')}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700/60 bg-slate-950 px-3 text-xs font-semibold text-slate-200 hover:border-sky-400/60"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{isAr ? 'العودة للمنهج' : 'Back to Curriculum'}</span>
              </button>
            </div>
            <ArabicDialectsGame
              lang={lang}
              muted={progress.muted}
              onToggleMute={() => setProgress((prev) => ({...prev, muted: !prev.muted}))}
              onFinishGame={(finalScore) => {
                if (finalScore > 0) {
                  const xpEarned = Math.max(15, Math.round(finalScore / 20));
                  addXp(xpEarned);
                  showToast(
                    isAr
                      ? `أحسنت في تحدي اللهجات! حصلت على +${xpEarned} XP`
                      : `Awesome Dialects run! Earned +${xpEarned} XP`
                  );
                }
                return false;
              }}
            />
          </section>
        ) : activeStage ? (
          /* Unit Study & Interactive Practice Arena */
          <section className="space-y-5 rounded-2xl border border-slate-700/50 bg-[#0B142C]/85 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setActiveStageId(null);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700/60 bg-slate-950 px-3 text-xs font-semibold text-slate-200 hover:border-sky-400/60"
                >
                  <BackIcon className="h-3.5 w-3.5" />
                  <span>{isAr ? 'العودة للوحدات' : 'All Units'}</span>
                </button>
                <div>
                  <h3 className="text-base font-bold text-slate-100">
                    {pack.flag}{' '}
                    {isAr
                      ? `الوحدة ${activeStage.number}: ${activeStage.titleAr}`
                      : `Unit ${activeStage.number}: ${activeStage.titleEn}`}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {activeStage.cefr} · {isAr ? activeStage.badgeAr : activeStage.badgeEn}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSaveUnitWords(activeStage)}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>{isAr ? 'حفظ كل كلمات الوحدة' : 'Save All to Vault'}</span>
              </button>
            </div>

            {/* Grammar Tip & German Color Legend */}
            <div className="space-y-2 rounded-xl border border-slate-700/50 bg-slate-950/70 p-4">
              <p className="text-xs font-bold text-amber-300">
                {isAr ? 'قاعدة الوحدة والنحو المختصر' : 'Grammar Tip for This Unit'}
              </p>
              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                {isAr ? activeStage.grammarTipAr : activeStage.grammarTipEn}
              </p>
              {pack.id === 'de' && (
                <div className="border-t border-slate-800 pt-2">
                  <GermanGenderLegend lang={lang} />
                </div>
              )}
            </div>

            {/* Activity Tabs */}
            <div
              role="tablist"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
            >
              {gameTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeGame === tab.id;
                const cleared = (langState.stageGamesDone[activeStage.id] ?? []).includes(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      stopSpeech();
                      setActiveGame(tab.id);
                    }}
                    className={`flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
                        : 'border-slate-700/50 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{isAr ? tab.labelAr : tab.labelEn}</span>
                    {cleared && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </button>
                );
              })}
            </div>

            {/* Active Activity Surface */}
            {activeGame === 'lesson' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {activeStage.vocab.map((item) => {
                    const isSaved = vaultKeys.has(`${pack.id}:${item.target.toLowerCase()}`);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-700/45 bg-slate-950/70 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            {item.gender && (
                              <GermanGenderBadge gender={item.gender} lang={lang} />
                            )}
                            <p className="text-lg font-bold text-slate-50" dir="ltr">
                              <GermanText text={item.target} speechCode={pack.speechCode} />
                            </p>
                            <p className="text-sm font-medium text-amber-200">
                              {isAr ? item.ar : item.en}
                            </p>
                            <p className="text-xs text-slate-400">{item.phonetic}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              saveWordToVault(item, {
                                langId: pack.id,
                                cefr: activeStage.cefr,
                                unitNumber: activeStage.number,
                                unitTitleAr: activeStage.titleAr,
                                unitTitleEn: activeStage.titleEn,
                              });
                              showToast(
                                isAr ? `حُفظت "${item.target}" في الخزنة` : `Saved "${item.target}" to Vault`
                              );
                            }}
                            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold ${
                              isSaved
                                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                                : 'border-slate-700/60 bg-slate-900 text-slate-300 hover:border-sky-400/50'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5" />
                            ) : (
                              <BookmarkPlus className="h-3.5 w-3.5" />
                            )}
                            <span>{isSaved ? (isAr ? 'محفوظة' : 'Saved') : isAr ? 'حفظ' : 'Save'}</span>
                          </button>
                        </div>

                        <div className="space-y-1 border-t border-slate-800 pt-2.5 text-xs">
                          <p className="font-medium text-slate-200" dir="ltr">
                            <GermanText text={item.exampleTarget} speechCode={pack.speechCode} />
                          </p>
                          <p className="text-slate-400">
                            {isAr ? item.exampleAr : item.exampleEn}
                          </p>
                        </div>

                        <SpeakingCoachBar
                          targetText={item.target}
                          speechCode={pack.speechCode}
                          lang={lang}
                          compact
                          onScore={(sc) => {
                            if (sc >= 75) addXp(8);
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Key Sentences Practice */}
                <div className="space-y-3 border-t border-slate-800 pt-4">
                  <h4 className="text-sm font-bold text-slate-200">
                    {isAr ? 'تدريب النطق على جمل الوحدة' : 'Speak & Practice Unit Sentences'}
                  </h4>
                  <div className="space-y-3">
                    {activeStage.sentences.map((sent) => (
                      <div
                        key={sent.id}
                        className="space-y-2.5 rounded-xl border border-slate-700/45 bg-slate-950/75 p-4"
                      >
                        <div>
                          <p className="text-base font-bold text-slate-100" dir="ltr">
                            <GermanText text={sent.target} speechCode={pack.speechCode} />
                          </p>
                          <p className="text-xs text-slate-300">{isAr ? sent.ar : sent.en}</p>
                        </div>
                        <SpeakingCoachBar
                          targetText={sent.target}
                          speechCode={pack.speechCode}
                          lang={lang}
                          onScore={(sc) => {
                            if (sc >= 75) addXp(12);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleCompleteActivity(activeStage, 'lesson', 25)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-400 px-6 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {isAr
                        ? 'إتمام الدرس وحفظ الكلمات (+25 XP)'
                        : 'Complete Lesson & Save Words (+25 XP)'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {activeGame === 'listening' && (
              <AudioListeningGame
                stage={activeStage}
                speechCode={pack.speechCode}
                lang={lang}
                muted={progress.muted}
                onGainXp={addXp}
                onGameComplete={(xp) => handleCompleteActivity(activeStage, 'listening', xp)}
              />
            )}
            {activeGame === 'builder' && (
              <SentenceBuilderGame
                stage={activeStage}
                speechCode={pack.speechCode}
                lang={lang}
                muted={progress.muted}
                onGainXp={addXp}
                onGameComplete={(xp) => handleCompleteActivity(activeStage, 'builder', xp)}
              />
            )}
            {activeGame === 'match' && (
              <SpeedMatchGame
                stage={activeStage}
                speechCode={pack.speechCode}
                lang={lang}
                muted={progress.muted}
                onGainXp={addXp}
                onGameComplete={(xp) => handleCompleteActivity(activeStage, 'match', xp)}
              />
            )}
            {activeGame === 'flashcards' && (
              <FlipFlashcardsGame
                stage={activeStage}
                speechCode={pack.speechCode}
                lang={lang}
                muted={progress.muted}
                onGainXp={addXp}
                onGameComplete={(xp) => handleCompleteActivity(activeStage, 'flashcards', xp)}
              />
            )}
            {activeGame === 'roleplay' && (
              <InteractiveRoleplayGame
                stage={activeStage}
                speechCode={pack.speechCode}
                lang={lang}
                muted={progress.muted}
                onGainXp={addXp}
                onGameComplete={(xp) => handleCompleteActivity(activeStage, 'roleplay', xp)}
              />
            )}
          </section>
        ) : (
          /* 5-Level CEFR Curriculum Browser (A1 -> C1, 10 Units per Level = 50 Units) */
          <section className="space-y-5">
            {/* CEFR Level Tabs */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {CEFR_ORDER.map((lvl) => {
                const meta = CEFR_LEVEL_META[lvl];
                const unitsInLvl = pack.stages.filter((s) => s.cefr === lvl);
                const doneInLvl = unitsInLvl.filter((u) =>
                  langState.completedStages.includes(u.id)
                ).length;
                const active = selectedCefr === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedCefr(lvl)}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      active
                        ? meta.activeClass
                        : 'border-slate-700/45 bg-[#0B142C]/80 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-mono text-base font-extrabold">{lvl}</span>
                      <span className="font-mono text-[11px] tabular-nums opacity-80">
                        {doneInLvl}/10
                      </span>
                    </div>
                    <span className="truncate text-xs font-semibold">
                      {isAr ? meta.titleAr : meta.titleEn}
                    </span>
                    <span className="text-[11px] opacity-75">
                      {isAr ? meta.rangeAr : meta.rangeEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {pack.id === 'de' && (
              <div className="rounded-xl border border-slate-700/45 bg-slate-950/60 px-4 py-2.5">
                <GermanGenderLegend lang={lang} />
              </div>
            )}

            {/* 10 Units Grid for Selected CEFR Level */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {cefrUnits.map((unit) => {
                const completed = langState.completedStages.includes(unit.id);
                const activitiesDone = (langState.stageGamesDone[unit.id] ?? []).length;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => {
                      setActiveStageId(unit.id);
                      setActiveGame('lesson');
                    }}
                    className={`group flex flex-col justify-between gap-3 rounded-2xl border p-4 text-start transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:p-5 ${
                      completed
                        ? 'border-emerald-400/50 bg-[#0D1E32]'
                        : 'border-slate-700/50 bg-[#0B142C]/85 hover:border-sky-400/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                          <span className="font-mono font-bold text-amber-300">
                            {isAr ? `وحدة ${unit.number}` : `Unit ${unit.number}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{unit.cefr}</span>
                          <span aria-hidden="true">·</span>
                          <span>{isAr ? unit.badgeAr : unit.badgeEn}</span>
                        </div>
                        <h4 className="text-base font-bold text-slate-100 group-hover:text-sky-200">
                          {isAr ? unit.titleAr : unit.titleEn}
                        </h4>
                      </div>

                      {completed ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                      ) : (
                        <Award className="h-5 w-5 shrink-0 text-slate-600 group-hover:text-amber-300" />
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
                      <span className="text-slate-400 tabular-nums">
                        {unit.vocab.length} {isAr ? 'مفردات' : 'words'} · {activitiesDone}/6{' '}
                        {isAr ? 'أنشطة' : 'done'}
                      </span>
                      <span className="font-semibold text-sky-300">
                        {isAr ? 'ابدأ الوحدة ←' : 'Open Unit →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <SeoDetailSection
          pagePath={ACADEMY_LANG_TO_PATH[progress.selectedLang] || '/languages'}
          lang={lang}
          onNavigatePath={onNavigatePath}
        />
      </div>

      <AchievementCardModal
        open={shareOpen}
        lang={lang}
        pack={pack}
        xp={progress.xp}
        level={level}
        streak={progress.streak}
        completedStages={langState.completedStages.length}
        blitzHighScore={langState.blitzHighScore}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
