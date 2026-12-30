import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Crown,
  Eye,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import type {Language} from '../../../types';
import {earnGameCoins} from '../../campaign/gameJuice';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {DriftAudioEngine} from './driftAudio';
import {DriftGarageModal} from './DriftGarageModal';
import {DriftScene3DEngine, ROAD_HALF_WIDTH} from './driftScene3d';
import type {DriftParticle, RacerRenderState} from './driftScene3d';
import {generateDriftTrack, LANE_CENTERS, sampleRoad} from './driftTrack';
import type {DriftTrackData} from './driftTrack';
import {
  DRIFT_CARS,
  DRIFT_TRACKS,
  formatRankOrdinal,
  getCareerStageConfig,
  getCarSpec,
  getEffectiveCarStats,
  getTrackMeta,
  getTuningCost,
  loadDriftSave,
  MAX_DRIFT_STAGE,
  MAX_TUNING_LEVEL,
  normalizeTrackId,
  saveDriftSave,
} from './driftTypes';
import type {
  DriftCameraMode,
  DriftCarId,
  DriftMode,
  DriftSaveState,
  DriftTrackId,
  DriftTuningKey,
} from './driftTypes';
import {useDriftOnlineRoom} from './useDriftOnlineRoom';
import type {DriftOnlineMessage} from './useDriftOnlineRoom';

interface RoyalDriftGameProps {
  lang: Language;
  muted?: boolean;
  onCoinsEarned?: (amount: number) => void;
}

interface SimRacer extends RacerRenderState {
  vy: number;
  nitro: number;
  nitroMax: number;
  shields: number;
  lap: number;
  finishMs: number | null;
  aiTargetX: number;
  aiLaneTimer: number;
  aiSkill: number;
  nearMissCooldown: number;
  airTimeSec: number;
  driftTimer: number;
  driftCombo: number;
  driftScore: number;
  takedowns: number;
  overtaken: number;
  gear: number;
  rpmNorm: number;
  maxSpeedKmh: number;
  totalScore: number;
  baseSpeedKmh: number;
  accelMult: number;
  steerMult: number;
  nitroBurnMult: number;
  nitroBoostMult: number;
}

interface RaceSummary {
  mode: DriftMode;
  rank: number;
  totalRacers: number;
  finishSec: number;
  distanceM: number;
  stars: number;
  coinsEarned: number;
  takedowns: number;
  overtaken?: number;
  maxSpeedKmh: number;
  score: number;
  completedStage?: number;
  nextStage?: number;
  isBoss?: boolean;
  isNewEndlessBest?: boolean;
  p2Rank?: number;
}

const AI_NAMES_AR = [
  'فهد البرق',
  'صقر الليل',
  'نيون إكس',
  'العاصفة',
  'الذئب الذهبي',
  'شهاب التوربو',
  'البرق الأسود',
];
const AI_NAMES_EN = [
  'APEX VIPER',
  'NIGHT FALCON',
  'NEON PULSE',
  'ZERO G',
  'GOLD WOLF',
  'TURBO METEOR',
  'BLACK LIGHTNING',
];
const AI_CARS: DriftCarId[] = [
  'crimson_viper',
  'cyan_tempest',
  'obsidian_phantom',
  'aurum_gt',
  'crimson_viper',
  'cyan_tempest',
  'obsidian_phantom',
];
const DRIFT_PARTICLE_POOL_SIZE = 45;

const GEAR_BANDS: ReadonlyArray<[number, number]> = [
  [0, 68],
  [52, 132],
  [114, 198],
  [174, 265],
  [238, 340],
  [310, 495],
];

function computeGearAndRpm(speedKmh: number, nitroActive: boolean): {gear: number; rpmNorm: number} {
  const v = Math.max(0, speedKmh);
  let gear = 1;
  if (v >= 335) gear = 6;
  else if (v >= 260) gear = 5;
  else if (v >= 195) gear = 4;
  else if (v >= 130) gear = 3;
  else if (v >= 68) gear = 2;
  const [lo, hi] = GEAR_BANDS[gear - 1];
  const ratio = Math.max(0, Math.min(1, (v - lo) / Math.max(1, hi - lo)));
  const rpmNorm = Math.max(0.18, Math.min(1, 0.24 + ratio * 0.72 + (nitroActive ? 0.08 : 0)));
  return {gear, rpmNorm};
}

