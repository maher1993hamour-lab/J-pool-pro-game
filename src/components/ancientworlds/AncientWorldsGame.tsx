import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Brush,
  CheckCircle2,
  Clock,
  Lock,
  Pickaxe,
  Play,
  Radar,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../../hooks/useStudioMode';
import type {Language} from '../../types';
import {DeepLinkShareButton} from '../common/DeepLinkShareButton';
import {StudioModeButton} from '../common/StudioModeButton';
import {SeoDetailSection} from '../SeoDetailSection';
import {GameSeoGuideCard} from '../seo/GameSeoGuideCard';
import {markGameStart, trackGameOver} from '../../utils/gtagEvents';
import {ancientAudio} from './audio';
import {ArtifactLabModal} from './ArtifactLabModal';
import {ExcavationEngine, type ExcavationStateSnapshot} from './excavationEngine';
import {NotebookMuseumView} from './NotebookMuseumView';
import {createInitialSave, loadAncientWorldsSave, saveAncientWorldsSave} from './saveStore';
import type {
  AncientRegionId,
  AncientWorldsSave,
  ArtifactDefinition,
  ExcavationTool,
  GameScreen,
} from './types';
import {ANCIENT_REGIONS, EXCAVATION_STAGES, getRankForXp, getStageByNumber} from './worldData';

interface AncientWorldsGameProps {
  lang: Language;
  onExit?: () => void;
  onNavigatePath?: (path: string) => void;
}

