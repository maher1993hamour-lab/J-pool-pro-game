import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Clock,
  FastForward,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {Language} from '../../../types';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {earnGameCoins} from '../../campaign/gameJuice';
import {trackGameOver} from '../../../utils/gtagEvents';
import {incrementGameAttempt} from '../../campaign/ViralChallengeBar';
import {TrafficAudioEngine} from './trafficAudio';
import {TrafficSceneEngine} from './trafficScene3d';
import type {TrafficCrashInfo, TrafficHudSnapshot} from './trafficScene3d';
import {
  getBestTrafficScore,
  loadTrafficSave,
  saveTrafficSave,
  TRAFFIC_STAGES,
  VEHICLE_ARCHETYPES,
} from './trafficTypes';
import type {
  CameraPreset,
  TrafficMode,
  TrafficSaveState,
  TrafficStageConfig,
  VehicleKind,
} from './trafficTypes';

export interface TrafficMasterGameProps {
  lang: Language;
  muted?: boolean;
  onScoreUpdate?: (bestScore: number, latestScore: number) => void;
}

type UiPhase = 'MENU' | 'PLAYING' | 'PAUSED' | 'LOST' | 'WON';

interface ToastBanner {
  id: number;
  text: string;
  tone: 'emerald' | 'rose' | 'amber' | 'cyan';
}

const INITIAL_HUD: TrafficHudSnapshot = {
  clearedCount: 0,
  targetCount: 12,
  score: 0,
  combo: 0,
  timeRemaining: 70,
  activeCount: 0,
  stoppedCount: 0,
  cleanRun: true,
  patienceAlerts: 0,
};

function computeStars(hud: TrafficHudSnapshot, stage: TrafficStageConfig): number {
  const timeRatio = hud.timeRemaining / Math.max(1, stage.timeLimitSec);
  if (hud.cleanRun && hud.patienceAlerts === 0 && timeRatio >= 0.22) return 3;
  if (hud.patienceAlerts <= 1 && timeRatio >= 0.1) return 2;
  return 1;
}

