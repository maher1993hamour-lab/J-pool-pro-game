import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  Clock,
  Coins,
  Copy,
  Crown,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Sun,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import type {Language} from '../../../types';
import {buildDirectInviteUrl} from '../../../utils/deepLinks';
import {earnGameCoins} from '../../campaign/gameJuice';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {
  playArmoryUnlock,
  playBombExplosion,
  playComboChime,
  playCrownSlice,
  playCrystalShatter,
  playKatanaSwish,
  playOrbSlice,
  playOverdriveActivate,
  playQuickDrawSignal,
  playVictoryFanfare,
} from './bladeAudio';
import {BladeArmoryModal} from './BladeArmoryModal';
import {renderBladeScene} from './bladeRenderer';
import {
  BLADE_SKINS,
  generateBladeStage,
  loadBladeProfile,
  loadBladeStages,
  MULTIPLAYER_BLADE_COLORS,
  saveBladeProfile,
  saveBladeStages,
} from './bladeTypes';
import type {
  BladeMode,
  BladeParticle,
  BladeProfile,
  BladeSkinId,
  BladeStageProgress,
  FloatingCallout,
  FlyingTarget,
  PetalParticle,
  SlicedHalf,
  TargetKind,
  TrailPoint,
} from './bladeTypes';
import {useBladeOnlineRoom} from './useBladeOnlineRoom';
import type {BladeOnlineMessage} from './useBladeOnlineRoom';

interface RoyalBladeGameProps {
  lang: Language;
  muted: boolean;
  bestMs: number | null;
  campaignLevel?: number;
  initialRoom?: string | null;
  onFinishGame: (avgMs: number) => boolean;
  onCampaignWin?: (level: number) => void;
  onToggleMute: () => void;
}

type PlayStatus = 'menu' | 'playing' | 'paused' | 'summary';
type MultiplayerSubMode = 'local' | 'online';