type StageOutcome =
  | {status: 'playing'}
  | {
      status: 'won';
      stars: 1 | 2 | 3;
      xpEarned: number;
      timeLeftSec: number;
      integrity: number;
    }
  | {status: 'lost'; reason: 'timeout' | 'integrity'};

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function AncientWorldsGame({lang, onExit, onNavigatePath}: AncientWorldsGameProps) {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const {studioMode} = useStudioMode();

  const [save, setSave] = useState<AncientWorldsSave>(() => loadAncientWorldsSave());
  const [screen, setScreen] = useState<GameScreen>('hub');
  const [regionFilter, setRegionFilter] = useState<AncientRegionId | 'all'>('all');
  const [activeStageNum, setActiveStageNum] = useState<number>(() => save.lastPlayedStage || 1);
  const [attemptKey, setAttemptKey] = useState(0);

  const [activeTool, setActiveTool] = useState<ExcavationTool>('pickaxe');
  const [hudState, setHudState] = useState<ExcavationStateSnapshot>({
    cleanPercent: 0,
    integrity: 100,
    artifactExposed: false,
    scannerCooldownMs: 0,
    cellsRemainingRock: 0,
    fragileRemaining: 0,
  });
  const [timeLeftSec, setTimeLeftSec] = useState<number>(120);
  const [outcome, setOutcome] = useState<StageOutcome>({status: 'playing'});
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'info' | 'gold' | 'warn' | 'good';
  } | null>(null);

  const [labArtifact, setLabArtifact] = useState<ArtifactDefinition | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ExcavationEngine | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const timeLeftRef = useRef(timeLeftSec);
  const isArRef = useRef(isAr);
  timeLeftRef.current = timeLeftSec;
  isArRef.current = isAr;

  const activeStage = useMemo(() => getStageByNumber(activeStageNum), [activeStageNum]);

  useEffect(() => {
    ancientAudio.setMuted(save.soundMuted);
  }, [save.soundMuted]);

  const showFeedback = useCallback(
    (msg: {ar: string; en: string; tone: 'info' | 'gold' | 'warn' | 'good'}) => {
      setFeedback({text: isArRef.current ? msg.ar : msg.en, tone: msg.tone});
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const commitSave = useCallback((updater: (prev: AncientWorldsSave) => AncientWorldsSave) => {
    setSave((prev) => {
      const next = updater(prev);
      saveAncientWorldsSave(next);
      return next;
    });
  }, []);

  const handleStageVictory = useCallback(
    (finalIntegrity: number) => {
      const stage = getStageByNumber(activeStageNum);
      const remaining = timeLeftRef.current;
      const stars: 1 | 2 | 3 =
        finalIntegrity >= 85 && remaining >= Math.floor(stage.timeLimitSec * 0.25)
          ? 3
          : finalIntegrity >= 60
            ? 2
            : 1;
      const xpEarned = stage.artifact.xpValue + stars * 35;

      setOutcome({
        status: 'won',
        stars,
        xpEarned,
        timeLeftSec: remaining,
        integrity: finalIntegrity,
      });

      commitSave((prev) => {
        const oldRec = prev.stages[stage.stageNumber];
        const firstClear = !oldRec?.completed;
        const nextUnlocked = Math.min(
          EXCAVATION_STAGES.length,
          Math.max(prev.unlockedStage, stage.stageNumber + 1)
        );
        return {
          ...prev,
          xp: prev.xp + (firstClear ? xpEarned : Math.round(xpEarned * 0.35)),
          unlockedStage: nextUnlocked,
          lastPlayedStage: nextUnlocked,
          stages: {
            ...prev.stages,
            [stage.stageNumber]: {
              completed: true,
              bestCleanPercent: 100,
              bestTimeLeftSec: Math.max(oldRec?.bestTimeLeftSec ?? 0, remaining),
              bestIntegrity: Math.max(oldRec?.bestIntegrity ?? 0, finalIntegrity),
              stars: oldRec?.completed ? (Math.max(oldRec.stars, stars) as 1 | 2 | 3) : stars,
              discoveredAt: oldRec?.discoveredAt ?? Date.now(),
            },
          },
        };
      });
    },
    [activeStageNum, commitSave]
  );

  // Mount and cleanly dispose 3D Excavation Engine whenever entering/restarting a stage
  useEffect(() => {
    if (screen !== 'dig' || !mountRef.current) return;
    const stage = getStageByNumber(activeStageNum);

    setTimeLeftSec(stage.timeLimitSec);
    setOutcome({status: 'playing'});
    setActiveTool('pickaxe');
    setFeedback({
      text: isArRef.current
        ? `استخدم الماسح الضوئي لتحديد الكنز، ثم المعول للصخور والفرشاة للرمل والنقاط الحساسة!`
        : `Use Scanner to locate treasure, Pickaxe for rock, and Brush for sand & polishing!`,
      tone: 'info',
    });

    const engine = new ExcavationEngine(mountRef.current, stage, lang, studioMode, {
      onStateChange: (snap) => setHudState(snap),
      onFeedback: showFeedback,
      onStageComplete: (integrity) => {
        trackGameOver('ancient_worlds');
        handleStageVictory(integrity);
      },
      onIntegrityDepleted: () => {
        trackGameOver('ancient_worlds');
        setOutcome({status: 'lost', reason: 'integrity'});
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [screen, activeStageNum, attemptKey, handleStageVictory, showFeedback, lang]);

  // Keep Three.js exposure synced when Studio Mode toggles mid-stage
  useEffect(() => {
    if (screen === 'dig' && engineRef.current) {
      engineRef.current.setStudioMode(studioMode);
    }
  }, [studioMode, screen]);

  // Sync active tool into engine
  const handleSelectTool = useCallback((tool: ExcavationTool) => {
    setActiveTool(tool);
    engineRef.current?.setTool(tool);
  }, []);

  // Countdown timer loop (stops automatically when paused/won/lost/exited)
  useEffect(() => {
    if (screen !== 'dig' || outcome.status !== 'playing') return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          ancientAudio.playFragileWarning();
          trackGameOver('ancient_worlds');
          setOutcome({status: 'lost', reason: 'timeout'});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, outcome.status]);

  // Keyboard shortcuts during excavation
  useEffect(() => {
    if (screen !== 'dig') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') handleSelectTool('pickaxe');
      else if (e.key === '2') handleSelectTool('brush');
      else if (e.key === '3') handleSelectTool('scanner');
      else if (e.key.toLowerCase() === 'r') engineRef.current?.resetCamera();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, handleSelectTool]);

  const startStage = useCallback(
    (stageNumber: number) => {
      if (stageNumber > save.unlockedStage) return;
      setActiveStageNum(stageNumber);
      setAttemptKey((k) => k + 1);
      markGameStart('ancient_worlds');
      setScreen('dig');
      commitSave((prev) => ({...prev, lastPlayedStage: stageNumber}));
    },
    [commitSave, save.unlockedStage]
  );

  const completedCount = useMemo(
    () => EXCAVATION_STAGES.filter((s) => save.stages[s.stageNumber]?.completed).length,
    [save.stages]
  );
  const rank = useMemo(() => getRankForXp(save.xp), [save.xp]);

  const filteredStages = useMemo(() => {
    if (regionFilter === 'all') return EXCAVATION_STAGES;
    return EXCAVATION_STAGES.filter((s) => s.regionId === regionFilter);
  }, [regionFilter]);

  const handleResetProgress = () => {
    const fresh = createInitialSave();
    setSave(fresh);
    saveAncientWorldsSave(fresh);
    setActiveStageNum(1);
  };

  // ==================== SCREEN 3: GOLDEN MUSEUM ====================
  if (screen === 'museum') {
    return (
      <div className="relative flex min-h-[calc(100dvh-3.5rem)] w-full flex-col bg-[#0c1322] pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] text-slate-100 sm:min-h-[calc(100dvh-4rem)] sm:pb-14">
        <NotebookMuseumView
          lang={lang}
          save={save}
          onInspectArtifact={(art) => setLabArtifact(art)}
          onStartStage={(num) => startStage(num)}
          onBack={() => setScreen('hub')}
        />
        {labArtifact && (
          <ArtifactLabModal
            lang={lang}
            artifact={labArtifact}
            progress={save.stages[labArtifact.stageNumber]}
            onClose={() => setLabArtifact(null)}
          />
        )}
      </div>
    );
  }

  // ==================== SCREEN 2: 60 FPS 3D EXCAVATION STAGE ====================
  if (screen === 'dig') {
    const isUrgentTime = timeLeftSec <= 15 && outcome.status === 'playing';
    const region = ANCIENT_REGIONS[activeStage.regionId];

    return (
      <div className="min-h-full overflow-y-auto bg-[#0b1322]">
        <div
          className={`relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-[#121926] text-slate-100 transition-all sm:h-[calc(100dvh-4rem)] ${
            studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
          }`}
        >
        {/* Full-Viewport 60 FPS WebGL Canvas Container */}
        <div ref={mountRef} className="h-full w-full" />

        {/* TOP HUD STRIP (Zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 p-2.5 sm:p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Stage Badge & Back */}
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-400/40 bg-[#0b121e]/92 px-2.5 py-1.5 text-xs shadow-lg">
              <button
                type="button"
                onClick={() => setScreen('hub')}
                className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-white"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{isAr ? 'المراحل' : 'Stages'}</span>
              </button>
              <span className="h-3.5 w-px bg-slate-600/70" aria-hidden="true" />
              <span className="rounded-md bg-amber-400/20 px-2 py-0.5 font-extrabold text-amber-200 tabular-nums">
                {isAr ? `المرحلة ${activeStage.stageNumber} / 15` : `Stage ${activeStage.stageNumber}/15`}
              </span>
              <span className="hidden max-w-[200px] truncate font-bold text-slate-100 sm:inline">
                {isAr ? activeStage.artifact.name.ar : activeStage.artifact.name.en}
              </span>
              <span className={`hidden rounded-md border px-1.5 py-0.5 text-[10px] font-bold md:inline ${region.badgeClass}`}>
                {isAr ? region.name.ar : region.name.en}
              </span>
            </div>

            {/* Timer + Integrity + Controls */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <div
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold tabular-nums ${
                  isUrgentTime
                    ? 'border-rose-400 bg-rose-950/95 text-rose-200'
                    : 'border-amber-400/40 bg-[#0b121e]/92 text-amber-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{formatClock(timeLeftSec)}</span>
              </div>

              <div
                className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold tabular-nums ${
                  hudState.integrity <= 40
                    ? 'border-rose-400 bg-rose-950/92 text-rose-200'
                    : 'border-emerald-400/40 bg-[#0b121e]/92 text-emerald-200'
                }`}
                title={isAr ? 'سلامة الأثر' : 'Artifact Integrity'}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{hudState.integrity}%</span>
              </div>

              <StudioModeButton lang={lang} compact />

              <button
                type="button"
                aria-label={isAr ? 'تصفير الكاميرا' : 'Reset Camera'}
                onClick={() => engineRef.current?.resetCamera()}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-600/60 bg-[#0b121e]/92 text-slate-200 hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                aria-label={save.soundMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
                onClick={() => commitSave((prev) => ({...prev, soundMuted: !prev.soundMuted}))}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-600/60 bg-[#0b121e]/92 text-slate-200 hover:bg-slate-800"
              >
                {save.soundMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* 0% -> 100% ARTIFACT CLEANING PROGRESS BAR */}
          <div className="pointer-events-auto mx-auto flex w-full max-w-xl items-center gap-3 rounded-xl border border-amber-400/35 bg-[#0b121e]/92 px-3 py-1.5 shadow-md">
            <span className="whitespace-nowrap text-[11px] font-bold text-amber-200">
              {isAr ? 'تنظيف الأثر' : 'Artifact Clean'}
            </span>
            <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-200"
                style={{width: `${hudState.cleanPercent}%`}}
              />
            </div>
            <span className="min-w-[38px] text-end text-xs font-extrabold text-yellow-300 tabular-nums">
              {hudState.cleanPercent}%
            </span>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && outcome.status === 'playing' && (
          <div
            role="status"
            className={`pointer-events-none absolute top-[104px] start-1/2 z-10 max-w-[92vw] -translate-x-1/2 rounded-xl border px-3.5 py-1.5 text-center text-xs font-bold shadow-lg ${
              feedback.tone === 'warn'
                ? 'border-rose-400/70 bg-rose-950/95 text-rose-100'
                : feedback.tone === 'gold'
                  ? 'border-amber-300/80 bg-amber-950/95 text-amber-100'
                  : feedback.tone === 'good'
                    ? 'border-emerald-400/70 bg-emerald-950/95 text-emerald-100'
                    : 'border-sky-400/50 bg-[#0b121e]/95 text-slate-100'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* BOTTOM 3 INTERACTIVE TOOLS (Pickaxe / Brush / Scanner) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
          <div className="pointer-events-auto grid w-full max-w-lg grid-cols-3 gap-2 rounded-2xl border border-amber-400/40 bg-[#0b121e]/94 p-2 shadow-2xl">
            <button
              type="button"
              onClick={() => handleSelectTool('pickaxe')}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                activeTool === 'pickaxe'
                  ? 'border-amber-200 bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-lg'
                  : 'border-slate-700 bg-[#141e2e] text-slate-200 hover:border-amber-400/50'
              }`}
            >
              <Pickaxe className="h-5 w-5" />
              <span>{isAr ? 'المعول' : 'Pickaxe'}</span>
              <span className="text-[10px] font-medium opacity-80">
                {isAr ? 'تكسير الصخر' : 'Break Rock'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTool('brush')}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                activeTool === 'brush'
                  ? 'border-yellow-100 bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-950 shadow-lg'
                  : hudState.artifactExposed
                    ? 'border-yellow-300 bg-amber-950/70 text-yellow-200 ring-2 ring-yellow-300/60'
                    : 'border-slate-700 bg-[#141e2e] text-slate-200 hover:border-yellow-300/50'
              }`}
            >
              <Brush className="h-5 w-5" />
              <span>{isAr ? 'الفرشاة' : 'Brush'}</span>
              <span className="text-[10px] font-medium opacity-80">
                {hudState.artifactExposed
                  ? isAr
                    ? 'تلميع الذهب ✨'
                    : 'Polish Gold ✨'
                  : isAr
                    ? 'رمل وأمان'
                    : 'Sand & Safe'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTool('scanner')}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                activeTool === 'scanner'
                  ? 'border-sky-200 bg-gradient-to-b from-sky-400 to-cyan-500 text-slate-950 shadow-lg'
                  : 'border-slate-700 bg-[#141e2e] text-slate-200 hover:border-sky-400/50'
              }`}
            >
              <Radar className="h-5 w-5" />
              <span>{isAr ? 'الماسح الضوئي' : 'Scanner'}</span>
              <span className="text-[10px] font-medium opacity-80">
                {isAr ? 'كشف الكنز والأفخاخ' : 'Locate & Scan'}
              </span>
            </button>
          </div>
        </div>

        {/* STAGE VICTORY CELEBRATION MODAL */}
        {outcome.status === 'won' && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/88 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-300/70 bg-gradient-to-b from-[#1a2436] to-[#0f1724] p-6 text-center text-slate-100 shadow-[0_0_60px_rgba(251,191,36,0.35)]">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-300 to-amber-500 text-slate-950 shadow-lg">
                <Trophy className="h-8 w-8" />
              </div>

              <p className="text-xs font-bold text-amber-300">
                {isAr ? `تم إكمال المرحلة ${activeStage.stageNumber} بنجاح!` : `Stage ${activeStage.stageNumber} Cleared!`}
              </p>
              <h2 className="mt-1 text-xl font-black text-white">
                {isAr ? activeStage.artifact.name.ar : activeStage.artifact.name.en}
              </h2>
              <p className="mt-0.5 text-xs text-sky-300">
                {isAr ? activeStage.artifact.civilization.ar : activeStage.artifact.civilization.en}
              </p>

              {/* Stars */}
              <div className="my-4 flex items-center justify-center gap-2">
                {[1, 2, 3].map((st) => (
                  <Star
                    key={st}
                    className={`h-7 w-7 ${
                      st <= outcome.stars ? 'fill-yellow-300 text-yellow-300 drop-shadow' : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-700/60 bg-[#0b121d] p-3 text-xs tabular-nums">
                <div>
                  <span className="block text-[10px] text-slate-400">{isAr ? 'التنظيف' : 'Clean'}</span>
                  <span className="font-extrabold text-emerald-300">100%</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">{isAr ? 'السلامة' : 'Integrity'}</span>
                  <span className="font-extrabold text-amber-300">{outcome.integrity}%</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">{isAr ? 'المكافأة' : 'XP'}</span>
                  <span className="font-extrabold text-sky-300">+{outcome.xpEarned}</span>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-start text-xs leading-relaxed text-slate-200">
                <strong className="mb-1 block text-emerald-300">
                  {isAr ? 'حقيقة أثرية:' : 'Archaeological Fact:'}
                </strong>
                {isAr ? activeStage.artifact.scientificFact.ar : activeStage.artifact.scientificFact.en}
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {activeStage.stageNumber < EXCAVATION_STAGES.length ? (
                  <button
                    type="button"
                    onClick={() => startStage(activeStage.stageNumber + 1)}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-105"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>
                      {isAr
                        ? `المرحلة التالية (${activeStage.stageNumber + 1} / 15)`
                        : `Next Stage (${activeStage.stageNumber + 1} / 15)`}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setScreen('museum')}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-emerald-400 text-sm font-black text-slate-950 shadow-lg"
                  >
                    <Award className="h-4 w-4" />
                    <span>{isAr ? 'دخول المتحف الذهبي المكتمل!' : 'Enter Completed Golden Museum!'}</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAttemptKey((k) => k + 1)}
                    className="h-10 rounded-xl border border-slate-600 bg-slate-800/80 text-xs font-bold text-slate-200 hover:bg-slate-700"
                  >
                    {isAr ? 'إعادة المرحلة' : 'Replay Stage'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('hub')}
                    className="h-10 rounded-xl border border-slate-600 bg-slate-800/80 text-xs font-bold text-slate-200 hover:bg-slate-700"
                  >
                    {isAr ? 'قائمة المراحل' : 'Stage List'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAGE LOST (TIMEOUT OR INTEGRITY BROKEN) */}
        {outcome.status === 'lost' && (
          <div
            className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a12]/90 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm rounded-3xl border border-rose-400/50 bg-[#141b29] p-6 text-center text-slate-100 shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-black text-white">
                {outcome.reason === 'timeout'
                  ? isAr
                    ? 'انتهى وقت المرحلة!'
                    : 'Time Ran Out!'
                  : isAr
                    ? 'تضرّرت سلامة القطعة الأثرية!'
                    : 'Artifact Integrity Lost!'}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {outcome.reason === 'timeout'
                  ? isAr
                    ? 'استخدم الماسح الضوئي مبكرًا لتحديد الكنز ثم أكسر الصخر بالمعول ولمّع الذهب بالفرشاة بسرعة!'
                    : 'Ping the Scanner early to pinpoint treasure, break rock with Pickaxe, then polish fast!'
                  : isAr
                    ? 'أصبت نقاطًا حساسة بالمعول — احرص على استخدام الفرشاة عند الحفر في الرمل والأثر المكشوف.'
                    : 'Too many Pickaxe hits on fragile sand/artifact cells — switch to Brush near traps & gold!'}
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setAttemptKey((k) => k + 1)}
                  className="h-11 w-full rounded-xl bg-amber-400 text-sm font-black text-slate-950 hover:bg-amber-300"
                >
                  {isAr ? 'أعد المحاولة الآن' : 'Try Again Now'}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('hub')}
                  className="h-10 w-full rounded-xl border border-slate-600 bg-slate-800/70 text-xs font-bold text-slate-200"
                >
                  {isAr ? 'العودة إلى المراحل' : 'Back to Stages'}
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 py-6">
          <GameSeoGuideCard gameId="ancient_worlds" lang={lang} />
        </div>
      </div>
    );
  }

  // ==================== SCREEN 1: 15-STAGE EXPEDITION HUB ====================
  const featuredStage = getStageByNumber(save.unlockedStage);

  return (
    <div
      className={`min-h-full overflow-y-auto bg-[#0B1120] px-4 py-5 text-slate-100 sm:px-8 sm:py-7 ${
        studioMode ? STUDIO_FILTER_CLASSES : ''
      }`}
    >
      <div className="mx-auto max-w-6xl space-y-6 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-20">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E293B] pb-5">
          <div className="space-y-1.5">
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{isAr ? 'العودة إلى JuzoorPlay' : 'Back to Juzoor Gaming'}</span>
              </button>
            )}
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {isAr ? 'أسرار الحضارات 3D' : 'Ancient Worlds 3D'}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {isAr
                ? 'حملة تنقيب من 15 مرحلة متصاعدة في مصر وبلاد الشام والرافدين — اكشف الآثار الذهبية النادرة واحمِ النقاط الحساسة!'
                : 'A smooth 60 FPS 15-stage excavation campaign across Egypt, The Levant & Mesopotamia!'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StudioModeButton lang={lang} />
            <DeepLinkShareButton
              lang={lang}
              gameId="ancient_worlds"
              compact
              variant="subtle"
              className="h-9 w-9 border-amber-400/40 bg-[#141f31]"
            />
            <button
              type="button"
              onClick={() => setScreen('museum')}
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-xl border border-amber-400/50 bg-[#141f31] px-3.5 text-xs font-extrabold text-amber-200 transition hover:bg-[#1e2c44]"
            >
              <BookOpen className="h-4 w-4" />
              <span className="tabular-nums">
                {isAr ? `المتحف الذهبي (${completedCount}/15)` : `Museum (${completedCount}/15)`}
              </span>
            </button>
            <div className="rounded-xl border border-slate-700/70 bg-[#0e1726] px-3 py-2 text-xs text-slate-200 tabular-nums">
              <span>{isAr ? rank.ar : rank.en}</span>
              <span className="mx-1.5 text-slate-500">·</span>
              <span className="font-extrabold text-amber-300">{save.xp} XP</span>
            </div>
          </div>
        </div>

        {/* Active Next Stage Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#1E293B] bg-[#151F32] p-5 shadow-xl sm:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#0B1120] px-2.5 py-1 text-xs font-extrabold text-[#F59E0B]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {isAr
                    ? `المرحلة الجاهزة للّعب: المرحلة ${featuredStage.stageNumber} من 15`
                    : `Ready Expedition: Stage ${featuredStage.stageNumber} of 15`}
                </span>
              </div>
              <h2 className="text-xl font-black text-white sm:text-2xl">
                {isAr ? featuredStage.artifact.name.ar : featuredStage.artifact.name.en}
              </h2>
              <p className="text-xs text-slate-300">
                {isAr ? featuredStage.title.ar : featuredStage.title.en}
                <span className="mx-2 text-slate-500">·</span>
                <span className="tabular-nums">
                  {isAr ? `المدة: ${formatClock(featuredStage.timeLimitSec)}` : `Time: ${formatClock(featuredStage.timeLimitSec)}`}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => startStage(featuredStage.stageNumber)}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] px-6 text-sm font-black text-[#0B1120] shadow-[0_6px_24px_rgba(245,158,11,0.35)] transition active:scale-95"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{isAr ? `ابدأ المرحلة ${featuredStage.stageNumber}` : `Play Stage ${featuredStage.stageNumber}`}</span>
            </button>
          </div>
        </section>

        {/* Civilization Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {id: 'all', label: isAr ? 'جميع الحضارات (15)' : 'All Stages (15)'},
                {id: 'egypt', label: isAr ? 'مصر الفرعونية' : 'Ancient Egypt'},
                {id: 'levant', label: isAr ? 'بلاد الشام' : 'The Levant'},
                {id: 'mesopotamia', label: isAr ? 'بلاد الرافدين' : 'Mesopotamia'},
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRegionFilter(f.id)}
                className={`h-9 rounded-xl border px-3.5 text-xs font-extrabold transition ${
                  regionFilter === f.id
                    ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B1120]'
                    : 'border-[#1E293B] bg-[#151F32] text-slate-300 hover:border-[#F59E0B]/50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-400 tabular-nums">
            {isAr ? `مفتوح حتى المرحلة ${save.unlockedStage}/15` : `Unlocked: ${save.unlockedStage}/15`}
          </span>
        </div>

        {/* 15 Stages Progressive Grid */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredStages.map((stage) => {
            const rec = save.stages[stage.stageNumber];
            const isUnlocked = stage.stageNumber <= save.unlockedStage;
            const isDone = rec?.completed;
            const region = ANCIENT_REGIONS[stage.regionId];

            return (
              <button
                key={stage.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => startStage(stage.stageNumber)}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-start transition ${
                  isDone
                    ? 'border-emerald-400/45 bg-[#151F32] hover:border-emerald-300'
                    : isUnlocked
                      ? 'border-[#F59E0B]/60 bg-[#151F32] shadow-[0_0_24px_rgba(245,158,11,0.12)] hover:border-[#F59E0B]'
                      : 'cursor-not-allowed border-[#1E293B] bg-[#151F32]/60 opacity-65'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${region.badgeClass}`}>
                      {isAr ? region.name.ar : region.name.en}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-black text-amber-200 tabular-nums">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : !isUnlocked ? (
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                      ) : null}
                      <span>{isAr ? `المرحلة ${stage.stageNumber}` : `Stage ${stage.stageNumber}`}</span>
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-white">
                    {isAr ? stage.artifact.name.ar : stage.artifact.name.en}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {isAr ? stage.title.ar : stage.title.en}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-700/40 pt-2.5 text-[11px]">
                  <div className="flex items-center gap-2 text-slate-300 tabular-nums">
                    <span>
                      {isAr ? `صخور ${stage.rockLayers}` : `Rock ${stage.rockLayers}`}
                    </span>
                    {stage.fragileCount > 0 && (
                      <span className="text-orange-300">
                        {isAr ? `أفخاخ ${stage.fragileCount}` : `Traps ${stage.fragileCount}`}
                      </span>
                    )}
                    <span className="text-sky-300">{formatClock(stage.timeLimitSec)}</span>
                  </div>

                  {isDone ? (
                    <div className="flex items-center gap-0.5 text-amber-300">
                      {[1, 2, 3].map((st) => (
                        <Star
                          key={st}
                          className={`h-3.5 w-3.5 ${st <= (rec?.stars ?? 1) ? 'fill-amber-300' : 'text-slate-600'}`}
                        />
                      ))}
                    </div>
                  ) : isUnlocked ? (
                    <span className="rounded-lg bg-[#F59E0B] px-2.5 py-1 text-[11px] font-black text-[#0B1120]">
                      {isAr ? 'ابدأ' : 'Play'}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500">
                      {isAr ? 'مقفلة' : 'Locked'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Ethics & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4 text-xs text-slate-400">
          <p className="max-w-2xl">
            {isAr
              ? 'تعزيز الوعي الأثري: استخدم المعول للصخور الصلبة، والفرشاة لتنظيف الرمل والنقاط الحساسة وتلميع الكنوز، والماسح الضوئي لكشف الموقع.'
              : 'Archaeological method: use Pickaxe on rock, Brush on sand/fragile points & gold polish, and Scanner to locate buried treasures.'}
          </p>
          <button
            type="button"
            onClick={handleResetProgress}
            className="text-xs font-semibold text-slate-400 underline-offset-4 hover:text-amber-300 hover:underline"
          >
            {isAr ? 'إعادة ضبط تقدم المراحل' : 'Reset Stage Progress'}
          </button>
        </div>

        <GameSeoGuideCard gameId="ancient_worlds" lang={lang} />
        <SeoDetailSection pagePath="/games/ancient-worlds" lang={lang} onNavigatePath={onNavigatePath} />
      </div>
    </div>
  );
}