export function TrafficMasterGame({
  lang,
  muted: parentMuted = false,
  onScoreUpdate,
}: TrafficMasterGameProps) {
  const isAr = lang === 'ar';
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TrafficSceneEngine | null>(null);
  const audioRef = useRef<TrafficAudioEngine | null>(null);

  const [save, setSave] = useState<TrafficSaveState>(() => loadTrafficSave());
  const saveRef = useRef<TrafficSaveState>(save);
  saveRef.current = save;

  const [mode, setMode] = useState<TrafficMode>('campaign');
  const [selectedStageId, setSelectedStageId] = useState<number>(() => save.unlockedStage || 1);
  const [phase, setPhase] = useState<UiPhase>('MENU');
  const phaseRef = useRef<UiPhase>('MENU');
  const [speedMult, setSpeedMult] = useState<1 | 1.4>(1);
  const [hud, setHud] = useState<TrafficHudSnapshot>(INITIAL_HUD);
  const [failReason, setFailReason] = useState<string>('');
  const [earnedStars, setEarnedStars] = useState<number>(3);
  const [winBonusScore, setWinBonusScore] = useState<number>(0);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [hoveringCar, setHoveringCar] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const toastCounterRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const onScoreUpdateRef = useRef(onScoreUpdate);
  onScoreUpdateRef.current = onScoreUpdate;

  const activeStage: TrafficStageConfig = useMemo(() => {
    if (mode === 'endless') {
      return TRAFFIC_STAGES[5]; // Wide 4-lane central plaza for Endless rush
    }
    return TRAFFIC_STAGES.find((s) => s.id === selectedStageId) ?? TRAFFIC_STAGES[0];
  }, [mode, selectedStageId]);

  const activeStageRef = useRef<TrafficStageConfig>(activeStage);
  activeStageRef.current = activeStage;
  const modeRef = useRef<TrafficMode>(mode);
  modeRef.current = mode;

  const effectiveMuted = save.muted || parentMuted;
  const effectiveMutedRef = useRef(effectiveMuted);
  effectiveMutedRef.current = effectiveMuted;

  const setUiPhase = useCallback((next: UiPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastBanner['tone'], durationMs = 1500) => {
      const id = ++toastCounterRef.current;
      setToast({id, text, tone});
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur));
      }, durationMs);
    },
    []
  );

  const handleResizeScene = useCallback(() => {
    engineRef.current?.resize();
  }, []);

  const fs = useUnifiedFullscreen({
    targetRef: wrapperRef,
    onResize: handleResizeScene,
  });

  // Sync audio mute
  useEffect(() => {
    audioRef.current?.setMuted(effectiveMuted);
  }, [effectiveMuted]);

  // Mount Three.js engine & audio once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const audio = new TrafficAudioEngine();
    audio.setMuted(effectiveMutedRef.current);
    audioRef.current = audio;

    const engine = new TrafficSceneEngine(host, {
      onHudTick: (snap) => {
        setHud(snap);
      },
      onTapFeedback: (kind: VehicleKind, stopped: boolean) => {
        if (stopped) audio.playTapStop();
        else audio.playTapGo();
        const spec = VEHICLE_ARCHETYPES[kind];
        const label = isAr ? spec.labelAr : spec.labelEn;
        showToast(
          stopped
            ? isAr
              ? `🛑 إيقاف ${label}`
              : `🛑 Stopped ${label}`
            : isAr
              ? `🟢 انطلاق ${label}`
              : `🟢 Go ${label}`,
          stopped ? 'rose' : 'emerald',
          950
        );
      },
      onVehicleCleared: (kind, pts, isEmergency) => {
        audio.playCleared(isEmergency);
        if (isEmergency) {
          showToast(
            isAr ? `🚑 عبور إسعاف سريع! +${pts}` : `🚑 Emergency Cleared! +${pts}`,
            'cyan',
            1300
          );
        }
        void kind;
      },
      onNearMiss: (bonus) => {
        audio.playNearMiss();
        showToast(
          isAr ? `⚡ إفلات قريب مذهل! +${bonus}` : `⚡ Tight Near-Miss! +${bonus}`,
          'amber',
          1350
        );
      },
      onPatiencePenalty: (penalty) => {
        audio.playHornChirp();
        if (penalty > 0) {
          showToast(
            isAr ? `📣 نفد صبر السائق! -${penalty}` : `📣 Impatient Driver! -${penalty}`,
            'rose',
            1600
          );
        }
      },
      onCrash: (info: TrafficCrashInfo) => {
        audio.playCrash();
        const msg =
          info.reason === 'vehicle_pedestrian'
            ? isAr
              ? 'اصطدام بأحد المشاة على ممر العبور!'
              : 'A pedestrian was struck at the crosswalk!'
            : info.reason === 'vehicle_barrier'
              ? isAr
                ? 'اصطدام بحاجز الأشغال على الطريق!'
                : 'Vehicle crashed into a roadwork barrier!'
              : isAr
                ? 'تصادم مركبتين عند التقاطع المروري!'
                : 'Two vehicles collided inside the intersection!';
        setFailReason(msg);
        trackGameOver('traffic_master');
        setUiPhase('LOST');

        // Persist endless best & total stats if crash happens in endless mode
        const prev = saveRef.current;
        const latest = engineRef.current ? 0 : 0; // updated via onHudTick callback below
        void latest;
        const nextSave: TrafficSaveState = {
          ...prev,
          gamesPlayed: prev.gamesPlayed + 1,
        };
        saveRef.current = nextSave;
        saveTrafficSave(nextSave);
        setSave(nextSave);
      },
      onStageWin: (snap) => {
        audio.playVictory();
        const stg = activeStageRef.current;
        const stars = computeStars(snap, stg);
        const cleanBonus = snap.cleanRun ? 200 : 0;
        const finalScore = snap.score + cleanBonus + snap.timeRemaining * 5;
        setEarnedStars(stars);
        setWinBonusScore(finalScore);
        trackGameOver('traffic_master');
        setUiPhase('WON');

        earnGameCoins(15 + stars * 10);

        const prev = saveRef.current;
        const prevStars = prev.stageStars[stg.id] ?? 0;
        const prevBest = prev.stageBestScores[stg.id] ?? 0;
        const nextUnlocked = Math.min(
          TRAFFIC_STAGES.length,
          Math.max(prev.unlockedStage, stg.id + 1)
        );
        const nextSave: TrafficSaveState = {
          ...prev,
          unlockedStage: nextUnlocked,
          stageStars: {
            ...prev.stageStars,
            [stg.id]: Math.max(prevStars, stars),
          },
          stageBestScores: {
            ...prev.stageBestScores,
            [stg.id]: Math.max(prevBest, finalScore),
          },
          totalCleared: prev.totalCleared + snap.clearedCount,
          gamesPlayed: prev.gamesPlayed + 1,
        };
        saveRef.current = nextSave;
        saveTrafficSave(nextSave);
        setSave(nextSave);
        onScoreUpdateRef.current?.(getBestTrafficScore(nextSave), finalScore);
      },
      onTimeExpired: (snap) => {
        audio.playCrash();
        setFailReason(
          isAr
            ? `انتهى الوقت! عبرت ${snap.clearedCount} من أصل ${snap.targetCount} مركبة.`
            : `Time expired! Cleared ${snap.clearedCount} of ${snap.targetCount} vehicles.`
        );
        trackGameOver('traffic_master');
        setUiPhase('LOST');
      },
      onContextLost: (lost) => {
        setWebglLost(lost);
      },
    });

    engineRef.current = engine;
    engine.setCameraPreset(saveRef.current.cameraPreset);
    engine.loadStage(activeStageRef.current, modeRef.current === 'endless');

    const onWinResize = () => engine.resize();
    window.addEventListener('resize', onWinResize);

    return () => {
      window.removeEventListener('resize', onWinResize);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, [isAr, setUiPhase, showToast]);

  // Persist Endless Score whenever LOST happens in endless mode
  useEffect(() => {
    if (phase === 'LOST' && mode === 'endless' && hud.score > 0) {
      const prev = saveRef.current;
      const nextBest = Math.max(prev.endlessBest, hud.score);
      const nextSave: TrafficSaveState = {
        ...prev,
        endlessBest: nextBest,
        totalCleared: prev.totalCleared + hud.clearedCount,
      };
      saveRef.current = nextSave;
      saveTrafficSave(nextSave);
      setSave(nextSave);
      earnGameCoins(Math.min(35, 8 + Math.floor(hud.clearedCount / 2)));
      onScoreUpdateRef.current?.(getBestTrafficScore(nextSave), hud.score);
    }
  }, [phase, mode, hud.score, hud.clearedCount]);

  // Reload preview stage when changing stage or mode in MENU
  useEffect(() => {
    if (phase === 'MENU' && engineRef.current) {
      engineRef.current.loadStage(activeStage, mode === 'endless');
    }
  }, [activeStage, mode, phase]);

  // Keyboard shortcuts (Space: Stop/Go All, P/Escape: Pause, R: Retry)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING' && phaseRef.current !== 'PAUSED') return;
      if (e.code === 'KeyP') {
        e.preventDefault();
        const nextPaused = phaseRef.current === 'PLAYING';
        engineRef.current?.setPaused(nextPaused);
        setUiPhase(nextPaused ? 'PAUSED' : 'PLAYING');
      } else if (e.code === 'Space' && phaseRef.current === 'PLAYING') {
        e.preventDefault();
        const shouldStopAll = hud.stoppedCount === 0;
        engineRef.current?.toggleAllVehicles(shouldStopAll);
        if (shouldStopAll) audioRef.current?.playTapStop();
        else audioRef.current?.playTapGo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.stoppedCount, setUiPhase]);

  const startStageRun = useCallback(
    (stageToLoad: TrafficStageConfig = activeStage, runMode: TrafficMode = mode) => {
      if (!engineRef.current) return;
      incrementGameAttempt('traffic_master');
      setSpeedMult(1);
      engineRef.current.setSpeedMultiplier(1);
      engineRef.current.loadStage(stageToLoad, runMode === 'endless');
      engineRef.current.startRun();
      setToast(null);
      setUiPhase('PLAYING');
    },
    [activeStage, mode, setUiPhase]
  );

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'PLAYING' || !engineRef.current) return;
    e.preventDefault();
    engineRef.current.tapAtClientPoint(e.clientX, e.clientY);
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'PLAYING' || !engineRef.current) {
      if (hoveringCar) setHoveringCar(false);
      return;
    }
    const over = engineRef.current.hoverAtClientPoint(e.clientX, e.clientY);
    if (over !== hoveringCar) setHoveringCar(over);
  };

  const toggleSound = () => {
    const nextMuted = !saveRef.current.muted;
    const next = {...saveRef.current, muted: nextMuted};
    saveRef.current = next;
    saveTrafficSave(next);
    setSave(next);
    audioRef.current?.setMuted(nextMuted || parentMuted);
  };

  const cycleCameraPreset = () => {
    const order: CameraPreset[] = ['isometric', 'elevated', 'tactical'];
    const idx = order.indexOf(saveRef.current.cameraPreset);
    const nextPreset = order[(idx + 1) % order.length];
    const next = {...saveRef.current, cameraPreset: nextPreset};
    saveRef.current = next;
    saveTrafficSave(next);
    setSave(next);
    engineRef.current?.setCameraPreset(nextPreset);
    showToast(
      nextPreset === 'tactical'
        ? isAr
          ? '📐 زاوية علوية تكتيكية'
          : '📐 Tactical Top Angle'
        : nextPreset === 'elevated'
          ? isAr
            ? '🏙️ زاوية مدينة مرتفعة'
            : '🏙️ Elevated City Angle'
          : isAr
            ? '📷 زاوية ثلاثية الأبعاد كلاسيكية'
            : '📷 Classic 3D Isometric',
      'cyan',
      1100
    );
  };

  const toggleSpeed = () => {
    const next: 1 | 1.4 = speedMult === 1 ? 1.4 : 1;
    setSpeedMult(next);
    engineRef.current?.setSpeedMultiplier(next);
  };

  const handlePauseToggle = () => {
    if (phase === 'PLAYING') {
      engineRef.current?.setPaused(true);
      setUiPhase('PAUSED');
    } else if (phase === 'PAUSED') {
      engineRef.current?.setPaused(false);
      setUiPhase('PLAYING');
    }
  };

  const handleNextStage = () => {
    const nextId = Math.min(TRAFFIC_STAGES.length, activeStage.id + 1);
    const nextStage = TRAFFIC_STAGES.find((s) => s.id === nextId) ?? TRAFFIC_STAGES[0];
    setSelectedStageId(nextId);
    startStageRun(nextStage, 'campaign');
  };

  const totalStarsEarned = useMemo(
    () => Object.values(save.stageStars).reduce((acc, s) => acc + (s || 0), 0),
    [save.stageStars]
  );

  const progressPct =
    mode === 'endless'
      ? Math.min(100, (hud.clearedCount % 25) * 4)
      : Math.min(100, Math.round((hud.clearedCount / Math.max(1, hud.targetCount)) * 100));

  return (
    <div
      ref={wrapperRef}
      dir={isAr ? 'rtl' : 'ltr'}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      style={{
        touchAction: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
      className={`relative w-full overflow-hidden rounded-2xl border border-amber-400/35 bg-[#070d1b] select-none touch-none overscroll-none ${
        fs.isFullscreen
          ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x border-0'
          : 'h-[560px] sm:h-[630px]'
      }`}
    >
      {/* 3D WebGL Canvas Mount */}
      <div
        ref={canvasHostRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          touchAction: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        className={`absolute inset-0 h-full w-full touch-none select-none ${
          hoveringCar && phase === 'PLAYING' ? 'cursor-pointer' : 'cursor-crosshair'
        }`}
      />

      {/* WebGL Context Lost Recovery */}
      {webglLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#060b18]/95 p-6 text-center">
          <p className="text-base font-bold text-rose-300">
            {isAr ? 'تم فقدان سياق الرسوميات 3D مؤقتاً' : '3D Graphics context interrupted'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-black text-slate-950"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'إعادة تحميل المشهد' : 'Reload 3D View'}</span>
          </button>
        </div>
      )}

      {/* IN-GAME HUD (Crisp Solid Panels — Zero backdrop-blur over WebGL) */}
      {(phase === 'PLAYING' || phase === 'PAUSED') && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            {/* Left Cluster: Quota + Timer + Score */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Stage & Vehicle Progress */}
              <div className="rounded-xl border border-emerald-400/50 bg-[#060C1C]/92 px-3 py-1.5 shadow-lg">
                <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-300">
                  <span>
                    {mode === 'endless'
                      ? isAr
                        ? '♾️ لا نهائي'
                        : '♾️ ENDLESS'
                      : isAr
                        ? `المرحلة ${activeStage.id}`
                        : `STAGE ${activeStage.id}`}
                  </span>
                  <span className="font-mono text-white tabular-nums">
                    {mode === 'endless'
                      ? `${hud.clearedCount}`
                      : `${hud.clearedCount}/${hud.targetCount}`}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800 sm:w-28">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-150"
                    style={{width: `${progressPct}%`}}
                  />
                </div>
              </div>

              {/* Countdown Timer (Campaign) */}
              {mode === 'campaign' && (
                <div
                  className={`flex items-center gap-1.5 rounded-xl border bg-[#060C1C]/92 px-2.5 py-1.5 shadow-lg ${
                    hud.timeRemaining <= 12
                      ? 'border-rose-400/70 text-rose-300'
                      : 'border-slate-700/70 text-slate-100'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <strong className="font-mono text-sm font-black tabular-nums sm:text-base">
                    {`${hud.timeRemaining}s`}
                  </strong>
                </div>
              )}

              {/* Score & Combo */}
              <div className="rounded-xl border border-amber-400/50 bg-[#060C1C]/92 px-3 py-1 shadow-lg">
                <span className="block text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  {isAr ? 'النقاط' : 'SCORE'}
                </span>
                <div className="flex items-baseline gap-1.5">
                  <strong className="font-mono text-base font-black tabular-nums text-white sm:text-xl">
                    {hud.score}
                  </strong>
                  {hud.combo > 1 && (
                    <span className="font-mono text-[11px] font-extrabold text-cyan-300">
                      {`x${hud.combo}`}
                    </span>
                  )}
                </div>
              </div>

              {hud.cleanRun && (
                <div className="hidden items-center gap-1 rounded-xl border border-emerald-400/45 bg-[#061816]/92 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 md:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{isAr ? 'سجل نظيف' : 'Clean Flow'}</span>
                </div>
              )}
            </div>

            {/* Right Cluster: Camera, Sound, Pause, Retry, Fullscreen */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleCameraPreset}
                aria-label={isAr ? 'تبديل زاوية الكاميرا' : 'Switch camera angle'}
                title={isAr ? 'تبديل زاوية الكاميرا' : 'Switch camera angle'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#060C1C]/92 text-cyan-200 transition hover:border-cyan-400"
              >
                <Camera className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleSound}
                aria-label={isAr ? 'الصوت' : 'Toggle sound'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#060C1C]/92 text-slate-100 transition hover:border-cyan-400"
              >
                {effectiveMuted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>

              <button
                type="button"
                onClick={handlePauseToggle}
                aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#060C1C]/92 text-slate-100 transition hover:border-amber-400"
              >
                {phase === 'PAUSED' ? (
                  <Play className="h-4 w-4 text-amber-300" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => startStageRun(activeStage, mode)}
                aria-label={isAr ? 'إعادة المرحلة' : 'Restart stage'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#060C1C]/92 text-slate-100 transition hover:border-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <DeepLinkShareButton
                lang={lang}
                gameId="traffic_master"
                compact
                variant="hud"
                className="h-10 w-10"
              />

              <UnifiedFullscreenButton
                lang={lang}
                isFullscreen={fs.isFullscreen}
                mode={fs.mode}
                supportsNative={fs.supportsNative}
                onClick={() => void fs.toggle()}
                variant="subtle"
                compact
                className="h-10 w-10"
              />
            </div>
          </div>

          {/* Non-Blocking Event Toast */}
          {toast && (
            <div
              key={toast.id}
              className={`mx-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold shadow-lg ${
                toast.tone === 'rose'
                  ? 'border-rose-400/70 bg-[#250a12]/95 text-rose-200'
                  : toast.tone === 'emerald'
                    ? 'border-emerald-400/70 bg-[#072017]/95 text-emerald-200'
                    : toast.tone === 'amber'
                      ? 'border-amber-400/75 bg-[#241805]/95 text-amber-200'
                      : 'border-cyan-400/70 bg-[#081c2b]/95 text-cyan-100'
              }`}
            >
              <span>{toast.text}</span>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM TACTICAL CONTROL BAR DURING PLAY */}
      {phase === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-4">
          {/* Quick All-Stop / All-Go Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-slate-700/75 bg-[#060C1C]/92 p-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => {
                engineRef.current?.toggleAllVehicles(true);
                audioRef.current?.playTapStop();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/20 px-3 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500 hover:text-white active:scale-95"
            >
              <span>🛑</span>
              <span>{isAr ? 'إيقاف الكل' : 'Stop All'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                engineRef.current?.toggleAllVehicles(false);
                audioRef.current?.playTapGo();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/20 px-3 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500 hover:text-slate-950 active:scale-95"
            >
              <span>🟢</span>
              <span>{isAr ? 'انطلاق الكل' : 'Go All'}</span>
            </button>
          </div>

          {/* Instruction Cue + Speed Multiplier */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="hidden rounded-xl border border-slate-700/75 bg-[#060C1C]/92 px-3 py-1.5 text-[11px] font-bold text-slate-300 lg:block">
              {isAr
                ? '💡 اضغط مباشرة على أي سيارة لإيقافها أو تشغيلها'
                : '💡 Tap directly on any vehicle to Stop ⇄ Go'}
            </div>

            <button
              type="button"
              onClick={toggleSpeed}
              aria-label={isAr ? 'سرعة اللعب' : 'Toggle speed'}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-black transition active:scale-95 ${
                speedMult > 1
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'border-slate-700/80 bg-[#060C1C]/92 text-slate-200 hover:border-amber-400/60'
              }`}
            >
              <FastForward className="h-3.5 w-3.5" />
              <span className="font-mono">{`${speedMult}×`}</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN MENU OVERLAY */}
      {phase === 'MENU' && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-[#0B1120]/90 p-3 backdrop-blur-sm sm:p-5">
          {/* Top Bar on Menu */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 py-1.5 text-xs font-extrabold text-amber-200">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{`${totalStarsEarned} / ${TRAFFIC_STAGES.length * 3}`}</span>
              <span className="text-slate-400">|</span>
              <Trophy className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono tabular-nums text-white">{getBestTrafficScore(save)}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={isAr ? 'الصوت' : 'Sound'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E293B] bg-[#151F32] text-slate-100 hover:border-[#F59E0B]"
              >
                {effectiveMuted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#F59E0B]" />
                )}
              </button>
              <DeepLinkShareButton
                lang={lang}
                gameId="traffic_master"
                compact
                variant="hud"
                className="h-10 w-10"
              />
              <UnifiedFullscreenButton
                lang={lang}
                isFullscreen={fs.isFullscreen}
                mode={fs.mode}
                supportsNative={fs.supportsNative}
                onClick={() => void fs.toggle()}
                variant="gold"
                compact
                className="h-10 w-10"
              />
            </div>
          </div>

          {/* Center Menu Card */}
          <div className="mx-auto my-2 w-full max-w-2xl rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-4 shadow-2xl sm:p-6">
            <div className="text-center">
              <div className="mx-auto mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-950/75 px-3 py-0.5 text-[11px] font-extrabold text-cyan-200">
                <Sparkles className="h-3 w-3 text-amber-300" />
                <span>{isAr ? 'محاكاة مرور ثلاثية الأبعاد 3D' : '3D City Traffic Arcade'}</span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                {isAr ? 'سيد المرور 3D' : 'Traffic Master 3D'}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-slate-300 sm:text-sm">
                {isAr
                  ? 'نظّم تقاطعات المدينة، أوقف السيارات في الوقت المناسب، وافسح الطريق للإسعاف والمشاة!'
                  : 'Command bustling 3D intersections — tap vehicles to Stop ⇄ Go and prevent gridlock crashes!'}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-2xl border border-[#1E293B] bg-[#0B1120] p-1.5">
              <button
                type="button"
                onClick={() => setMode('campaign')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition sm:text-sm ${
                  mode === 'campaign'
                    ? 'bg-[#F59E0B] text-[#0B1120] shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Award className="h-4 w-4 shrink-0" />
                <span>{isAr ? 'المراحل (1–10)' : 'Campaign (1–10)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('endless')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition sm:text-sm ${
                  mode === 'endless'
                    ? 'bg-[#F59E0B] text-[#0B1120] shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <InfinityIcon className="h-4 w-4 shrink-0" />
                <span>{isAr ? 'تحدي لا نهائي' : 'Endless Rush'}</span>
              </button>
            </div>

            {mode === 'campaign' ? (
              <>
                {/* 10-Stage Selector Grid */}
                <div className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2">
                  {TRAFFIC_STAGES.map((stg) => {
                    const unlocked = stg.id <= save.unlockedStage;
                    const selected = stg.id === selectedStageId;
                    const stars = save.stageStars[stg.id] ?? 0;
                    return (
                      <button
                        key={stg.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setSelectedStageId(stg.id)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-2 transition ${
                          selected
                            ? 'border-amber-300 bg-amber-400/20 text-white ring-2 ring-amber-400/60'
                            : unlocked
                              ? 'border-slate-700/80 bg-[#0c1631] text-slate-200 hover:border-cyan-400/70'
                              : 'cursor-not-allowed border-slate-800/70 bg-[#060b18]/80 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          {!unlocked ? (
                            <Lock className="h-3 w-3" />
                          ) : stars > 0 ? (
                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                          ) : null}
                          <span className="font-mono text-xs font-black">{stg.id}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-0.5">
                          {[1, 2, 3].map((idx) => (
                            <Star
                              key={idx}
                              className={`h-2.5 w-2.5 ${
                                idx <= stars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Stage Preview Box */}
                <div className="mt-3 flex flex-col justify-between gap-2 rounded-2xl border border-slate-700/70 bg-[#0b1530] p-3 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-black text-amber-300">
                      <span>{isAr ? `المرحلة ${activeStage.id}` : `Stage ${activeStage.id}`}</span>
                      <span>·</span>
                      <span className="truncate text-white">
                        {isAr ? activeStage.nameAr : activeStage.nameEn}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      {isAr ? activeStage.subtitleAr : activeStage.subtitleEn}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-center text-[11px] font-extrabold text-emerald-200">
                    {isAr
                      ? `الهدف: ${activeStage.targetVehicles} مركبة`
                      : `Target: ${activeStage.targetVehicles} cars`}
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-3 rounded-2xl border border-cyan-400/40 bg-[#08192f] p-3.5 text-center">
                <div className="inline-flex items-center gap-2 text-sm font-black text-cyan-200">
                  <Flame className="h-4 w-4 text-amber-400" />
                  <span>
                    {isAr
                      ? `أفضل نتيجة في اللانهائي: ${save.endlessBest} نقطة`
                      : `Best Endless Score: ${save.endlessBest} pts`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {isAr
                    ? 'تدفق متواصل على تقاطع رباعي المسارات مع سرعة وكثافة متصاعدة بلا توقف!'
                    : 'Nonstop 4-lane metropolitan plaza with escalating traffic speed & emergencies!'}
                </p>
              </div>
            )}

            {/* Quick 3-Bullet Controls */}
            <div className="mt-3 grid grid-cols-1 gap-1.5 text-[11px] font-bold sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#050a17] px-2.5 py-2 text-emerald-300">
                {isAr ? '👆 اضغط السيارة: إيقاف ⇄ انطلاق' : '👆 Tap any car: Stop ⇄ Go'}
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#050a17] px-2.5 py-2 text-amber-300">
                {isAr ? '🚶 انتبه للمشاة والإسعاف السريع' : '🚶 Yield for crosswalks & EMS'}
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#050a17] px-2.5 py-2 text-cyan-300">
                {isAr ? '⚡ إفلات قريب = +50 نقطة إضافية' : '⚡ Tight Near-Miss = +50 bonus'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startStageRun(activeStage, mode)}
              className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] text-base font-black text-[#0B1120] shadow-xl shadow-[#F59E0B]/20 transition hover:bg-[#FBBF24] active:scale-95"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>
                {mode === 'endless'
                  ? isAr
                    ? 'ابدأ التحدي اللانهائي 🚦'
                    : 'Start Endless Rush 🚦'
                  : isAr
                    ? `ابدأ المرحلة ${activeStage.id} 🚦`
                    : `Start Stage ${activeStage.id} 🚦`}
              </span>
            </button>
          </div>

          <div className="text-center text-[11px] font-semibold text-slate-400">
            {isAr
              ? 'جميع المراحل والنجوم تُحفظ محلياً في متصفحك مجاناً'
              : 'All stage progress & stars saved locally in your browser'}
          </div>
        </div>
      )}

      {/* PERSISTENT FULLSCREEN EXIT/TOGGLE BUTTON ON MODALS */}
      {(phase === 'PAUSED' || phase === 'LOST' || phase === 'WON') && fs.isFullscreen && (
        <div className="pointer-events-auto absolute end-3 top-3 z-40">
          <UnifiedFullscreenButton
            lang={lang}
            isFullscreen={fs.isFullscreen}
            mode={fs.mode}
            supportsNative={fs.supportsNative}
            onClick={() => void fs.toggle()}
            variant="subtle"
            compact
            className="h-10 w-10"
          />
        </div>
      )}

      {/* PAUSE MODAL */}
      {phase === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040814]/80 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-amber-400/50 bg-[#070E22] p-6 text-center shadow-2xl">
            <h3 className="text-2xl font-black text-white">
              {isAr ? 'إيقاف مؤقت' : 'Paused'}
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              {isAr
                ? `${activeStage.nameAr} · النقاط: ${hud.score}`
                : `${activeStage.nameEn} · Score: ${hud.score}`}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handlePauseToggle}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 font-black text-slate-950"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isAr ? 'متابعة اللعب' : 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={() => startStageRun(activeStage, mode)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 font-bold text-white hover:border-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة المرحلة' : 'Restart'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setPaused(false);
                  setUiPhase('MENU');
                }}
                className="inline-flex h-10 items-center justify-center rounded-xl text-xs font-bold text-slate-400 hover:text-white"
              >
                {isAr ? 'العودة لقائمة المراحل' : 'Back to Stage Menu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CRASH / FAIL MODAL */}
      {phase === 'LOST' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040814]/82 p-4">
          <div className="w-full max-w-md rounded-3xl border border-rose-500/60 bg-[#0c0e1d] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/50 bg-rose-500/20 text-rose-300">
              <OctagonAlert className="h-6 w-6" />
            </div>
            <h3 className="text-2xl font-black text-white">
              {mode === 'endless'
                ? isAr
                  ? 'انتهت الجولة!'
                  : 'Shift Ended!'
                : isAr
                  ? 'حدث تصادم مروري!'
                  : 'Traffic Collision!'}
            </h3>
            <p className="mt-1.5 text-sm font-semibold text-rose-200">{failReason}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#060913] p-3">
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'النقاط المسجلة' : 'SCORE'}
                </span>
                <strong className="font-mono text-xl font-black tabular-nums text-amber-300">
                  {hud.score}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'السيارات العابرة' : 'CLEARED'}
                </span>
                <strong className="font-mono text-xl font-black tabular-nums text-emerald-300">
                  {hud.clearedCount}
                </strong>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => startStageRun(activeStage, mode)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 font-black text-slate-950 transition hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
              </button>
              <button
                type="button"
                onClick={() => setUiPhase('MENU')}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 font-bold text-slate-200 hover:border-cyan-400"
              >
                {isAr ? 'قائمة المراحل' : 'Stages'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {phase === 'WON' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040814]/82 p-4">
          <div className="w-full max-w-md rounded-3xl border border-emerald-400/60 bg-[#071122] p-6 text-center shadow-2xl">
            <div className="mb-2 flex items-center justify-center gap-2">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`h-9 w-9 transition-transform ${
                    idx <= earnedStars
                      ? 'scale-110 fill-amber-400 text-amber-400'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <h3 className="text-2xl font-black text-white">
              {isAr ? `اكتملت المرحلة ${activeStage.id}! 🎉` : `Stage ${activeStage.id} Cleared! 🎉`}
            </h3>
            <p className="mt-1 text-xs font-semibold text-emerald-300">
              {isAr ? activeStage.nameAr : activeStage.nameEn}
            </p>

            {hud.cleanRun && (
              <div className="mx-auto mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isAr ? 'مكافأة القيادة النظيفة +200!' : 'Clean Flow Bonus +200!'}</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#050b18] p-3">
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'النتيجة النهائية' : 'FINAL SCORE'}
                </span>
                <strong className="font-mono text-2xl font-black tabular-nums text-amber-300">
                  {winBonusScore}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'الوقت المتبقي' : 'TIME LEFT'}
                </span>
                <strong className="font-mono text-2xl font-black tabular-nums text-cyan-300">
                  {`${hud.timeRemaining}s`}
                </strong>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              {activeStage.id < TRAFFIC_STAGES.length ? (
                <button
                  type="button"
                  onClick={handleNextStage}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 font-black text-slate-950 transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'المرحلة التالية' : 'Next Stage'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('endless');
                    startStageRun(TRAFFIC_STAGES[5], 'endless');
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 font-black text-slate-950"
                >
                  <InfinityIcon className="h-4 w-4" />
                  <span>{isAr ? 'التحدي اللانهائي' : 'Endless Mode'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => startStageRun(activeStage, mode)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 font-bold text-slate-200 hover:border-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة' : 'Replay'}</span>
              </button>
              <button
                type="button"
                onClick={() => setUiPhase('MENU')}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 font-bold text-slate-300 hover:text-white"
              >
                {isAr ? 'المراحل' : 'Stages'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
