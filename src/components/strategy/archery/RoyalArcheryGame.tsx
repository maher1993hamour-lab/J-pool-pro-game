import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Coins,
  Copy,
  Crosshair,
  Globe,
  Grid3X3,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type {Language} from '../../../types';
import {useGameExit} from '../../campaign/GameExitContext';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {CopyInviteLinkButton} from '../../CopyInviteLinkButton';
import {HowToPlayModal} from '../HowToPlayModal';
import {ArcheryArmoryModal} from './ArcheryArmoryModal';
import {
  playArcheryArmoryUnlock,
  playArcheryTimerTick,
  playBowDrawTension,
  playBowReleaseTwang,
  playBulletTimeWhoosh,
  playCrowdCheer,
  playDartThrowWhoosh,
  playMissSwoosh,
  playTargetImpactThud,
} from './archeryAudio';
import {
  computeAiShot,
  computeGravityDrop,
  computeWindDrift,
  DARTS_BOARD_OUTER_RADIUS_M,
  generateArcheryStage,
  getDartsCheckoutHint,
  getStageOffsetAtTime,
  OLYMPIC_TARGET_RADIUS_M,
  rollOlympicWind,
  scoreDartHit,
  scoreOlympicHit,
} from './archeryEngine';
import type {ArcheryStageConfig, WindState} from './archeryEngine';
import {renderArcheryScene} from './archeryRenderer';
import type {AmbientMote, SceneParticle} from './archeryRenderer';
import {
  ARENA_THEMES,
  ARROW_SKINS,
  BOW_SKINS,
  DART_SKINS,
  getArcheryRank,
  loadArcheryProfile,
  loadArcheryStages,
  MAX_ARCHERY_STAGES,
  PLAYER_ACCENTS,
  saveArcheryProfile,
  saveArcheryStages,
  TURN_TIMER_SEC,
} from './archeryTypes';
import type {
  ActiveProjectile,
  ArcheryDifficulty,
  ArcheryMode,
  ArcheryPlayerState,
  ArcheryPlayMode,
  ArcheryProfile,
  ArcheryStagesProgress,
  ArenaThemeId,
  ArrowSkinId,
  BowSkinId,
  DartSkinId,
  DartsStartScore,
  FloatingCallout,
  OlympicDistance,
  StuckProjectile,
} from './archeryTypes';
import {useArcheryOnlineRoom} from './useArcheryOnlineRoom';
import type {ArcheryOnlineMessage} from './useArcheryOnlineRoom';

interface RoyalArcheryGameProps {
  lang: Language;
  initialJoinRoom?: string | null;
  initialMode?: 'ai' | 'private' | 'live' | null;
}

const OLYMPIC_ARROWS_PER_MATCH = 6;

function createAmbientMotes(count = 36): AmbientMote[] {
  return Array.from({length: count}).map((_, i) => ({
    nx: ((i * 73.17) % 100) / 100,
    ny: ((i * 41.89) % 100) / 100,
    r: 1.0 + (i % 4) * 0.75,
    speed: 0.4 + (i % 5) * 0.25,
    phase: i * 1.13,
    alpha: 0.16 + (i % 4) * 0.08,
  }));
}

function createInitialPlayers(
  playMode: ArcheryPlayMode,
  localCount: 2 | 3 | 4,
  mode: ArcheryMode,
  dartsStart: DartsStartScore,
  isAr: boolean,
  onlineNames?: string[]
): ArcheryPlayerState[] {
  const startTotal = mode === 'darts' ? dartsStart : 0;
  if (mode === 'stages') {
    return [
      {
        id: 'p0',
        seat: 0,
        name: isAr ? 'أنت' : 'You',
        isAi: false,
        totalScore: 0,
        roundScores: [],
        lastShotLabel: '',
        bullseyes: 0,
        dartsLeftInTurn: 3,
        arrowsFired: 0,
        turnStartScore: 0,
        accentColor: PLAYER_ACCENTS[0],
      },
    ];
  }
  if (playMode === 'ai') {
    return [
      {
        id: 'p0',
        seat: 0,
        name: isAr ? 'أنت' : 'You',
        isAi: false,
        totalScore: startTotal,
        roundScores: [],
        lastShotLabel: '',
        bullseyes: 0,
        dartsLeftInTurn: 3,
        arrowsFired: 0,
        turnStartScore: startTotal,
        accentColor: PLAYER_ACCENTS[0],
      },
      {
        id: 'ai',
        seat: 1,
        name: isAr ? 'الذكاء الاصطناعي' : 'Smart AI',
        isAi: true,
        totalScore: startTotal,
        roundScores: [],
        lastShotLabel: '',
        bullseyes: 0,
        dartsLeftInTurn: 3,
        arrowsFired: 0,
        turnStartScore: startTotal,
        accentColor: PLAYER_ACCENTS[1],
      },
    ];
  }
  if (playMode === 'online' && onlineNames && onlineNames.length > 0) {
    return onlineNames.slice(0, 4).map((name, idx) => ({
      id: `on_${idx}`,
      seat: idx,
      name,
      isAi: false,
      totalScore: startTotal,
      roundScores: [],
      lastShotLabel: '',
      bullseyes: 0,
      dartsLeftInTurn: 3,
      arrowsFired: 0,
      turnStartScore: startTotal,
      accentColor: PLAYER_ACCENTS[idx % 4],
    }));
  }
  return Array.from({length: localCount}).map((_, idx) => ({
    id: `local_${idx}`,
    seat: idx,
    name: isAr ? `لاعب ${idx + 1}` : `Player ${idx + 1}`,
    isAi: false,
    totalScore: startTotal,
    roundScores: [],
    lastShotLabel: '',
    bullseyes: 0,
    dartsLeftInTurn: 3,
    arrowsFired: 0,
    turnStartScore: startTotal,
    accentColor: PLAYER_ACCENTS[idx % 4],
  }));
}