export function RoyalDriftGame({lang, muted: externalMuted, onCoinsEarned}: RoyalDriftGameProps) {
  const isAr = lang === 'ar';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engine3DRef = useRef<DriftScene3DEngine | null>(null);
  const audioRef = useRef<DriftAudioEngine | null>(null);

  const [save, setSave] = useState<DriftSaveState>(() => loadDriftSave());
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const effectiveMuted = externalMuted !== undefined ? externalMuted || save.muted : save.muted;

  useEffect(() => {
    const engine = new DriftAudioEngine();
    engine.setMuted(effectiveMuted);
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(effectiveMuted);
  }, [effectiveMuted]);

  // UI state
  const [screen, setScreen] = useState<'menu' | 'racing' | 'paused' | 'results'>('menu');
  const screenRef = useRef(screen);
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  const [activeMode, setActiveMode] = useState<DriftMode>('career');
  const [selectedTrack, setSelectedTrack] = useState<DriftTrackId>('dubai');
  const [garageOpen, setGarageOpen] = useState(false);
  const [multiTab, setMultiTab] = useState<'ai' | 'split2' | 'online'>('ai');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [countdown, setCountdown] = useState<number>(0);
  const countdownRef = useRef(0);
  const [summary, setSummary] = useState<RaceSummary | null>(null);

  // Throttled HUD snapshot from 60fps loop
  const [hud, setHud] = useState({
    rank: 1,
    totalRacers: 8,
    lap: 1,
    totalLaps: 2,
    progressPct: 0,
    shields: 5,
    speedKmh: 0,
    gear: 1,
    rpmNorm: 0.2,
    nitroPct: 100,
    nitroActive: false,
    distanceM: 0,
    overtaken: 0,
    score: 0,
    takedowns: 0,
    driftCombo: 0,
    driftScore: 0,
    nearMissBoost: 0,
    activeStage: 1,
    isBoss: false,
    p2Rank: 2,
    p2SpeedKmh: 0,
    p2NitroPct: 100,
    p2Lap: 1,
  });

  const [toast, setToast] = useState<{text: string; sub?: string; color: string; id: number} | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const pushToast = useCallback((text: string, sub?: string, color = '#FDE047') => {
    const id = Date.now() + Math.random();
    setToast({text, sub, color, id});
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 1700);
  }, []);

  // Live refs for physics loop
  const trackRef = useRef<DriftTrackData>(generateDriftTrack('dubai', 1, 2268));
  const racersRef = useRef<SimRacer[]>([]);
  const particlesRef = useRef<DriftParticle[]>(
    Array.from({length: DRIFT_PARTICLE_POOL_SIZE}, () => ({
      active: false,
      wx: 0,
      wy: 0,
      wz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#FBBF24',
      kind: 'spark' as const,
    }))
  );
  const particleCursorRef = useRef(0);
  const raceMetaRef = useRef<{
    mode: DriftMode;
    stage: number;
    laps: number;
    lapLength: number;
    isBoss: boolean;
    elapsedSec: number;
    skyScroll: number;
    shake: number;
    slowMoTimer: number;
    nearMissBoostTimer: number;
    lastHudSync: number;
    lastNetSync: number;
    finished: boolean;
    trackId: DriftTrackId;
  }>({
    mode: 'career',
    stage: 1,
    laps: 2,
    lapLength: 3800,
    isBoss: false,
    elapsedSec: 0,
    skyScroll: 0,
    shake: 0,
    slowMoTimer: 0,
    nearMissBoostTimer: 0,
    lastHudSync: 0,
    lastNetSync: 0,
    finished: false,
    trackId: 'dubai',
  });

  // Input state (keyboard + touch)
  const keysRef = useRef({
    p1Left: false,
    p1Right: false,
    p1Up: false,
    p1Down: false,
    p1Nitro: false,
    p2Left: false,
    p2Right: false,
    p2Up: false,
    p2Down: false,
    p2Nitro: false,
  });

  const onlineRef = useRef<{isHost: boolean; peersLen: number; launch: () => void}>({
    isHost: false,
    peersLen: 0,
    launch: () => {},
  });

  // Online Room Hook
  const handleOnlineMessage = useCallback(
    (msg: DriftOnlineMessage, senderId: string) => {
      if (msg.kind === 'start_race') {
        startRaceInternal('online', {
          trackId: normalizeTrackId(msg.trackId),
          laps: msg.laps,
          lapLength: msg.lapLength,
          seed: msg.seed,
          onlinePeers: msg.peers,
        });
      } else if (msg.kind === 'pos_update') {
        const peer = racersRef.current.find((r) => r.id === senderId || r.id === msg.senderId);
        if (peer && !peer.isPlayer) {
          peer.z = peer.z + (msg.z - peer.z) * 0.45;
          peer.x = peer.x + (msg.x - peer.x) * 0.45;
          peer.y = msg.y;
          peer.speed = msg.speed;
          peer.steerYaw = msg.steerYaw;
          peer.nitroActive = msg.nitroActive;
          peer.carId = msg.carId;
          peer.name = msg.name;
          if (msg.finished && peer.finishMs === null) {
            peer.finishMs = msg.finishMs ?? Math.round(raceMetaRef.current.elapsedSec * 1000);
          }
        }
      } else if (msg.kind === 'rematch') {
        if (onlineRef.current.isHost && onlineRef.current.peersLen >= 2) {
          onlineRef.current.launch();
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const online = useDriftOnlineRoom({
    isAr,
    carId: save.selectedCar,
    onMessage: handleOnlineMessage,
  });
  const onlineHookRef = useRef(online);
  onlineHookRef.current = online;

  // Persist save helper
  const updateSave = useCallback((updater: (prev: DriftSaveState) => DriftSaveState) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      saveDriftSave(next);
      return next;
    });
  }, []);

  // Unified fullscreen controller (native API + honest in-page expanded fallback)
  const fs = useUnifiedFullscreen({
    targetRef: containerRef,
    exitOnEscape: false,
  });
  const isFullscreen = fs.isFullscreen;
  const toggleFullscreen = useCallback(() => {
    void fs.toggle();
  }, [fs]);

  // Recycled fixed pool of max 45 lightweight 3D world-space particles
  const spawnBurst = useCallback(
    (
      wx: number,
      wy: number,
      wz: number,
      color: string,
      count: number,
      kind: DriftParticle['kind'] = 'spark',
      spread = 8
    ) => {
      const pool = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const slot = pool[particleCursorRef.current];
        particleCursorRef.current = (particleCursorRef.current + 1) % DRIFT_PARTICLE_POOL_SIZE;
        const ang = Math.random() * Math.PI * 2;
        const spd = spread * (0.35 + Math.random() * 0.85);
        slot.active = true;
        slot.wx = wx;
        slot.wy = wy;
        slot.wz = wz;
        slot.vx = Math.cos(ang) * spd;
        slot.vy = 2.5 + Math.random() * (spread * 0.65);
        slot.vz = Math.sin(ang) * spd;
        slot.life = 0.3 + Math.random() * 0.35;
        slot.maxLife = 0.65;
        slot.size = kind === 'shard' ? 2.2 + Math.random() * 1.4 : 1.1 + Math.random() * 1.2;
        slot.color = color;
        slot.kind = kind;
      }
    },
    []
  );

  // Build racers for any mode
  const startRaceInternal = useCallback(
    (
      mode: DriftMode,
      opts?: {
        stage?: number;
        trackId?: DriftTrackId;
        laps?: number;
        lapLength?: number;
        seed?: number;
        onlinePeers?: Array<{clientId: string; name: string; carId: DriftCarId}>;
      }
    ) => {
      audioRef.current?.unlockAndStartLoop();
      const s = saveRef.current;
      const stageNum = opts?.stage ?? s.selectedStage;
      const careerCfg = getCareerStageConfig(stageNum);

      const trackId: DriftTrackId =
        mode === 'career' ? careerCfg.trackId : normalizeTrackId(opts?.trackId ?? selectedTrack);
      const laps = mode === 'endless' ? 999 : mode === 'career' ? careerCfg.laps : (opts?.laps ?? 3);
      const lapLength =
        mode === 'career' ? careerCfg.lapLength : (opts?.lapLength ?? 2200);
      const seed = opts?.seed ?? (mode === 'career' ? stageNum * 137 + 91 : Math.floor(Math.random() * 9000) + 1);

      trackRef.current = generateDriftTrack(trackId, seed, lapLength);
      for (const p of particlesRef.current) p.active = false;
      setSummary(null);
      setActiveMode(mode);
      setSelectedTrack(trackId);

      const playerSpec = getCarSpec(s.selectedCar);
      const playerTuning = s.carTuning[s.selectedCar];
      const pStats = getEffectiveCarStats(playerSpec, playerTuning);

      const makeRacer = (
        id: string,
        name: string,
        carId: DriftCarId,
        startX: number,
        startZ: number,
        isPlayer: boolean,
        aiSkill: number,
        isBoss = false
      ): SimRacer => {
        const spec = getCarSpec(carId);
        const eff = isPlayer
          ? pStats
          : getEffectiveCarStats(spec, {topSpeed: 1, handling: 1, nitro: 1});
        return {
          id,
          name,
          carId,
          z: startZ,
          x: startX,
          y: 0,
          vy: 0,
          speed: 0,
          steerYaw: 0,
          driftAmount: 0,
          nitroActive: false,
          braking: false,
          wreckedTimer: 0,
          isPlayer,
          isBoss,
          shieldFlash: 0,
          nitro: eff.nitroCap,
          nitroMax: eff.nitroCap,
          shields: 5,
          lap: 1,
          finishMs: null,
          aiTargetX: startX,
          aiLaneTimer: 1 + Math.random() * 2,
          aiSkill,
          nearMissCooldown: 0,
          airTimeSec: 0,
          driftTimer: 0,
          driftCombo: 0,
          driftScore: 0,
          takedowns: 0,
          overtaken: 0,
          gear: 1,
          rpmNorm: 0.22,
          maxSpeedKmh: 0,
          totalScore: 0,
          baseSpeedKmh: eff.topSpeedKmh,
          accelMult: eff.accelMult,
          steerMult: eff.steerMult,
          nitroBurnMult: eff.nitroBurnMult,
          nitroBoostMult: eff.nitroBoostMult,
        };
      };

      const roster: SimRacer[] = [];
      if (mode === 'online' && opts?.onlinePeers && opts.onlinePeers.length >= 2) {
        opts.onlinePeers.forEach((p, idx) => {
          const lane = LANE_CENTERS[idx % 4];
          const isMe = p.clientId === online.clientId;
          roster.push(makeRacer(p.clientId, p.name, p.carId, lane, 12 + idx * 14, isMe, 1));
        });
      } else if (mode === 'split2') {
        roster.push(makeRacer('p1', isAr ? 'اللاعب 1' : 'PLAYER 1', s.selectedCar, LANE_CENTERS[1], 10, true, 1));
        const p2Car: DriftCarId = s.selectedCar === 'crimson_viper' ? 'cyan_tempest' : 'crimson_viper';
        roster.push(makeRacer('p2', isAr ? 'اللاعب 2' : 'PLAYER 2', p2Car, LANE_CENTERS[2], 10, true, 1));
        roster.push(makeRacer('ai1', isAr ? AI_NAMES_AR[0] : AI_NAMES_EN[0], 'obsidian_phantom', LANE_CENTERS[0], 34, false, 0.86));
        roster.push(makeRacer('ai2', isAr ? AI_NAMES_AR[1] : AI_NAMES_EN[1], 'aurum_gt', LANE_CENTERS[3], 56, false, 0.92));
      } else {
        // Strict 4-lane staggered grid with 7 distinct rivals (8 total racers in Career & Multi AI!)
        roster.push(
          makeRacer('p1', isAr ? 'أنت' : 'YOU', s.selectedCar, LANE_CENTERS[1], 10, true, 1)
        );
        const rivalCount = mode === 'endless' ? 6 : 7;
        const rivalLanes = [LANE_CENTERS[0], LANE_CENTERS[2], LANE_CENTERS[3], LANE_CENTERS[1]];
        const rivalSkillBase = mode === 'career' ? careerCfg.aiBaseSkill : mode === 'endless' ? 0.82 : 0.88;
        for (let i = 0; i < rivalCount; i++) {
          const isBossRival = mode === 'career' && careerCfg.isBoss && i === rivalCount - 1;
          const rCar: DriftCarId = isBossRival ? 'obsidian_phantom' : AI_CARS[i % AI_CARS.length];
          const rName = isBossRival
            ? (isAr ? 'الزعيم الملكي' : 'ROYAL BOSS')
            : isAr
              ? AI_NAMES_AR[i % AI_NAMES_AR.length]
              : AI_NAMES_EN[i % AI_NAMES_EN.length];
          const lane = rivalLanes[(i + (i >= 4 ? 1 : 0)) % 4];
          const startZ = mode === 'endless' ? 95 + i * 105 : 42 + i * 48;
          roster.push(
            makeRacer(
              `ai_${i}`,
              rName,
              rCar,
              lane,
              startZ,
              false,
              Math.min(1.02, rivalSkillBase + i * 0.025),
              isBossRival
            )
          );
        }
      }

      racersRef.current = roster;
      raceMetaRef.current = {
        mode,
        stage: stageNum,
        laps,
        lapLength,
        isBoss: mode === 'career' && careerCfg.isBoss,
        elapsedSec: 0,
        skyScroll: 0,
        shake: 0,
        slowMoTimer: 0,
        nearMissBoostTimer: 0,
        lastHudSync: 0,
        lastNetSync: 0,
        finished: false,
        trackId,
      };

      setCountdown(3);
      countdownRef.current = 3;
      setScreen('racing');
      audioRef.current?.playCountdownBeep(false);
    },
    [isAr, online.clientId, selectedTrack]
  );

  const launchOnlineRace = useCallback(() => {
    const seed = Math.floor(Math.random() * 9000) + 1;
    const peers = online.peers.length >= 2 ? online.peers : [
      {clientId: online.clientId, name: online.playerName, carId: saveRef.current.selectedCar, isHost: true, joinedAt: Date.now()},
    ];
    online.sendMessage({
      kind: 'start_race',
      seed,
      trackId: selectedTrack,
      laps: 3,
      lapLength: 2200,
      peers,
    });
    startRaceInternal('online', {
      trackId: selectedTrack,
      laps: 3,
      lapLength: 2200,
      seed,
      onlinePeers: peers,
    });
  }, [online, selectedTrack, startRaceInternal]);

  useEffect(() => {
    onlineRef.current = {
      isHost: online.isHost,
      peersLen: online.peers.length,
      launch: launchOnlineRace,
    };
  }, [launchOnlineRace, online.isHost, online.peers.length]);

  // Finish race & safely persist rewards + single-increment career progression
  const finishRace = useCallback(
    (p1: SimRacer, rank: number, totalRacers: number, p2Rank?: number) => {
      const meta = raceMetaRef.current;
      if (meta.finished) return;
      meta.finished = true;
      audioRef.current?.updateContinuous(false, 0, 0, false, false, 1, 0);
      audioRef.current?.playLapFanfare(rank === 1);

      const finishSec = Math.max(1, meta.elapsedSec);
      const distanceM = Math.round(p1.z);
      let stars = 0;
      let coinsEarned = 0;
      let completedStage: number | undefined;
      let nextStage: number | undefined;
      let isNewEndlessBest = false;

      if (meta.mode === 'career') {
        const cfg = getCareerStageConfig(meta.stage);
        stars = rank === 1 ? 3 : rank === 2 ? 2 : rank === 3 ? 1 : 0;
        const winBonus = rank === 1 ? cfg.rewardCoins : Math.round(cfg.rewardCoins * (0.45 + (4 - rank) * 0.15));
        coinsEarned = winBonus + p1.takedowns * 80 + Math.round(p1.driftScore * 0.25);
        completedStage = cfg.stage;
        if (stars >= 1) {
          nextStage = Math.min(MAX_DRIFT_STAGE, cfg.stage + 1);
          updateSave((prev) => ({
            ...prev,
            coins: prev.coins + coinsEarned,
            unlockedStage: Math.min(MAX_DRIFT_STAGE, Math.max(prev.unlockedStage, cfg.stage + 1)),
            selectedStage: Math.min(MAX_DRIFT_STAGE, cfg.stage + 1),
            starsByStage: {
              ...prev.starsByStage,
              [cfg.stage]: Math.max(prev.starsByStage[cfg.stage] ?? 0, stars),
            },
            bestSpeedKmh: Math.max(prev.bestSpeedKmh, p1.maxSpeedKmh),
            totalTakedowns: prev.totalTakedowns + p1.takedowns,
            totalWins: prev.totalWins + (rank === 1 ? 1 : 0),
          }));
        } else {
          nextStage = cfg.stage;
          updateSave((prev) => ({
            ...prev,
            coins: prev.coins + Math.round(coinsEarned * 0.5),
            bestSpeedKmh: Math.max(prev.bestSpeedKmh, p1.maxSpeedKmh),
            totalTakedowns: prev.totalTakedowns + p1.takedowns,
          }));
        }
      } else if (meta.mode === 'endless') {
        coinsEarned = Math.min(1600, 120 + Math.round(distanceM * 0.12) + p1.takedowns * 90);
        isNewEndlessBest = p1.totalScore > saveRef.current.endlessBest;
        updateSave((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          endlessBest: Math.max(prev.endlessBest, Math.round(p1.totalScore)),
          bestSpeedKmh: Math.max(prev.bestSpeedKmh, p1.maxSpeedKmh),
          totalTakedowns: prev.totalTakedowns + p1.takedowns,
        }));
      } else {
        coinsEarned = (rank === 1 ? 450 : 220) + p1.takedowns * 80;
        stars = rank === 1 ? 3 : rank === 2 ? 2 : 1;
        updateSave((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          bestSpeedKmh: Math.max(prev.bestSpeedKmh, p1.maxSpeedKmh),
          totalTakedowns: prev.totalTakedowns + p1.takedowns,
          totalWins: prev.totalWins + (rank === 1 ? 1 : 0),
        }));
      }

      earnGameCoins(Math.min(80, Math.max(10, Math.round(coinsEarned / 15))));
      onCoinsEarned?.(coinsEarned);

      setSummary({
        mode: meta.mode,
        rank,
        totalRacers,
        finishSec,
        distanceM,
        stars,
        coinsEarned,
        takedowns: p1.takedowns,
        overtaken: p1.overtaken,
        maxSpeedKmh: p1.maxSpeedKmh,
        score: Math.round(p1.totalScore),
        completedStage,
        nextStage,
        isBoss: meta.isBoss,
        isNewEndlessBest,
        p2Rank,
      });
      trackGameOver('royal_drift', finishSec);
      setScreen('results');
    },
    [onCoinsEarned, updateSave]
  );

  // Countdown tick
  useEffect(() => {
    if (screen !== 'racing' || countdown <= 0) return;
    const t = window.setTimeout(() => {
      const next = countdown - 1;
      setCountdown(next);
      countdownRef.current = next;
      audioRef.current?.playCountdownBeep(next === 0);
    }, 760);
    return () => window.clearTimeout(t);
  }, [countdown, screen]);

  // Keyboard bindings
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
        if (screenRef.current === 'racing') e.preventDefault();
      }
      const k = keysRef.current;
      const isSplit = raceMetaRef.current.mode === 'split2';

      if (code === 'KeyA') k.p1Left = down;
      if (code === 'KeyD') k.p1Right = down;
      if (code === 'KeyW') k.p1Up = down;
      if (code === 'KeyS') k.p1Down = down;
      if (code === 'Space' || code === 'ShiftLeft') k.p1Nitro = down;

      if (isSplit) {
        if (code === 'ArrowLeft') k.p2Left = down;
        if (code === 'ArrowRight') k.p2Right = down;
        if (code === 'ArrowUp') k.p2Up = down;
        if (code === 'ArrowDown') k.p2Down = down;
        if (code === 'Enter' || code === 'ShiftRight') k.p2Nitro = down;
      } else {
        if (code === 'ArrowLeft') k.p1Left = down;
        if (code === 'ArrowRight') k.p1Right = down;
        if (code === 'ArrowUp') k.p1Up = down;
        if (code === 'ArrowDown') k.p1Down = down;
        if (code === 'ShiftRight') k.p1Nitro = down;
      }

      if (down && (code === 'KeyP' || code === 'Escape')) {
        if (screenRef.current === 'racing') setScreen('paused');
        else if (screenRef.current === 'paused') setScreen('racing');
      }
      if (down && code === 'KeyC' && screenRef.current === 'racing') {
        updateSave((prev) => ({
          ...prev,
          cameraMode:
            prev.cameraMode === 'chase'
              ? 'low'
              : prev.cameraMode === 'low'
                ? 'cockpit'
                : 'chase',
        }));
      }
    };
    const clearHeldKeys = () => {
      const k = keysRef.current;
      k.p1Left = false;
      k.p1Right = false;
      k.p1Up = false;
      k.p1Down = false;
      k.p1Nitro = false;
      k.p2Left = false;
      k.p2Right = false;
      k.p2Up = false;
      k.p2Down = false;
      k.p2Nitro = false;
    };
    const onBlur = () => {
      clearHeldKeys();
      if (screenRef.current === 'racing') setScreen('paused');
    };
    const onVisibility = () => {
      if (document.hidden) {
        clearHeldKeys();
        if (screenRef.current === 'racing') setScreen('paused');
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [updateSave]);

  // Seed demo menu showcase cars
  useEffect(() => {
    if (screen !== 'menu') return;
    trackRef.current = generateDriftTrack(selectedTrack, 42, 2400);
    racersRef.current = [
      {
        id: 'demo_p1',
        name: '',
        carId: save.selectedCar,
        z: 10,
        x: -0.25,
        y: 0,
        vy: 0,
        speed: 285,
        steerYaw: 0,
        driftAmount: 0.45,
        nitroActive: true,
        braking: false,
        wreckedTimer: 0,
        isPlayer: true,
        nitro: 100,
        nitroMax: 100,
        shields: 5,
        lap: 1,
        finishMs: null,
        aiTargetX: 0,
        aiLaneTimer: 1,
        aiSkill: 1,
        nearMissCooldown: 0,
        airTimeSec: 0,
        driftTimer: 0,
        driftCombo: 0,
        driftScore: 0,
        takedowns: 0,
        overtaken: 0,
        gear: 5,
        rpmNorm: 0.72,
        maxSpeedKmh: 285,
        totalScore: 0,
        baseSpeedKmh: 345,
        accelMult: 1,
        steerMult: 1,
        nitroBurnMult: 1,
        nitroBoostMult: 1.25,
      },
      {
        id: 'demo_r1',
        name: '',
        carId: 'crimson_viper',
        z: 34,
        x: 0.25,
        y: 0,
        vy: 0,
        speed: 270,
        steerYaw: 0.1,
        driftAmount: 0,
        nitroActive: false,
        braking: false,
        wreckedTimer: 0,
        isPlayer: false,
        nitro: 100,
        nitroMax: 100,
        shields: 5,
        lap: 1,
        finishMs: null,
        aiTargetX: 0.25,
        aiLaneTimer: 2,
        aiSkill: 0.9,
        nearMissCooldown: 0,
        airTimeSec: 0,
        driftTimer: 0,
        driftCombo: 0,
        driftScore: 0,
        takedowns: 0,
        overtaken: 0,
        gear: 5,
        rpmNorm: 0.65,
        maxSpeedKmh: 270,
        totalScore: 0,
        baseSpeedKmh: 340,
        accelMult: 1,
        steerMult: 1,
        nitroBurnMult: 1,
        nitroBoostMult: 1.2,
      },
      {
        id: 'demo_r2',
        name: '',
        carId: 'cyan_tempest',
        z: 58,
        x: -0.72,
        y: 0,
        vy: 0,
        speed: 272,
        steerYaw: -0.1,
        driftAmount: 0.35,
        nitroActive: false,
        braking: false,
        wreckedTimer: 0,
        isPlayer: false,
        nitro: 100,
        nitroMax: 100,
        shields: 5,
        lap: 1,
        finishMs: null,
        aiTargetX: -0.72,
        aiLaneTimer: 2,
        aiSkill: 0.9,
        nearMissCooldown: 0,
        airTimeSec: 0,
        driftTimer: 0,
        driftCombo: 0,
        driftScore: 0,
        takedowns: 0,
        overtaken: 0,
        gear: 5,
        rpmNorm: 0.65,
        maxSpeedKmh: 272,
        totalScore: 0,
        baseSpeedKmh: 340,
        accelMult: 1,
        steerMult: 1,
        nitroBurnMult: 1,
        nitroBoostMult: 1.2,
      },
    ];
  }, [save.selectedCar, screen, selectedTrack]);

  // Mount Three.js WebGL 3D Engine ONCE in isolated div
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const engine = new DriftScene3DEngine(mount);
    engine3DRef.current = engine;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        engine.resize(rect.width, rect.height);
      }
    });
    ro.observe(mount);

    return () => {
      ro.disconnect();
      engine.dispose();
      engine3DRef.current = null;
    };
  }, []);

  // Main 60fps Simulation & 3D WebGL Render Loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const meta = raceMetaRef.current;
      const track = trackRef.current;
      const racers = racersRef.current;
      const onlineCtx = onlineHookRef.current;

      // Update slow-mo & near-miss boost timers
      const slowMo = meta.slowMoTimer > 0;
      if (meta.slowMoTimer > 0) {
        meta.slowMoTimer = Math.max(0, meta.slowMoTimer - rawDt);
      }
      if (meta.nearMissBoostTimer > 0) {
        meta.nearMissBoostTimer = Math.max(0, meta.nearMissBoostTimer - rawDt);
      }
      const dt = screenRef.current === 'paused' ? 0 : rawDt * (slowMo ? 0.56 : 1.0);
      const tSec = now / 1000;

      // DEMO CRUISING ON START MENU (Strict separate lanes & Z spacing in meters)
      if (screenRef.current === 'menu' && racers.length > 0) {
        const hero = racers[0];
        hero.z += (hero.speed / 3.6) * rawDt;
        const sRoad = sampleRoad(track, hero.z);
        hero.steerYaw += (sRoad.curve * 0.45 - hero.steerYaw) * rawDt * 4;
        hero.x = LANE_CENTERS[1];
        hero.driftAmount = Math.abs(sRoad.curve) > 0.65 ? 0.65 : 0.15;
        if (racers[1]) {
          racers[1].z = hero.z + 24 + Math.sin(tSec * 0.8) * 3;
          racers[1].x = LANE_CENTERS[2];
        }
        if (racers[2]) {
          racers[2].z = hero.z + 48 + Math.cos(tSec * 0.7) * 4;
          racers[2].x = LANE_CENTERS[0];
        }
      }

      // ACTIVE RACE PHYSICS (1 Three.js Unit = 1 Meter)
      if (screenRef.current === 'racing' && dt > 0 && racers.length > 0) {
        const isFrozen = countdownRef.current > 0;
        if (!isFrozen) {
          meta.elapsedSec += dt;
        }

        const k = keysRef.current;
        const p1 = racers.find((r) => r.id === (meta.mode === 'online' ? onlineCtx.clientId : 'p1')) ?? racers[0];
        const p2 = meta.mode === 'split2' ? racers.find((r) => r.id === 'p2') : undefined;

        for (const r of racers) {
          if (r.shieldFlash && r.shieldFlash > 0) r.shieldFlash = Math.max(0, r.shieldFlash - dt * 2.8);
          if (r.nearMissCooldown > 0) r.nearMissCooldown -= dt;
          if (r.wreckedTimer > 0) {
            r.wreckedTimer -= dt;
            r.speed = Math.max(60, r.speed * (1 - dt * 1.4));
          }

          if (isFrozen) continue;

          const roadHere = sampleRoad(track, r.z);
          const isHuman = r.id === p1.id || (p2 && r.id === p2.id);

          if (isHuman && r.wreckedTimer <= 0) {
            const isP2 = p2 && r.id === p2.id;
            const left = isP2 ? k.p2Left : k.p1Left;
            const right = isP2 ? k.p2Right : k.p1Right;
            const up = isP2 ? k.p2Up : k.p1Up;
            const down = isP2 ? k.p2Down : k.p1Down;
            const nitroHeld = isP2 ? k.p2Nitro : k.p1Nitro;

            const accelWanted = saveRef.current.autoAccel ? !down : up;
            r.braking = down;

            // Nitro activation & micro screen-shake + blowoff audio on release
            const wasNitro = r.nitroActive;
            r.nitroActive = nitroHeld && r.nitro > 4 && !down;
            if (r.nitroActive && !wasNitro && r.id === p1.id) {
              audioRef.current?.playNitroIgnite();
              meta.shake = Math.max(meta.shake, 5.2);
            } else if (r.nitroActive && r.id === p1.id) {
              meta.shake = Math.max(meta.shake, 1.35);
            } else if (!r.nitroActive && wasNitro && r.id === p1.id) {
              audioRef.current?.playTurboBlowoff();
            }

            const speedBoost = r.nitroActive ? r.nitroBoostMult : 1;
            const endlessScale = meta.mode === 'endless' ? Math.min(1.22, 1 + meta.elapsedSec * 0.0028) : 1;
            const targetMax = r.baseSpeedKmh * speedBoost * endlessScale;

            if (r.nitroActive) {
              r.nitro = Math.max(0, r.nitro - 28 * r.nitroBurnMult * dt);
              r.speed += (targetMax - r.speed) * Math.min(1, dt * 3.8);
            } else if (down) {
              r.speed = Math.max(95, r.speed - 220 * dt);
              r.nitro = Math.min(r.nitroMax, r.nitro + 14 * dt);
            } else if (accelWanted) {
              r.speed += (targetMax - r.speed) * Math.min(1, dt * (1.65 * r.accelMult));
              r.nitro = Math.min(r.nitroMax, r.nitro + 5.5 * dt);
            } else {
              r.speed = Math.max(60, r.speed - 65 * dt);
            }

            // Realistic 6-Speed Gearbox calculation & shift audio pop
            const prevGear = r.gear;
            const gearData = computeGearAndRpm(r.speed, r.nitroActive);
            r.gear = gearData.gear;
            r.rpmNorm = gearData.rpmNorm;
            if (r.id === p1.id) {
              if (r.gear > prevGear && r.speed > 45) {
                audioRef.current?.playGearShiftPop(true);
              } else if (r.gear < prevGear && down) {
                audioRef.current?.playGearShiftPop(false);
              }
            }

            // Steering + gentle curve push + smooth drift physics
            const steerInput = (right ? 1 : 0) - (left ? 1 : 0);
            r.steerYaw += (steerInput - r.steerYaw) * Math.min(1, dt * 14);

            const lateralMove = steerInput * 1.48 * r.steerMult;
            const centrifugal = -roadHere.curve * (r.speed / 440) * 0.42;
            r.x += (lateralMove + centrifugal) * dt;
            r.x = Math.max(-0.96, Math.min(0.96, r.x));

            // Drift state detection (sharp cornering or braking while steering!)
            const drifting =
              r.y <= 0.15 &&
              r.speed > 170 &&
              Math.abs(steerInput) > 0.5 &&
              (Math.abs(roadHere.curve) > 0.42 || down);
            if (drifting) {
              r.driftAmount = Math.min(1, r.driftAmount + dt * 4.5);
              r.driftTimer += dt;
              r.nitro = Math.min(r.nitroMax, r.nitro + 18 * dt);
              const pts = Math.round(dt * 180 * (1 + r.driftCombo * 0.25));
              r.driftScore += pts;
              r.totalScore += pts;
              if (r.driftTimer > 0.55) {
                r.driftCombo = Math.min(8, r.driftCombo + 1);
                r.driftTimer = 0;
                if (r.id === p1.id) {
                  pushToast(
                    `⚡ DRIFT x${r.driftCombo}! +${r.driftScore}`,
                    isAr ? 'دريفت ملكي!' : 'SMOOTH DRIFT!',
                    '#FDE047'
                  );
                }
              }
              if (r.id === p1.id && Math.random() < 0.72) {
                const carWx = r.x * ROAD_HALF_WIDTH * 0.92;
                spawnBurst(carWx + (Math.random() - 0.5) * 1.4, 0.22, r.z + 1.8, '#FBBF24', 1, 'spark', 4.5);
                spawnBurst(carWx + (Math.random() - 0.5) * 1.2, 0.24, r.z + 2.0, '#38BDF8', 1, 'cyan_trail', 3.2);
              }
            } else {
              r.driftAmount = Math.max(0, r.driftAmount - dt * 3.5);
              if (r.driftAmount < 0.08 && r.driftCombo > 0) {
                r.driftTimer = 0;
                r.driftCombo = 0;
              }
            }
          } else if (!isHuman && meta.mode !== 'online') {
            // Smart 4-Lane AI Racing (never stacks or merges into other cars)
            let blockedAhead = false;
            for (const other of racers) {
              if (other.id === r.id) continue;
              const dzFront = other.z - r.z;
              if (dzFront > 0 && dzFront < 24 && Math.abs(other.x - r.x) < 0.34) {
                blockedAhead = true;
                break;
              }
            }

            r.aiLaneTimer -= dt;
            if (r.aiLaneTimer <= 0 || blockedAhead) {
              r.aiLaneTimer = 1.4 + Math.random() * 2.0;
              const openLanes = LANE_CENTERS.filter((lx) =>
                racers.every((o) => o.id === r.id || Math.abs(o.z - r.z) > 22 || Math.abs(o.x - lx) > 0.32)
              );
              if (openLanes.length > 0) {
                r.aiTargetX = openLanes[Math.floor(Math.random() * openLanes.length)];
              }
            }
            const dx = r.aiTargetX - r.x;
            r.x += Math.max(-1, Math.min(1, dx * 2.4)) * 0.92 * dt;
            r.steerYaw += (dx * 0.9 - r.steerYaw) * Math.min(1, dt * 6);
            r.driftAmount = Math.abs(roadHere.curve) > 0.65 ? 0.5 : 0;

            if (r.wreckedTimer <= 0) {
              if (meta.mode === 'endless') {
                r.speed = 185 + r.aiSkill * 62;
                // Endless highway: once passed far behind camera, tally overtaken count & spawn fresh traffic ahead
                if (r.z < p1.z - 55) {
                  p1.overtaken += 1;
                  p1.totalScore += 150;
                  const newZ = p1.z + 520 + Math.random() * 340;
                  const safeLanes = LANE_CENTERS.filter((lx) =>
                    racers.every((o) => o.id === r.id || Math.abs(o.z - newZ) > 35 || Math.abs(o.x - lx) > 0.32)
                  );
                  r.z = newZ;
                  r.x = (safeLanes.length > 0 ? safeLanes : LANE_CENTERS)[
                    Math.floor(Math.random() * (safeLanes.length > 0 ? safeLanes.length : LANE_CENTERS.length))
                  ];
                  r.aiTargetX = r.x;
                  r.shields = 5;
                }
              } else {
                // Career & Multi AI: Genuine overtake! Never teleport overtaken rivals back in front of the player.
                const gap = p1.z - r.z; // >0 when player has overtaken rival
                const rubber = gap > 140 ? 1.03 : gap < -240 ? 0.88 : 1.0;
                const skillCap = r.isBoss ? 0.95 : 0.90;
                const targetAiSpeed = r.baseSpeedKmh * skillCap * Math.min(1.0, r.aiSkill) * rubber * (blockedAhead ? 0.88 : 1);
                r.nitroActive = !blockedAhead && gap > 160 && Math.sin(tSec * 1.8 + r.aiSkill * 10) > 0.55;
                r.speed += ((r.nitroActive ? targetAiSpeed * 1.05 : targetAiSpeed) - r.speed) * Math.min(1, dt * 2.2);
              }
            }
            const aiGear = computeGearAndRpm(r.speed, r.nitroActive);
            r.gear = aiGear.gear;
            r.rpmNorm = aiGear.rpmNorm;
          }

          // Advance forward along Z spline (1 unit = 1 meter -> v_mps = speedKmh / 3.6)
          const prevZ = r.z;
          r.z += (r.speed / 3.6) * dt;
          r.maxSpeedKmh = Math.max(r.maxSpeedKmh, Math.round(r.speed));
          if (r.id === p1.id) {
            r.totalScore += r.speed * dt * 0.14;
          }

          // 3D Jump Ramp physics (launches car skyward + brief slow-mo bonus!)
          if (r.y <= 0.1 && r.vy <= 0) {
            const modPrev = ((prevZ % meta.lapLength) + meta.lapLength) % meta.lapLength;
            const modNow = ((r.z % meta.lapLength) + meta.lapLength) % meta.lapLength;
            for (const ramp of track.ramps) {
              if (
                modPrev <= ramp.z + 4.5 &&
                modNow >= ramp.z - 2.5 &&
                Math.abs(r.x - ramp.laneX) <= ramp.width + 0.11
              ) {
                r.vy = 11.8 + (r.speed / 360) * 3.6;
                r.airTimeSec = 0;
                r.nitro = Math.min(r.nitroMax, r.nitro + 24);
                if (r.id === p1.id) {
                  meta.slowMoTimer = 0.48;
                  audioRef.current?.playJumpRamp();
                  r.totalScore += 500;
                  pushToast(
                    isAr ? '🚀 طيران خارق! +500' : '🚀 SUPER AIR! +500',
                    isAr ? 'AIR TIME BONUS' : 'AIR TIME BONUS',
                    '#FDE047'
                  );
                }
                break;
              }
            }
          }

          // Gravity while airborne (meters/sec^2)
          if (r.y > 0 || r.vy > 0) {
            r.y += r.vy * dt;
            r.vy -= 28 * dt;
            r.airTimeSec += dt;
            if (r.y <= 0) {
              r.y = 0;
              r.vy = 0;
              if (r.id === p1.id && r.airTimeSec > 0.32) {
                spawnBurst(r.x * ROAD_HALF_WIDTH * 0.92, 0.25, r.z, '#FDE047', 12, 'spark', 9);
                meta.shake = Math.max(meta.shake, 7);
              }
            }
          }

          // Golden Speed Ring pickups
          const baseLap = Math.floor(r.z / meta.lapLength);
          const modZ = ((r.z % meta.lapLength) + meta.lapLength) % meta.lapLength;
          for (const ring of track.rings) {
            const key = `${r.id}_${baseLap}_${ring.id}`;
            if (ring.collectedBy.has(key)) continue;
            if (Math.abs(modZ - ring.z) < 4.5 && Math.abs(r.x - ring.laneX) < 0.24 && r.y < 3.4) {
              ring.collectedBy.add(key);
              r.nitro = Math.min(r.nitroMax, r.nitro + 34);
              r.speed = Math.min(r.baseSpeedKmh * 1.42, r.speed + 26);
              if (r.id === p1.id) {
                r.totalScore += 250;
                audioRef.current?.playRingPickup();
                spawnBurst(r.x * ROAD_HALF_WIDTH * 0.92, 1.1, r.z - 2, '#FDE047', 12, 'spark', 8);
                pushToast(
                  isAr ? '⚡ حلقة سرعة ذهبية! +250' : '⚡ BOOST RING! +250',
                  isAr ? '+نيترو مشحون' : '+NITRO CHARGED',
                  '#FDE047'
                );
              }
            }
          }

          // Lap completion check
          if (meta.mode !== 'endless') {
            const newLap = Math.floor(r.z / meta.lapLength) + 1;
            if (newLap > r.lap) {
              r.lap = newLap;
              if (r.id === p1.id && newLap <= meta.laps) {
                audioRef.current?.playLapFanfare(false);
                pushToast(
                  newLap === meta.laps
                    ? (isAr ? '🏁 اللفة الأخيرة!' : '🏁 FINAL LAP!')
                    : (isAr ? `اللفة ${newLap} / ${meta.laps}` : `LAP ${newLap} / ${meta.laps}`),
                  undefined,
                  '#67E8F9'
                );
              }
              if (newLap > meta.laps && r.finishMs === null) {
                r.finishMs = Math.round(meta.elapsedSec * 1000);
              }
            }
          }
        }

        // Solid Pairwise 3D Car-to-Car Collision Separation, Nitro Takedowns & Near-Misses (1 unit = 1m)
        const CAR_LEN_Z = 4.8;
        const CAR_WIDTH_X = 0.27;
        for (let i = 0; i < racers.length; i++) {
          for (let j = i + 1; j < racers.length; j++) {
            const a = racers[i];
            const b = racers[j];
            const dz = Math.abs(a.z - b.z);
            const dx = Math.abs(a.x - b.x);
            const dy = Math.abs(a.y - b.y);
            if (dy >= 2.1) continue;

            if (dz < CAR_LEN_Z && dx < CAR_WIDTH_X) {
              const aIsHuman = a.id === p1.id || (p2 && a.id === p2.id);
              const bIsHuman = b.id === p1.id || (p2 && b.id === p2.id);

              // Check Nitro Takedown if a boosting human hits a non-wrecked rival
              const attacker =
                aIsHuman && !bIsHuman && a.nitroActive && b.wreckedTimer <= 0
                  ? a
                  : bIsHuman && !aIsHuman && b.nitroActive && a.wreckedTimer <= 0
                    ? b
                    : null;
              const victim = attacker === a ? b : attacker === b ? a : null;

              if (attacker && victim) {
                victim.wreckedTimer = 2.6;
                victim.speed *= 0.45;
                attacker.takedowns += 1;
                attacker.nitro = attacker.nitroMax;
                attacker.totalScore += 650;
                const pushDir = attacker.x <= victim.x ? -1 : 1;
                attacker.x = Math.max(-0.88, Math.min(0.88, attacker.x + pushDir * 0.14));
                victim.x = Math.max(-0.88, Math.min(0.88, victim.x - pushDir * 0.18));
                if (attacker.id === p1.id) {
                  meta.shake = Math.max(meta.shake, 16);
                  audioRef.current?.playTakedown();
                  const vw = victim.x * ROAD_HALF_WIDTH * 0.92;
                  spawnBurst(vw, 0.9, victim.z, '#FB923C', 22, 'spark', 14);
                  spawnBurst(vw, 1.1, victim.z, '#F43F5E', 12, 'shard', 11);
                  pushToast(
                    isAr ? '💥 تدمير المنافس! TAKEDOWN!' : '💥 TAKEDOWN! +650',
                    isAr ? 'تمت تعبئة النيترو بالكامل' : 'NITRO FULLY REFILLED',
                    '#FB7185'
                  );
                }
                continue;
              }

              // Solid Separation Physics (zero 3D mesh overlap!)
              const sideHit = dx / CAR_WIDTH_X >= (dz / CAR_LEN_Z) * 0.72 || dz < 3.2;
              if (sideHit) {
                const pushDir = a.x <= b.x ? -1 : 1;
                const needed = (CAR_WIDTH_X + 0.02 - dx) * 0.52;
                a.x = Math.max(-0.88, Math.min(0.88, a.x + pushDir * needed));
                b.x = Math.max(-0.88, Math.min(0.88, b.x - pushDir * needed));
                if (!aIsHuman) a.aiTargetX = a.x;
                if (!bIsHuman) b.aiTargetX = b.x;
              } else {
                const rear = a.z <= b.z ? a : b;
                const front = rear === a ? b : a;
                rear.z = front.z - CAR_LEN_Z;
                const avgSpd = (rear.speed + front.speed) * 0.5;
                rear.speed = Math.max(95, Math.min(rear.speed, avgSpd * 0.9));
                front.speed = Math.max(front.speed, avgSpd * 1.04);
              }

              // Shield & bump feedback for human racer on solid contact
              const humanHit = aIsHuman && b.wreckedTimer <= 0 ? a : bIsHuman && a.wreckedTimer <= 0 ? b : null;
              if (humanHit && humanHit.shieldFlash !== undefined && humanHit.shieldFlash <= 0.15) {
                humanHit.shields = Math.max(0, humanHit.shields - 1);
                humanHit.shieldFlash = 1.0;
                if (humanHit.id === p1.id) {
                  meta.shake = Math.max(meta.shake, 9);
                  audioRef.current?.playCollisionBump();
                  spawnBurst(humanHit.x * ROAD_HALF_WIDTH * 0.92, 0.7, humanHit.z, '#FBBF24', 10, 'spark', 9);
                  if (meta.mode === 'endless' && humanHit.shields <= 0) {
                    const sorted = [...racers].sort((ra, rb) => rb.z - ra.z);
                    finishRace(p1, sorted.findIndex((x) => x.id === p1.id) + 1, racers.length);
                  }
                }
              }
            } else if (dz < 6.5 && dx >= CAR_WIDTH_X && dx < 0.48) {
              // Near-miss bonus check for humans (+200 pts, +20 nitro, FOV kick & micro shake)
              for (const human of [a, b]) {
                if ((human.id === p1.id || (p2 && human.id === p2.id)) && human.nearMissCooldown <= 0 && human.speed > 190) {
                  human.nearMissCooldown = 1.1;
                  human.nitro = Math.min(human.nitroMax, human.nitro + 20);
                  human.totalScore += 200;
                  if (human.id === p1.id) {
                    meta.nearMissBoostTimer = 0.85;
                    meta.shake = Math.max(meta.shake, 6.2);
                    pushToast(
                      '🔥 NEAR MISS! +200',
                      isAr ? 'تجاوز خطير · +نيترو' : 'CLOSE CALL · +NITRO',
                      '#67E8F9'
                    );
                  }
                }
              }
            }
          }
        }

        // Shake decay
        meta.shake = Math.max(0, meta.shake - dt * 28);

        // Update recycled 3D particle pool (zero allocations!)
        const pool = particlesRef.current;
        for (let i = 0; i < pool.length; i++) {
          const p = pool[i];
          if (!p.active) continue;
          p.life -= dt;
          if (p.life <= 0) {
            p.active = false;
            continue;
          }
          p.wx += p.vx * dt;
          p.wy += p.vy * dt;
          p.wz += p.vz * dt;
          p.vy -= 14 * dt;
          if (p.wy < 0.06) {
            p.wy = 0.06;
            p.vy *= -0.25;
          }
        }

        // Audio continuous 6-speed engine update
        audioRef.current?.updateContinuous(
          !isFrozen,
          p1.speed / 360,
          p1.driftAmount,
          p1.nitroActive,
          p1.y > 0.25,
          p1.gear,
          p1.rpmNorm
        );

        // Check online sync
        if (meta.mode === 'online' && now - meta.lastNetSync > 90) {
          meta.lastNetSync = now;
          onlineCtx.sendMessage({
            kind: 'pos_update',
            senderId: onlineCtx.clientId,
            name: onlineCtx.playerName,
            carId: p1.carId,
            z: p1.z,
            x: p1.x,
            y: p1.y,
            speed: p1.speed,
            steerYaw: p1.steerYaw,
            nitroActive: p1.nitroActive,
            finished: p1.finishMs !== null,
            finishMs: p1.finishMs,
          });
        }

        // Finish trigger check
        if (meta.mode !== 'endless' && p1.finishMs !== null && !meta.finished) {
          const sorted = [...racers].sort((a, b) => {
            if (a.finishMs !== null && b.finishMs !== null) return a.finishMs - b.finishMs;
            if (a.finishMs !== null) return -1;
            if (b.finishMs !== null) return 1;
            return b.z - a.z;
          });
          const p1Rank = sorted.findIndex((r) => r.id === p1.id) + 1;
          const p2Rank = p2 ? sorted.findIndex((r) => r.id === p2.id) + 1 : undefined;
          finishRace(p1, p1Rank, racers.length, p2Rank);
        }

        // Throttled HUD React sync (15fps for locked 60fps WebGL!)
        if (now - meta.lastHudSync > 66) {
          meta.lastHudSync = now;
          const sorted = [...racers].sort((a, b) => b.z - a.z);
          const rank = sorted.findIndex((r) => r.id === p1.id) + 1;
          const p2Rank = p2 ? sorted.findIndex((r) => r.id === p2.id) + 1 : 2;
          const totalDist = meta.laps * meta.lapLength;
          setHud({
            rank,
            totalRacers: racers.length,
            lap: Math.min(meta.laps, p1.lap),
            totalLaps: meta.laps,
            progressPct: meta.mode === 'endless'
              ? Math.min(100, ((p1.z % 2000) / 2000) * 100)
              : Math.min(100, (p1.z / totalDist) * 100),
            shields: p1.shields,
            speedKmh: Math.round(p1.speed),
            gear: p1.gear,
            rpmNorm: p1.rpmNorm,
            nitroPct: Math.round((p1.nitro / Math.max(1, p1.nitroMax)) * 100),
            nitroActive: p1.nitroActive,
            distanceM: Math.round(p1.z),
            overtaken: p1.overtaken,
            score: Math.round(p1.totalScore),
            takedowns: p1.takedowns,
            driftCombo: p1.driftCombo,
            driftScore: p1.driftScore,
            nearMissBoost: Math.min(1, meta.nearMissBoostTimer * 1.35),
            activeStage: meta.stage,
            isBoss: meta.isBoss,
            p2Rank,
            p2SpeedKmh: p2 ? Math.round(p2.speed) : 0,
            p2NitroPct: p2 ? Math.round((p2.nitro / Math.max(1, p2.nitroMax)) * 100) : 0,
            p2Lap: p2 ? Math.min(meta.laps, p2.lap) : 1,
          });
        }
      } else {
        audioRef.current?.updateContinuous(false, 0, 0, false, false, 1, 0);
      }

      // RENDER THREE.JS 3D WEBGL SCENE
      const engine = engine3DRef.current;
      if (engine && racers.length > 0) {
        const shakeX = meta.shake > 0 ? (Math.random() - 0.5) * meta.shake : 0;
        const shakeY = meta.shake > 0 ? (Math.random() - 0.5) * meta.shake : 0;
        const split = meta.mode === 'split2' && screenRef.current === 'racing';
        const p1Cam =
          racers.find((r) => r.id === (meta.mode === 'online' ? onlineCtx.clientId : 'p1')) ?? racers[0];
        const p2Cam = split ? racers.find((r) => r.id === 'p2') : undefined;

        engine.renderFrame({
          dt: rawDt,
          time: tSec,
          track,
          cameraRacer: p1Cam,
          cameraRacerP2: p2Cam,
          allRacers: racers,
          cameraMode: screenRef.current === 'menu' ? 'chase' : saveRef.current.cameraMode,
          splitScreen: split,
          shakeX,
          shakeY,
          nearMissBoost: Math.min(1, meta.nearMissBoostTimer * 1.35),
          particles: particlesRef.current,
        });
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [finishRace, isAr, pushToast, spawnBurst]);

  // Garage handlers
  const handleSelectOrBuyCar = (carId: DriftCarId) => {
    const car = DRIFT_CARS.find((c) => c.id === carId);
    if (!car) return;
    if (save.unlockedCars.includes(carId)) {
      updateSave((prev) => ({...prev, selectedCar: carId}));
      return;
    }
    if (save.coins >= car.cost) {
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - car.cost,
        unlockedCars: [...prev.unlockedCars, carId],
        selectedCar: carId,
      }));
      audioRef.current?.playRingPickup();
    }
  };

  const handleUpgradeTuning = (carId: DriftCarId, stat: DriftTuningKey) => {
    const cur = save.carTuning[carId]?.[stat] ?? 0;
    if (cur >= MAX_TUNING_LEVEL) return;
    const cost = getTuningCost(cur);
    if (save.coins < cost) return;
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      carTuning: {
        ...prev.carTuning,
        [carId]: {
          ...prev.carTuning[carId],
          [stat]: cur + 1,
        },
      },
    }));
    audioRef.current?.playRingPickup();
  };

  // Instant zero-lag touch pointer control helpers
  const bindTouchKey = (key: keyof typeof keysRef.current) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      try {
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      audioRef.current?.unlockAndStartLoop();
      keysRef.current[key] = true;
    },
    onPointerUp: () => {
      keysRef.current[key] = false;
    },
    onPointerLeave: () => {
      keysRef.current[key] = false;
    },
    onPointerCancel: () => {
      keysRef.current[key] = false;
    },
  });

  const cycleCamera = () => {
    const order: DriftCameraMode[] = ['chase', 'low', 'cockpit'];
    const idx = order.indexOf(save.cameraMode);
    updateSave((prev) => ({...prev, cameraMode: order[(idx + 1) % order.length]}));
  };

  const careerCfg = useMemo(() => getCareerStageConfig(save.selectedStage), [save.selectedStage]);
  const rankOrd = formatRankOrdinal(hud.rank);
  const currentTrackMeta = getTrackMeta(selectedTrack);

  // RPM Arc dash math
  const rpmRadius = 46;
  const rpmCirc = Math.PI * 1.42 * rpmRadius;
  const rpmDashOffset = rpmCirc * (1 - Math.max(0.06, Math.min(1, hud.rpmNorm)));

  return (
    <div
      ref={containerRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        isFullscreen
          ? 'juzoor-fs-active bg-[#060912] overflow-hidden select-none touch-none'
          : 'relative h-[78vh] min-h-[540px] max-h-[820px] w-full overflow-hidden rounded-3xl border-2 border-amber-500/45 bg-[#060912] shadow-[0_24px_80px_rgba(0,0,0,0.85)] select-none touch-none'
      }
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Isolated Full-Viewport Three.js WebGL 3D Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Anime-Style Radial Speed Lines Overlay during Nitro Boost / Near-Miss / High Speed */}
      {screen === 'racing' && (hud.nitroActive || hud.nearMissBoost > 0.05 || hud.speedKmh > 280) && (
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full transition-opacity duration-150"
          style={{
            opacity: hud.nitroActive
              ? 0.65
              : Math.min(0.55, Math.max(hud.nearMissBoost * 0.55, (hud.speedKmh - 280) / 280)),
          }}
        >
          {Array.from({length: 32}).map((_, idx) => {
            const angle = (idx / 32) * Math.PI * 2;
            const rInner = 370 + (idx % 3) * 35;
            const rOuter = 680;
            const x1 = 500 + Math.cos(angle) * rInner;
            const y1 = 300 + Math.sin(angle) * (rInner * 0.64);
            const x2 = 500 + Math.cos(angle) * rOuter;
            const y2 = 300 + Math.sin(angle) * (rOuter * 0.64);
            const strokeColor = idx % 2 === 0 ? '#38BDF8' : '#FDE047';
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={strokeColor}
                strokeWidth={idx % 3 === 0 ? 3.2 : 1.8}
                strokeLinecap="round"
                opacity={0.75}
              />
            );
          })}
        </svg>
      )}

      {/* Split-Screen P1/P2 Golden Divider & Viewport Badges */}
      {screen === 'racing' && activeMode === 'split2' && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-amber-400 shadow-[0_0_12px_rgba(245,185,66,0.9)]" />
          <div className="absolute start-3 top-1/2 mt-2 rounded-lg border border-cyan-400/60 bg-[#090d16]/90 px-2.5 py-1 font-mono text-[11px] font-black text-cyan-200">
            {isAr ? `اللاعب 2 · الأسهم · #${hud.p2Rank} · ${hud.p2SpeedKmh} KM/H` : `P2 · ARROWS · #${hud.p2Rank} · ${hud.p2SpeedKmh} KM/H`}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TOP LUXURY GOLD & OBSIDIAN HUD (EDGE-ANCHORED, ZERO OVERLAP)     */}
      {/* ================================================================ */}
      <header
        dir="ltr"
        className={`pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 ${
          isFullscreen ? 'juzoor-fs-safe-top juzoor-fs-safe-x' : ''
        }`}
      >
        <div className="flex w-full items-start justify-between gap-2 p-2.5 sm:p-4">
        {/* Top-Left: Rank Card + LAP/OVERTAKEN + 5 Shield Hearts (during race) */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          {screen === 'racing' ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/55 bg-[#090d16]/92 px-3 py-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
                <div className="leading-none">
                  <span className="block text-[10px] font-bold text-amber-300">
                    {isAr ? `المركز ${hud.rank}` : 'RANK'}
                  </span>
                  <div className="flex items-baseline gap-0.5 font-mono font-black text-white tabular-nums">
                    <span className="text-2xl sm:text-3xl">{rankOrd.main}</span>
                    <span className="text-xs text-amber-300">{rankOrd.suffix}</span>
                    <span className="ms-1 text-xs text-slate-400">{`/ ${hud.totalRacers}`}</span>
                  </div>
                </div>
              </div>

              <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-amber-400/40 bg-[#090d16]/92 px-2.5 py-1 font-mono text-xs font-black text-amber-200 tabular-nums">
                {activeMode === 'endless' ? (
                  <>
                    <span>{`${hud.distanceM}m`}</span>
                    <span className="text-cyan-300">
                      {isAr ? `تجاوز ${hud.overtaken}` : `PASSED ${hud.overtaken}`}
                    </span>
                  </>
                ) : (
                  <span>{`LAP ${hud.lap}/${hud.totalLaps}`}</span>
                )}
              </div>

              {/* 5 Shield Hearts Bar */}
              <div className="flex w-fit items-center gap-1 rounded-lg border border-slate-600/60 bg-[#090d16]/92 px-2 py-1">
                {Array.from({length: 5}).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                      i < hud.shields
                        ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.65)]'
                        : 'fill-slate-800 text-slate-700'
                    }`}
                  />
                ))}
              </div>
            </>
          ) : (
            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={isFullscreen}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={toggleFullscreen}
              variant="floating"
              className="h-11 px-4 text-xs sm:text-sm"
            />
          )}
        </div>

        {/* Top-Center: Ornate Gold Stage Banner */}
        {screen === 'racing' && (
          <div className="hidden min-w-[220px] max-w-[340px] flex-1 flex-col items-center rounded-2xl border-2 border-amber-400/65 bg-gradient-to-b from-[#171B26]/95 to-[#090D16]/95 px-4 py-2 text-center shadow-[0_10px_34px_rgba(0,0,0,0.75)] sm:flex">
            <h2 className="truncate text-sm font-black tracking-wide text-amber-200">
              {isAr ? 'سباق الدريفت الملكي 3D' : 'Royal Neon Drift 3D'}
            </h2>
            <p className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
              {activeMode === 'career'
                ? hud.isBoss
                  ? isAr
                    ? `👑 مواجهة الزعيم · المرحلة ${hud.activeStage} / ${MAX_DRIFT_STAGE}`
                    : `👑 BOSS DUEL · Stage ${hud.activeStage} / ${MAX_DRIFT_STAGE}`
                  : isAr
                    ? `المرحلة ${hud.activeStage} / ${MAX_DRIFT_STAGE} · ${currentTrackMeta.nameAr}`
                    : `Stage ${hud.activeStage} / ${MAX_DRIFT_STAGE} · ${currentTrackMeta.nameEn}`
                : activeMode === 'endless'
                  ? isAr
                    ? `الهروب اللانهائي · ${hud.score} نقطة`
                    : `Endless Rush · ${hud.score} pts`
                  : activeMode === 'split2'
                    ? isAr
                      ? 'تحدي لاعبين (شاشة مقسمة)'
                      : '2-Player Split-Screen'
                    : isAr
                      ? 'بطولة 8 متسابقين'
                      : '8-Racer Championship'}
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-cyan-300 transition-all duration-150"
                style={{width: `${Math.round(hud.progressPct)}%`}}
              />
            </div>
          </div>
        )}

        {/* Top-Right: Share Link, Fullscreen, Pause, Sound Mute */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <DeepLinkShareButton
            lang={lang}
            gameId="royal_drift"
            compact
            variant="gold"
            className="h-10 w-10 sm:h-11 sm:w-11"
          />
          {screen === 'racing' && (
            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={isFullscreen}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={toggleFullscreen}
              variant="floating"
              compact
              className="sm:h-11 sm:w-11"
            />
          )}
          {screen === 'racing' && (
            <button
              type="button"
              onClick={() => setScreen('paused')}
              aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/55 bg-[#090d16]/92 text-amber-200 transition hover:border-amber-300 hover:text-white active:scale-95 sm:h-11 sm:w-11"
            >
              <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => updateSave((prev) => ({...prev, muted: !prev.muted}))}
            aria-label={effectiveMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/55 bg-[#090d16]/92 text-amber-200 transition hover:border-amber-300 hover:text-white active:scale-95 sm:h-11 sm:w-11"
          >
            {effectiveMuted ? <VolumeX className="h-4 w-4 text-rose-400 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
          </button>
        </div>
        </div>
      </header>

      {/* ================================================================ */}
      {/* DYNAMIC DRIFT / TAKEDOWN / AIR TIME TOAST (LEFT-CENTER)           */}
      {/* ================================================================ */}
      {screen === 'racing' && toast && (
        <div
          key={toast.id}
          dir="ltr"
          className="pointer-events-none absolute start-3 top-32 z-30 flex flex-col gap-1 sm:start-6 sm:top-36"
        >
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-amber-400/80 bg-[#090d16]/92 px-3.5 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
            <Zap className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="text-xs font-black tracking-wide sm:text-base" style={{color: toast.color}}>
              {toast.text}
            </span>
          </div>
          {toast.sub && (
            <span className="inline-flex w-fit rounded-lg border border-amber-500/40 bg-[#090d16]/92 px-2.5 py-0.5 text-[10px] font-black text-amber-100 sm:text-xs">
              {toast.sub}
            </span>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* 3-2-1-GO COUNTDOWN                                                */}
      {/* ================================================================ */}
      {screen === 'racing' && countdown > 0 && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <div className="animate-pulse text-7xl font-black text-amber-300 drop-shadow-[0_0_40px_rgba(245,185,66,0.9)] sm:text-9xl">
            {countdown}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* BOTTOM RACING HUD (TACHOMETER + 6-SPEED GEAR + CONTROLS)          */}
      {/* ================================================================ */}
      {screen === 'racing' && (
        <div
          dir="ltr"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-2 p-2.5 sm:p-5"
        >
          {/* Bottom-Left: Digital Speedometer + Live RPM Arc + GEAR 1–6 + Touch Steer Arrows */}
          <div className="pointer-events-auto flex items-end gap-2">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-amber-400/45 bg-[#090d16]/90 shadow-[0_8px_28px_rgba(0,0,0,0.85)] sm:h-32 sm:w-32">
              <svg viewBox="0 0 110 110" className="absolute inset-0 h-full w-full -rotate-[215deg]">
                <circle
                  cx="55"
                  cy="55"
                  r={rpmRadius}
                  fill="none"
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="7"
                  strokeDasharray={`${rpmCirc} 400`}
                  strokeLinecap="round"
                />
                <circle
                  cx="55"
                  cy="55"
                  r={rpmRadius}
                  fill="none"
                  stroke={hud.nitroActive ? '#22D3EE' : hud.rpmNorm > 0.82 ? '#F43F5E' : '#F5B942'}
                  strokeWidth="7"
                  strokeDasharray={`${rpmCirc} 400`}
                  strokeDashoffset={rpmDashOffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="relative flex flex-col items-center text-center leading-none">
                <span className="block font-mono text-2xl font-black text-white tabular-nums sm:text-3xl">
                  {hud.speedKmh}
                </span>
                <span className="text-[8px] font-bold tracking-widest text-amber-300 sm:text-[9px]">
                  KM/H
                </span>
                <span className="mt-1 rounded border border-amber-400/60 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-black text-amber-200 sm:text-[10px]">
                  {`GEAR ${hud.gear}`}
                </span>
              </div>
            </div>

            {/* Touch steering buttons (great on iPad/mobile) */}
            <div className="flex gap-1.5 pb-1">
              <button
                type="button"
                aria-label={isAr ? 'يسار' : 'Left'}
                {...bindTouchKey('p1Left')}
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/50 bg-[#090d16]/90 text-amber-200 active:scale-90 active:bg-amber-500/30 sm:h-14 sm:w-14"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>
              <button
                type="button"
                aria-label={isAr ? 'يمين' : 'Right'}
                {...bindTouchKey('p1Right')}
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/50 bg-[#090d16]/90 text-amber-200 active:scale-90 active:bg-amber-500/30 sm:h-14 sm:w-14"
              >
                <ChevronRight className="h-7 w-7" />
              </button>
            </div>
          </div>

          {/* Bottom-Center: Nitro Charge Bar + Coin Counter */}
          <div className="hidden flex-col items-center gap-1.5 pb-1 md:flex">
            <div className="flex h-3.5 w-48 items-center overflow-hidden rounded-full border border-cyan-400/50 bg-[#090d16]/92 p-0.5 shadow-[0_0_18px_rgba(34,211,238,0.22)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-300 to-amber-300 transition-all duration-100"
                style={{width: `${hud.nitroPct}%`}}
              />
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-[#090d16]/92 px-3.5 py-1 font-mono text-sm font-black tabular-nums text-amber-200 shadow-lg">
              <Coins className="h-4 w-4 text-amber-300" />
              <span>{save.coins.toLocaleString()}</span>
            </div>
          </div>

          {/* Bottom-Right: Camera Toggle, Brake/Drift, Circular Glowing NITRO BOOST */}
          <div className="pointer-events-auto flex items-end gap-2">
            <button
              type="button"
              onClick={cycleCamera}
              aria-label={isAr ? 'تغيير الكاميرا' : 'Camera View'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/55 bg-[#090d16]/90 text-amber-200 transition hover:border-amber-300 active:scale-90 sm:h-12 sm:w-12"
            >
              <Eye className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label={isAr ? 'فرامل ودريفت' : 'Drift / Brake'}
              {...bindTouchKey('p1Down')}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/60 bg-[#090d16]/90 text-[10px] font-black text-rose-300 active:scale-90 active:bg-rose-500/30 sm:h-14 sm:w-14 sm:text-xs"
            >
              {isAr ? 'دريفت' : 'DRIFT'}
            </button>

            <button
              type="button"
              aria-label="NITRO BOOST"
              {...bindTouchKey('p1Nitro')}
              className={`relative flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 text-center transition active:scale-90 sm:h-24 sm:w-24 ${
                hud.nitroActive
                  ? 'border-cyan-300 bg-cyan-600/80 shadow-[0_0_38px_rgba(34,211,238,0.85)]'
                  : hud.nitroPct > 15
                    ? 'border-amber-400 bg-[#090d16]/90 shadow-[0_0_26px_rgba(245,185,66,0.5)]'
                    : 'border-slate-700 bg-[#090d16]/85 opacity-65'
              }`}
            >
              <Flame
                className={`h-6 w-6 sm:h-7 sm:w-7 ${
                  hud.nitroActive ? 'text-cyan-200' : 'text-cyan-400'
                }`}
              />
              <span className="mt-0.5 text-[10px] font-black leading-tight text-amber-200 sm:text-[11px]">
                NITRO
                <br />
                BOOST
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SOLID DARK-OBSIDIAN START MENU (NO BACKDROP-BLUR OVER WEBGL)       */}
      {/* ================================================================ */}
      {screen === 'menu' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#0B1120]/85 p-3 pt-16 sm:p-6">
          <div className="w-full max-w-2xl space-y-4 rounded-3xl border-2 border-[#1E293B] bg-[#0B1120]/95 p-4 text-slate-50 shadow-[0_24px_80px_rgba(0,0,0,0.92)] sm:p-6">
            {/* Title Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-black tracking-tight text-amber-200 sm:text-3xl">
                  {isAr ? 'سباق الدريفت الملكي 3D' : 'Royal Neon Drift 3D'}
                </h1>
                <p className="text-xs font-medium text-slate-300 sm:text-sm">
                  {isAr
                    ? 'إسفلت ليلي مبلل · انعكاسات نيون · قفزات ثلاثية الأبعاد · 150 مرحلة'
                    : 'Wet night asphalt · Neon reflections · 3D jumps · 150 career stages'}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-mono text-sm font-black tabular-nums text-amber-200">
                <Coins className="h-4 w-4 text-amber-300" />
                <span>{save.coins.toLocaleString()}</span>
              </div>
            </div>

            {/* 4 Selectable Supercars Showcase Strip Right on Start Screen */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-amber-200">
                <span>{isAr ? 'اختر سيارتك الخارقة للسباق:' : 'Select Your Supercar:'}</span>
                <button
                  type="button"
                  onClick={() => setGarageOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-[11px] font-black text-amber-200 hover:border-amber-300"
                >
                  <Wrench className="h-3 w-3" />
                  <span>{isAr ? 'ورشة التطوير 3D' : '3D Tuning Lab'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DRIFT_CARS.map((car) => {
                  const unlocked = save.unlockedCars.includes(car.id);
                  const equipped = save.selectedCar === car.id;
                  const canBuy = save.coins >= car.cost;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => handleSelectOrBuyCar(car.id)}
                      className={`flex flex-col justify-between gap-1.5 rounded-2xl border p-2.5 text-start transition active:scale-[0.97] ${
                        equipped
                          ? 'border-[#F59E0B] bg-[#151F32] ring-1 ring-[#F59E0B]/40 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
                          : unlocked
                            ? 'border-[#1E293B] bg-[#151F32] hover:border-[#F59E0B]/60'
                            : canBuy
                              ? 'border-cyan-400/55 bg-[#151F32] hover:border-cyan-300'
                              : 'border-[#1E293B] bg-[#151F32]/70 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className="h-4 w-7 rounded-md border border-white/30 shadow-inner"
                          style={{
                            background: `linear-gradient(135deg, ${car.bodyLight}, ${car.bodyMain} 55%, ${car.bodyDark})`,
                          }}
                        />
                        {equipped ? (
                          <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                            {isAr ? 'مُختارة' : 'ACTIVE'}
                          </span>
                        ) : unlocked ? (
                          <span className="text-[9px] font-bold text-slate-300">
                            {isAr ? 'اختر' : 'EQUIP'}
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-black tabular-nums ${
                              canBuy ? 'text-cyan-300' : 'text-slate-500'
                            }`}
                          >
                            <Coins className="h-2.5 w-2.5" />
                            {car.cost.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs font-black text-white">
                        {isAr ? car.nameAr : car.nameEn}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {`${car.baseSpeedKmh} KM/H · ${car.baseHandling}%`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Core Modes Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Mode 1: 150 Career Stages */}
              <button
                type="button"
                onClick={() => startRaceInternal('career', {stage: save.selectedStage})}
                className="group flex flex-col justify-between gap-2 rounded-2xl border-2 border-[#F59E0B]/70 bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B] hover:brightness-110 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Trophy className="h-5 w-5 text-[#F59E0B]" />
                  <span className="font-mono text-[11px] font-black text-amber-200 tabular-nums">
                    {`${save.selectedStage} / ${MAX_DRIFT_STAGE}`}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? `🏆 بطولة العالم (${MAX_DRIFT_STAGE} مرحلة)` : `🏆 World Career (${MAX_DRIFT_STAGE} Stages)`}
                  </p>
                  <p className="text-[11px] text-amber-100/80">
                    {isAr
                      ? `${careerCfg.isBoss ? '👑 زعيم: ' : ''}${careerCfg.titleAr}`
                      : `${careerCfg.isBoss ? '👑 Boss: ' : ''}${careerCfg.titleEn}`}
                  </p>
                </div>
              </button>

              {/* Mode 2: Endless Highway Rush */}
              <button
                type="button"
                onClick={() => startRaceInternal('endless', {trackId: selectedTrack})}
                className="group flex flex-col justify-between gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]/60 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Flame className="h-5 w-5 text-cyan-300" />
                  <span className="font-mono text-[11px] font-black text-cyan-200 tabular-nums">
                    {save.endlessBest > 0 ? `${save.endlessBest.toLocaleString()} pts` : isAr ? 'مفتوح' : 'OPEN'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? '🔥 الهروب اللانهائي' : '🔥 Endless Highway Rush'}
                  </p>
                  <p className="text-[11px] text-cyan-100/80">
                    {isAr ? 'سرعة متصاعدة وتجاوزات خطيرة × كومبو' : 'Escalating speed & near-miss multipliers'}
                  </p>
                </div>
              </button>

              {/* Mode 3: 2-4 Player Multiplayer */}
              <button
                type="button"
                onClick={() => setActiveMode('multi_ai')}
                className={`group flex flex-col justify-between gap-2 rounded-2xl border p-3.5 text-start transition active:scale-[0.98] ${
                  activeMode === 'multi_ai' || activeMode === 'split2' || activeMode === 'online'
                    ? 'border-[#F59E0B] bg-[#151F32] ring-1 ring-[#F59E0B]/30'
                    : 'border-[#1E293B] bg-[#151F32] hover:border-[#F59E0B]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Users className="h-5 w-5 text-[#F59E0B]" />
                  <span className="text-[11px] font-black text-[#F59E0B]">
                    {isAr ? '2–8 متسابقين' : '2–8 RACERS'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? '👥 سباق 2 إلى 8 لاعبين' : '👥 2–8 Player Championship'}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {isAr ? 'ضد 7 أذكياء · شاشة مقسمة · أونلاين' : '1v7 AI · Split-Screen · Friend Rooms'}
                  </p>
                </div>
              </button>

              {/* Mode 4: Free Supercar Garage & Tuning Lab */}
              <button
                type="button"
                onClick={() => setGarageOpen(true)}
                className="group flex flex-col justify-between gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]/60 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Wrench className="h-5 w-5 text-amber-300" />
                  <span className="font-mono text-[11px] font-black text-amber-200 tabular-nums">
                    {`${save.unlockedCars.length}/${DRIFT_CARS.length}`}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? '🔧 معرض وتطوير السيارات 3D' : '🔧 3D Garage & Tuning Lab'}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {isAr ? getCarSpec(save.selectedCar).nameAr : getCarSpec(save.selectedCar).nameEn}
                  </p>
                </div>
              </button>
            </div>

            {/* Expandable Track Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>{isAr ? 'اختر الحلبة (للانهائي والتحدي):' : 'Select Track (Endless & Versus):'}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-amber-300">
                    {isAr ? `المرحلة المفتوحة: ${save.unlockedStage} / ${MAX_DRIFT_STAGE}` : `Unlocked: ${save.unlockedStage} / ${MAX_DRIFT_STAGE}`}
                  </span>
                  {save.unlockedStage > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateSave((p) => ({...p, selectedStage: Math.max(1, p.selectedStage - 1)}))}
                        className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] hover:border-amber-400"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSave((p) => ({...p, selectedStage: Math.min(p.unlockedStage, p.selectedStage + 1)}))}
                        className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] hover:border-amber-400"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {DRIFT_TRACKS.map((tr) => {
                  const active = selectedTrack === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => setSelectedTrack(tr.id)}
                      className={`truncate rounded-xl border px-2.5 py-2 text-[11px] font-black transition ${
                        active
                          ? 'border-[#F59E0B] bg-[#151F32] text-[#F59E0B]'
                          : 'border-[#1E293B] bg-[#151F32] text-slate-400 hover:border-slate-600 hover:text-slate-100'
                      }`}
                    >
                      {isAr ? tr.nameAr : tr.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multiplayer Sub-Panel when Mode 3 selected */}
            {(activeMode === 'multi_ai' || activeMode === 'split2' || activeMode === 'online') && (
              <div className="space-y-3 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMultiTab('ai')}
                    className={`rounded-xl py-2 text-xs font-black transition ${
                      multiTab === 'ai' ? 'bg-[#F59E0B] text-[#0B1120]' : 'border border-[#1E293B] bg-[#0B1120] text-slate-400'
                    }`}
                  >
                    {isAr ? 'ضد 7 أذكياء' : '1v7 Smart AI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiTab('split2')}
                    className={`rounded-xl py-2 text-xs font-black transition ${
                      multiTab === 'split2' ? 'bg-[#F59E0B] text-[#0B1120]' : 'border border-[#1E293B] bg-[#0B1120] text-slate-400'
                    }`}
                  >
                    {isAr ? 'شاشة مقسمة 2P' : '2P Split-Screen'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiTab('online')}
                    className={`rounded-xl py-2 text-xs font-black transition ${
                      multiTab === 'online' ? 'bg-[#F59E0B] text-[#0B1120]' : 'border border-[#1E293B] bg-[#0B1120] text-slate-400'
                    }`}
                  >
                    {isAr ? 'غرفة أونلاين' : 'Online Room'}
                  </button>
                </div>

                {multiTab === 'ai' && (
                  <button
                    type="button"
                    onClick={() => startRaceInternal('multi_ai', {trackId: selectedTrack, laps: 3, lapLength: 2200})}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120] transition"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isAr ? 'انطلاق بطولة 8 متسابقين!' : 'Start 8-Racer Championship!'}</span>
                  </button>
                )}

                {multiTab === 'split2' && (
                  <div className="space-y-2">
                    <p className="text-center text-[11px] text-slate-300">
                      {isAr
                        ? 'اللاعب 1: WASD + Space · اللاعب 2: الأسهم + Enter'
                        : 'P1: WASD + Space · P2: Arrow Keys + Enter'}
                    </p>
                    <button
                      type="button"
                      onClick={() => startRaceInternal('split2', {trackId: selectedTrack, laps: 3, lapLength: 2200})}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120] transition"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>{isAr ? 'بدء سباق الشاشة المقسمة!' : 'Launch Split-Screen Race!'}</span>
                    </button>
                  </div>
                )}

                {multiTab === 'online' && (
                  <div className="space-y-2.5">
                    {!online.roomCode ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => online.createRoom()}
                          className="flex-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-950 hover:brightness-110"
                        >
                          {isAr ? 'إنشاء غرفة جديدة' : 'Create Room'}
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          placeholder={isAr ? 'رمز 4 أرقام' : '4-digit code'}
                          value={joinCodeInput}
                          onChange={(e) => setJoinCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          className="w-28 rounded-xl border border-slate-700 bg-[#090d16] px-3 py-2 text-center font-mono text-xs font-bold text-white outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() => online.joinRoom(joinCodeInput)}
                          className="rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-4 py-2 text-xs font-black text-cyan-200 hover:bg-cyan-500/30"
                        >
                          {isAr ? 'انضمام' : 'Join'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-[#090d16] px-3 py-2 text-xs">
                          <span className="font-mono font-black text-amber-300">
                            {isAr ? `رمز الغرفة: ${online.roomCode}` : `ROOM: ${online.roomCode}`}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(online.roomCode || '');
                                setCopiedCode(true);
                                setTimeout(() => setCopiedCode(false), 1800);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200"
                            >
                              <Copy className="h-3 w-3" />
                              <span>{copiedCode ? (isAr ? 'نُسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => online.leaveRoom()}
                              className="rounded-lg bg-rose-500/20 px-2 py-1 text-[10px] font-bold text-rose-300"
                            >
                              {isAr ? 'خروج' : 'Leave'}
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-300">
                          {isAr
                            ? `المتسابقون في الغرفة (${online.peers.length}/4): ${online.peers.map((p) => p.name).join(' · ')}`
                            : `Racers (${online.peers.length}/4): ${online.peers.map((p) => p.name).join(' · ')}`}
                        </p>
                        {online.isHost && (
                          <button
                            type="button"
                            onClick={launchOnlineRace}
                            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-xs font-black text-slate-950"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>{isAr ? 'بدء السباق الأونلاين الآن' : 'Start Online Race Now'}</span>
                          </button>
                        )}
                      </div>
                    )}
                    {online.error && <p className="text-[11px] font-semibold text-rose-300">{online.error}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SOLID DARK-OBSIDIAN PAUSE MODAL                                   */}
      {/* ================================================================ */}
      {screen === 'paused' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-xs space-y-3 rounded-3xl border-2 border-amber-500/50 bg-[#090d16]/95 p-6 text-center text-white shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
            <h2 className="text-xl font-black text-amber-200">{isAr ? 'إيقاف مؤقت' : 'Paused'}</h2>
            <button
              type="button"
              onClick={() => setScreen('racing')}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-sm font-black text-slate-950"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{isAr ? 'استئناف السباق' : 'Resume Race'}</span>
            </button>
            <button
              type="button"
              onClick={() => startRaceInternal(activeMode, {stage: raceMetaRef.current.stage, trackId: selectedTrack})}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:border-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isAr ? 'إعادة السباق' : 'Restart'}</span>
            </button>
            <button
              type="button"
              onClick={() => setScreen('menu')}
              className="flex h-10 w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-300 hover:text-white"
            >
              {isAr ? 'العودة للقائمة' : 'Main Menu'}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SOLID DARK-OBSIDIAN VICTORY / RESULTS MODAL                       */}
      {/* ================================================================ */}
      {screen === 'results' && summary && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md space-y-4 rounded-3xl border-2 border-amber-500/55 bg-[#090d16]/95 p-6 text-center text-white shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-400 bg-amber-500/20 text-amber-300 shadow-[0_0_28px_rgba(245,185,66,0.45)]">
              {summary.rank === 1 ? <Crown className="h-8 w-8" /> : <Trophy className="h-8 w-8" />}
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-amber-200">
                {summary.mode === 'endless'
                  ? isAr
                    ? 'انتهى الهروب اللانهائي!'
                    : 'Endless Run Complete!'
                  : summary.rank === 1
                    ? isAr
                      ? 'المركز الأول! نصر ملكي'
                      : '1st Place! Royal Victory'
                    : isAr
                      ? `المركز ${summary.rank} من ${summary.totalRacers}`
                      : `Finished #${summary.rank} of ${summary.totalRacers}`}
              </h2>
              {summary.stars > 0 && (
                <div className="flex items-center justify-center gap-1 pt-1">
                  {[1, 2, 3].map((st) => (
                    <Star
                      key={st}
                      className={`h-6 w-6 ${
                        st <= summary.stars
                          ? 'fill-amber-300 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">{isAr ? 'العملات المكتسبة' : 'Coins Earned'}</span>
                <strong className="font-mono text-base font-black text-amber-300 tabular-nums">
                  {`+${summary.coinsEarned.toLocaleString()}`}
                </strong>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">{isAr ? 'السرعة القصوى' : 'Max Speed'}</span>
                <strong className="font-mono text-base font-black text-cyan-300 tabular-nums">
                  {`${summary.maxSpeedKmh} KM/H`}
                </strong>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">{isAr ? 'تدمير المنافسين' : 'Takedowns'}</span>
                <strong className="font-mono text-base font-black text-rose-300 tabular-nums">
                  {summary.takedowns}
                </strong>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">
                  {summary.mode === 'endless'
                    ? isAr
                      ? 'المسافة والتجاوزات'
                      : 'Distance & Passed'
                    : isAr
                      ? 'النقاط'
                      : 'Score'}
                </span>
                <strong className="font-mono text-base font-black text-white tabular-nums">
                  {summary.mode === 'endless'
                    ? `${summary.distanceM}m · ${summary.overtaken ?? 0}`
                    : summary.score.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {summary.mode === 'career' && summary.nextStage !== undefined && summary.stars >= 1 ? (
                <button
                  type="button"
                  onClick={() => startRaceInternal('career', {stage: summary.nextStage})}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {isAr
                      ? `ابدأ المرحلة ${summary.nextStage}`
                      : `Start Stage ${summary.nextStage}`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    startRaceInternal(summary.mode, {
                      stage: summary.completedStage ?? save.selectedStage,
                      trackId: selectedTrack,
                    })
                  }
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'العب مجدداً' : 'Race Again'}</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGarageOpen(true)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-[#0D1322] text-xs font-bold text-amber-200 hover:border-amber-300"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تطوير السيارة' : 'Garage'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="flex h-10 items-center justify-center rounded-xl border border-slate-700 bg-[#0D1322] text-xs font-bold text-slate-300 hover:text-white"
                >
                  {isAr ? 'القائمة الرئيسية' : 'Main Menu'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* FREE SUPERCAR GARAGE & TUNING LAB MODAL                           */}
      {/* ================================================================ */}
      <DriftGarageModal
        isOpen={garageOpen}
        isAr={isAr}
        save={save}
        onClose={() => setGarageOpen(false)}
        onSelectOrBuyCar={handleSelectOrBuyCar}
        onUpgradeTuning={handleUpgradeTuning}
      />
    </div>
  );
}