interface OnlineScoreEntry {
  id: string;
  name: string;
  score: number;
  combo: number;
  bestMs: number | null;
  finished: boolean;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const rx = px - projX;
  const ry = py - projY;
  return rx * rx + ry * ry;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RoyalBladeGame({
  lang,
  muted,
  bestMs,
  campaignLevel = 1,
  initialRoom,
  onFinishGame,
  onCampaignWin,
  onToggleMute,
}: RoyalBladeGameProps) {
  const isAr = lang === 'ar';

  const [profile, setProfile] = useState<BladeProfile>(() => loadBladeProfile());
  const [stageProgress, setStageProgress] = useState<BladeStageProgress>(() => loadBladeStages());
  const [mode, setMode] = useState<BladeMode>(() => (initialRoom ? 'multiplayer' : 'stages'));
  const [multiSubMode, setMultiSubMode] = useState<MultiplayerSubMode>(() =>
    initialRoom ? 'online' : 'local'
  );
  const [localPlayersCount, setLocalPlayersCount] = useState<2 | 3 | 4>(2);
  const [playStatus, setPlayStatus] = useState<PlayStatus>('menu');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen,
    exitOnEscape: false,
    onChange: setIsFullscreen,
  });
  const [showArmory, setShowArmory] = useState(false);
  const [showStageMap, setShowStageMap] = useState(false);

  // HUD live reactive state
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [combo, setCombo] = useState(0);
  const [overdrivePct, setOverdrivePct] = useState(0);
  const [overdriveActive, setOverdriveActive] = useState(false);
  const [clockSec, setClockSec] = useState(0);
  const [liveMs, setLiveMs] = useState<number>(bestMs ?? 142);
  const [localScores, setLocalScores] = useState<number[]>([0, 0, 0, 0]);
  const [summaryInfo, setSummaryInfo] = useState<{
    won: boolean;
    stars: number;
    coinsEarned: number;
    completedStage?: number;
    nextStage?: number;
    avgMs?: number;
    bestRoundMs?: number;
    headlineAr: string;
    headlineEn: string;
    subAr: string;
    subEn: string;
  } | null>(null);

  // Quick-Draw state
  const [quickDrawRound, setQuickDrawRound] = useState(1);
  const [quickDrawTimes, setQuickDrawTimes] = useState<number[]>([]);
  const quickDrawPhaseRef = useRef<{
    phase: 'waiting' | 'ready' | 'go' | 'result';
    goAtMs: number;
    lastMs: number | null;
    falseStart: boolean;
    round: number;
    times: number[];
    timerId: number | null;
  }>({
    phase: 'waiting',
    goAtMs: 0,
    lastMs: null,
    falseStart: false,
    round: 1,
    times: [],
    timerId: null,
  });

  // Online challenge room state
  const [joinCodeInput, setJoinCodeInput] = useState(() => initialRoom || '');
  const [copiedCode, setCopiedCode] = useState(false);
  const [onlineScores, setOnlineScores] = useState<Record<string, OnlineScoreEntry>>({});
  const [onlineEmoteBanner, setOnlineEmoteBanner] = useState<string | null>(null);

  const stageConfig = useMemo(
    () => generateBladeStage(stageProgress.selectedStage),
    [stageProgress.selectedStage]
  );
  const selectedStageRef = useRef<number>(stageProgress.selectedStage);
  const playingStageRef = useRef<number>(stageProgress.selectedStage);
  useEffect(() => {
    selectedStageRef.current = stageProgress.selectedStage;
  }, [stageProgress.selectedStage]);

  // Refs for 60fps Canvas loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<{w: number; h: number; dpr: number}>({w: 800, h: 520, dpr: 1});
  const playStatusRef = useRef<PlayStatus>('menu');
  const modeRef = useRef<BladeMode>(mode);
  const localPlayersRef = useRef<number>(1);
  const mutedRef = useRef<boolean>(muted || profile.muted);

  const targetsRef = useRef<FlyingTarget[]>([]);
  const halvesRef = useRef<SlicedHalf[]>([]);
  const particlesRef = useRef<BladeParticle[]>([]);
  const calloutsRef = useRef<FloatingCallout[]>([]);
  const petalsRef = useRef<PetalParticle[]>([]);
  const trailsRef = useRef<Map<number, {points: TrailPoint[]; seatIndex: number}>>(new Map());
  const nextIdRef = useRef<number>(1);

  const scoreRef = useRef(0);
  const heartsRef = useRef(3);
  const comboRef = useRef(0);
  const comboResetTimerRef = useRef<number>(0);
  const overdrivePctRef = useRef(0);
  const overdriveUntilRef = useRef(0);
  const shakeUntilRef = useRef(0);
  const shakeMagRef = useRef(0);
  const elapsedSecRef = useRef(0);
  const matchEndTimeRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const localScoresRef = useRef<number[]>([0, 0, 0, 0]);
  const slicedCountRef = useRef(0);
  const finishHandledRef = useRef(false);
  const lastHudSyncRef = useRef(0);

  useEffect(() => {
    playStatusRef.current = playStatus;
  }, [playStatus]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    mutedRef.current = muted || profile.muted;
  }, [muted, profile.muted]);

  useEffect(() => {
    saveBladeProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveBladeStages(stageProgress);
  }, [stageProgress]);

  const effectiveMuted = muted || profile.muted;

  // Online Room Hook
  const handleOnlineMessage = useCallback(
    (msg: BladeOnlineMessage, senderId: string) => {
      if (msg.kind === 'score_update') {
        setOnlineScores((prev) => ({
          ...prev,
          [senderId || msg.senderId]: {
            id: senderId || msg.senderId,
            name: msg.name,
            score: msg.score,
            combo: msg.combo,
            bestMs: msg.bestMs,
            finished: msg.finished,
          },
        }));
      } else if (msg.kind === 'emote') {
        setOnlineEmoteBanner(`${msg.senderName}: ${msg.text}`);
        window.setTimeout(() => setOnlineEmoteBanner(null), 2600);
      } else if (msg.kind === 'start_duel' || msg.kind === 'rematch') {
        startMatchRef.current('multiplayer', 'online');
      }
    },
    []
  );

  const onlineRoom = useBladeOnlineRoom({
    isAr,
    onMessage: handleOnlineMessage,
  });

  // Auto-join room from URL if provided
  const autoJoinedRef = useRef(false);
  useEffect(() => {
    if (initialRoom && !autoJoinedRef.current && onlineRoom.isSupabaseReady) {
      autoJoinedRef.current = true;
      onlineRoom.joinRoom(initialRoom);
    }
  }, [initialRoom, onlineRoom]);

  // Keep canvas size synced cleanly at all aspect ratios / fullscreen switches
  useEffect(() => {
    const el = stageWrapRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      sizeRef.current = {w, h, dpr};
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      if (petalsRef.current.length === 0) {
        const list: PetalParticle[] = [];
        for (let i = 0; i < 18; i++) {
          list.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: -14 - Math.random() * 18,
            vy: 18 + Math.random() * 20,
            size: 3 + Math.random() * 3.5,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.2,
            alpha: 0.35 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
          });
        }
        petalsRef.current = list;
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [isFullscreen]);

  // Schedule next Quick-Draw round
  const scheduleQuickDrawRound = useCallback((roundNum: number) => {
    if (quickDrawPhaseRef.current.timerId !== null) {
      window.clearTimeout(quickDrawPhaseRef.current.timerId);
    }
    quickDrawPhaseRef.current.phase = 'ready';
    quickDrawPhaseRef.current.falseStart = false;
    quickDrawPhaseRef.current.lastMs = null;
    quickDrawPhaseRef.current.round = roundNum;
    setQuickDrawRound(roundNum);

    const delay = 1350 + Math.random() * 1950;
    quickDrawPhaseRef.current.timerId = window.setTimeout(() => {
      if (playStatusRef.current !== 'playing' || modeRef.current !== 'quickdraw') return;
      quickDrawPhaseRef.current.phase = 'go';
      quickDrawPhaseRef.current.goAtMs = performance.now();
      playQuickDrawSignal(mutedRef.current);
    }, delay);
  }, []);

  const clearQuickDrawTimers = useCallback(() => {
    if (quickDrawPhaseRef.current.timerId !== null) {
      window.clearTimeout(quickDrawPhaseRef.current.timerId);
      quickDrawPhaseRef.current.timerId = null;
    }
  }, []);

  useEffect(() => clearQuickDrawTimers, [clearQuickDrawTimers]);

  const finishMatch = useCallback(
    (reason: 'time_up' | 'no_hearts' | 'quickdraw_done') => {
      if (finishHandledRef.current) return;
      finishHandledRef.current = true;
      clearQuickDrawTimers();
      playStatusRef.current = 'summary';
      setPlayStatus('summary');

      const activeMode = modeRef.current;
      const finalScore = scoreRef.current;
      const slicedCount = slicedCountRef.current;

      if (activeMode === 'stages') {
        const playedStage = playingStageRef.current || selectedStageRef.current;
        const cfg = generateBladeStage(playedStage);
        const passed = reason !== 'no_hearts' && finalScore >= cfg.targetScore;
        const stars = !passed
          ? 0
          : finalScore >= cfg.star3Score
            ? 3
            : finalScore >= cfg.star2Score
              ? 2
              : 1;
        const coinsEarned = passed ? 22 + stars * 10 : Math.max(4, Math.floor(slicedCount / 4));
        const nextStageNum = Math.min(100, cfg.stage + (passed ? 1 : 0));

        if (passed) {
          playVictoryFanfare(mutedRef.current);
          earnGameCoins(coinsEarned);
          selectedStageRef.current = nextStageNum;
          setStageProgress((prev) => {
            const prevStars = prev.starsByStage[cfg.stage] || 0;
            const nextUnlocked = Math.min(100, Math.max(prev.unlockedStage, cfg.stage + 1));
            const nextProgress: BladeStageProgress = {
              unlockedStage: nextUnlocked,
              selectedStage: nextStageNum,
              starsByStage: {
                ...prev.starsByStage,
                [cfg.stage]: Math.max(prevStars, stars),
              },
            };
            saveBladeStages(nextProgress);
            return nextProgress;
          });
          if (onCampaignWin && cfg.stage >= campaignLevel) {
            onCampaignWin(campaignLevel);
          }
        }
        setProfile((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          totalSliced: prev.totalSliced + slicedCount,
        }));

        setSummaryInfo({
          won: passed,
          stars,
          coinsEarned,
          completedStage: cfg.stage,
          nextStage: nextStageNum,
          headlineAr: passed ? `انتصار ملكي في المرحلة ${cfg.stage}!` : `انتهت المرحلة ${cfg.stage}`,
          headlineEn: passed ? `Royal Victory — Stage ${cfg.stage}!` : `Stage ${cfg.stage} — Try Again!`,
          subAr: passed
            ? `حققت ${finalScore.toLocaleString()} نقطة · تم فتح المرحلة ${nextStageNum}.`
            : `الهدف المطلوب ${cfg.targetScore.toLocaleString()} نقطة (${finalScore.toLocaleString()} مسجّلة).`,
          subEn: passed
            ? `Scored ${finalScore.toLocaleString()} pts · Stage ${nextStageNum} unlocked.`
            : `Target was ${cfg.targetScore.toLocaleString()} pts (you scored ${finalScore.toLocaleString()}).`,
        });
      } else if (activeMode === 'quickdraw') {
        const times = quickDrawPhaseRef.current.times;
        const avg =
          times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 350;
        const bestRound = times.length > 0 ? Math.min(...times) : avg;
        const coinsEarned = avg <= 220 ? 35 : avg <= 300 ? 25 : 15;
        playVictoryFanfare(mutedRef.current);
        onFinishGame(avg);

        setProfile((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          bestQuickDrawMs:
            prev.bestQuickDrawMs === null ? bestRound : Math.min(prev.bestQuickDrawMs, bestRound),
          bestQuickDrawAvgMs:
            prev.bestQuickDrawAvgMs === null ? avg : Math.min(prev.bestQuickDrawAvgMs, avg),
        }));

        setSummaryInfo({
          won: true,
          stars: avg <= 210 ? 3 : avg <= 290 ? 2 : 1,
          coinsEarned,
          avgMs: avg,
          bestRoundMs: bestRound,
          headlineAr: `سرعة البرق: ${avg}ms`,
          headlineEn: `Lightning Reflex: ${avg}ms`,
          subAr: `أسرع ضربة مسجّلة: ${bestRound}ms عبر 5 جولات ساموراي.`,
          subEn: `Fastest draw: ${bestRound}ms across 5 samurai duel rounds.`,
        });
      } else if (activeMode === 'endless') {
        const isRecord = finalScore > profile.bestEndlessScore;
        const coinsEarned = Math.max(8, Math.min(60, Math.floor(finalScore / 120)));
        if (isRecord) playVictoryFanfare(mutedRef.current);
        earnGameCoins(coinsEarned);
        setProfile((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          bestEndlessScore: Math.max(prev.bestEndlessScore, finalScore),
          totalSliced: prev.totalSliced + slicedCount,
        }));

        setSummaryInfo({
          won: isRecord,
          stars: finalScore >= 3000 ? 3 : finalScore >= 1400 ? 2 : 1,
          coinsEarned,
          headlineAr: isRecord ? 'رقم قياسي جديد في البقاء!' : 'انتهت جولة البقاء',
          headlineEn: isRecord ? 'New Endless High Score!' : 'Endless Run Complete',
          subAr: `حصدت ${finalScore.toLocaleString()} نقطة بتقطيع ${slicedCount} هدفاً.`,
          subEn: `Scored ${finalScore.toLocaleString()} pts slicing ${slicedCount} targets.`,
        });
      } else {
        // Multiplayer summary (local 2-4P or Online)
        const coinsEarned = 28;
        playVictoryFanfare(mutedRef.current);
        earnGameCoins(coinsEarned);
        setProfile((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          totalSliced: prev.totalSliced + slicedCount,
        }));

        if (multiSubMode === 'online' && onlineRoom.roomCode) {
          onlineRoom.sendMessage({
            kind: 'score_update',
            senderId: onlineRoom.clientId,
            name: onlineRoom.playerName,
            score: finalScore,
            combo: comboRef.current,
            bestMs: liveMs,
            finished: true,
          });
        }

        const pCount = localPlayersRef.current;
        if (multiSubMode === 'local') {
          const activeScores = localScoresRef.current.slice(0, pCount);
          const bestScore = Math.max(...activeScores);
          const winnerIdx = activeScores.indexOf(bestScore);
          const col = MULTIPLAYER_BLADE_COLORS[winnerIdx] || MULTIPLAYER_BLADE_COLORS[0];
          setSummaryInfo({
            won: true,
            stars: 3,
            coinsEarned,
            headlineAr: `فوز اللاعب ${winnerIdx + 1} (${col.nameAr})!`,
            headlineEn: `Player ${winnerIdx + 1} (${col.nameEn}) Wins!`,
            subAr: `حسم التحدي المحلي بـ ${bestScore.toLocaleString()} نقطة.`,
            subEn: `Won the local split-screen duel with ${bestScore.toLocaleString()} pts.`,
          });
        } else {
          setSummaryInfo({
            won: true,
            stars: 3,
            coinsEarned,
            headlineAr: 'انتهى التحدي الأونلاين!',
            headlineEn: 'Online Blade Duel Complete!',
            subAr: `رصيدك النهائي: ${finalScore.toLocaleString()} نقطة.`,
            subEn: `Your final score: ${finalScore.toLocaleString()} pts.`,
          });
        }
      }
    },
    [
      campaignLevel,
      clearQuickDrawTimers,
      liveMs,
      multiSubMode,
      onCampaignWin,
      onFinishGame,
      onlineRoom,
      profile.bestEndlessScore,
      stageProgress.selectedStage,
    ]
  );

  const startMatch = useCallback(
    (targetMode: BladeMode, forcedMultiSub?: MultiplayerSubMode, overrideStage?: number) => {
      if (typeof overrideStage === 'number') {
        selectedStageRef.current = overrideStage;
      }
      clearQuickDrawTimers();
      finishHandledRef.current = false;
      targetsRef.current = [];
      halvesRef.current = [];
      particlesRef.current = [];
      calloutsRef.current = [];
      trailsRef.current.clear();

      scoreRef.current = 0;
      heartsRef.current = 3;
      comboRef.current = 0;
      overdrivePctRef.current = 0;
      overdriveUntilRef.current = 0;
      shakeUntilRef.current = 0;
      elapsedSecRef.current = 0;
      lastSpawnAtRef.current = 0;
      slicedCountRef.current = 0;
      localScoresRef.current = [0, 0, 0, 0];

      const effectiveSub = forcedMultiSub ?? multiSubMode;
      localPlayersRef.current =
        targetMode === 'multiplayer' && effectiveSub === 'local' ? localPlayersCount : 1;

      setMode(targetMode);
      modeRef.current = targetMode;
      setScore(0);
      setHearts(3);
      setCombo(0);
      setOverdrivePct(0);
      setOverdriveActive(false);
      setLocalScores([0, 0, 0, 0]);
      setSummaryInfo(null);

      const now = performance.now();
      if (targetMode === 'stages') {
        const launchStage = overrideStage ?? selectedStageRef.current;
        playingStageRef.current = launchStage;
        selectedStageRef.current = launchStage;
        const cfg = generateBladeStage(launchStage);
        matchEndTimeRef.current = cfg.durationSec;
        setClockSec(cfg.durationSec);
      } else if (targetMode === 'multiplayer') {
        matchEndTimeRef.current = 40;
        setClockSec(40);
      } else {
        matchEndTimeRef.current = 0;
        setClockSec(0);
      }

      if (targetMode === 'quickdraw') {
        quickDrawPhaseRef.current.times = [];
        setQuickDrawTimes([]);
        playStatusRef.current = 'playing';
        setPlayStatus('playing');
        scheduleQuickDrawRound(1);
      } else {
        playStatusRef.current = 'playing';
        setPlayStatus('playing');
        lastSpawnAtRef.current = now - 600;
      }

      if (targetMode === 'multiplayer' && effectiveSub === 'online') {
        setOnlineScores({});
      }
    },
    [clearQuickDrawTimers, localPlayersCount, multiSubMode, scheduleQuickDrawRound, stageProgress.selectedStage]
  );

  const startMatchRef = useRef(startMatch);
  useEffect(() => {
    startMatchRef.current = startMatch;
  }, [startMatch]);

  // Spawn wave of 3D flying targets
  const spawnWave = useCallback(
    (nowMs: number) => {
      const {w, h} = sizeRef.current;
      const activeMode = modeRef.current;
      const overdrive = nowMs < overdriveUntilRef.current;
      const cfg = generateBladeStage(playingStageRef.current || selectedStageRef.current);

      let minBurst = 1;
      let maxBurst = 3;
      let bombProb = 0.14;
      let gravScale = 1.0;

      if (activeMode === 'stages') {
        minBurst = cfg.burstMin;
        maxBurst = cfg.burstMax;
        bombProb = cfg.bombChance;
        gravScale = cfg.gravityScale;
      } else if (activeMode === 'endless') {
        const ramp = Math.min(1, elapsedSecRef.current / 95);
        minBurst = 1 + Math.floor(ramp * 2);
        maxBurst = 3 + Math.floor(ramp * 3);
        bombProb = 0.12 + ramp * 0.16;
        gravScale = 0.92 + ramp * 0.35;
      } else if (activeMode === 'multiplayer') {
        minBurst = localPlayersRef.current >= 3 ? 3 : 2;
        maxBurst = localPlayersRef.current >= 3 ? 6 : 4;
        bombProb = 0.16;
        gravScale = 0.95;
      }

      if (overdrive) {
        maxBurst += 2;
        bombProb *= 0.35;
      }

      const count = minBurst + Math.floor(Math.random() * (maxBurst - minBurst + 1));
      const g = Math.max(520, h * 1.15) * gravScale;
      const baseR = Math.max(29, Math.min(53, Math.min(w, h) * 0.082));

      for (let i = 0; i < count; i++) {
        const roll = Math.random();
        let kind: TargetKind = 'crown';
        if (roll < bombProb) {
          kind = 'bomb';
        } else if (roll < bombProb + 0.32) {
          kind = 'crown';
        } else if (roll < bombProb + 0.68) {
          kind = 'diamond';
        } else {
          kind = 'orb';
        }

        const spawnX = w * (0.14 + Math.random() * 0.72);
        const spawnY = h + baseR * 0.8 + i * 16;
        const targetPeakY = h * (0.18 + Math.random() * 0.28);
        const rise = spawnY - targetPeakY;
        const vy = -Math.sqrt(Math.max(12000, 2 * g * rise));

        // Aim horizontally gently toward courtyard center so items stay onscreen
        const aimX = w * (0.24 + Math.random() * 0.52);
        const flightTime = (2 * Math.abs(vy)) / g;
        const vx = ((aimX - spawnX) / Math.max(0.7, flightTime)) * (0.75 + Math.random() * 0.5);

        const gems: Array<'#EF4444' | '#10B981' | '#38BDF8'> = ['#EF4444', '#10B981', '#38BDF8'];

        targetsRef.current.push({
          id: nextIdRef.current++,
          kind,
          x: spawnX,
          y: spawnY,
          vx,
          vy,
          radius: kind === 'crown' ? baseR * 1.08 : baseR * 0.96,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 2.4,
          scale3d: 0.94 + Math.random() * 0.16,
          tiltPhase: Math.random() * Math.PI * 2,
          points: kind === 'diamond' ? 50 : kind === 'crown' ? 35 : kind === 'orb' ? 25 : 0,
          spawnedAt: nowMs,
          gemColor: gems[Math.floor(Math.random() * gems.length)],
        });
      }
    },
    [stageProgress.selectedStage]
  );

  // Main 60fps Canvas animation loop
  useEffect(() => {
    let rafId = 0;
    let lastFrameMs = performance.now();

    const step = (nowMs: number) => {
      const dtRaw = (nowMs - lastFrameMs) / 1000;
      lastFrameMs = nowMs;
      const dt = Math.min(0.05, Math.max(0.001, dtRaw));

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const {w, h, dpr} = sizeRef.current;

      // Update drifting cherry blossom petals even in menu/summary for alive showcase
      for (const petal of petalsRef.current) {
        petal.x += (petal.vx + Math.sin(nowMs * 0.0015 + petal.phase) * 14) * dt;
        petal.y += petal.vy * dt;
        petal.rot += petal.vRot * dt;
        if (petal.y > h + 16 || petal.x < -20) {
          petal.x = w * (0.2 + Math.random() * 0.95);
          petal.y = -12;
        }
      }

      const status = playStatusRef.current;
      const activeMode = modeRef.current;
      const overdriveNow = nowMs < overdriveUntilRef.current;
      const timeScale = overdriveNow ? 0.62 : 1.0;

      if (status === 'playing' && activeMode !== 'quickdraw') {
        elapsedSecRef.current += dt;

        // Countdown or count-up clock
        if (activeMode === 'stages' || activeMode === 'multiplayer') {
          const remaining = Math.max(0, matchEndTimeRef.current - elapsedSecRef.current);
          if (remaining <= 0) {
            finishMatch('time_up');
          }
        }

        // Spawn waves
        const cfg = generateBladeStage(playingStageRef.current || selectedStageRef.current);
        const interval =
          activeMode === 'stages'
            ? cfg.spawnIntervalMs
            : activeMode === 'endless'
              ? Math.max(580, 1280 - elapsedSecRef.current * 5.2)
              : 960;
        const effectiveInterval = overdriveNow ? interval * 0.62 : interval;

        if (nowMs - lastSpawnAtRef.current >= effectiveInterval) {
          lastSpawnAtRef.current = nowMs;
          spawnWave(nowMs);
        }

        // Decay overdrive bar slowly while active
        if (overdriveNow) {
          const remRatio = Math.max(0, (overdriveUntilRef.current - nowMs) / 7000);
          overdrivePctRef.current = remRatio * 100;
        }
      }

      if (status !== 'paused') {
        // Physics integration
        const cfg = generateBladeStage(playingStageRef.current || selectedStageRef.current);
        const gravScale = activeMode === 'stages' ? cfg.gravityScale : 1.0;
        const g = Math.max(520, h * 1.15) * gravScale * timeScale;

        const keptTargets: FlyingTarget[] = [];
        for (const t of targetsRef.current) {
          t.x += t.vx * dt * timeScale;
          t.y += t.vy * dt * timeScale;
          t.vy += g * dt;
          t.rot += t.vRot * dt * timeScale;

          // Keep while onscreen or rising from bottom
          if (t.y < h + t.radius * 2.6 || t.vy < 0) {
            keptTargets.push(t);
          }
        }
        targetsRef.current = keptTargets;

        // Halves physics
        const keptHalves: SlicedHalf[] = [];
        for (const half of halvesRef.current) {
          half.x += half.vx * dt;
          half.y += half.vy * dt;
          half.vy += g * 1.08 * dt;
          half.rot += half.vRot * dt;
          half.alpha = Math.max(0, half.alpha - dt * 0.72);
          if (half.alpha > 0.02 && half.y < h + half.radius * 2.5) {
            keptHalves.push(half);
          }
        }
        halvesRef.current = keptHalves;

        // Particles
        const keptParticles: BladeParticle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life >= p.maxLife) continue;
          if (p.shape === 'ring') {
            p.size += dt * 360;
          } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
            p.rot += p.vRot * dt;
          }
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
          keptParticles.push(p);
        }
        particlesRef.current = keptParticles;

        // Floating callouts
        const keptCallouts: FloatingCallout[] = [];
        for (const c of calloutsRef.current) {
          c.y += c.vy * dt;
          c.alpha -= dt * 0.92;
          if (c.alpha > 0.03) keptCallouts.push(c);
        }
        calloutsRef.current = keptCallouts;
      }

      // Prune expired trail points (>240ms for thick fluid slash arcs)
      trailsRef.current.forEach((entry, pid) => {
        entry.points = entry.points.filter((pt) => nowMs - pt.time <= 240);
        if (entry.points.length === 0) trailsRef.current.delete(pid);
      });

      // Screen shake offset
      const shakeOffset = {x: 0, y: 0};
      if (nowMs < shakeUntilRef.current) {
        const mag = shakeMagRef.current * ((shakeUntilRef.current - nowMs) / 360);
        shakeOffset.x = (Math.random() - 0.5) * mag * 2;
        shakeOffset.y = (Math.random() - 0.5) * mag * 2;
      }

      // Sync React HUD at ~15fps when playing
      if (status === 'playing' && nowMs - lastHudSyncRef.current > 65) {
        lastHudSyncRef.current = nowMs;
        setScore(scoreRef.current);
        setHearts(heartsRef.current);
        setCombo(comboRef.current);
        setOverdrivePct(Math.round(overdrivePctRef.current));
        setOverdriveActive(overdriveNow);
        if (activeMode === 'stages' || activeMode === 'multiplayer') {
          setClockSec(Math.ceil(Math.max(0, matchEndTimeRef.current - elapsedSecRef.current)));
        } else {
          setClockSec(Math.floor(elapsedSecRef.current));
        }
        if (localPlayersRef.current > 1) {
          setLocalScores([...localScoresRef.current]);
        }
      }

      if (ctx) {
        renderBladeScene({
          ctx,
          width: w,
          height: h,
          dpr,
          nowMs,
          targets: targetsRef.current,
          halves: halvesRef.current,
          particles: particlesRef.current,
          callouts: calloutsRef.current,
          petals: petalsRef.current,
          trails: trailsRef.current,
          skin: BLADE_SKINS[profile.equippedSkin],
          overdriveActive: overdriveNow,
          shakeOffset,
          localPlayers: localPlayersRef.current,
          quickDrawState:
            activeMode === 'quickdraw' && status === 'playing'
              ? {
                  phase: quickDrawPhaseRef.current.phase,
                  lastMs: quickDrawPhaseRef.current.lastMs,
                  falseStart: quickDrawPhaseRef.current.falseStart,
                  isAr,
                }
              : null,
          playerColors: MULTIPLAYER_BLADE_COLORS,
        });
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishMatch, isAr, profile.equippedSkin, spawnWave, stageProgress.selectedStage]);

  // Periodic online score sync during online multiplayer duel
  useEffect(() => {
    if (
      playStatus !== 'playing' ||
      mode !== 'multiplayer' ||
      multiSubMode !== 'online' ||
      onlineRoom.status !== 'in_room'
    ) {
      return;
    }
    const id = window.setInterval(() => {
      onlineRoom.sendMessage({
        kind: 'score_update',
        senderId: onlineRoom.clientId,
        name: onlineRoom.playerName,
        score: scoreRef.current,
        combo: comboRef.current,
        bestMs: liveMs,
        finished: false,
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [liveMs, mode, multiSubMode, onlineRoom, playStatus]);

  // Determine seat index from pointer coordinate in local 2-4P mode
  const getSeatForPosition = (x: number, y: number): number => {
    const pCount = localPlayersRef.current;
    if (pCount <= 1) return 0;
    const {w, h} = sizeRef.current;
    if (pCount === 2) {
      return x < w * 0.5 ? 0 : 1;
    }
    const col = x < w * 0.5 ? 0 : 1;
    const row = y < h * 0.52 ? 0 : 1;
    const idx = row * 2 + col;
    return Math.min(pCount - 1, idx);
  };

  // Handle slicing against all active flying targets
  const processSliceSegment = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    seatIndex: number,
    nowMs: number
  ) => {
    const dx = bx - ax;
    const dy = by - ay;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 4) return;

    const sliceAngle = Math.atan2(dy, dx);
    const nx = -Math.sin(sliceAngle);
    const ny = Math.cos(sliceAngle);
    const skin = BLADE_SKINS[profile.equippedSkin];
    const overdriveNow = nowMs < overdriveUntilRef.current;

    const survivors: FlyingTarget[] = [];
    let hitsThisMove = 0;

    for (const t of targetsRef.current) {
      const hitRadius = t.radius * (t.kind === 'bomb' ? 0.84 : 1.15);
      const distSq = pointToSegmentDistSq(t.x, t.y, ax, ay, bx, by);
      if (distSq > hitRadius * hitRadius) {
        survivors.push(t);
        continue;
      }

      // Hit!
      if (t.kind === 'bomb') {
        playBombExplosion(mutedRef.current);
        comboRef.current = 0;
        heartsRef.current = Math.max(0, heartsRef.current - 1);
        setHearts(heartsRef.current);
        shakeUntilRef.current = nowMs + 360;
        shakeMagRef.current = 12;

        // Explosion particles & shockwave ring
        particlesRef.current.push({
          x: t.x,
          y: t.y,
          vx: 0,
          vy: 0,
          size: t.radius * 0.7,
          color: '#EF4444',
          alpha: 1,
          life: 0,
          maxLife: 0.42,
          shape: 'ring',
          rot: 0,
          vRot: 0,
        });
        for (let i = 0; i < 18; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 110 + Math.random() * 260;
          particlesRef.current.push({
            x: t.x,
            y: t.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            size: 3 + Math.random() * 4,
            color: i % 2 === 0 ? '#EF4444' : '#F97316',
            alpha: 1,
            life: 0,
            maxLife: 0.55,
            shape: 'spark',
            rot: 0,
            vRot: 0,
          });
        }
        calloutsRef.current.push({
          id: nextIdRef.current++,
          x: t.x,
          y: t.y - 12,
          vy: -45,
          text: isAr ? '💥 قنبلة! -❤️' : '💥 BOMB! -❤️',
          color: '#FCA5A5',
          alpha: 1,
          scale: 1.1,
        });

        if (heartsRef.current <= 0 && modeRef.current !== 'multiplayer') {
          targetsRef.current = [];
          finishMatch('no_hearts');
          return;
        }
        continue;
      }

      // Valid jewel / crown / orb sliced!
      hitsThisMove++;
      slicedCountRef.current += 1;

      if (t.kind === 'crown') playCrownSlice(mutedRef.current);
      else if (t.kind === 'diamond') playCrystalShatter(mutedRef.current);
      else playOrbSlice(mutedRef.current);

      // Update live slice latency ms readout cleanly
      const reactMs = Math.max(85, Math.min(485, Math.round(nowMs - t.spawnedAt)));
      setLiveMs(reactMs);

      // Spawn two cleanly separated rotating sliced halves
      const pushSpeed = 125;
      halvesRef.current.push(
        {
          kind: t.kind,
          x: t.x + nx * 6,
          y: t.y + ny * 6,
          vx: t.vx + nx * pushSpeed,
          vy: Math.min(t.vy, -60) + ny * pushSpeed,
          radius: t.radius,
          rot: t.rot,
          vRot: -3.2,
          sliceAngle,
          side: -1,
          alpha: 1,
          gemColor: t.gemColor,
        },
        {
          kind: t.kind,
          x: t.x - nx * 6,
          y: t.y - ny * 6,
          vx: t.vx - nx * pushSpeed,
          vy: Math.min(t.vy, -60) - ny * pushSpeed,
          radius: t.radius,
          rot: t.rot,
          vRot: 3.2,
          sliceAngle,
          side: 1,
          alpha: 1,
          gemColor: t.gemColor,
        }
      );

      // Crystalline shards & fiery katana sparks
      const shardColor =
        t.kind === 'diamond' ? '#BAE6FD' : t.kind === 'orb' ? '#67E8F9' : '#FDE047';
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 95 + Math.random() * 240;
        particlesRef.current.push({
          x: t.x,
          y: t.y,
          vx: Math.cos(ang) * spd + dx * 2,
          vy: Math.sin(ang) * spd - 65,
          size: i % 2 === 0 ? 4 + Math.random() * 4 : 2.5 + Math.random() * 2.5,
          color: i % 3 === 0 ? skin.sparkColor : shardColor,
          alpha: 1,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.25,
          shape: i % 2 === 0 ? 'shard' : 'spark',
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
        });
      }

      // Score & combo increment
      comboRef.current += 1;
      window.clearTimeout(comboResetTimerRef.current);
      comboResetTimerRef.current = window.setTimeout(() => {
        comboRef.current = 0;
        setCombo(0);
      }, 950);

      const comboMult = Math.min(5, 1 + Math.floor(comboRef.current / 3) * 0.5);
      const overdriveMult = overdriveNow ? 2 : 1;
      const gained = Math.round(t.points * comboMult * overdriveMult);
      scoreRef.current += gained;
      if (localPlayersRef.current > 1) {
        localScoresRef.current[seatIndex] = (localScoresRef.current[seatIndex] || 0) + gained;
      }

      // Overdrive meter charge
      if (!overdriveNow) {
        overdrivePctRef.current = Math.min(100, overdrivePctRef.current + 9 + comboRef.current * 1.4);
        if (overdrivePctRef.current >= 100) {
          overdriveUntilRef.current = nowMs + 7000;
          playOverdriveActivate(mutedRef.current);
          shakeUntilRef.current = nowMs + 220;
          shakeMagRef.current = 5;
          calloutsRef.current.push({
            id: nextIdRef.current++,
            x: sizeRef.current.w * 0.5,
            y: sizeRef.current.h * 0.34,
            vy: -26,
            text: isAr ? '⚡ تفعيل OVERDRIVE x2!' : '⚡ OVERDRIVE x2 ACTIVATED!',
            color: '#FDE047',
            alpha: 1,
            scale: 1.25,
          });
        }
      }

      calloutsRef.current.push({
        id: nextIdRef.current++,
        x: t.x,
        y: t.y - 10,
        vy: -55,
        text: `+${gained}`,
        subtext: comboRef.current >= 3 ? `x${comboRef.current} COMBO!` : undefined,
        color: overdriveNow ? '#FDE047' : t.kind === 'diamond' ? '#7DD3FC' : '#FBBF24',
        alpha: 1,
        scale: comboRef.current >= 4 ? 1.15 : 1,
      });
    }

    if (hitsThisMove >= 2) {
      playComboChime(mutedRef.current, comboRef.current);
    }

    targetsRef.current = survivors;
  };

  // Pointer handlers on canvas (supports multi-touch iPad 2–4P + mouse desktop)
  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (playStatusRef.current !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const {x, y} = getLocalCoords(e);
    const nowMs = performance.now();

    // Quick-draw millisecond test mode
    if (modeRef.current === 'quickdraw') {
      const qd = quickDrawPhaseRef.current;
      if (qd.phase === 'ready') {
        clearQuickDrawTimers();
        qd.phase = 'result';
        qd.falseStart = true;
        playBombExplosion(mutedRef.current);
        qd.timerId = window.setTimeout(() => {
          scheduleQuickDrawRound(qd.round);
        }, 1250);
        return;
      }
      if (qd.phase === 'go') {
        const ms = Math.max(85, Math.round(nowMs - qd.goAtMs));
        qd.phase = 'result';
        qd.lastMs = ms;
        qd.falseStart = false;
        qd.times = [...qd.times, ms];
        setLiveMs(ms);
        setQuickDrawTimes(qd.times);
        scoreRef.current += Math.max(100, 650 - ms);
        setScore(scoreRef.current);
        playCrownSlice(mutedRef.current);

        // Draw slash arc across target ring
        const seatIndex = 0;
        trailsRef.current.set(e.pointerId, {
          seatIndex,
          points: [
            {x: x - 75, y: y + 48, time: nowMs, speed: 1},
            {x, y, time: nowMs, speed: 1},
            {x: x + 75, y: y - 48, time: nowMs, speed: 1},
          ],
        });

        if (qd.round >= 5) {
          qd.timerId = window.setTimeout(() => finishMatch('quickdraw_done'), 900);
        } else {
          qd.timerId = window.setTimeout(() => scheduleQuickDrawRound(qd.round + 1), 1050);
        }
      }
      return;
    }

    const seatIndex = getSeatForPosition(x, y);
    trailsRef.current.set(e.pointerId, {
      seatIndex,
      points: [{x, y, time: nowMs, speed: 0}],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (playStatusRef.current !== 'playing') return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;

    const entry = trailsRef.current.get(e.pointerId);
    if (!entry) return;

    const {x, y} = getLocalCoords(e);
    const nowMs = performance.now();
    const prev = entry.points[entry.points.length - 1];
    if (!prev) return;

    const dist = Math.hypot(x - prev.x, y - prev.y);
    if (dist < 3) return;

    if (dist > 28) {
      playKatanaSwish(mutedRef.current, Math.min(2, dist / 60));
    }

    if (modeRef.current !== 'quickdraw') {
      processSliceSegment(prev.x, prev.y, x, y, entry.seatIndex, nowMs);
    }

    entry.points.push({x, y, time: nowMs, speed: dist});
    if (entry.points.length > 24) {
      entry.points.shift();
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleBuyOrEquipSkin = (id: BladeSkinId) => {
    const skin = BLADE_SKINS[id];
    if (profile.ownedSkins.includes(id)) {
      setProfile((prev) => ({...prev, equippedSkin: id}));
      return;
    }
    if (profile.coins < skin.cost) return;
    playArmoryUnlock(effectiveMuted);
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins - skin.cost,
      ownedSkins: [...prev.ownedSkins, id],
      equippedSkin: id,
    }));
  };

  const copyOnlineInvite = () => {
    if (!onlineRoom.roomCode) return;
    const url = buildDirectInviteUrl('reaction', onlineRoom.roomCode);
    void navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const togglePause = useCallback(() => {
    if (playStatusRef.current === 'playing') {
      playStatusRef.current = 'paused';
      setPlayStatus('paused');
    } else if (playStatusRef.current === 'paused') {
      playStatusRef.current = 'playing';
      setPlayStatus('playing');
    }
  }, []);

  useEffect(() => {
    const autoPause = () => {
      if (playStatusRef.current === 'playing') {
        playStatusRef.current = 'paused';
        setPlayStatus('paused');
      }
      trailsRef.current.clear();
    };
    const onVisibility = () => {
      if (document.hidden) autoPause();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (playStatusRef.current === 'playing' || playStatusRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
      }
    };
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [togglePause]);

  const wrapperClass = isFullscreen
    ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x overflow-hidden bg-[#040711] select-none'
    : 'relative h-[74dvh] min-h-[580px] w-full overflow-hidden rounded-3xl border border-amber-400/45 bg-[#040711] shadow-[0_24px_70px_-20px_rgba(245,158,11,0.35)] select-none';

  const onlineLeaderboard = useMemo(() => {
    const entries: OnlineScoreEntry[] = [
      {
        id: onlineRoom.clientId,
        name: onlineRoom.playerName,
        score,
        combo,
        bestMs: liveMs,
        finished: playStatus === 'summary',
      },
      ...Object.values(onlineScores),
    ];
    entries.sort((a, b) => b.score - a.score);
    return entries;
  }, [combo, liveMs, onlineRoom.clientId, onlineRoom.playerName, onlineScores, playStatus, score]);

  return (
    <div
      ref={rootRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={wrapperClass}
    >
      <BladeArmoryModal
        open={showArmory}
        isAr={isAr}
        profile={profile}
        onClose={() => setShowArmory(false)}
        onBuyOrEquipSkin={handleBuyOrEquipSkin}
      />

      {/* Full-Bleed 60fps Moonlit Courtyard Canvas */}
      <div ref={stageWrapRef} className="relative h-full w-full">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          className="block h-full w-full touch-none cursor-crosshair"
        />

        {/* ── LUXURY GOLD & OBSIDIAN TOP HUD (LTR pinned so Fullscreen is always Top-Left) ── */}
        <header
          dir="ltr"
          className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 px-2.5 pt-2.5 sm:px-5 sm:pt-3.5"
        >
          {/* Left HUD: Prominent Fullscreen Toggle + Sun Crest + 3 Golden Hearts + Glowing Combo Badge */}
          <div className="pointer-events-auto flex flex-col items-start gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
              <UnifiedFullscreenButton
                lang={lang}
                isFullscreen={isFullscreen}
                mode={fs.mode}
                supportsNative={fs.supportsNative}
                onClick={() => void fs.toggle()}
                variant="gold"
                className="h-10 px-3.5 text-xs sm:h-11 sm:px-4 sm:text-sm"
              />
              <DeepLinkShareButton
                lang={lang}
                gameId="reaction"
                roomCode={onlineRoom.roomCode}
                compact
                variant="gold"
                className="h-10 w-10 sm:h-11 sm:w-11"
              />
            </div>

            {playStatus !== 'menu' && (
              <div className="flex flex-col items-start gap-1.5">
                <div className="flex items-center gap-2 rounded-2xl border border-amber-400/60 bg-[#090d16]/95 px-2.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.75)] backdrop-blur-md">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 text-slate-950 shadow-sm sm:h-8 sm:w-8">
                    <Sun className="h-4 w-4" />
                  </div>

                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map((i) => {
                      const active = i < hearts;
                      return (
                        <Heart
                          key={i}
                          className={`h-4 w-4 transition-all sm:h-5 sm:w-5 ${
                            active
                              ? 'fill-amber-400 text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                              : 'fill-slate-800/80 text-slate-700 opacity-50'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {combo >= 2 && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-cyan-300/85 bg-[#041824]/95 px-3 py-0.5 text-xs font-black italic tracking-wide text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.55)] sm:text-sm">
                    <span>{`x${combo} COMBO!`}</span>
                  </div>
                )}

                {mode === 'quickdraw' && playStatus === 'playing' && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/60 bg-[#090d16]/95 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                    <span>{isAr ? `الجولة ${quickDrawRound}/5` : `Round ${quickDrawRound}/5`}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Center HUD: Ornate Crown Score Banner + Title + Timer (hidden behind menu for clarity) */}
          {playStatus !== 'menu' && (
            <div className="flex flex-col items-center">
              <div className="relative flex flex-col items-center rounded-2xl border-2 border-amber-400/65 bg-[#090d16]/95 px-4 py-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.8)] backdrop-blur-md sm:px-7 sm:py-2">
                <div className="-mt-3.5 mb-0.5 flex h-5 w-7 items-center justify-center rounded-md border border-amber-300/70 bg-amber-400 text-slate-950 shadow">
                  <Crown className="h-3.5 w-3.5" />
                </div>

                <div className="font-mono text-xl font-black leading-none tracking-tight text-amber-100 tabular-nums drop-shadow sm:text-3xl">
                  {score.toLocaleString()}
                </div>

                <div className="mt-0.5 whitespace-nowrap text-[9px] font-extrabold tracking-wide text-amber-200/90 sm:text-[11px]">
                  {isAr ? 'تحدي السيوف 3D · ROYAL BLADE 3D' : 'ROYAL BLADE 3D · تحدي السيوف'}
                </div>

                <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] font-bold text-slate-200 tabular-nums sm:text-xs">
                  <Clock className="h-3 w-3 text-amber-300" />
                  <span>{formatClock(clockSec)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Right HUD: Speed ms Badge + Pause + Mute */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            {playStatus !== 'menu' && (
              <div className="hidden items-center gap-1 rounded-xl border border-amber-400/55 bg-[#090d16]/95 px-2.5 py-2 font-mono text-xs font-extrabold tabular-nums text-amber-200 shadow-lg backdrop-blur-md sm:inline-flex">
                <Zap className="h-3.5 w-3.5 text-amber-300" />
                <span>{`${liveMs}ms`}</span>
              </div>
            )}

            {playStatus === 'playing' || playStatus === 'paused' ? (
              <button
                type="button"
                onClick={togglePause}
                aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/60 bg-[#090d16]/95 text-amber-100 shadow-lg transition hover:border-amber-300 hover:bg-slate-800 sm:h-11 sm:w-11"
              >
                {playStatus === 'paused' ? (
                  <Play className="h-4 w-4 fill-current" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={effectiveMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/60 bg-[#090d16]/95 text-amber-100 shadow-lg transition hover:border-amber-300 hover:bg-slate-800 sm:h-11 sm:w-11"
            >
              {effectiveMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Local 2–4P Live Corner Score Badges */}
        {playStatus === 'playing' && mode === 'multiplayer' && multiSubMode === 'local' && (
          <div className="pointer-events-none absolute inset-x-3 top-24 z-10 flex flex-wrap justify-between gap-2">
            {Array.from({length: localPlayersCount}, (_, idx) => {
              const col = MULTIPLAYER_BLADE_COLORS[idx];
              return (
                <div
                  key={idx}
                  style={{borderColor: col.border}}
                  className="rounded-xl border bg-slate-950/80 px-3 py-1 font-mono text-xs font-black text-white backdrop-blur"
                >
                  <span style={{color: col.text}}>
                    {isAr ? `لاعب ${idx + 1}: ` : `P${idx + 1}: `}
                  </span>
                  <span className="tabular-nums">{(localScores[idx] || 0).toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Online Live Leaderboard Ribbon */}
        {playStatus === 'playing' &&
          mode === 'multiplayer' &&
          multiSubMode === 'online' &&
          onlineRoom.status === 'in_room' && (
            <div className="pointer-events-none absolute start-3 top-24 z-20 flex flex-col gap-1.5">
              {onlineLeaderboard.slice(0, 4).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-slate-100 backdrop-blur"
                >
                  <span className="text-amber-300">{`#${idx + 1}`}</span>
                  <span className="max-w-[90px] truncate">{entry.name}</span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}

        {onlineEmoteBanner && (
          <div className="pointer-events-none absolute left-1/2 top-28 z-30 -translate-x-1/2 rounded-full border border-amber-300/60 bg-slate-950/90 px-4 py-1 text-xs font-black text-amber-200 shadow-lg">
            {onlineEmoteBanner}
          </div>
        )}

        {/* Bottom Centered Golden OVERDRIVE Bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center px-4 pb-[env(safe-area-inset-bottom,0px)]">
          <div className="flex w-full max-w-xs flex-col items-center gap-1 sm:max-w-sm">
            <div className="flex items-center gap-2 text-[11px] font-black tracking-[0.2em] text-amber-100 drop-shadow sm:text-xs">
              <span>{overdriveActive ? (isAr ? '⚡ OVERDRIVE x2 مشتعل!' : '⚡ OVERDRIVE x2 ACTIVE!') : 'OVERDRIVE'}</span>
              <span className="font-mono text-[10px] text-amber-300 tabular-nums">{`${overdrivePct}%`}</span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full border border-amber-300/70 bg-[#080E1C]/90 p-0.5 shadow-[0_0_20px_rgba(251,191,36,0.3)] backdrop-blur-md">
              <div
                style={{width: `${Math.max(4, overdrivePct)}%`}}
                className={`h-full rounded-full transition-all duration-150 ${
                  overdriveActive
                    ? 'animate-pulse bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-300 shadow-[0_0_16px_rgba(253,224,71,0.9)]'
                    : 'bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200'
                }`}
              />
            </div>
          </div>
        </div>

        {/* ── LAUNCH MENU OVERLAY (4 Modes + Armory + Online Rooms) ── */}
        {playStatus === 'menu' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1120]/88 p-3 pt-16 backdrop-blur-md sm:p-5 sm:pt-20">
            <div className="flex max-h-[82dvh] w-full max-w-2xl flex-col gap-3.5 overflow-y-auto rounded-3xl border-2 border-[#1E293B] bg-[#0B1120] p-4 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.92)] sm:p-6">
              {/* Top Branding Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#151F32] text-[#F59E0B]">
                    <Swords className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-amber-50 sm:text-xl">
                      {isAr ? 'تحدي السيوف والجواهر 3D' : 'Royal Blade & Reflex 3D'}
                    </h3>
                    <p className="text-[11px] text-slate-400 sm:text-xs">
                      {isAr
                        ? 'قطّع التيجان والألماس تحت ضوء القمر · تفادَ القنابل وفعّل Overdrive!'
                        : 'Slice 3D crowns, diamonds & energy orbs under the moon · Dodge spiked bombs!'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowArmory(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/55 bg-amber-500/15 px-3 text-xs font-black text-amber-200 transition hover:bg-amber-500/25"
                  >
                    <Coins className="h-3.5 w-3.5 text-amber-300" />
                    <span>{profile.coins}</span>
                    <span>· {isAr ? 'متجر السيوف' : 'Armory'}</span>
                  </button>
                </div>
              </div>

              {/* 4 Mode Tabs */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    {
                      id: 'stages',
                      icon: Crown,
                      labelAr: '100 مرحلة سيوف',
                      labelEn: '100 Stages',
                    },
                    {
                      id: 'quickdraw',
                      icon: Zap,
                      labelAr: 'البرق (ms)',
                      labelEn: 'Quick-Draw ms',
                    },
                    {
                      id: 'endless',
                      icon: Flame,
                      labelAr: 'البقاء اللانهائي',
                      labelEn: 'Endless',
                    },
                    {
                      id: 'multiplayer',
                      icon: Users,
                      labelAr: '2-4 لاعبين',
                      labelEn: '2–4 Players',
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = mode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMode(item.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-xs font-extrabold transition ${
                        active
                          ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B1120] shadow-lg shadow-[#F59E0B]/20'
                          : 'border-[#1E293B] bg-[#151F32] text-slate-300 hover:border-[#F59E0B]/50 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mode Details & Config */}
              {mode === 'stages' && (
                <div className="space-y-2.5 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-amber-200 sm:text-sm">
                        {isAr ? stageConfig.titleAr : stageConfig.titleEn}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {isAr
                          ? `الهدف: ${stageConfig.targetScore.toLocaleString()} نقطة في ${stageConfig.durationSec} ثانية`
                          : `Target: ${stageConfig.targetScore.toLocaleString()} pts in ${stageConfig.durationSec}s`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStageMap((s) => !s)}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-amber-200 hover:border-amber-400/50"
                    >
                      {showStageMap
                        ? isAr
                          ? 'إخفاء المراحل'
                          : 'Hide Stages'
                        : isAr
                          ? `خريطة الـ 100 مرحلة (${stageProgress.unlockedStage}/100)`
                          : `100-Stage Map (${stageProgress.unlockedStage}/100)`}
                    </button>
                  </div>

                  {showStageMap && (
                    <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto pt-1 sm:grid-cols-10">
                      {Array.from({length: 100}, (_, idx) => idx + 1).map((num) => {
                        const unlocked = num <= stageProgress.unlockedStage;
                        const selected = num === stageProgress.selectedStage;
                        const stars = stageProgress.starsByStage[num] || 0;
                        return (
                          <button
                            key={num}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => {
                              setStageProgress((prev) => ({...prev, selectedStage: num}));
                              setShowStageMap(false);
                            }}
                            className={`flex flex-col items-center justify-center rounded-xl border py-1 text-[11px] font-black transition ${
                              selected
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : unlocked
                                  ? 'border-slate-700 bg-slate-900 text-slate-100 hover:border-amber-400/50'
                                  : 'cursor-not-allowed border-slate-800 bg-slate-950/50 text-slate-600'
                            }`}
                          >
                            <span>{num}</span>
                            {stars > 0 && (
                              <span className="text-[9px] text-amber-300">
                                {'★'.repeat(stars)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {mode === 'quickdraw' && (
                <div className="space-y-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-cyan-200 sm:text-sm">
                      {isAr
                        ? '⚡ اختبار البرق بالملي ثانية (5 جولات ساموراي)'
                        : '⚡ Lightning Quick-Draw (5 Samurai Rounds)'}
                    </span>
                    {profile.bestQuickDrawMs !== null && (
                      <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                        {isAr ? `الأسرع: ${profile.bestQuickDrawMs}ms` : `Best: ${profile.bestQuickDrawMs}ms`}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {isAr
                      ? 'انتظر إشارة النصل المضيء «اسحب الآن!» ثم اسحب أو اضغط فوراً لقياس سرعتك الدقيقة بالملي ثانية.'
                      : 'Hold still until the glowing blade ring flashes "STRIKE NOW!", then swipe immediately to measure exact ms reaction.'}
                  </p>
                </div>
              )}

              {mode === 'endless' && (
                <div className="space-y-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-orange-200 sm:text-sm">
                      {isAr ? '🔥 وضع البقاء اللانهائي المتصاعد' : '🔥 Endless Survival & Frenzy'}
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                      {isAr
                        ? `أعلى نتيجة: ${profile.bestEndlessScore.toLocaleString()}`
                        : `Best: ${profile.bestEndlessScore.toLocaleString()}`}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {isAr
                      ? 'موجات لا تتوقف تزداد سرعةً مع الوقت. لديك 3 قلوب ذهبية — املأ شريط OVERDRIVE لمضاعفة النقاط!'
                      : 'Nonstop escalating waves with 3 golden hearts. Fill OVERDRIVE for 2x Golden Slow-Mo Frenzy!'}
                  </p>
                </div>
              )}

              {mode === 'multiplayer' && (
                <div className="space-y-3 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setMultiSubMode('local')}
                      className={`flex-1 rounded-xl border py-2 text-xs font-black transition ${
                        multiSubMode === 'local'
                          ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {isAr ? '📱 محلي (شاشة مقسومة)' : '📱 Local Split-Screen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMultiSubMode('online')}
                      className={`flex-1 rounded-xl border py-2 text-xs font-black transition ${
                        multiSubMode === 'online'
                          ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <Wifi className="me-1 inline h-3.5 w-3.5" />
                      {isAr ? 'أونلاين مع الأصدقاء' : 'Online Rooms'}
                    </button>
                  </div>

                  {multiSubMode === 'local' ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-300">
                        {isAr ? 'عدد اللاعبين على نفس الشاشة:' : 'Players on this screen:'}
                      </span>
                      <div className="flex gap-1.5">
                        {([2, 3, 4] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setLocalPlayersCount(cnt)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                              localPlayersCount === cnt
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-slate-700 bg-slate-900 text-slate-300'
                            }`}
                          >
                            {`${cnt}P`}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {!onlineRoom.roomCode ? (
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => onlineRoom.createRoom()}
                            className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3 py-2 text-xs font-black text-slate-950"
                          >
                            {isAr ? 'إنشاء غرفة تحدي' : 'Create Challenge Room'}
                          </button>
                          <div className="flex flex-1 gap-1.5">
                            <input
                              type="text"
                              value={joinCodeInput}
                              onChange={(e) => setJoinCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                              placeholder={isAr ? 'رمز 4 أرقام' : '4-digit code'}
                              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                            />
                            <button
                              type="button"
                              onClick={() => onlineRoom.joinRoom(joinCodeInput)}
                              className="rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-3 py-2 text-xs font-black text-cyan-100"
                            >
                              {isAr ? 'دخول' : 'Join'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/40 bg-slate-900 px-3 py-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-slate-400">{isAr ? 'الرمز:' : 'Code:'}</span>
                              <span className="font-mono text-sm font-black tracking-widest text-cyan-300">
                                {onlineRoom.roomCode}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {`(${onlineRoom.peers.length}/4)`}
                              </span>
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={copyOnlineInvite}
                                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200"
                              >
                                {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                {copiedCode ? (isAr ? 'نُسخ' : 'Copied') : isAr ? 'رابط الدعوة' : 'Invite'}
                              </button>
                              <button
                                type="button"
                                onClick={onlineRoom.leaveRoom}
                                className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-200"
                              >
                                {isAr ? 'خروج' : 'Leave'}
                              </button>
                            </div>
                          </div>

                          {onlineRoom.peers.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {onlineRoom.peers.map((p) => (
                                <span
                                  key={p.clientId}
                                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-slate-200"
                                >
                                  {p.isHost ? `👑 ${p.name}` : p.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {onlineRoom.error && (
                        <p className="text-[11px] text-rose-300">{onlineRoom.error}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Primary Launch CTA Row */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      mode === 'multiplayer' &&
                      multiSubMode === 'online' &&
                      onlineRoom.status === 'in_room' &&
                      onlineRoom.isHost
                    ) {
                      onlineRoom.sendMessage({
                        kind: 'start_duel',
                        seed: Math.floor(Math.random() * 100000),
                        durationSec: 40,
                        peers: onlineRoom.peers,
                      });
                    }
                    startMatch(mode);
                  }}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] px-5 text-sm font-black text-[#0B1120] shadow-[0_8px_30px_rgba(245,158,11,0.35)] transition active:scale-[0.98]"
                >
                  <Swords className="h-5 w-5" />
                  <span>
                    {mode === 'stages'
                      ? isAr
                        ? `⚔️ ابدأ المرحلة ${stageProgress.selectedStage}`
                        : `⚔️ Start Stage ${stageProgress.selectedStage}`
                      : mode === 'quickdraw'
                        ? isAr
                          ? 'ابدأ اختبار البرق (ms)'
                          : 'Start Quick-Draw Test'
                        : mode === 'endless'
                          ? isAr
                            ? 'ابدأ التحدي اللانهائي'
                            : 'Start Endless Survival'
                          : isAr
                            ? 'ابدأ المبارزة الآن'
                            : 'Start Duel Now'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── PAUSE OVERLAY ── */}
        {playStatus === 'paused' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1120]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
              <h4 className="text-xl font-black text-amber-100">
                {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}
              </h4>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isAr ? 'متابعة' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startMatch(mode)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#0B1120] text-xs font-bold text-slate-200 hover:border-slate-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة الجولة' : 'Restart'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playStatusRef.current = 'menu';
                    setPlayStatus('menu');
                  }}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-[#1E293B] bg-[#0B1120] text-xs font-bold text-[#F59E0B] hover:border-[#F59E0B]/50"
                >
                  <span>{isAr ? 'القائمة الرئيسية' : 'Main Menu'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MATCH SUMMARY / VICTORY OVERLAY ── */}
        {playStatus === 'summary' && summaryInfo && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1120]/88 p-4 backdrop-blur-md">
            <div className="w-full max-w-md space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-5 text-center shadow-[0_24px_80px_rgba(0,0,0,0.92)] sm:p-6">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#0B1120] text-[#F59E0B]">
                <Trophy className="h-7 w-7" />
              </div>

              {summaryInfo.stars > 0 && (
                <div className="flex items-center justify-center gap-1.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-6 w-6 ${
                        s <= summaryInfo.stars
                          ? 'fill-amber-300 text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}

              <div className="space-y-1">
                <h3 className="text-xl font-black text-amber-50">
                  {isAr ? summaryInfo.headlineAr : summaryInfo.headlineEn}
                </h3>
                <p className="text-xs font-medium text-slate-200 sm:text-sm">
                  {isAr ? summaryInfo.subAr : summaryInfo.subEn}
                </p>
              </div>

              <div className="flex items-center justify-center gap-4 rounded-2xl border border-amber-500/25 bg-[#05080F] px-4 py-2.5 text-xs font-bold">
                <div className="text-amber-300">
                  <Coins className="me-1 inline h-4 w-4" />
                  {`+${summaryInfo.coinsEarned}`}
                </div>
                {mode === 'quickdraw' && quickDrawTimes.length > 0 && (
                  <div className="font-mono text-cyan-300 tabular-nums">
                    {quickDrawTimes.map((t) => `${t}ms`).join(' · ')}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {mode === 'stages' &&
                  summaryInfo.won &&
                  typeof summaryInfo.completedStage === 'number' &&
                  summaryInfo.completedStage < 100 && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetNext =
                          summaryInfo.nextStage ?? Math.min(100, (summaryInfo.completedStage ?? 1) + 1);
                        selectedStageRef.current = targetNext;
                        setStageProgress((prev) => {
                          const updated: BladeStageProgress = {
                            ...prev,
                            unlockedStage: Math.min(100, Math.max(prev.unlockedStage, targetNext)),
                            selectedStage: targetNext,
                          };
                          saveBladeStages(updated);
                          return updated;
                        });
                        startMatch('stages', undefined, targetNext);
                      }}
                      className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] px-4 text-sm font-black text-[#0B1120] shadow-lg shadow-[#F59E0B]/25 transition"
                    >
                      <Swords className="h-4 w-4" />
                      <span>
                        {isAr
                          ? `ابدأ المرحلة ${summaryInfo.nextStage ?? summaryInfo.completedStage + 1}`
                          : `Start Stage ${summaryInfo.nextStage ?? summaryInfo.completedStage + 1}`}
                      </span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() =>
                    mode === 'stages' && typeof summaryInfo.completedStage === 'number'
                      ? startMatch('stages', undefined, summaryInfo.completedStage)
                      : startMatch(mode)
                  }
                  className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-amber-400/50 bg-amber-500/20 px-4 text-xs font-black text-amber-100 hover:bg-amber-500/30"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>
                    {mode === 'stages' && typeof summaryInfo.completedStage === 'number'
                      ? isAr
                        ? `إعادة المرحلة ${summaryInfo.completedStage}`
                        : `Replay Stage ${summaryInfo.completedStage}`
                      : isAr
                        ? 'العب مجدداً'
                        : 'Play Again'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playStatusRef.current = 'menu';
                    setPlayStatus('menu');
                  }}
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 px-4 text-xs font-bold text-slate-200 hover:bg-slate-800"
                >
                  {isAr ? 'القائمة' : 'Menu'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