function TimerRingBadge({
  active,
  timeLeft,
  color,
}: {
  active: boolean;
  timeLeft: number;
  color: string;
}) {
  const r = 13;
  const circ = 2 * Math.PI * r;
  const pct = active ? Math.max(0, Math.min(1, timeLeft / TURN_TIMER_SEC)) : 1;
  const stroke = !active
    ? 'rgba(148,163,184,0.22)'
    : timeLeft <= 5
      ? '#EF4444'
      : timeLeft <= 8
        ? '#F59E0B'
        : color;

  return (
    <div className={`relative h-8 w-8 shrink-0 ${active && timeLeft <= 5 ? 'animate-pulse' : ''}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 -rotate-90">
        <circle cx="16" cy="16" r={r} fill="rgba(2,6,23,0.75)" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
        <circle
          cx="16"
          cy="16"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black tabular-nums text-slate-100">
        {active ? timeLeft : '·'}
      </span>
    </div>
  );
}

export function RoyalArcheryGame({lang, initialJoinRoom, initialMode}: RoyalArcheryGameProps) {
  const isAr = lang === 'ar';
  const exitToGames = useGameExit();

  // Persistent Profile & 100 Stages
  const [profile, setProfile] = useState<ArcheryProfile>(() => loadArcheryProfile());
  const [stagesProgress, setStagesProgress] = useState<ArcheryStagesProgress>(() => loadArcheryStages());

  // Core Game Setup State
  const hasRoomInvite = Boolean(initialJoinRoom || initialMode === 'private' || initialMode === 'live');
  const [showLaunch, setShowLaunch] = useState(!hasRoomInvite);
  const [mode, setMode] = useState<ArcheryMode>('olympic');
  const [playMode, setPlayMode] = useState<ArcheryPlayMode>(hasRoomInvite ? 'online' : 'ai');
  const [localPlayerCount, setLocalPlayerCount] = useState<2 | 3 | 4>(2);
  const [difficulty, setDifficulty] = useState<ArcheryDifficulty>('medium');
  const [theme, setTheme] = useState<ArenaThemeId>('stadium');
  const [distanceM, setDistanceM] = useState<OlympicDistance>(50);
  const [dartsStart, setDartsStart] = useState<DartsStartScore>(301);
  const [stageNum, setStageNum] = useState<number>(() =>
    Math.min(MAX_ARCHERY_STAGES, loadArcheryStages().highestUnlocked)
  );
  const [stageConfig, setStageConfig] = useState<ArcheryStageConfig>(() =>
    generateArcheryStage(Math.min(MAX_ARCHERY_STAGES, loadArcheryStages().highestUnlocked))
  );

  // UI & Modals
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen: fullscreen,
    exitOnEscape: true,
    onChange: setFullscreen,
  });
  const [muted, setMuted] = useState(false);
  const [showArmory, setShowArmory] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showStagePicker, setShowStagePicker] = useState(false);
  const [showOnlineModal, setShowOnlineModal] = useState(hasRoomInvite);
  const [roomInput, setRoomInput] = useState(initialJoinRoom || '');

  // Live Match State
  const [players, setPlayers] = useState<ArcheryPlayerState[]>(() =>
    createInitialPlayers('ai', 2, 'olympic', 301, isAr)
  );
  const [activePlayerIdx, setActivePlayerIdx] = useState(0);
  const [wind, setWind] = useState<WindState>(() => rollOlympicWind(50));
  const [turnTimeLeft, setTurnTimeLeft] = useState(TURN_TIMER_SEC);
  const [winner, setWinner] = useState<ArcheryPlayerState | null>(null);
  const [stageResult, setStageResult] = useState<{
    stars: 0 | 1 | 2 | 3;
    score: number;
    coins: number;
    xp: number;
  } | null>(null);
  useEffect(() => {
    if (winner || stageResult) {
      trackGameOver('archery');
    }
  }, [winner, stageResult]);
  const [callout, setCallout] = useState<FloatingCallout | null>(null);
  const [isShooting, setIsShooting] = useState(false);
  const [lastReward, setLastReward] = useState<{coins: number; xp: number} | null>(null);

  // Refs for smooth 60fps canvas animation loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasSizeRef = useRef<{w: number; h: number}>({w: 600, h: 400});
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);
  const motesRef = useRef<AmbientMote[]>(createAmbientMotes(38));
  const particlesRef = useRef<SceneParticle[]>([]);
  const stuckRef = useRef<StuckProjectile[]>([]);
  const activeProjRef = useRef<ActiveProjectile | null>(null);
  const cameraMapRef = useRef<{targetScreenX: number; targetScreenY: number; worldToPx: number}>({
    targetScreenX: 400,
    targetScreenY: 300,
    worldToPx: 260,
  });

  // Live pointer aiming & draw-tension refs
  const aimXRef = useRef(0);
  const aimYRef = useRef(0);
  const drawTensionRef = useRef(0);
  const isDrawingRef = useRef(false);
  const dragStartRef = useRef<{x: number; y: number; aimX0: number; aimY0: number} | null>(null);
  const lastDrawSoundTsRef = useRef(0);
  const bulletTimeFactorRef = useRef(0);
  const shakeRef = useRef({mag: 0, time: 0});
  const hitFlashRef = useRef(0);
  const calloutTimerRef = useRef<number | null>(null);
  const calloutIdRef = useRef(0);
  const aiTimerRef = useRef<number | null>(null);

  // Mirror state refs for loop & callbacks
  const modeRef = useRef(mode);
  const themeRef = useRef(theme);
  const playModeRef = useRef(playMode);
  const distanceRef = useRef(distanceM);
  const dartsStartRef = useRef(dartsStart);
  const stageConfigRef = useRef(stageConfig);
  const windRef = useRef(wind);
  const playersRef = useRef(players);
  const activePlayerIdxRef = useRef(activePlayerIdx);
  const winnerRef = useRef(winner);
  const stageResultRef = useRef(stageResult);
  const profileRef = useRef(profile);
  const mutedRef = useRef(muted);
  const isArRef = useRef(isAr);
  const onlineSeatRef = useRef(0);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { themeRef.current = theme; }, [theme]);
  useEffect(() => { playModeRef.current = playMode; }, [playMode]);
  useEffect(() => { distanceRef.current = distanceM; }, [distanceM]);
  useEffect(() => { dartsStartRef.current = dartsStart; }, [dartsStart]);
  useEffect(() => { stageConfigRef.current = stageConfig; }, [stageConfig]);
  useEffect(() => { windRef.current = wind; }, [wind]);
  useEffect(() => { playersRef.current = players; }, [players]);
  useEffect(() => { activePlayerIdxRef.current = activePlayerIdx; }, [activePlayerIdx]);
  useEffect(() => { winnerRef.current = winner; }, [winner]);
  useEffect(() => { stageResultRef.current = stageResult; }, [stageResult]);
  useEffect(() => { profileRef.current = profile; }, [profile]);
  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { isArRef.current = isAr; }, [isAr]);

  const isDartsFace = mode === 'darts' || (mode === 'stages' && stageConfig.isDartsStage);
  const isDartsFaceRef = useRef(isDartsFace);
  useEffect(() => { isDartsFaceRef.current = isDartsFace; }, [isDartsFace]);

  const showCallout = useCallback((text: string, subtext?: string, color = '#FDE047', duration = 2200) => {
    calloutIdRef.current += 1;
    setCallout({id: calloutIdRef.current, text, subtext, color, createdAt: Date.now()});
    if (calloutTimerRef.current) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), duration);
  }, []);

  const spawnBurst = useCallback((sx: number, sy: number, color: string, count = 20, kind: SceneParticle['kind'] = 'spark') => {
    particlesRef.current.push({
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      size: 10,
      life: 0.45,
      maxLife: 0.45,
      color,
      kind: 'ring',
    });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 240;
      particlesRef.current.push({
        x: sx,
        y: sy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (kind === 'confetti' ? 120 : 0),
        size: kind === 'confetti' ? 5 + Math.random() * 4 : 2.2 + Math.random() * 3.5,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 0.9,
        color,
        kind,
      });
    }
  }, []);

  const spawnVictoryConfetti = useCallback(() => {
    const {w, h} = canvasSizeRef.current;
    const colors = ['#FDE047', '#F59E0B', '#38BDF8', '#34D399', '#F472B6', '#FFFFFF'];
    for (let i = 0; i < 65; i++) {
      particlesRef.current.push({
        x: w * 0.15 + Math.random() * w * 0.7,
        y: -15 - Math.random() * h * 0.25,
        vx: (Math.random() - 0.5) * 180,
        vy: 110 + Math.random() * 190,
        size: 4 + Math.random() * 5,
        life: 2.2 + Math.random() * 1.4,
        maxLife: 3.4,
        color: colors[i % colors.length],
        kind: 'confetti',
      });
    }
  }, []);

  const grantRewards = useCallback((coinsAdd: number, xpAdd: number, winInc = 0, bullInc = 0) => {
    setProfile((prev) => {
      const next: ArcheryProfile = {
        ...prev,
        coins: prev.coins + coinsAdd,
        xp: prev.xp + xpAdd,
        wins: prev.wins + winInc,
        bullseyes: prev.bullseyes + bullInc,
      };
      saveArcheryProfile(next);
      return next;
    });
    if (coinsAdd > 0 || xpAdd > 0) {
      setLastReward({coins: coinsAdd, xp: xpAdd});
    }
  }, []);

  // Advance Turn / Match Settlement
  const advanceTurnAfterHitRef = useRef<() => void>(() => undefined);

  const settleImpact = useCallback(
    (proj: ActiveProjectile) => {
      activeProjRef.current = null;
      setIsShooting(false);
      bulletTimeFactorRef.current = 0;

      const isDart = proj.mode === 'darts';
      const result = isDart
        ? scoreDartHit(proj.plannedTargetX, proj.plannedTargetY)
        : scoreOlympicHit(proj.plannedTargetX, proj.plannedTargetY);

      const cmap = cameraMapRef.current;
      const sx = cmap.targetScreenX + (proj.plannedTargetX + proj.targetOffsetX) * cmap.worldToPx;
      const sy = cmap.targetScreenY - (proj.plannedTargetY + proj.targetOffsetY) * cmap.worldToPx;

      if (result.isMiss) {
        playMissSwoosh(mutedRef.current);
        showCallout(isArRef.current ? 'خارج الهدف' : 'MISS', undefined, '#94A3B8', 1300);
      } else {
        playTargetImpactThud(mutedRef.current, isDart, result.isBullseye);
        hitFlashRef.current = result.isBullseye ? 0.95 : 0.35;
        shakeRef.current = {mag: result.isBullseye ? 10 : 5, time: result.isBullseye ? 0.28 : 0.16};

        const skinTrail = isDart ? DART_SKINS[proj.dartSkin].trailType : ARROW_SKINS[proj.arrowSkin].trailType;
        const burstColor =
          skinTrail === 'fire'
            ? '#F97316'
            : skinTrail === 'neon'
              ? '#22D3EE'
              : result.isBullseye
                ? '#FDE047'
                : result.ringColor;

        spawnBurst(sx, sy, burstColor, result.isBullseye ? 34 : 16, skinTrail === 'fire' ? 'ember' : 'spark');

        // Stick arrow/dart in target with decaying tail wobble!
        stuckRef.current.push({
          id: `st_${Date.now()}_${Math.random()}`,
          mode: proj.mode,
          targetX: proj.plannedTargetX,
          targetY: proj.plannedTargetY,
          angleZ: (Math.random() - 0.5) * 0.38 - 0.16,
          hitRingColor: result.ringColor,
          arrowSkin: proj.arrowSkin,
          dartSkin: proj.dartSkin,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleAmp: result.isBullseye ? 0.22 : 0.16,
          embeddedAt: elapsedRef.current,
          playerColor: proj.playerColor,
        });
        // Keep last 12 arrows visible so board stays crisp
        if (stuckRef.current.length > 12) stuckRef.current.shift();

        if (result.isBullseye) {
          playCrowdCheer(mutedRef.current);
          showCallout(
            isArRef.current
              ? isDart
                ? '🎯 BULLSEYE 50!'
                : skinTrail === 'fire'
                  ? '🔥 إصابة نار العنقاء!'
                  : '🎯 إصابة مركزية!'
              : isDart
                ? '🎯 BULLSEYE 50!'
                : skinTrail === 'fire'
                  ? '🔥 PHOENIX BULLSEYE!'
                  : '🎯 PERFECT X-RING!',
            result.label,
            '#FDE047',
            2200
          );
          grantRewards(8, 12, 0, 1);
        } else if (result.isTreble || result.isDouble) {
          showCallout(
            `${result.label} (${result.score})`,
            result.isTreble
              ? isArRef.current
                ? 'ثلاثية مذهلة!'
                : 'TREBLE HIT!'
              : isArRef.current
                ? 'مزدوج رائع!'
                : 'DOUBLE HIT!',
            '#38BDF8',
            1600
          );
        } else {
          showCallout(
            isArRef.current ? `+${result.score} نقطة` : `+${result.score} pts`,
            result.label,
            '#F8FAFC',
            1200
          );
        }
      }

      // Update active player score & handle win / bust / stages
      const curList = playersRef.current.map((p) => ({...p, roundScores: [...p.roundScores]}));
      const idx = activePlayerIdxRef.current;
      const cur = curList[idx];
      if (!cur) return;

      cur.arrowsFired += 1;
      cur.roundScores.push(result.score);
      cur.lastShotLabel = result.label;
      if (result.isBullseye) cur.bullseyes += 1;

      const activeMode = modeRef.current;
      if (activeMode === 'darts') {
        const nextRem = cur.totalScore - result.score;
        cur.dartsLeftInTurn = Math.max(0, cur.dartsLeftInTurn - 1);

        if (nextRem === 0 && result.isDouble) {
          // Exact Double-Out Win!
          cur.totalScore = 0;
          setPlayers(curList);
          playersRef.current = curList;
          setWinner(cur);
          winnerRef.current = cur;
          playCrowdCheer(mutedRef.current);
          spawnVictoryConfetti();
          showCallout(isArRef.current ? '👑 فوز ملكي!' : '👑 CHECKOUT VICTORY!', cur.name, '#FDE047', 3500);
          grantRewards(cur.seat === 0 || playModeRef.current === 'local' ? 75 : 20, 90, cur.seat === 0 ? 1 : 0, 0);
          return;
        }
        if (nextRem < 0 || nextRem === 1 || (nextRem === 0 && !result.isDouble)) {
          // Bust! Revert to start of this 3-dart turn & end turn
          cur.totalScore = cur.turnStartScore;
          cur.dartsLeftInTurn = 0;
          showCallout(
            isArRef.current ? 'تجاوز الحد! (BUST)' : 'BUST! Revert Turn',
            isArRef.current ? 'يجب الإنهاء بمزدوج (Double)' : 'Must finish on a Double',
            '#FB7185',
            2200
          );
        } else {
          cur.totalScore = nextRem;
          // Check 180 celebration!
          const turnSum = cur.roundScores.slice(-3).reduce((a, b) => a + b, 0);
          if (cur.dartsLeftInTurn === 0 && turnSum === 180) {
            playCrowdCheer(mutedRef.current);
            spawnVictoryConfetti();
            showCallout(isArRef.current ? '🔥 180 أسطوري!' : '🔥 ONE HUNDRED AND EIGHTY!', cur.name, '#F97316', 3000);
            grantRewards(50, 60, 0, 0);
          }
        }
      } else {
        cur.totalScore += result.score;
      }

      setPlayers(curList);
      playersRef.current = curList;

      // Stage Completion Check
      if (activeMode === 'stages') {
        const sc = stageConfigRef.current;
        if (cur.arrowsFired >= sc.arrowsAllowed) {
          const score = cur.totalScore;
          const stars: 0 | 1 | 2 | 3 =
            score >= sc.parScore + Math.round(sc.arrowsAllowed * 1.4)
              ? 3
              : score >= sc.parScore + 2
                ? 2
                : score >= sc.parScore
                  ? 1
                  : 0;
          const rewardCoins = stars > 0 ? 25 + stars * 18 : 0;
          const rewardXp = stars > 0 ? 40 + stars * 20 : 0;
          setStageResult({stars, score, coins: rewardCoins, xp: rewardXp});
          stageResultRef.current = {stars, score, coins: rewardCoins, xp: rewardXp};
          if (stars > 0) {
            playCrowdCheer(mutedRef.current);
            spawnVictoryConfetti();
            grantRewards(rewardCoins, rewardXp, 1, 0);
            setStagesProgress((prev) => {
              const prevEntry = prev.completed[sc.stage];
              const next: ArcheryStagesProgress = {
                highestUnlocked: Math.min(MAX_ARCHERY_STAGES, Math.max(prev.highestUnlocked, sc.stage + 1)),
                completed: {
                  ...prev.completed,
                  [sc.stage]: {
                    stars: Math.max(prevEntry?.stars ?? 1, stars) as 1 | 2 | 3,
                    bestScore: Math.max(prevEntry?.bestScore ?? 0, score),
                  },
                },
              };
              saveArcheryStages(next);
              return next;
            });
          } else {
            playMissSwoosh(mutedRef.current);
          }
          return;
        }
      }

      // Check Olympic Match Completion
      if (activeMode === 'olympic') {
        const allDone = curList.every((p) => p.arrowsFired >= OLYMPIC_ARROWS_PER_MATCH);
        if (allDone) {
          const sorted = [...curList].sort((a, b) => b.totalScore - a.totalScore);
          const champ = sorted[0];
          setWinner(champ);
          winnerRef.current = champ;
          playCrowdCheer(mutedRef.current);
          spawnVictoryConfetti();
          showCallout(isArRef.current ? '👑 فوز ملكي!' : '👑 CHAMPION!', champ.name, '#FDE047', 3500);
          grantRewards(champ.seat === 0 ? 65 : 25, 80, champ.seat === 0 ? 1 : 0, 0);
          return;
        }
      }

      advanceTurnAfterHitRef.current();
    },
    [grantRewards, showCallout, spawnBurst, spawnVictoryConfetti]
  );

  // Launch a 3D arrow or dart toward computed world hit point
  const launchProjectile = useCallback(
    (
      targetX: number,
      targetY: number,
      senderSeat: number,
      overrideSkins?: {arrowSkin?: ArrowSkinId; dartSkin?: DartSkinId},
      broadcast = false
    ) => {
      if (activeProjRef.current) return;
      const curMode = modeRef.current;
      const isDart = curMode === 'darts' || (curMode === 'stages' && stageConfigRef.current.isDartsStage);
      const distM = isDart ? 2.37 : curMode === 'stages' ? stageConfigRef.current.distanceM : distanceRef.current;

      const hitRes = isDart
        ? scoreDartHit(targetX, targetY)
        : scoreOlympicHit(targetX, targetY);

      const arrowSkin = overrideSkins?.arrowSkin ?? profileRef.current.equippedArrow;
      const dartSkin = overrideSkins?.dartSkin ?? profileRef.current.equippedDart;
      const playerObj = playersRef.current[senderSeat] || playersRef.current[0];

      // Trigger dramatic Bullet-Time Slow-Mo Follow Camera on Bullseyes & high-stakes doubles/trebles!
      const triggerBulletTime =
        !hitRes.isMiss &&
        (hitRes.isBullseye ||
          hitRes.score >= 9 ||
          hitRes.isTreble ||
          (isDart && hitRes.isDouble && playerObj.totalScore <= 50));

      const baseDuration = isDart ? 0.34 : 0.48 + (distM / 90) * 0.28;
      const duration = triggerBulletTime ? baseDuration * 1.95 : baseDuration;

      if (isDart) {
        playDartThrowWhoosh(mutedRef.current);
      } else {
        playBowReleaseTwang(mutedRef.current, Math.max(0.45, drawTensionRef.current));
      }
      if (triggerBulletTime) {
        playBulletTimeWhoosh(mutedRef.current);
      }

      const off = getStageOffsetAtTime(
        curMode === 'stages' ? stageConfigRef.current : null,
        elapsedRef.current
      );

      activeProjRef.current = {
        mode: isDart ? 'darts' : 'olympic',
        x: 0,
        y: 0,
        z: 0,
        vx: targetX / duration,
        vy: targetY / duration,
        vz: distM / duration,
        prevPositions: [{x: 0, y: 0, z: 0, t: 0}],
        age: 0,
        expectedDuration: duration,
        plannedTargetX: targetX,
        plannedTargetY: targetY,
        plannedScore: hitRes.score,
        plannedLabel: hitRes.label,
        plannedIsBullseye: hitRes.isBullseye,
        plannedIsDouble: hitRes.isDouble,
        plannedIsTreble: hitRes.isTreble,
        bulletTimeActive: triggerBulletTime,
        arrowSkin,
        dartSkin,
        playerColor: playerObj?.accentColor || PLAYER_ACCENTS[0],
        distanceM: distM,
        targetOffsetX: off.x,
        targetOffsetY: off.y,
      };
      setIsShooting(true);
      drawTensionRef.current = 0;

      if (broadcast && playModeRef.current === 'online') {
        sendOnlineRef.current({
          kind: 'shot',
          senderSeat,
          mode: isDart ? 'darts' : curMode,
          targetX,
          targetY,
          score: hitRes.score,
          label: hitRes.label,
          isBullseye: hitRes.isBullseye,
          isDouble: hitRes.isDouble,
          isTreble: hitRes.isTreble,
          arrowSkin,
          dartSkin,
          distanceM: distM as OlympicDistance,
        });
      }
    },
    []
  );

  const advanceTurn = useCallback(() => {
    const curMode = modeRef.current;
    const list = playersRef.current;
    if (curMode === 'stages' || list.length <= 1) {
      setTurnTimeLeft(TURN_TIMER_SEC);
      return;
    }

    const curIdx = activePlayerIdxRef.current;
    const curPlayer = list[curIdx];

    if (curMode === 'darts' && curPlayer && curPlayer.dartsLeftInTurn > 0) {
      setTurnTimeLeft(TURN_TIMER_SEC);
      return;
    }

    // Move to next player
    const nextIdx = (curIdx + 1) % list.length;
    const updated = list.map((p, i) =>
      i === nextIdx
        ? {...p, dartsLeftInTurn: 3, turnStartScore: p.totalScore}
        : p
    );
    setPlayers(updated);
    playersRef.current = updated;
    setActivePlayerIdx(nextIdx);
    activePlayerIdxRef.current = nextIdx;
    setTurnTimeLeft(TURN_TIMER_SEC);

    // Clear stuck arrows between players on Olympic / between 3-dart visits
    if (curMode === 'darts') {
      stuckRef.current = [];
    } else if (nextIdx === 0) {
      const nextWind = rollOlympicWind(distanceRef.current);
      setWind(nextWind);
      windRef.current = nextWind;
      if (stuckRef.current.length > 6) stuckRef.current = [];
    }
  }, []);

  useEffect(() => {
    advanceTurnAfterHitRef.current = advanceTurn;
  }, [advanceTurn]);

  const startFreshMatch = useCallback(
    (
      nextMode: ArcheryMode,
      nextPlayMode: ArcheryPlayMode,
      nextTheme?: ArenaThemeId,
      nextDist?: OlympicDistance,
      nextDartsStart?: DartsStartScore,
      nextStageNum?: number,
      onlineNames?: string[],
      presetWind?: WindState
    ) => {
      const dist = nextDist ?? distanceRef.current;
      const dStart = nextDartsStart ?? dartsStartRef.current;
      const stNum = nextStageNum ?? stageNum;
      const stCfg = generateArcheryStage(stNum);

      const resolvedTheme: ArenaThemeId =
        nextTheme ??
        (nextMode === 'darts' ? 'club' : nextMode === 'stages' ? stCfg.theme : themeRef.current === 'club' ? 'stadium' : themeRef.current);

      setMode(nextMode);
      modeRef.current = nextMode;
      setPlayMode(nextPlayMode);
      playModeRef.current = nextPlayMode;
      setTheme(resolvedTheme);
      themeRef.current = resolvedTheme;
      setDistanceM(dist);
      distanceRef.current = dist;
      setDartsStart(dStart);
      dartsStartRef.current = dStart;
      setStageNum(stNum);
      setStageConfig(stCfg);
      stageConfigRef.current = stCfg;

      const freshWind: WindState =
        presetWind ??
        (nextMode === 'darts'
          ? {vx: 0, vy: 0, gustPhase: 0}
          : nextMode === 'stages'
            ? {vx: stCfg.windX, vy: stCfg.windY, gustPhase: 0}
            : rollOlympicWind(dist));

      setWind(freshWind);
      windRef.current = freshWind;

      const roster = createInitialPlayers(
        nextPlayMode,
        localPlayerCount,
        nextMode,
        dStart,
        isArRef.current,
        onlineNames
      );
      setPlayers(roster);
      playersRef.current = roster;
      setActivePlayerIdx(0);
      activePlayerIdxRef.current = 0;
      setWinner(null);
      winnerRef.current = null;
      setStageResult(null);
      stageResultRef.current = null;
      setLastReward(null);
      setTurnTimeLeft(TURN_TIMER_SEC);
      setIsShooting(false);
      stuckRef.current = [];
      activeProjRef.current = null;
      particlesRef.current = [];
      aimXRef.current = 0;
      aimYRef.current = 0;
      drawTensionRef.current = 0;
      bulletTimeFactorRef.current = 0;
      setShowLaunch(false);
    },
    [localPlayerCount, stageNum]
  );

  // Online 4-player room hook
  const handleOnlineMessage = useCallback(
    (msg: ArcheryOnlineMessage) => {
      if (msg.kind === 'start_match') {
        const names = msg.peers.map((p) => p.name);
        startFreshMatch(
          msg.mode,
          'online',
          msg.theme,
          msg.distanceM,
          msg.dartsStart,
          undefined,
          names,
          {vx: msg.windVx, vy: msg.windVy, gustPhase: 0}
        );
        setShowOnlineModal(false);
        if (typeof window !== 'undefined' && window.innerHeight > window.innerWidth) {
          setFullscreen(true);
        }
        showCallout(
          isArRef.current ? 'بدأت البطولة أونلاين!' : 'Online Match Started!',
          `${names.length} ${isArRef.current ? 'لاعبين' : 'Players'}`,
          '#34D399',
          2200
        );
      } else if (msg.kind === 'shot') {
        launchProjectile(
          msg.targetX,
          msg.targetY,
          msg.senderSeat,
          {arrowSkin: msg.arrowSkin, dartSkin: msg.dartSkin},
          false
        );
      } else if (msg.kind === 'timeout_skip') {
        advanceTurn();
      } else if (msg.kind === 'rematch') {
        startFreshMatch(modeRef.current, 'online', themeRef.current, distanceRef.current, dartsStartRef.current);
      }
    },
    [advanceTurn, launchProjectile, showCallout, startFreshMatch]
  );

  const online = useArcheryOnlineRoom({isAr, onMessage: handleOnlineMessage});
  const sendOnlineRef = useRef(online.sendMessage);
  useEffect(() => { sendOnlineRef.current = online.sendMessage; }, [online.sendMessage]);
  useEffect(() => { onlineSeatRef.current = online.mySeat; }, [online.mySeat]);

  // Auto-join room from deep link
  const autoJoinedRef = useRef(false);
  useEffect(() => {
    if (initialJoinRoom && !autoJoinedRef.current && online.isSupabaseReady) {
      autoJoinedRef.current = true;
      setShowOnlineModal(true);
      online.joinRoom(initialJoinRoom);
    }
  }, [initialJoinRoom, online]);

  // Compute if human can shoot right now
  const activePlayer = players[activePlayerIdx] || players[0];
  const anyModalOpen = showLaunch || showArmory || showHowToPlay || showStagePicker || showOnlineModal;
  const canHumanAim =
    !anyModalOpen &&
    !winner &&
    !stageResult &&
    !isShooting &&
    (mode === 'stages' ||
      playMode === 'local' ||
      (playMode === 'ai' && !activePlayer?.isAi) ||
      (playMode === 'online' && activePlayerIdx === online.mySeat));

  // 20-second Turn Timer + subtle urgent ticks
  useEffect(() => {
    if (anyModalOpen || winner || stageResult || mode === 'stages' || isShooting) return;
    const id = window.setInterval(() => {
      setTurnTimeLeft((prev) => {
        const next = prev - 1;
        if (next <= 5 && next > 0) {
          playArcheryTimerTick(mutedRef.current, next <= 3);
        }
        if (next <= 0) {
          if (playModeRef.current === 'online' && activePlayerIdxRef.current === onlineSeatRef.current) {
            online.sendMessage({kind: 'timeout_skip', senderSeat: onlineSeatRef.current});
          }
          showCallout(isArRef.current ? 'انتهى الوقت!' : 'Time Up!', undefined, '#FB7185', 1400);
          advanceTurn();
          return TURN_TIMER_SEC;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [advanceTurn, anyModalOpen, isShooting, mode, online, showCallout, stageResult, winner]);

  // Smart AI Turn Scheduler
  useEffect(() => {
    if (
      anyModalOpen ||
      winner ||
      stageResult ||
      isShooting ||
      playMode !== 'ai' ||
      !activePlayer?.isAi
    ) {
      return;
    }
    aiTimerRef.current = window.setTimeout(() => {
      const aiShot = computeAiShot(
        isDartsFace ? 'darts' : 'olympic',
        difficulty,
        activePlayer.totalScore,
        activePlayer.dartsLeftInTurn,
        windRef.current,
        distanceRef.current
      );
      let finalX = aiShot.aimX;
      let finalY = aiShot.aimY;
      if (!isDartsFace) {
        const drift = computeWindDrift(windRef.current, distanceRef.current, aiShot.power);
        finalX += drift.dx;
        finalY += drift.dy;
      }
      launchProjectile(finalX, finalY, activePlayerIdxRef.current, undefined, false);
    }, 950);
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [activePlayer, anyModalOpen, difficulty, isDartsFace, isShooting, launchProjectile, playMode, stageResult, winner]);

  // Main 60fps Canvas Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min(0.032, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;
      elapsedRef.current += dt;

      // Sync canvas backing resolution to ResizeObserver-cached CSS box (no per-frame layout thrashing)
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvasSizeRef.current.w;
      const cssH = canvasSizeRef.current.h;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      // Live target movement for 100 Skill Stages
      const sc = modeRef.current === 'stages' ? stageConfigRef.current : null;
      const tOff = getStageOffsetAtTime(sc, elapsedRef.current);

      // Gusty wind oscillation on advanced stages
      if (sc?.gusty) {
        const gust = Math.sin(elapsedRef.current * 0.9) * 2.2;
        windRef.current = {
          vx: Math.round((sc.windX + gust) * 10) / 10,
          vy: sc.windY,
          gustPhase: elapsedRef.current,
        };
      }

      // Decay screen shake & hit flash
      let shakeX = 0;
      let shakeY = 0;
      if (shakeRef.current.time > 0) {
        shakeRef.current.time = Math.max(0, shakeRef.current.time - dt);
        shakeX = (Math.random() * 2 - 1) * shakeRef.current.mag;
        shakeY = (Math.random() * 2 - 1) * shakeRef.current.mag;
      }
      hitFlashRef.current = Math.max(0, hitFlashRef.current - dt * 2.6);

      // Realistic subtle breathing sway when drawing
      const swayAmp = isDartsFaceRef.current ? 0.008 : 0.025 + drawTensionRef.current * 0.032;
      const swayX = Math.sin(elapsedRef.current * 1.4) * swayAmp;
      const swayY = Math.cos(elapsedRef.current * 2.1) * swayAmp * 0.72;

      // Update particles
      const pts = particlesRef.current;
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        p.life -= dt;
        if (p.life <= 0) {
          pts.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'confetti') {
          p.vy += 180 * dt;
          p.vx *= 0.99;
        } else if (p.kind === 'spark' || p.kind === 'ember') {
          p.vy += 140 * dt;
          p.vx *= 0.95;
        }
      }

      // Update flying 3D projectile & Bullet-Time Follow Camera
      const proj = activeProjRef.current;
      if (proj) {
        proj.age += dt;
        const p01 = Math.min(1, proj.age / Math.max(0.05, proj.expectedDuration));
        proj.x = proj.plannedTargetX * p01;
        proj.y = proj.plannedTargetY * p01;
        proj.z = proj.distanceM * p01;
        proj.prevPositions.push({x: proj.x, y: proj.y, z: proj.z, t: proj.age});
        if (proj.prevPositions.length > 16) proj.prevPositions.shift();

        // Smoothly ramp Bullet-Time Zoom during dramatic flights
        if (proj.bulletTimeActive) {
          const targetBt = Math.sin(Math.min(1, p01) * Math.PI * 0.85);
          bulletTimeFactorRef.current += (targetBt - bulletTimeFactorRef.current) * 0.16;
        }

        if (proj.age >= proj.expectedDuration) {
          settleImpact(proj);
        }
      } else {
        bulletTimeFactorRef.current *= 0.88;
      }

      const cmap = renderArcheryScene(ctx, {
        width: cssW,
        height: cssH,
        dpr,
        mode: modeRef.current,
        isDartsFace: isDartsFaceRef.current,
        theme: themeRef.current,
        distanceM: sc ? sc.distanceM : distanceRef.current,
        bowSkin: profileRef.current.equippedBow,
        arrowSkin: profileRef.current.equippedArrow,
        dartSkin: profileRef.current.equippedDart,
        aimX: aimXRef.current,
        aimY: aimYRef.current,
        drawTension: drawTensionRef.current,
        isDrawing: isDrawingRef.current,
        swayX,
        swayY,
        wind: windRef.current,
        targetOffsetX: tOff.x,
        targetOffsetY: tOff.y,
        elapsedSec: elapsedRef.current,
        activeProjectile: activeProjRef.current,
        stuckProjectiles: stuckRef.current,
        particles: particlesRef.current,
        motes: motesRef.current,
        shakeX,
        shakeY,
        canAim: canHumanAim,
        bulletTimeFactor: bulletTimeFactorRef.current,
        hitFlash: hitFlashRef.current,
      });
      cameraMapRef.current = cmap;

      rafRef.current = window.requestAnimationFrame(loop);
    };

    const syncSize = () => {
      canvasSizeRef.current = {
        w: Math.max(200, Math.round(canvas.clientWidth)),
        h: Math.max(200, Math.round(canvas.clientHeight)),
      };
    };
    syncSize();
    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(canvas);

    const onVisibilityOrBlur = () => {
      lastTsRef.current = 0;
      isDrawingRef.current = false;
      drawTensionRef.current = 0;
    };
    window.addEventListener('blur', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);

    rafRef.current = window.requestAnimationFrame(loop);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('blur', onVisibilityOrBlur);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [canHumanAim, settleImpact]);

  // 1-Finger Aim & Pull-Back Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canHumanAim) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const cmap = cameraMapRef.current;
    const wx = (px - cmap.targetScreenX) / cmap.worldToPx;
    const wy = (cmap.targetScreenY - py) / cmap.worldToPx;
    const maxRange = isDartsFace ? DARTS_BOARD_OUTER_RADIUS_M * 1.18 : OLYMPIC_TARGET_RADIUS_M * 1.25;
    aimXRef.current = Math.max(-maxRange, Math.min(maxRange, wx));
    aimYRef.current = Math.max(-maxRange, Math.min(maxRange, wy));
    isDrawingRef.current = true;
    drawTensionRef.current = isDartsFace ? 0.25 : 0.16;
    dragStartRef.current = {x: e.clientX, y: e.clientY, aimX0: aimXRef.current, aimY0: aimYRef.current};
    playBowDrawTension(mutedRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canHumanAim || !dragStartRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cmap = cameraMapRef.current;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Fine pointer-tracking aim right under finger/cursor
    const maxRange = isDartsFace ? DARTS_BOARD_OUTER_RADIUS_M * 1.18 : OLYMPIC_TARGET_RADIUS_M * 1.25;
    const wx = (px - cmap.targetScreenX) / cmap.worldToPx;
    const wy = (cmap.targetScreenY - py) / cmap.worldToPx;
    aimXRef.current = Math.max(-maxRange, Math.min(maxRange, wx));
    aimYRef.current = Math.max(-maxRange, Math.min(maxRange, wy));

    const distDrag = Math.hypot(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y);
    drawTensionRef.current = Math.min(1, 0.2 + distDrag / 110);

    const now = performance.now();
    if (!isDartsFace && drawTensionRef.current > 0.5 && now - lastDrawSoundTsRef.current > 420) {
      playBowDrawTension(mutedRef.current);
      lastDrawSoundTsRef.current = now;
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !canHumanAim) return;
    isDrawingRef.current = false;
    const tension = Math.max(0.55, drawTensionRef.current);
    dragStartRef.current = null;

    // Capture live target position offset for moving targets
    const sc = modeRef.current === 'stages' ? stageConfigRef.current : null;
    const tOff = getStageOffsetAtTime(sc, elapsedRef.current);

    let hitX = aimXRef.current - tOff.x;
    let hitY = aimYRef.current - tOff.y;

    if (!isDartsFace) {
      const drift = computeWindDrift(windRef.current, sc ? sc.distanceM : distanceRef.current, tension);
      const drop = computeGravityDrop(sc ? sc.distanceM : distanceRef.current, tension);
      hitX += drift.dx;
      hitY += drift.dy - drop * 0.28;
    }

    launchProjectile(hitX, hitY, activePlayerIdxRef.current, undefined, playModeRef.current === 'online');
  };

  const toggleFullscreen = useCallback(() => {
    void fs.toggle();
  }, [fs]);

  const handleSelectBow = (id: BowSkinId) => {
    const skin = BOW_SKINS[id];
    if (profile.ownedBows.includes(id)) {
      const next = {...profile, equippedBow: id};
      setProfile(next);
      saveArcheryProfile(next);
      return;
    }
    if (profile.coins < skin.cost) {
      showCallout(isAr ? 'العملات غير كافية!' : 'Not enough coins!', undefined, '#FB7185', 1600);
      return;
    }
    playArcheryArmoryUnlock(muted);
    const next: ArcheryProfile = {
      ...profile,
      coins: profile.coins - skin.cost,
      ownedBows: [...profile.ownedBows, id],
      equippedBow: id,
    };
    setProfile(next);
    saveArcheryProfile(next);
  };

  const handleSelectArrow = (id: ArrowSkinId) => {
    const skin = ARROW_SKINS[id];
    if (profile.ownedArrows.includes(id)) {
      const next = {...profile, equippedArrow: id};
      setProfile(next);
      saveArcheryProfile(next);
      return;
    }
    if (profile.coins < skin.cost) {
      showCallout(isAr ? 'العملات غير كافية!' : 'Not enough coins!', undefined, '#FB7185', 1600);
      return;
    }
    playArcheryArmoryUnlock(muted);
    const next: ArcheryProfile = {
      ...profile,
      coins: profile.coins - skin.cost,
      ownedArrows: [...profile.ownedArrows, id],
      equippedArrow: id,
    };
    setProfile(next);
    saveArcheryProfile(next);
  };

  const handleSelectDart = (id: DartSkinId) => {
    const skin = DART_SKINS[id];
    if (profile.ownedDarts.includes(id)) {
      const next = {...profile, equippedDart: id};
      setProfile(next);
      saveArcheryProfile(next);
      return;
    }
    if (profile.coins < skin.cost) {
      showCallout(isAr ? 'العملات غير كافية!' : 'Not enough coins!', undefined, '#FB7185', 1600);
      return;
    }
    playArcheryArmoryUnlock(muted);
    const next: ArcheryProfile = {
      ...profile,
      coins: profile.coins - skin.cost,
      ownedDarts: [...profile.ownedDarts, id],
      equippedDart: id,
    };
    setProfile(next);
    saveArcheryProfile(next);
  };

  const checkoutHint = useMemo(() => {
    if (mode !== 'darts' || !activePlayer) return null;
    return getDartsCheckoutHint(activePlayer.totalScore, activePlayer.dartsLeftInTurn);
  }, [activePlayer, mode]);

  const rank = useMemo(() => getArcheryRank(profile.xp), [profile.xp]);
  const completedStagesCount = Object.keys(stagesProgress.completed).length;

  const handleStartOnlineMatch = () => {
    const freshW = mode === 'darts' ? {vx: 0, vy: 0, gustPhase: 0} : rollOlympicWind(distanceM);
    const resolvedTheme = mode === 'darts' ? 'club' : theme === 'club' ? 'stadium' : theme;
    online.sendMessage({
      kind: 'start_match',
      mode,
      theme: resolvedTheme,
      distanceM,
      dartsStart,
      peers: online.peers,
      windVx: freshW.vx,
      windVy: freshW.vy,
    });
    startFreshMatch(
      mode,
      'online',
      resolvedTheme,
      distanceM,
      dartsStart,
      undefined,
      online.peers.map((p) => p.name),
      freshW
    );
    setShowOnlineModal(false);
    if (typeof window !== 'undefined' && window.innerHeight > window.innerWidth) {
      setFullscreen(true);
    }
  };

  return (
    <div
      ref={rootRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        fullscreen
          ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x juzoor-fs-safe-bottom flex flex-col overflow-hidden bg-[#040914] text-slate-100'
          : 'flex h-full w-full flex-col overflow-hidden rounded-3xl border border-amber-400/25 bg-[#040914] text-slate-100 shadow-2xl'
      }
      style={{backgroundColor: ARENA_THEMES[theme].bgHex}}
    >
      {/* Sleek Single-Row Championship Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-slate-950/90 px-2.5 py-1.5 backdrop-blur-md sm:px-4 sm:py-2">
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          {fullscreen ? (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-xs font-bold text-slate-200 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isAr ? 'خروج' : 'Exit'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowLaunch(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-2.5 text-xs font-black text-amber-200 hover:bg-amber-500/20"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isAr ? 'القائمة' : 'Modes'}</span>
            </button>
          )}
          <div className="hidden min-w-0 sm:block">
            <h3 className="truncate text-sm font-black tracking-tight text-amber-50">
              {isAr ? 'بطولة الرماية والسهام الملكية 3D' : 'Royal Archery & Darts 3D'}
            </h3>
            <p className="truncate text-[10px] font-medium tabular-nums text-slate-400">
              {mode === 'olympic'
                ? isAr
                  ? `الرماية الأولمبية · ${distanceM}م · ${ARENA_THEMES[theme].nameAr}`
                  : `Olympic Archery · ${distanceM}m · ${ARENA_THEMES[theme].nameEn}`
                : mode === 'darts'
                  ? isAr
                    ? `بطولة السهام ${dartsStart} · إنهاء مزدوج`
                    : `World Darts ${dartsStart} · Double-Out`
                  : isAr
                    ? stageConfig.titleAr
                    : stageConfig.titleEn}
            </p>
          </div>
        </div>

        {/* Scrollable Single-Row Controls on Mobile */}
        <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-initial sm:flex-wrap sm:justify-end sm:overflow-visible">
          {/* Quick Mode Switcher */}
          <div className="inline-flex shrink-0 rounded-xl border border-slate-700/60 bg-slate-900/90 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => startFreshMatch('olympic', playMode === 'online' ? 'ai' : playMode)}
              className={`h-7 whitespace-nowrap rounded-lg px-2 transition ${
                mode === 'olympic' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isAr ? '🏹 رماية' : '🏹 Bow'}
            </button>
            <button
              type="button"
              onClick={() => startFreshMatch('darts', playMode === 'online' ? 'ai' : playMode, 'club')}
              className={`h-7 whitespace-nowrap rounded-lg px-2 transition ${
                mode === 'darts' ? 'bg-rose-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isAr ? '🎯 سهام' : '🎯 Darts'}
            </button>
            <button
              type="button"
              onClick={() => startFreshMatch('stages', 'ai', undefined, undefined, undefined, stageNum)}
              className={`h-7 whitespace-nowrap rounded-lg px-2 transition ${
                mode === 'stages' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isAr ? '⭐ 100' : '⭐ 100'}
            </button>
          </div>

          {mode === 'olympic' && (
            <div className="inline-flex shrink-0 rounded-xl border border-slate-700/60 bg-slate-900/90 p-0.5 text-[10px] font-bold tabular-nums">
              {([30, 50, 70, 90] as OlympicDistance[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => startFreshMatch('olympic', playMode, theme, d)}
                  className={`h-7 rounded-lg px-1.5 transition ${
                    distanceM === d ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {d}m
                </button>
              ))}
            </div>
          )}

          {mode === 'stages' && (
            <button
              type="button"
              onClick={() => setShowStagePicker(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-2 text-xs font-bold text-emerald-200"
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span className="tabular-nums">{completedStagesCount}/100</span>
            </button>
          )}

          {/* Theme Switcher */}
          {!isDartsFace && (
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'stadium' ? 'castle' : 'stadium'))}
              title={isAr ? 'تبديل البيئة' : 'Switch Arena'}
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-slate-700/60 bg-slate-900 px-2 text-[11px] font-bold text-slate-200 hover:text-white"
            >
              <span>{theme === 'stadium' ? '🏟' : '🏰'}</span>
            </button>
          )}

          {/* Online Room Button */}
          <button
            type="button"
            onClick={() => setShowOnlineModal(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-2 text-[11px] font-bold text-emerald-200"
          >
            <Globe className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{isAr ? 'غرفة أصدقاء' : 'Online'}</span>
          </button>

          {/* Armory Button */}
          <button
            type="button"
            onClick={() => setShowArmory(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-400/45 bg-amber-500/15 px-2 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25"
          >
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span className="tabular-nums">{profile.coins}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            aria-label={isAr ? 'دليل اللعب' : 'Guide'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900 text-slate-300 hover:text-white"
          >
            <BookOpen className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              startFreshMatch(mode, playMode, theme, distanceM, dartsStart, stageNum)
            }
            aria-label={isAr ? 'إعادة الجولة' : 'Reset'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900 text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900 text-slate-300 hover:text-white"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <DeepLinkShareButton
            lang={lang}
            gameId="archery"
            roomCode={online.roomCode}
            compact
            variant="gold"
            className="h-8 w-8 rounded-xl"
          />

          {/* Unified Fullscreen Play Button */}
          <UnifiedFullscreenButton
            lang={lang}
            isFullscreen={fullscreen}
            mode={fs.mode}
            supportsNative={fs.supportsNative}
            onClick={toggleFullscreen}
            variant="cyan"
            className="h-8 px-2.5"
          />
        </div>
      </div>

      {/* Main Full-Viewport 3D Arena Canvas Stage */}
      <div ref={wrapRef} className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`block h-full w-full touch-none select-none ${
            canHumanAim ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />

        {/* Floating Multi-Player Scoreboard & 20s Turn Timer Rings (supports 1..4 players cleanly!) */}
        <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex flex-wrap items-start justify-between gap-2 sm:inset-x-3 sm:top-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {players.map((p, i) => {
              const isAct = i === activePlayerIdx && !winner && !stageResult;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 backdrop-blur-md transition ${
                    isAct
                      ? 'border-amber-400/75 bg-slate-950/90 shadow-lg shadow-amber-500/15'
                      : 'border-white/10 bg-slate-950/65 opacity-85'
                  }`}
                >
                  <TimerRingBadge
                    active={isAct && mode !== 'stages'}
                    timeLeft={turnTimeLeft}
                    color={p.accentColor}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{backgroundColor: p.accentColor}}
                      />
                      <span className="max-w-[82px] truncate text-[11px] font-bold text-slate-100">
                        {p.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] tabular-nums text-slate-300">
                      <span className="font-black text-amber-200">{p.totalScore}</span>
                      {mode === 'darts' && (
                        <span className="text-slate-400">· {p.dartsLeftInTurn}🎯</span>
                      )}
                      {mode === 'olympic' && (
                        <span className="text-slate-400">
                          · {p.arrowsFired}/{OLYMPIC_ARROWS_PER_MATCH}
                        </span>
                      )}
                      {mode === 'stages' && (
                        <span className="text-emerald-300">
                          · {p.arrowsFired}/{stageConfig.arrowsAllowed} (Par {stageConfig.parScore})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Wind Indicator OR Smart Darts Double-Out Checkout Guide */}
          <div className="flex flex-col items-end gap-1.5">
            {!isDartsFace && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-sky-400/35 bg-slate-950/85 px-3 py-1.5 text-xs font-bold backdrop-blur-md">
                <Wind className="h-3.5 w-3.5 text-sky-300" />
                <span className="tabular-nums text-sky-100">
                  {Math.abs(wind.vx).toFixed(1)} m/s {wind.vx >= 0 ? '→' : '←'}
                </span>
                {stageConfig.gusty && mode === 'stages' && (
                  <span className="text-[10px] font-black text-amber-300">
                    {isAr ? 'عاصفة!' : 'GUST!'}
                  </span>
                )}
              </div>
            )}

            {mode === 'darts' && checkoutHint && (
              <div className="rounded-2xl border border-emerald-400/45 bg-emerald-950/85 px-3 py-1.5 text-[11px] font-black text-emerald-200 shadow-lg backdrop-blur-md">
                <span className="text-emerald-400">{isAr ? 'الإنهاء: ' : 'OUT: '}</span>
                <span dir="ltr" className="tabular-nums">
                  {checkoutHint.join(' · ')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Floating Pro Callout Banner */}
        {callout && (
          <div
            className="pointer-events-none absolute top-20 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-amber-300/65 bg-slate-950/92 px-5 py-2 text-center shadow-[0_8px_32px_rgba(251,191,36,0.28)] backdrop-blur-md sm:top-16"
          >
            <div className="text-sm font-black tracking-wide sm:text-base" style={{color: callout.color}}>
              {callout.text}
            </div>
            {callout.subtext && (
              <div className="text-[10px] font-bold text-slate-300">{callout.subtext}</div>
            )}
          </div>
        )}

        {/* Subtle Bottom Touch-Control Hint */}
        {canHumanAim && !isShooting && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-1.5 text-[11px] font-bold text-slate-200 backdrop-blur-md">
            {isDartsFace
              ? isAr
                ? 'اسحب بالإصبع للتصويب نحو اللوحة ثم اترك لرمي السهم'
                : 'Drag to aim dartboard & release to throw'
              : isAr
                ? 'اسحب بإصبع واحد لشدّ القوس والتصويب ثم اترك للإطلاق'
                : '1-finger drag to draw bow & aim — release to shoot'}
          </div>
        )}

        {/* Launch Mode Selector Overlay */}
        {showLaunch && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0B1120]/90 p-3 backdrop-blur-md sm:p-5">
            <div className="max-h-[92dvh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-3xl border border-[#1E293B] bg-[#0B1120] p-5 shadow-2xl sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-amber-50 sm:text-2xl">
                    {isAr ? 'بطولة الرماية والسهام الملكية 3D' : 'Royal Archery & Darts Pro 3D'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                    {isAr
                      ? 'إضاءة استوديو فائقة · كاميرا Bullet-Time البطيئة · تحدّي 2 إلى 4 لاعبين · 100 مرحلة مهارة'
                      : 'Ultra-HD 3D perspective arenas · Bullet-Time slow-mo follow cam · 2–4 player duels · 100 skill stages'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <DeepLinkShareButton
                    lang={lang}
                    gameId="archery"
                    roomCode={online.roomCode}
                    compact
                    variant="gold"
                    className="h-9 w-9"
                  />
                  <UnifiedFullscreenButton
                    lang={lang}
                    isFullscreen={fullscreen}
                    mode={fs.mode}
                    supportsNative={fs.supportsNative}
                    onClick={toggleFullscreen}
                    variant="subtle"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() => setShowLaunch(false)}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Prominent Solo Progressive Campaign Hero Button (Zero AI Turns) */}
              {(() => {
                const nextStageCfg = generateArcheryStage(stageNum);
                return (
                  <button
                    type="button"
                    onClick={() => startFreshMatch('stages', 'ai', undefined, undefined, undefined, stageNum)}
                    className="group relative flex w-full flex-col items-start justify-between gap-3 overflow-hidden rounded-2xl border border-[#F59E0B]/60 bg-[#151F32] p-4 text-start shadow-lg transition hover:border-[#F59E0B] sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-black text-amber-100 sm:text-lg">
                          {isAr
                            ? '🎯 لعب فردي (مراحل متدرجة بدون خصم)'
                            : '🎯 Solo Campaign (Progressive Stages — No AI)'}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-300 sm:text-xs">
                        {isAr
                          ? `المرحلة ${stageNum} · ${nextStageCfg.arrowsAllowed} أسهم · المطلوب ${nextStageCfg.parScore} نقطة · رياح ${Math.abs(nextStageCfg.windX).toFixed(1)} م/ث · تقدّمك ${completedStagesCount}/100`
                          : `Stage ${stageNum} · ${nextStageCfg.arrowsAllowed} Arrows · Target ${nextStageCfg.parScore} pts · Wind ${Math.abs(nextStageCfg.windX).toFixed(1)} m/s · ${completedStagesCount}/100 Cleared`}
                      </p>
                    </div>
                    <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-xs font-black text-[#0B1120] shadow-md transition group-hover:bg-[#FBBF24]">
                      <span>{isAr ? `العب المرحلة ${stageNum}` : `Play Stage ${stageNum}`}</span>
                      {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                    </div>
                  </button>
                );
              })()}

              {/* 3 Flagship Modes */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => startFreshMatch('olympic', playMode, theme === 'club' ? 'stadium' : theme, distanceM)}
                  className="flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-4 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] text-lg">
                      🏹
                    </div>
                    <h4 className="mt-3 text-sm font-black text-white">
                      {isAr ? 'الرماية الأولمبية الملكية' : 'Olympic Archery Duel'}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {isAr
                        ? 'مسافات 30م و50م و70م و90م مع فيزياء الرياح الحية وقوس مرن ثلاثي الأبعاد.'
                        : '30m, 50m, 70m & 90m FITA targets with live wind ribbon & flexing bow physics.'}
                    </p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#F59E0B]">
                    <span>{isAr ? 'ابدأ الآن' : 'Play Now'}</span>
                    {isAr ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => startFreshMatch('darts', playMode, 'club', undefined, dartsStart)}
                  className="flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-4 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] text-lg">
                      🎯
                    </div>
                    <h4 className="mt-3 text-sm font-black text-white">
                      {isAr ? 'بطولة السهام العالمية' : 'Royal 301 / 501 Darts'}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {isAr
                        ? 'قواعد Double-Out الأصلية مع دليل الإنهاء الذكي ولوح سيزال فاخر.'
                        : 'Authentic Double-Out rules, smart checkout hints & woven sisal bristle board.'}
                    </p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#F59E0B]">
                    <span>{dartsStart} Double-Out</span>
                    {isAr ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => startFreshMatch('stages', 'ai', undefined, undefined, undefined, stageNum)}
                  className="flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#151F32] p-4 text-start transition hover:border-[#F59E0B]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] text-lg">
                      ⭐
                    </div>
                    <h4 className="mt-3 text-sm font-black text-white">
                      {isAr ? '100 مرحلة تحدي ومهارة' : '100 Skill & Trick Stages'}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {isAr
                        ? 'أهداف متحركة وبندول متأرجح وعواصف رياح مع تقييم 3 نجوم ومكافآت عملات.'
                        : 'Moving targets, swinging pendulums, windstorms & 3-star coin rewards.'}
                    </p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold tabular-nums text-[#F59E0B]">
                    <span>{completedStagesCount}/100</span>
                    {isAr ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  </div>
                </button>
              </div>

              {/* Player Mode + Arena + Darts Start Selectors */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1E293B] bg-[#151F32] p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">
                    {isAr ? 'عدد اللاعبين' : 'Players Mode'}
                  </label>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setPlayMode('ai')}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold ${
                        playMode === 'ai' ? 'bg-[#F59E0B] text-[#0B1120]' : 'border border-[#1E293B] bg-[#0B1120] text-slate-300'
                      }`}
                    >
                      <Bot className="h-3 w-3" />
                      AI
                    </button>
                    {([2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          setPlayMode('local');
                          setLocalPlayerCount(cnt);
                        }}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold ${
                          playMode === 'local' && localPlayerCount === cnt
                            ? 'bg-[#F59E0B] text-[#0B1120]'
                            : 'border border-[#1E293B] bg-[#0B1120] text-slate-300'
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">
                    {isAr ? 'بيئة اللعب 3D' : '3D Arena Environment'}
                  </label>
                  <div className="flex gap-1">
                    {(['stadium', 'castle'] as ArenaThemeId[]).map((tid) => (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setTheme(tid)}
                        className={`h-8 flex-1 rounded-lg px-2 text-[11px] font-bold ${
                          theme === tid ? 'bg-[#F59E0B] text-[#0B1120]' : 'border border-[#1E293B] bg-[#0B1120] text-slate-300'
                        }`}
                      >
                        {tid === 'stadium' ? (isAr ? '🏟 الملعب' : 'Stadium') : isAr ? '🏰 القصر' : 'Castle'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300">
                    {isAr ? 'نقاط الدارتس / صعوبة AI' : 'Darts / AI Level'}
                  </label>
                  <div className="flex gap-1">
                    {([301, 501] as DartsStartScore[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDartsStart(s)}
                        className={`h-8 rounded-lg px-2.5 text-[11px] font-bold tabular-nums ${
                          dartsStart === s ? 'bg-[#F59E0B] text-[#0B1120]' : 'border border-[#1E293B] bg-[#0B1120] text-slate-300'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as ArcheryDifficulty)}
                      className="h-8 flex-1 rounded-lg border border-[#1E293B] bg-[#0B1120] px-1.5 text-[11px] font-bold text-slate-200"
                    >
                      <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
                      <option value="medium">{isAr ? 'متوسط' : 'Med'}</option>
                      <option value="hard">{isAr ? 'محترف' : 'Pro'}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Footer Quick Links */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1 font-bold"
                    style={{color: rank.color}}
                  >
                    <Award className="h-4 w-4" />
                    {isAr ? rank.labelAr : rank.labelEn}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 font-bold tabular-nums text-amber-300">
                    <Coins className="h-4 w-4" />
                    {profile.coins}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowLaunch(false);
                      setShowArmory(true);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{isAr ? 'متجر الأقواس والسهام' : 'Armory Shop'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLaunch(false);
                      setShowOnlineModal(true);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>{isAr ? 'غرفة أصدقاء (حتى 4)' : 'Online Room (4P)'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Match Winner Overlay */}
        {winner && mode !== 'stages' && (
          <div className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-amber-400/45 bg-[#08152E] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <h4 className="text-xl font-black text-amber-50">
                  {isAr ? `البطل: ${winner.name}!` : `Champion: ${winner.name}!`}
                </h4>
                <p className="mt-1 text-xs tabular-nums text-slate-400">
                  {mode === 'darts'
                    ? isAr
                      ? 'إنهاء مزدوج مثالي!'
                      : 'Double-Out Victory!'
                    : isAr
                      ? `مجموع النقاط: ${winner.totalScore}`
                      : `Final Score: ${winner.totalScore}`}
                </p>
              </div>
              {lastReward && (
                <div className="flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="h-3.5 w-3.5" />+{lastReward.coins}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Award className="h-3.5 w-3.5" />+{lastReward.xp} XP
                  </span>
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowArmory(true)}
                  className="h-11 flex-1 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:bg-slate-800"
                >
                  {isAr ? 'المتجر' : 'Armory'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (playMode === 'online') online.sendMessage({kind: 'rematch'});
                    startFreshMatch(mode, playMode, theme, distanceM, dartsStart);
                  }}
                  className="h-11 flex-[1.5] rounded-xl bg-amber-400 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  {isAr ? 'مباراة جديدة' : 'Play Again'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage Complete Overlay (Golden Celebration Card for 100 Solo Stages) */}
        {stageResult && mode === 'stages' && (
          <div className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
            <div
              className={`w-full max-w-sm space-y-4 rounded-3xl border p-6 text-center shadow-2xl ${
                stageResult.stars > 0
                  ? 'border-amber-300/70 bg-gradient-to-b from-[#2A1D06] via-[#131826] to-[#0A1324] shadow-amber-950/60'
                  : 'border-slate-600/60 bg-[#0A162E]'
              }`}
            >
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border ${
                  stageResult.stars > 0
                    ? 'border-amber-300/60 bg-amber-400/20 text-amber-300 shadow-lg shadow-amber-500/20'
                    : 'border-slate-600/50 bg-slate-800/70 text-slate-300'
                }`}
              >
                {stageResult.stars > 0 ? <Trophy className="h-8 w-8" /> : <Target className="h-8 w-8" />}
              </div>

              <div>
                <h4
                  className={`text-xl font-black tracking-tight ${
                    stageResult.stars > 0 ? 'text-amber-200' : 'text-slate-100'
                  }`}
                >
                  {stageResult.stars > 0
                    ? isAr
                      ? `مبروك! اجتزت المرحلة ${stageNum}`
                      : `Victory! Stage ${stageNum} Cleared`
                    : isAr
                      ? 'اقتربت كثيراً — حاول مجدداً'
                      : 'So Close — Try Again!'}
                </h4>
                <p className="mt-1.5 text-xs font-semibold tabular-nums text-slate-300">
                  {isAr
                    ? `مجموعك: ${stageResult.score} نقطة · المطلوب: ${stageConfig.parScore} نقطة`
                    : `Your Score: ${stageResult.score} · Target: ${stageConfig.parScore} pts`}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2.5 py-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-8 w-8 transition ${
                      s <= stageResult.stars
                        ? 'scale-110 fill-amber-400 text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>

              {stageResult.stars > 0 && (
                <div className="space-y-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                  <div className="flex items-center justify-center gap-4 text-xs font-black tabular-nums">
                    <span className="text-amber-300">
                      +{stageResult.coins} {isAr ? 'عملة ذهبية' : 'Coins'}
                    </span>
                    <span className="text-emerald-300">
                      +{stageResult.xp} XP
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-emerald-200/90">
                    {isAr
                      ? '✓ تم حفظ تقدّمك تلقائياً'
                      : '✓ Progress saved automatically'}
                  </p>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => startFreshMatch('stages', 'ai', undefined, undefined, undefined, stageNum)}
                  className="h-11 flex-1 rounded-xl border border-slate-600/80 bg-slate-900 text-xs font-bold text-slate-200 transition hover:bg-slate-800"
                >
                  {isAr ? 'إعادة المرحلة' : 'Retry Stage'}
                </button>
                {stageResult.stars > 0 && stageNum < MAX_ARCHERY_STAGES && (
                  <button
                    type="button"
                    onClick={() => startFreshMatch('stages', 'ai', undefined, undefined, undefined, stageNum + 1)}
                    className="inline-flex h-11 flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-xs font-black text-slate-950 shadow-lg shadow-amber-950/50 transition hover:from-amber-300 hover:to-yellow-200"
                  >
                    <span>{isAr ? 'المرحلة التالية' : 'Next Stage'}</span>
                    {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 100 Skill Stages Picker Modal */}
      {showStagePicker && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[84dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-700 bg-[#0A152C] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h4 className="text-base font-black text-slate-50">
                  {isAr ? 'مراحل الرماية والتحدي (1 – 100)' : 'Skill & Trick Stages (1 – 100)'}
                </h4>
                <p className="text-xs tabular-nums text-slate-400">
                  {isAr ? `مُكتمل: ${completedStagesCount}/100` : `Completed: ${completedStagesCount}/100`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStagePicker(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2 overflow-y-auto p-4 sm:grid-cols-6">
              {Array.from({length: MAX_ARCHERY_STAGES}).map((_, i) => {
                const n = i + 1;
                const info = stagesProgress.completed[n];
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setShowStagePicker(false);
                      startFreshMatch('stages', 'ai', undefined, undefined, undefined, n);
                    }}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 text-xs font-bold tabular-nums transition ${
                      n === stageNum
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : info
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span>{n}</span>
                    {info && (
                      <span className="mt-0.5 flex gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <span
                            key={s}
                            className={`h-1 w-1 rounded-full ${
                              s <= info.stars ? 'bg-amber-400' : 'bg-slate-700'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Online 2-to-4 Player Room Modal */}
      {showOnlineModal && (
        <div
          className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-emerald-400/40 bg-[#08152C] p-5 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-emerald-300" />
                <h4 className="text-base font-black">
                  {isAr ? 'غرفة أصدقاء (حتى 4 لاعبين)' : 'Friend Room (Up to 4 Players)'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowOnlineModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-400">
                {isAr ? 'اسمك في البطولة' : 'Your Player Name'}
              </label>
              <input
                type="text"
                value={online.playerName}
                maxLength={20}
                onChange={(e) => online.setPlayerName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm font-semibold text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            {!online.roomCode ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => online.createRoom()}
                  className="h-11 w-full rounded-xl bg-emerald-400 text-xs font-black text-slate-950 transition hover:bg-emerald-300"
                >
                  {isAr ? 'إنشاء غرفة جديدة (2–4 لاعبين)' : 'Create New Room (2–4P)'}
                </button>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={isAr ? 'رمز الغرفة (4 أرقام)' : '4-digit code'}
                    value={roomInput}
                    maxLength={4}
                    onChange={(e) => setRoomInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="h-10 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-center font-mono text-sm font-bold tracking-widest text-amber-300 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => online.joinRoom(roomInput)}
                    className="h-10 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    {isAr ? 'انضمام' : 'Join'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400">
                      {isAr ? 'رمز الغرفة' : 'Room Code'}
                    </p>
                    <p className="font-mono text-2xl font-black tracking-[0.2em] text-amber-300">
                      {online.roomCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(online.roomCode || '');
                        showCallout(isAr ? 'تم نسخ الرمز!' : 'Code copied!', undefined, '#34D399', 1200);
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-xs font-bold text-slate-200"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <CopyInviteLinkButton lang={lang} gameId="archery" roomCode={online.roomCode} compact />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-300">
                    {isAr ? `اللاعبون المتصلون (${online.peers.length}/4)` : `Connected Players (${online.peers.length}/4)`}
                  </p>
                  {online.peers.map((peer, idx) => (
                    <div
                      key={peer.clientId}
                      className="flex items-center justify-between rounded-xl bg-slate-900/90 px-3 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-2 font-bold">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{backgroundColor: PLAYER_ACCENTS[idx % 4]}}
                        />
                        {peer.name}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        {peer.isHost ? (isAr ? 'المضيف' : 'Host') : `P${idx + 1}`}
                      </span>
                    </div>
                  ))}
                </div>

                {online.isHost ? (
                  <button
                    type="button"
                    disabled={online.peers.length < 2}
                    onClick={handleStartOnlineMatch}
                    className="h-11 w-full rounded-xl bg-emerald-400 text-xs font-black text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {online.peers.length < 2
                      ? isAr
                        ? 'بانتظار انضمام صديق واحد على الأقل…'
                        : 'Waiting for at least 1 friend…'
                      : isAr
                        ? `ابدأ البطولة (${online.peers.length} لاعبين)`
                        : `Start Match (${online.peers.length} Players)`}
                  </button>
                ) : (
                  <p className="text-center text-xs font-semibold text-emerald-300">
                    {isAr ? 'بانتظار بدء المضيف للمباراة…' : 'Waiting for host to start…'}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => online.leaveRoom()}
                  className="w-full text-center text-[11px] font-bold text-rose-300 hover:text-rose-200"
                >
                  {isAr ? 'مغادرة الغرفة' : 'Leave Room'}
                </button>
              </div>
            )}

            {online.error && (
              <p className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
                {online.error}
              </p>
            )}

            {!online.isSupabaseReady && (
              <p className="text-center text-[11px] text-amber-300">
                {isAr
                  ? 'يمكنك اللعب محلياً فوراً حتى 4 لاعبين (2 / 3 / 4) من نفس الجهاز!'
                  : 'You can play Local Pass & Play (2–4 Players) on the same device instantly!'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Free Armory Shop Modal */}
      <ArcheryArmoryModal
        open={showArmory}
        lang={lang}
        profile={profile}
        onSelectBow={handleSelectBow}
        onSelectArrow={handleSelectArrow}
        onSelectDart={handleSelectDart}
        onClose={() => setShowArmory(false)}
      />

      {/* How to Play Guide */}
      <HowToPlayModal
        open={showHowToPlay}
        gameId="archery"
        lang={lang}
        onClose={() => setShowHowToPlay(false)}
      />

      {/* Hidden unused reference guard so exitToGames stays clean for host integration */}
      {false && exitToGames ? null : null}
    </div>
  );
}
