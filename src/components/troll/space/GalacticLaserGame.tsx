import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Coins,
  Copy,
  Crown,
  Flame,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Shield,
  Star,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {Language} from '../../../types';
import {earnGameCoins} from '../../campaign/gameJuice';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {SpaceAudioEngine} from './spaceAudio';
import {SpaceHangarModal} from './SpaceHangarModal';
import {renderSpaceViewport} from './spaceRenderer';
import type {
  SpaceEnemy,
  SpaceFighterState,
  SpaceLaserBolt,
  SpaceParticle,
  SpacePowerup,
} from './spaceRenderer';
import {
  getSpaceShipSpec,
  getSpaceStageConfig,
  loadSpaceSave,
  MAX_SPACE_STAGE,
  saveSpaceSave,
  SPACE_SHIPS,
} from './spaceTypes';
import type {SpaceMode, SpaceSaveState, SpaceShipId} from './spaceTypes';
import {useSpaceOnlineRoom} from './useSpaceOnlineRoom';
import type {SpaceOnlineMessage} from './useSpaceOnlineRoom';

interface GalacticLaserGameProps {
  lang: Language;
  muted?: boolean;
}

interface SpaceSimSummary {
  won: boolean;
  mode: SpaceMode;
  score: number;
  kills: number;
  stars: number;
  coinsEarned: number;
  completedStage?: number;
  nextStage?: number;
  isBoss?: boolean;
  isNewEndlessBest?: boolean;
}

const AI_PILOT_NAMES_AR = ['سيف المجرة', 'نسر السديم', 'برق الفضاء'];
const AI_PILOT_NAMES_EN = ['WING GOLD', 'STAR VIPER', 'SOLAR ACE'];
const AI_SHIPS: SpaceShipId[] = ['cyber_viper', 'phoenix_cruiser', 'royal_gold_falcon'];
const SPACE_PARTICLE_POOL_SIZE = 60;

function makeAsteroidVerts(seed: number): number[] {
  const arr: number[] = [];
  for (let i = 0; i < 9; i++) {
    const h = Math.sin(seed * 13.7 + i * 7.1) * 43758.5453;
    const frac = h - Math.floor(h);
    arr.push(0.74 + frac * 0.42);
  }
  return arr;
}

export function GalacticLaserGame({lang, muted: externalMuted}: GalacticLaserGameProps) {
  const isAr = lang === 'ar';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<SpaceAudioEngine | null>(null);

  const [save, setSave] = useState<SpaceSaveState>(() => loadSpaceSave());
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const effectiveMuted = externalMuted !== undefined ? externalMuted || save.muted : save.muted;

  useEffect(() => {
    const engine = new SpaceAudioEngine();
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

  const [screen, setScreen] = useState<'menu' | 'playing' | 'paused' | 'results'>('menu');
  const screenRef = useRef(screen);
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  const [activeMode, setActiveMode] = useState<SpaceMode>('career');
  const [multiTab, setMultiTab] = useState<'ai' | 'split2' | 'online'>('ai');
  const [hangarOpen, setHangarOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [summary, setSummary] = useState<SpaceSimSummary | null>(null);

  // Throttled HUD state
  const [hud, setHud] = useState({
    score: 0,
    shields: 3,
    maxShields: 3,
    beamCharge: 100,
    megaBeamActive: false,
    machLabel: 'Mach 8.4',
    stage: 1,
    isBoss: false,
    bossTier: 'commander' as 'commander' | 'dreadnought',
    kills: 0,
    targetKills: 40,
    bossSpawned: false,
    bossHpPct: 100,
    spreadLevel: 1 as 1 | 2 | 3,
    missileActive: false,
    plasmaShieldActive: false,
    victoryPending: false,
  });

  const [bannerAlert, setBannerAlert] = useState<{text: string; color: string; id: number} | null>(
    null
  );
  const bannerTimerRef = useRef<number | null>(null);
  const pushAlert = useCallback((text: string, color = '#FDE047') => {
    const id = Date.now() + Math.random();
    setBannerAlert({text, color, id});
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerAlert((p) => (p?.id === id ? null : p));
    }, 1900);
  }, []);

  // World simulation refs
  const fightersRef = useRef<SpaceFighterState[]>([]);
  const lasersRef = useRef<SpaceLaserBolt[]>([]);
  const enemiesRef = useRef<SpaceEnemy[]>([]);
  const powerupsRef = useRef<SpacePowerup[]>([]);
  const particlesRef = useRef<SpaceParticle[]>(
    Array.from({length: SPACE_PARTICLE_POOL_SIZE}, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      life: 0,
      maxLife: 0.6,
      color: '#FDE047',
      kind: 'fire' as const,
    }))
  );
  const particleCursorRef = useRef(0);
  const simRef = useRef({
    mode: 'career' as SpaceMode,
    stage: 1,
    isBossStage: false,
    bossTier: 'commander' as 'commander' | 'dreadnought',
    bossSpawned: false,
    kills: 0,
    targetKills: 40,
    score: 0,
    beamCharge: 100,
    spawnTimer: 0.4,
    fireTimer: 0,
    missileFireTimer: 0,
    aiFireTimer: 0,
    nextEntityId: 1,
    shake: 0,
    elapsed: 0,
    finished: false,
    victoryPending: false,
    slowMoVictoryTimer: 0,
    slowMoExplosionTick: 0,
    lastBossX: 0.5,
    lastBossY: 0.18,
    nextEndlessBossKills: 40,
    lastHudSync: 0,
    lastNetSync: 0,
    pointerActive: false,
    pointerX: 0.5,
    pointerY: 0.78,
  });

  const keysRef = useRef({
    p1Left: false,
    p1Right: false,
    p1Up: false,
    p1Down: false,
    p2Left: false,
    p2Right: false,
    p2Up: false,
    p2Down: false,
  });
  const canvasSizeRef = useRef({w: 800, h: 520, dpr: 1});

  const updateSave = useCallback((updater: (prev: SpaceSaveState) => SpaceSaveState) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      saveSpaceSave(next);
      return next;
    });
  }, []);

  const onlineRef = useRef<{isHost: boolean; peersLen: number; launch: () => void}>({
    isHost: false,
    peersLen: 0,
    launch: () => {},
  });

  const handleOnlineMessage = useCallback((msg: SpaceOnlineMessage, senderId: string) => {
    if (msg.kind === 'start_squad') {
      startMissionInternal('online', {stage: msg.stage, peers: msg.peers});
    } else if (msg.kind === 'squad_update') {
      const peer = fightersRef.current.find((f) => f.id === senderId || f.id === msg.senderId);
      if (peer && !peer.isPlayer) {
        peer.x += (msg.x - peer.x) * 0.45;
        peer.y += (msg.y - peer.y) * 0.45;
        peer.shipId = msg.shipId;
        peer.name = `${msg.name} (${msg.score.toLocaleString()})`;
        if (msg.megaBeam) peer.megaBeamTimer = 0.25;
      }
    } else if (msg.kind === 'rematch') {
      if (onlineRef.current.isHost && onlineRef.current.peersLen >= 2) {
        onlineRef.current.launch();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const online = useSpaceOnlineRoom({
    isAr,
    shipId: save.selectedShip,
    onMessage: handleOnlineMessage,
  });

  // Unified fullscreen controller (native API + honest in-page expanded fallback)
  const fs = useUnifiedFullscreen({
    targetRef: containerRef,
    exitOnEscape: false,
  });
  const isFullscreen = fs.isFullscreen;
  const toggleFullscreen = useCallback(() => {
    void fs.toggle();
  }, [fs]);

  // Recycled fixed pool of max 45 lightweight particles (zero GC allocations)
  const spawnExplosion = useCallback((x: number, y: number, heavy = false) => {
    const pool = particlesRef.current;
    const count = heavy ? 22 : 12;
    for (let i = 0; i < count; i++) {
      const slot = pool[particleCursorRef.current];
      particleCursorRef.current = (particleCursorRef.current + 1) % SPACE_PARTICLE_POOL_SIZE;
      const ang = Math.random() * Math.PI * 2;
      const spd = (heavy ? 0.44 : 0.25) * (0.35 + Math.random() * 0.85);
      const kind: SpaceParticle['kind'] =
        i % 4 === 0 ? 'spark' : i % 5 === 0 ? 'rock' : i % 6 === 0 ? 'cyan' : 'fire';
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = Math.sin(ang) * spd;
      slot.size = (heavy ? 5 : 3.2) + Math.random() * 4;
      slot.life = 0.26 + Math.random() * (heavy ? 0.48 : 0.3);
      slot.maxLife = heavy ? 0.72 : 0.54;
      slot.color =
        kind === 'cyan'
          ? '#38BDF8'
          : kind === 'rock'
            ? '#78716C'
            : i % 2 === 0
              ? '#FDE047'
              : '#FB923C';
      slot.kind = kind;
    }
  }, []);

  // Trigger glowing MEGA BEAM super-weapon!
  const triggerMegaBeam = useCallback(
    (fighterId = 'p1') => {
      const sim = simRef.current;
      const targetId = sim.mode === 'online' && fighterId === 'p1' ? online.clientId : fighterId;
      const fighter = fightersRef.current.find((f) => f.id === targetId);
      if (!fighter) return;
      if (fighter.id === targetId && sim.beamCharge < 100 && sim.mode !== 'split2') return;
      if (fighter.megaBeamTimer > 0) return;

      if (fighterId === 'p1') {
        if (sim.beamCharge < 100) return;
        sim.beamCharge = 0;
      }
      fighter.megaBeamTimer = 2.0;
      sim.shake = Math.max(sim.shake, 14);
      audioRef.current?.playMegaBeam();
      pushAlert(isAr ? '⚡ تفعيل الليزر الفائق MEGA BEAM!' : '⚡ MEGA BEAM ENGAGED!', '#22D3EE');
    },
    [isAr, online.clientId, pushAlert]
  );

  const finishMission = useCallback(
    (won: boolean) => {
      const sim = simRef.current;
      if (sim.finished) return;
      sim.finished = true;

      const stageCfg = getSpaceStageConfig(sim.stage);
      let stars = 0;
      let coinsEarned = 0;
      let completedStage: number | undefined;
      let nextStage: number | undefined;
      let isNewEndlessBest = false;

      if (sim.mode === 'career') {
        const p1 = fightersRef.current.find((f) => f.isPlayer);
        const shieldsLeft = p1?.shields ?? 0;
        stars = won ? (shieldsLeft >= 3 ? 3 : shieldsLeft === 2 ? 2 : 1) : 0;
        completedStage = stageCfg.stage;
        if (won) {
          coinsEarned = stageCfg.rewardCoins + Math.round(sim.score * 0.03);
          nextStage = Math.min(MAX_SPACE_STAGE, stageCfg.stage + 1);
          updateSave((prev) => ({
            ...prev,
            coins: prev.coins + coinsEarned,
            unlockedStage: Math.min(MAX_SPACE_STAGE, Math.max(prev.unlockedStage, stageCfg.stage + 1)),
            selectedStage: Math.min(MAX_SPACE_STAGE, stageCfg.stage + 1),
            starsByStage: {
              ...prev.starsByStage,
              [stageCfg.stage]: Math.max(prev.starsByStage[stageCfg.stage] ?? 0, stars),
            },
            bestScore: Math.max(prev.bestScore, sim.score),
            totalKills: prev.totalKills + sim.kills,
          }));
        } else {
          coinsEarned = 80 + sim.kills * 5;
          nextStage = stageCfg.stage;
          updateSave((prev) => ({
            ...prev,
            coins: prev.coins + coinsEarned,
            bestScore: Math.max(prev.bestScore, sim.score),
            totalKills: prev.totalKills + sim.kills,
          }));
        }
      } else if (sim.mode === 'endless') {
        coinsEarned = Math.min(1600, 120 + sim.kills * 12);
        isNewEndlessBest = sim.score > saveRef.current.endlessBest;
        stars = sim.kills >= 40 ? 3 : sim.kills >= 20 ? 2 : 1;
        updateSave((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          endlessBest: Math.max(prev.endlessBest, sim.score),
          bestScore: Math.max(prev.bestScore, sim.score),
          totalKills: prev.totalKills + sim.kills,
        }));
      } else {
        stars = won ? 3 : 1;
        coinsEarned = (won ? 480 : 180) + sim.kills * 10;
        updateSave((prev) => ({
          ...prev,
          coins: prev.coins + coinsEarned,
          bestScore: Math.max(prev.bestScore, sim.score),
          totalKills: prev.totalKills + sim.kills,
        }));
      }

      earnGameCoins(Math.min(80, Math.max(10, Math.round(coinsEarned / 15))));

      setSummary({
        won,
        mode: sim.mode,
        score: sim.score,
        kills: sim.kills,
        stars,
        coinsEarned,
        completedStage,
        nextStage,
        isBoss: sim.isBossStage,
        isNewEndlessBest,
      });
      trackGameOver('laser_defender');
      setScreen('results');
    },
    [updateSave]
  );

  const startMissionInternal = useCallback(
    (
      mode: SpaceMode,
      opts?: {
        stage?: number;
        peers?: Array<{clientId: string; name: string; shipId: SpaceShipId}>;
      }
    ) => {
      audioRef.current?.unlock();
      const s = saveRef.current;
      const stageNum = opts?.stage ?? s.selectedStage;
      const stageCfg = getSpaceStageConfig(stageNum);
      const spec = getSpaceShipSpec(s.selectedShip);

      const fighters: SpaceFighterState[] = [];
      if (mode === 'online' && opts?.peers && opts.peers.length >= 2) {
        opts.peers.forEach((p, idx) => {
          const ship = getSpaceShipSpec(p.shipId);
          const isMe = p.clientId === online.clientId;
          fighters.push({
            id: p.clientId,
            name: p.name,
            shipId: p.shipId,
            x: 0.25 + (idx * 0.5) / Math.max(1, opts.peers!.length - 1),
            y: 0.78,
            bank: 0,
            shields: ship.maxShields,
            maxShields: ship.maxShields,
            shieldFlash: 0,
            megaBeamTimer: 0,
            spreadTimer: 0,
            spreadLevel: 1,
            missileTimer: 0,
            plasmaShieldTimer: 0,
            isPlayer: isMe,
          });
        });
      } else if (mode === 'split2') {
        fighters.push({
          id: 'p1',
          name: isAr ? 'اللاعب 1' : 'PLAYER 1',
          shipId: s.selectedShip,
          x: 0.5,
          y: 0.76,
          bank: 0,
          shields: spec.maxShields,
          maxShields: spec.maxShields,
          shieldFlash: 0,
          megaBeamTimer: 0,
          spreadTimer: 0,
          spreadLevel: 1,
          missileTimer: 0,
          plasmaShieldTimer: 0,
          isPlayer: true,
        });
        fighters.push({
          id: 'p2',
          name: isAr ? 'اللاعب 2' : 'PLAYER 2',
          shipId: s.selectedShip === 'cyber_viper' ? 'phoenix_cruiser' : 'cyber_viper',
          x: 0.5,
          y: 0.76,
          bank: 0,
          shields: 3,
          maxShields: 3,
          shieldFlash: 0,
          megaBeamTimer: 0,
          spreadTimer: 0,
          spreadLevel: 1,
          missileTimer: 0,
          plasmaShieldTimer: 0,
          isPlayer: true,
        });
      } else if (mode === 'squad_ai') {
        fighters.push({
          id: 'p1',
          name: isAr ? 'أنت' : 'YOU',
          shipId: s.selectedShip,
          x: 0.5,
          y: 0.78,
          bank: 0,
          shields: spec.maxShields,
          maxShields: spec.maxShields,
          shieldFlash: 0,
          megaBeamTimer: 0,
          spreadTimer: 0,
          spreadLevel: 1,
          missileTimer: 0,
          plasmaShieldTimer: 0,
          isPlayer: true,
        });
        for (let i = 0; i < 3; i++) {
          fighters.push({
            id: `wing_${i}`,
            name: isAr ? AI_PILOT_NAMES_AR[i] : AI_PILOT_NAMES_EN[i],
            shipId: AI_SHIPS[i % AI_SHIPS.length],
            x: [0.2, 0.8, 0.36][i],
            y: [0.82, 0.82, 0.86][i],
            bank: 0,
            shields: 99,
            maxShields: 99,
            shieldFlash: 0,
            megaBeamTimer: 0,
            spreadTimer: 0,
            spreadLevel: 1,
            missileTimer: 0,
            plasmaShieldTimer: 0,
            isPlayer: false,
          });
        }
      } else {
        fighters.push({
          id: 'p1',
          name: isAr ? 'أنت' : 'YOU',
          shipId: s.selectedShip,
          x: 0.5,
          y: 0.78,
          bank: 0,
          shields: spec.maxShields,
          maxShields: spec.maxShields,
          shieldFlash: 0,
          megaBeamTimer: 0,
          spreadTimer: 0,
          spreadLevel: 1,
          missileTimer: 0,
          plasmaShieldTimer: 0,
          isPlayer: true,
        });
      }

      fightersRef.current = fighters;
      lasersRef.current = [];
      enemiesRef.current = [];
      powerupsRef.current = [];
      for (const p of particlesRef.current) p.active = false;

      // Seed immediate V-Formation Squadron + Meteors so battle begins packed with action!
      let idCounter = 1;
      [-2, -1, 0, 1, 2].forEach((slot) => {
        const hp = 32 * stageCfg.enemyHpMult;
        enemiesRef.current.push({
          id: idCounter++,
          kind: 'fighter',
          x: 0.5 + slot * 0.14,
          y: 0.08 + Math.abs(slot) * 0.045,
          vx: slot * 0.025,
          vy: 0.15 * stageCfg.enemySpeedMult,
          radiusNorm: 0.041,
          hp,
          maxHp: hp,
          rot: 0,
          rotSpeed: 0,
          hitFlash: 0,
          fireCooldown: 1.5 + Math.random() * 1.6,
          verts: [],
        });
      });
      for (let i = 0; i < 2; i++) {
        const mHp = 28 * stageCfg.enemyHpMult;
        enemiesRef.current.push({
          id: idCounter++,
          kind: 'asteroid',
          x: i === 0 ? 0.18 : 0.82,
          y: 0.16,
          vx: i === 0 ? 0.04 : -0.04,
          vy: 0.17 * stageCfg.enemySpeedMult,
          radiusNorm: 0.05,
          hp: mHp,
          maxHp: mHp,
          rot: Math.random() * 6,
          rotSpeed: (Math.random() - 0.5) * 2.4,
          hitFlash: 0,
          fireCooldown: 9,
          verts: makeAsteroidVerts(idCounter),
        });
      }

      simRef.current = {
        mode,
        stage: stageNum,
        isBossStage: mode === 'career' && stageCfg.isBoss,
        bossTier: stageCfg.bossTier,
        bossSpawned: false,
        kills: 0,
        targetKills: mode === 'endless' ? 999999 : stageCfg.targetKills,
        score: 0,
        beamCharge: 100,
        spawnTimer: 0.35,
        fireTimer: 0,
        missileFireTimer: 0,
        aiFireTimer: 0,
        nextEntityId: idCounter,
        shake: 0,
        elapsed: 0,
        finished: false,
        victoryPending: false,
        slowMoVictoryTimer: 0,
        slowMoExplosionTick: 0,
        lastBossX: 0.5,
        lastBossY: 0.18,
        nextEndlessBossKills: 40,
        lastHudSync: 0,
        lastNetSync: 0,
        pointerActive: false,
        pointerX: 0.5,
        pointerY: 0.78,
      };

      setActiveMode(mode);
      setSummary(null);
      setHud({
        score: 0,
        shields: spec.maxShields,
        maxShields: spec.maxShields,
        beamCharge: 100,
        megaBeamActive: false,
        machLabel: stageCfg.machLabel,
        stage: stageNum,
        isBoss: mode === 'career' && stageCfg.isBoss,
        bossTier: stageCfg.bossTier,
        kills: 0,
        targetKills: mode === 'endless' ? 999999 : stageCfg.targetKills,
        bossSpawned: false,
        bossHpPct: 100,
        spreadLevel: 1,
        missileActive: false,
        plasmaShieldActive: false,
        victoryPending: false,
      });
      setScreen('playing');

      if (mode === 'career' && stageCfg.isBoss) {
        pushAlert(
          isAr
            ? `👑 المرحلة ${stageNum}: استعد لمواجهة المدرعة العملاقة بعد ${stageCfg.targetKills} هدف!`
            : `👑 STAGE ${stageNum}: DREADNOUGHT BOSS INCOMING!`,
          '#FB7185'
        );
      }
    },
    [isAr, online.clientId, pushAlert]
  );

  const launchOnlineMission = useCallback(() => {
    const seed = Math.floor(Math.random() * 9000) + 1;
    const peers =
      online.peers.length >= 2
        ? online.peers
        : [
            {
              clientId: online.clientId,
              name: online.playerName,
              shipId: saveRef.current.selectedShip,
              isHost: true,
              joinedAt: Date.now(),
            },
          ];
    online.sendMessage({kind: 'start_squad', seed, stage: saveRef.current.selectedStage, peers});
    startMissionInternal('online', {stage: saveRef.current.selectedStage, peers});
  }, [online, startMissionInternal]);

  useEffect(() => {
    onlineRef.current = {
      isHost: online.isHost,
      peersLen: online.peers.length,
      launch: launchOnlineMission,
    };
  }, [launchOnlineMission, online.isHost, online.peers.length]);

  // Seed dynamic space showcase when in start menu
  useEffect(() => {
    if (screen !== 'menu') return;
    fightersRef.current = [
      {
        id: 'menu_hero',
        name: '',
        shipId: save.selectedShip,
        x: 0.44,
        y: 0.74,
        bank: 0.25,
        shields: 3,
        maxShields: 3,
        shieldFlash: 0,
        megaBeamTimer: 0,
        spreadTimer: 0,
        spreadLevel: 1,
        missileTimer: 0,
        plasmaShieldTimer: 0,
        isPlayer: true,
      },
    ];
    enemiesRef.current = [
      {
        id: 1,
        kind: 'drone',
        x: 0.56,
        y: 0.26,
        vx: 0,
        vy: 0,
        radiusNorm: 0.055,
        hp: 100,
        maxHp: 100,
        rot: 0,
        rotSpeed: 0,
        hitFlash: 0,
        fireCooldown: 9,
        verts: [],
      },
      {
        id: 2,
        kind: 'asteroid',
        x: 0.24,
        y: 0.44,
        vx: 0,
        vy: 0,
        radiusNorm: 0.058,
        hp: 50,
        maxHp: 50,
        rot: 0.4,
        rotSpeed: 0.4,
        hitFlash: 0,
        fireCooldown: 9,
        verts: makeAsteroidVerts(2),
      },
      {
        id: 3,
        kind: 'asteroid',
        x: 0.78,
        y: 0.52,
        vx: 0,
        vy: 0,
        radiusNorm: 0.062,
        hp: 50,
        maxHp: 50,
        rot: 1.2,
        rotSpeed: -0.35,
        hitFlash: 0,
        fireCooldown: 9,
        verts: makeAsteroidVerts(3),
      },
    ];
    powerupsRef.current = [
      {id: 1, kind: 'beam', x: 0.36, y: 0.34, vy: 0, pulse: 0},
      {id: 2, kind: 'coin', x: 0.72, y: 0.3, vy: 0, pulse: 2},
    ];
    lasersRef.current = [];
  }, [save.selectedShip, screen]);

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) &&
        screenRef.current === 'playing'
      ) {
        e.preventDefault();
      }
      const k = keysRef.current;
      const isSplit = simRef.current.mode === 'split2';

      if (e.code === 'KeyA') k.p1Left = down;
      if (e.code === 'KeyD') k.p1Right = down;
      if (e.code === 'KeyW') k.p1Up = down;
      if (e.code === 'KeyS') k.p1Down = down;

      if (isSplit) {
        if (e.code === 'ArrowLeft') k.p2Left = down;
        if (e.code === 'ArrowRight') k.p2Right = down;
        if (e.code === 'ArrowUp') k.p2Up = down;
        if (e.code === 'ArrowDown') k.p2Down = down;
        if (down && e.code === 'Enter') triggerMegaBeam('p2');
      } else {
        if (e.code === 'ArrowLeft') k.p1Left = down;
        if (e.code === 'ArrowRight') k.p1Right = down;
        if (e.code === 'ArrowUp') k.p1Up = down;
        if (e.code === 'ArrowDown') k.p1Down = down;
      }

      if (down && e.code === 'Space' && screenRef.current === 'playing') {
        triggerMegaBeam('p1');
      }
      if (down && (e.code === 'KeyP' || e.code === 'Escape')) {
        if (screenRef.current === 'playing') setScreen('paused');
        else if (screenRef.current === 'paused') setScreen('playing');
      }
    };
    const clearHeld = () => {
      const k = keysRef.current;
      k.p1Left = false;
      k.p1Right = false;
      k.p1Up = false;
      k.p1Down = false;
      k.p2Left = false;
      k.p2Right = false;
      k.p2Up = false;
      k.p2Down = false;
      simRef.current.pointerActive = false;
    };
    const onBlur = () => {
      clearHeld();
      if (screenRef.current === 'playing') setScreen('paused');
    };
    const onVisibility = () => {
      if (document.hidden) {
        clearHeld();
        if (screenRef.current === 'playing') setScreen('paused');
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
  }, [triggerMegaBeam]);

  // Keep canvas buffer synced via ResizeObserver (avoids per-frame getBoundingClientRect layout thrash)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(320, rect.width);
      const h = Math.max(240, rect.height);
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      canvasSizeRef.current = {w, h, dpr};
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [isFullscreen]);

  // Main 60fps Game Loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = screenRef.current === 'paused' ? 0 : Math.min(0.045, Math.max(0.001, (now - last) / 1000));
      last = now;
      const tSec = now / 1000;
      const sim = simRef.current;

      // Menu subtle showcase hover & firing animation
      if (screenRef.current === 'menu' && fightersRef.current[0]) {
        const hero = fightersRef.current[0];
        hero.x = 0.44 + Math.sin(tSec * 0.85) * 0.06;
        hero.y = 0.74 + Math.cos(tSec * 1.1) * 0.025;
        hero.bank = Math.cos(tSec * 0.85) * 0.35;
        if (Math.floor(tSec * 5) !== Math.floor((tSec - dt) * 5)) {
          const spec = getSpaceShipSpec(hero.shipId);
          lasersRef.current.push(
            {
              id: sim.nextEntityId++,
              ownerId: hero.id,
              x: hero.x - 0.032,
              y: hero.y - 0.06,
              vx: 0.14,
              vy: -1.45,
              damage: 10,
              coreColor: spec.laserCore,
              outerColor: spec.laserOuter,
            },
            {
              id: sim.nextEntityId++,
              ownerId: hero.id,
              x: hero.x + 0.032,
              y: hero.y - 0.06,
              vx: 0.06,
              vy: -1.45,
              damage: 10,
              coreColor: spec.laserCore,
              outerColor: spec.laserOuter,
            }
          );
        }
        for (let i = lasersRef.current.length - 1; i >= 0; i--) {
          const b = lasersRef.current[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < 0.22) lasersRef.current.splice(i, 1);
        }
        for (const e of enemiesRef.current) {
          e.rot += e.rotSpeed * dt;
        }
      }

      // ACTIVE GAMEPLAY SIMULATION
      if (screenRef.current === 'playing' && dt > 0 && !sim.finished) {
        const simDt = sim.victoryPending ? dt * 0.25 : dt;
        sim.elapsed += simDt;
        const stageCfg = getSpaceStageConfig(sim.stage);
        const fighters = fightersRef.current;
        const p1Id = sim.mode === 'online' ? online.clientId : 'p1';
        const p1 = fighters.find((f) => f.id === p1Id) ?? fighters[0];
        const p2 = sim.mode === 'split2' ? fighters.find((f) => f.id === 'p2') : undefined;
        const k = keysRef.current;

        // 1.5-SECOND DRAMATIC SLOW-MOTION VICTORY EXPLOSION DELAY
        if (sim.victoryPending) {
          sim.slowMoVictoryTimer -= dt;
          sim.slowMoExplosionTick -= dt;
          if (sim.slowMoExplosionTick <= 0) {
            sim.slowMoExplosionTick = 0.22;
            const ox = sim.lastBossX + (Math.random() - 0.5) * 0.2;
            const oy = sim.lastBossY + (Math.random() - 0.5) * 0.14;
            spawnExplosion(ox, oy, true);
            sim.shake = Math.max(sim.shake, 14);
          }
          if (sim.slowMoVictoryTimer <= 0) {
            finishMission(true);
          }
        }

        // 1. Update Fighters movement & firing
        for (const f of fighters) {
          if (f.shieldFlash > 0) f.shieldFlash = Math.max(0, f.shieldFlash - simDt * 2.5);
          if (f.plasmaShieldTimer > 0) f.plasmaShieldTimer = Math.max(0, f.plasmaShieldTimer - simDt);
          if (f.missileTimer > 0) f.missileTimer = Math.max(0, f.missileTimer - simDt);
          if (f.spreadTimer > 0) {
            f.spreadTimer = Math.max(0, f.spreadTimer - simDt);
            if (f.spreadTimer <= 0) f.spreadLevel = 1;
          }
          if (f.megaBeamTimer > 0) f.megaBeamTimer = Math.max(0, f.megaBeamTimer - simDt);

          const spec = getSpaceShipSpec(f.shipId);
          if (f.isPlayer) {
            const isP2 = p2 && f.id === p2.id;
            const prevX = f.x;
            if (!isP2 && sim.pointerActive) {
              f.x = sim.pointerX;
              f.y = sim.pointerY;
            } else {
              let mx = ((isP2 ? k.p2Right : k.p1Right) ? 1 : 0) - ((isP2 ? k.p2Left : k.p1Left) ? 1 : 0);
              let my = ((isP2 ? k.p2Down : k.p1Down) ? 1 : 0) - ((isP2 ? k.p2Up : k.p1Up) ? 1 : 0);
              if (mx !== 0 && my !== 0) {
                mx *= Math.SQRT1_2;
                my *= Math.SQRT1_2;
              }
              const spd = 0.68 * spec.speedMult;
              f.x += mx * spd * simDt;
              f.y += my * spd * 0.85 * simDt;
            }
            f.x = Math.max(0.06, Math.min(0.94, f.x));
            f.y = Math.max(0.24, Math.min(0.9, f.y));
            const targetBank = Math.max(-1, Math.min(1, (f.x - prevX) / Math.max(0.001, simDt * 0.45)));
            f.bank += (targetBank - f.bank) * Math.min(1, simDt * 12);
          } else if (sim.mode === 'squad_ai') {
            const idx = fighters.indexOf(f);
            const targetX = 0.5 + Math.sin(tSec * (1.2 + idx * 0.35) + idx * 2.1) * 0.34;
            const prevX = f.x;
            f.x += (targetX - f.x) * simDt * 2.4;
            f.bank += (Math.max(-1, Math.min(1, (f.x - prevX) * 6)) - f.bank) * simDt * 8;
          }
        }

        // Auto-Fire Twin / Triple / Penta Spread Laser Blasters + Homing Missiles
        if (p1 && !sim.victoryPending) {
          const pSpec = getSpaceShipSpec(p1.shipId);
          sim.fireTimer -= simDt * 1000;
          if (sim.fireTimer <= 0) {
            sim.fireTimer = p1.spreadLevel > 1 ? pSpec.fireRateMs * 0.78 : pSpec.fireRateMs;
            audioRef.current?.playLaser();
            for (const shooter of [p1, p2].filter((x): x is SpaceFighterState => Boolean(x))) {
              const sSpec = getSpaceShipSpec(shooter.shipId);
              const baseDmg = 18 * sSpec.beamPower;

              if (shooter.spreadLevel === 1) {
                lasersRef.current.push(
                  {
                    id: sim.nextEntityId++,
                    ownerId: shooter.id,
                    x: shooter.x - 0.024,
                    y: shooter.y - 0.05,
                    vx: 0,
                    vy: -1.7,
                    damage: baseDmg,
                    coreColor: sSpec.laserCore,
                    outerColor: sSpec.laserOuter,
                  },
                  {
                    id: sim.nextEntityId++,
                    ownerId: shooter.id,
                    x: shooter.x + 0.024,
                    y: shooter.y - 0.05,
                    vx: 0,
                    vy: -1.7,
                    damage: baseDmg,
                    coreColor: sSpec.laserCore,
                    outerColor: sSpec.laserOuter,
                  }
                );
              } else if (shooter.spreadLevel === 2) {
                // 🔥 Triple Spread Blaster (مدفع ثلاثي)
                [-0.28, 0, 0.28].forEach((vx, idx) => {
                  lasersRef.current.push({
                    id: sim.nextEntityId++,
                    ownerId: shooter.id,
                    x: shooter.x + (idx - 1) * 0.024,
                    y: shooter.y - 0.05,
                    vx,
                    vy: -1.68,
                    damage: baseDmg * 0.96,
                    coreColor: idx === 1 ? sSpec.laserCore : '#FFFFFF',
                    outerColor: idx === 1 ? sSpec.laserOuter : '#F97316',
                  });
                });
              } else {
                // 🔥 Penta 5-Way Spread Blaster (مدفع خماسي)
                [-0.48, -0.22, 0, 0.22, 0.48].forEach((vx, idx) => {
                  lasersRef.current.push({
                    id: sim.nextEntityId++,
                    ownerId: shooter.id,
                    x: shooter.x + (idx - 2) * 0.018,
                    y: shooter.y - 0.045,
                    vx,
                    vy: -1.66,
                    damage: baseDmg * 0.88,
                    coreColor: idx === 2 ? sSpec.laserCore : '#FEF08A',
                    outerColor: idx % 2 === 0 ? '#F97316' : '#22D3EE',
                  });
                });
              }
            }
          }

          // 🚀 Homing Missiles Firing Loop
          sim.missileFireTimer -= simDt;
          if (sim.missileFireTimer <= 0) {
            const missileShooters = [p1, p2].filter(
              (x): x is SpaceFighterState => Boolean(x && x.missileTimer > 0)
            );
            if (missileShooters.length > 0) {
              sim.missileFireTimer = 0.38;
              audioRef.current?.playMissileLaunch();
              for (const shooter of missileShooters) {
                const sSpec = getSpaceShipSpec(shooter.shipId);
                for (const side of [-1, 1]) {
                  lasersRef.current.push({
                    id: sim.nextEntityId++,
                    ownerId: shooter.id,
                    x: shooter.x + side * 0.042,
                    y: shooter.y - 0.02,
                    vx: side * 0.26,
                    vy: -0.78,
                    damage: 42 * sSpec.beamPower,
                    coreColor: '#FFFFFF',
                    outerColor: '#FB7185',
                    isMissile: true,
                    age: 0,
                  });
                }
              }
            }
          }
        }

        // AI Squad firing
        if (sim.mode === 'squad_ai' && !sim.victoryPending) {
          sim.aiFireTimer -= simDt;
          if (sim.aiFireTimer <= 0) {
            sim.aiFireTimer = 0.36;
            for (const f of fighters) {
              if (f.isPlayer) continue;
              const sSpec = getSpaceShipSpec(f.shipId);
              lasersRef.current.push({
                id: sim.nextEntityId++,
                ownerId: f.id,
                x: f.x,
                y: f.y - 0.04,
                vx: 0,
                vy: -1.45,
                damage: 11,
                coreColor: sSpec.laserCore,
                outerColor: sSpec.laserOuter,
              });
            }
          }
        }

        // 2. Spawn Waves + Mandatory End-of-Stage Commander or Giant Dreadnought Boss
        const activeBoss = enemiesRef.current.find((e) => e.kind === 'boss');
        const endlessBoost = sim.mode === 'endless' ? 1 + sim.elapsed * 0.014 : 1;

        if (!sim.victoryPending) {
          if (
            sim.mode !== 'endless' &&
            !sim.bossSpawned &&
            sim.kills >= sim.targetKills
          ) {
            sim.bossSpawned = true;
            const isDreadnought = stageCfg.bossTier === 'dreadnought';
            audioRef.current?.playBossSiren();
            enemiesRef.current.push({
              id: sim.nextEntityId++,
              kind: 'boss',
              bossTier: stageCfg.bossTier,
              x: 0.5,
              y: -0.08,
              vx: isDreadnought ? 0.16 : 0.23,
              vy: 0,
              radiusNorm: isDreadnought ? 0.125 : 0.095,
              hp: stageCfg.bossHp,
              maxHp: stageCfg.bossHp,
              rot: 0,
              rotSpeed: 0,
              hitFlash: 0,
              fireCooldown: 1.15,
              phaseTimer: 0,
              verts: [],
            });
            pushAlert(
              isDreadnought
                ? isAr
                  ? `👑 تحذير: وصل الزعيم المدرع العملاق — المرحلة ${sim.stage}!`
                  : `👑 GIANT DREADNOUGHT BOSS — STAGE ${sim.stage}!`
                : isAr
                  ? `⚔️ ظهر قائد الفضاء المعادي — اقضِ عليه لإكمال المرحلة!`
                  : `⚔️ ALIEN COMMANDER INBOUND — DEFEAT TO CLEAR STAGE!`,
              '#FB7185'
            );
          } else if (
            sim.mode === 'endless' &&
            !activeBoss &&
            sim.kills >= sim.nextEndlessBossKills
          ) {
            const isDreadnought = sim.nextEndlessBossKills % 80 === 0;
            sim.nextEndlessBossKills += 45;
            audioRef.current?.playBossSiren();
            const endlessHp = (isDreadnought ? 1400 : 760) * endlessBoost;
            enemiesRef.current.push({
              id: sim.nextEntityId++,
              kind: 'boss',
              bossTier: isDreadnought ? 'dreadnought' : 'commander',
              x: 0.5,
              y: -0.08,
              vx: 0.2,
              vy: 0,
              radiusNorm: isDreadnought ? 0.125 : 0.095,
              hp: endlessHp,
              maxHp: endlessHp,
              rot: 0,
              rotSpeed: 0,
              hitFlash: 0,
              fireCooldown: 1.15,
              phaseTimer: 0,
              verts: [],
            });
            pushAlert(
              isDreadnought
                ? isAr
                  ? '👑 دخلت سفينة المدرعة العملاقة!'
                  : '👑 DREADNOUGHT BOSS ENTERED!'
                : isAr
                  ? '⚔️ وصل قائد الأساطيل المعادية!'
                  : '⚔️ ALIEN COMMANDER INBOUND!',
              '#FB7185'
            );
          } else if (!activeBoss || Math.random() < 0.45) {
            sim.spawnTimer -= simDt;
            const maxConcurrent = activeBoss ? 7 : 18;
            if (sim.spawnTimer <= 0 && enemiesRef.current.length < maxConcurrent) {
              sim.spawnTimer = activeBoss
                ? 1.35
                : Math.max(0.55, (1.12 - Math.min(0.42, sim.stage * 0.004)) / endlessBoost);
              const wavePattern = (sim.nextEntityId + sim.kills) % 4;
              const laneCenter = 0.24 + Math.random() * 0.52;

              if (wavePattern === 0) {
                // 1. V-Formation Alien Fighter Squadron (5 ships)
                [-2, -1, 0, 1, 2].forEach((slot) => {
                  const hp = 32 * stageCfg.enemyHpMult * endlessBoost;
                  enemiesRef.current.push({
                    id: sim.nextEntityId++,
                    kind: 'fighter',
                    x: Math.max(0.08, Math.min(0.92, laneCenter + slot * 0.11)),
                    y: -0.05 - Math.abs(slot) * 0.045,
                    vx: slot * 0.03,
                    vy: (0.19 + Math.random() * 0.03) * stageCfg.enemySpeedMult * endlessBoost,
                    radiusNorm: 0.039,
                    hp,
                    maxHp: hp,
                    rot: 0,
                    rotSpeed: 0,
                    hitFlash: 0,
                    fireCooldown: 1.4 + Math.random() * 1.6,
                    verts: [],
                  });
                });
              } else if (wavePattern === 1) {
                // 2. Sweeping Sine-Wave Interceptor Squadron (4-5 fighters/drones)
                const sweepCount = 4 + (sim.stage >= 3 ? 1 : 0);
                const dir = Math.random() < 0.5 ? 1 : -1;
                for (let idx = 0; idx < sweepCount; idx++) {
                  const isDrone = idx === 0 || idx === sweepCount - 1;
                  const hp = (isDrone ? 38 : 30) * stageCfg.enemyHpMult * endlessBoost;
                  const bx = 0.25 + (idx / Math.max(1, sweepCount - 1)) * 0.5;
                  enemiesRef.current.push({
                    id: sim.nextEntityId++,
                    kind: isDrone ? 'drone' : 'fighter',
                    x: bx,
                    baseX: bx,
                    waveAmp: 0.14 * dir,
                    waveFreq: 2.6,
                    wavePhase: idx * 0.65,
                    y: -0.05 - idx * 0.055,
                    vx: 0,
                    vy: 0.18 * stageCfg.enemySpeedMult * endlessBoost,
                    radiusNorm: isDrone ? 0.042 : 0.038,
                    hp,
                    maxHp: hp,
                    rot: 0,
                    rotSpeed: 0,
                    hitFlash: 0,
                    fireCooldown: 1.5 + Math.random() * 1.5,
                    verts: [],
                  });
                }
              } else if (wavePattern === 2) {
                // 3. Shielded Alien Cruiser + Flanking Fighters + Meteor
                const cruiserHp = 88 * stageCfg.enemyHpMult * endlessBoost;
                const cruiserShield = 64 * stageCfg.enemyHpMult * endlessBoost;
                enemiesRef.current.push({
                  id: sim.nextEntityId++,
                  kind: 'cruiser',
                  x: laneCenter,
                  y: -0.08,
                  vx: (Math.random() < 0.5 ? 1 : -1) * 0.075,
                  vy: 0.125 * stageCfg.enemySpeedMult * endlessBoost,
                  radiusNorm: 0.062,
                  hp: cruiserHp,
                  maxHp: cruiserHp,
                  shieldHp: cruiserShield,
                  maxShieldHp: cruiserShield,
                  rot: 0,
                  rotSpeed: 0,
                  hitFlash: 0,
                  fireCooldown: 1.25,
                  verts: [],
                });
                [-1, 1].forEach((side) => {
                  const fHp = 32 * stageCfg.enemyHpMult * endlessBoost;
                  enemiesRef.current.push({
                    id: sim.nextEntityId++,
                    kind: 'fighter',
                    x: Math.max(0.08, Math.min(0.92, laneCenter + side * 0.17)),
                    y: -0.04,
                    vx: side * 0.04,
                    vy: 0.155 * stageCfg.enemySpeedMult * endlessBoost,
                    radiusNorm: 0.038,
                    hp: fHp,
                    maxHp: fHp,
                    rot: 0,
                    rotSpeed: 0,
                    hitFlash: 0,
                    fireCooldown: 1.6 + Math.random() * 1.2,
                    verts: [],
                  });
                });
                const mHp = 30 * stageCfg.enemyHpMult * endlessBoost;
                enemiesRef.current.push({
                  id: sim.nextEntityId++,
                  kind: 'asteroid',
                  x: laneCenter > 0.5 ? 0.14 : 0.86,
                  y: -0.07,
                  vx: (laneCenter > 0.5 ? 1 : -1) * 0.05,
                  vy: 0.21 * stageCfg.enemySpeedMult * endlessBoost,
                  radiusNorm: 0.05,
                  hp: mHp,
                  maxHp: mHp,
                  rot: Math.random() * 6,
                  rotSpeed: (Math.random() - 0.5) * 3.0,
                  hitFlash: 0,
                  fireCooldown: 9,
                  verts: makeAsteroidVerts(sim.nextEntityId),
                });
              } else {
                // 4. Flaming Meteor Shower + Interceptor Fighters
                for (let kIdx = 0; kIdx < 3; kIdx++) {
                  const mHp = 30 * stageCfg.enemyHpMult * endlessBoost;
                  enemiesRef.current.push({
                    id: sim.nextEntityId++,
                    kind: 'asteroid',
                    x: 0.14 + kIdx * 0.34 + (Math.random() - 0.5) * 0.08,
                    y: -0.06 - kIdx * 0.05,
                    vx: (Math.random() - 0.5) * 0.14,
                    vy: (0.19 + Math.random() * 0.09) * stageCfg.enemySpeedMult * endlessBoost,
                    radiusNorm: 0.048 + Math.random() * 0.018,
                    hp: mHp,
                    maxHp: mHp,
                    rot: Math.random() * 6,
                    rotSpeed: (Math.random() - 0.5) * 3.2,
                    hitFlash: 0,
                    fireCooldown: 9,
                    verts: makeAsteroidVerts(sim.nextEntityId),
                  });
                }
                for (let kIdx = 0; kIdx < 2; kIdx++) {
                  const fHp = 34 * stageCfg.enemyHpMult * endlessBoost;
                  enemiesRef.current.push({
                    id: sim.nextEntityId++,
                    kind: 'fighter',
                    x: 0.3 + kIdx * 0.4,
                    y: -0.09,
                    vx: (kIdx === 0 ? 1 : -1) * 0.06,
                    vy: 0.21 * stageCfg.enemySpeedMult * endlessBoost,
                    radiusNorm: 0.039,
                    hp: fHp,
                    maxHp: fHp,
                    rot: 0,
                    rotSpeed: 0,
                    hitFlash: 0,
                    fireCooldown: 1.4 + Math.random() * 1.2,
                    verts: [],
                  });
                }
              }
            }
          }
        }

        // 3. Update Laser Bolts, Homing Missiles & Collisions
        for (let i = lasersRef.current.length - 1; i >= 0; i--) {
          const b = lasersRef.current[i];

          // Homing steering toward nearest active enemy
          if (b.isMissile && !b.isEnemy) {
            b.age = (b.age ?? 0) + simDt;
            let bestTarget: SpaceEnemy | null = null;
            let bestDist = Infinity;
            for (let j = 0; j < enemiesRef.current.length; j++) {
              const cand = enemiesRef.current[j];
              const d = Math.hypot(cand.x - b.x, cand.y - b.y);
              if (d < bestDist) {
                bestDist = d;
                bestTarget = cand;
              }
            }
            if (bestTarget) {
              const dx = bestTarget.x - b.x;
              const dy = bestTarget.y - b.y;
              const len = Math.max(0.001, Math.hypot(dx, dy));
              const desiredSpeed = 1.42;
              const dvx = (dx / len) * desiredSpeed;
              const dvy = (dy / len) * desiredSpeed;
              const blend = Math.min(1, simDt * 8.5);
              b.vx += (dvx - b.vx) * blend;
              b.vy += (dvy - b.vy) * blend;
            } else {
              b.vy = Math.min(-1.1, b.vy - simDt * 1.6);
            }
          }

          b.x += b.vx * simDt;
          b.y += b.vy * simDt;
          if (b.y < -0.1 || b.y > 1.1 || b.x < -0.1 || b.x > 1.1) {
            lasersRef.current.splice(i, 1);
            continue;
          }

          if (b.isEnemy) {
            if (sim.victoryPending) {
              lasersRef.current.splice(i, 1);
              continue;
            }
            for (const f of fighters) {
              if (!f.isPlayer) continue;
              if (Math.hypot(b.x - f.x, b.y - f.y) < 0.055) {
                lasersRef.current.splice(i, 1);
                if (f.plasmaShieldTimer > 0) {
                  f.shieldFlash = 0.6;
                  spawnExplosion(b.x, b.y, false);
                } else if (f.megaBeamTimer <= 0 && f.shieldFlash <= 0.1) {
                  f.shields = Math.max(0, f.shields - 1);
                  f.shieldFlash = 1.0;
                  sim.shake = Math.max(sim.shake, 11);
                  audioRef.current?.playShieldHit();
                  spawnExplosion(f.x, f.y, false);
                  if (f.id === p1?.id && f.shields <= 0) {
                    finishMission(false);
                  }
                }
                break;
              }
            }
          } else {
            for (let j = enemiesRef.current.length - 1; j >= 0; j--) {
              const e = enemiesRef.current[j];
              if (Math.hypot(b.x - e.x, b.y - e.y) < e.radiusNorm + (b.isMissile ? 0.028 : 0.018)) {
                lasersRef.current.splice(i, 1);
                if ((e.shieldHp ?? 0) > 0) {
                  e.shieldHp = (e.shieldHp ?? 0) - b.damage;
                  if (e.shieldHp <= 0) {
                    e.hp += e.shieldHp;
                    e.shieldHp = 0;
                    spawnExplosion(e.x, e.y, false);
                  }
                } else {
                  e.hp -= b.damage;
                }
                e.hitFlash = 0.12;
                sim.score += b.isMissile ? 30 : 15;
                if (b.isMissile) spawnExplosion(b.x, b.y, false);
                break;
              }
            }
          }
        }

        // 4. Update Enemies, Boss Radial Plasma Patterns, MEGA BEAM & Destructions
        for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
          const e = enemiesRef.current[i];
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt);
          e.rot += e.rotSpeed * simDt;

          if (e.kind === 'boss') {
            if (e.y < 0.17) e.y = Math.min(0.17, e.y + 0.18 * simDt);
            e.x += e.vx * simDt;
            if (e.x < 0.18) {
              e.x = 0.18;
              e.vx = Math.abs(e.vx);
            } else if (e.x > 0.82) {
              e.x = 0.82;
              e.vx = -Math.abs(e.vx);
            }
            e.phaseTimer = (e.phaseTimer ?? 0) + simDt;
            e.fireCooldown -= simDt;
            if (e.fireCooldown <= 0 && !sim.victoryPending) {
              const isDreadnought = e.bossTier === 'dreadnought';
              e.fireCooldown = isDreadnought ? 1.05 : 1.18;
              const phaseStep = Math.floor(e.phaseTimer * 1.4) % 2 === 0;

              if (isDreadnought) {
                if (phaseStep) {
                  // 10-way Rotating Radial Plasma Ring
                  const count = 10;
                  const offset = e.phaseTimer * 0.65;
                  for (let kIdx = 0; kIdx < count; kIdx++) {
                    const ang = offset + (kIdx / count) * Math.PI * 2;
                    lasersRef.current.push({
                      id: sim.nextEntityId++,
                      ownerId: 'boss',
                      x: e.x,
                      y: e.y + 0.04,
                      vx: Math.cos(ang) * 0.34,
                      vy: Math.sin(ang) * 0.34 + 0.16,
                      damage: 1,
                      coreColor: '#FFFFFF',
                      outerColor: '#F43F5E',
                      isEnemy: true,
                    });
                  }
                } else {
                  // 4-Turret Dreadnought Broadside Volley
                  [-0.1, -0.055, 0.055, 0.1].forEach((tx, idx) => {
                    lasersRef.current.push({
                      id: sim.nextEntityId++,
                      ownerId: 'boss',
                      x: e.x + tx,
                      y: e.y + 0.06,
                      vx: (idx - 1.5) * 0.11,
                      vy: 0.48,
                      damage: 1,
                      coreColor: '#FFFFFF',
                      outerColor: '#F43F5E',
                      isEnemy: true,
                    });
                  });
                }
              } else {
                // End-of-Stage Commander Radial Fan + Twin Plasma
                const count = phaseStep ? 7 : 5;
                for (let kIdx = 0; kIdx < count; kIdx++) {
                  const spreadAng =
                    Math.PI * 0.5 + (kIdx - (count - 1) / 2) * (phaseStep ? 0.24 : 0.28);
                  lasersRef.current.push({
                    id: sim.nextEntityId++,
                    ownerId: 'boss',
                    x: e.x,
                    y: e.y + 0.06,
                    vx: Math.cos(spreadAng) * 0.42,
                    vy: Math.sin(spreadAng) * 0.45,
                    damage: 1,
                    coreColor: '#FFFFFF',
                    outerColor: '#F43F5E',
                    isEnemy: true,
                  });
                }
              }
            }
          } else {
            if (e.waveAmp && e.baseX !== undefined && e.waveFreq) {
              e.wavePhase = (e.wavePhase ?? 0) + e.waveFreq * simDt;
              const prevX = e.x;
              e.x = Math.max(0.06, Math.min(0.94, e.baseX + Math.sin(e.wavePhase) * e.waveAmp));
              e.vx = (e.x - prevX) / Math.max(0.001, simDt);
              e.y += e.vy * simDt;
            } else {
              e.x += e.vx * simDt;
              e.y += e.vy * simDt;
              if (e.x < 0.06 || e.x > 0.94) e.vx = -e.vx;
            }
            if ((e.kind === 'drone' || e.kind === 'fighter' || e.kind === 'cruiser') && !sim.victoryPending) {
              e.fireCooldown -= simDt;
              if (e.fireCooldown <= 0 && e.y > 0.06 && e.y < 0.62) {
                if (e.kind === 'cruiser') {
                  e.fireCooldown = 1.75;
                  [-0.08, 0.08].forEach((vxOff) => {
                    lasersRef.current.push({
                      id: sim.nextEntityId++,
                      ownerId: 'cruiser',
                      x: e.x + vxOff * 0.35,
                      y: e.y + 0.04,
                      vx: vxOff,
                      vy: 0.44,
                      damage: 1,
                      coreColor: '#FFFFFF',
                      outerColor: '#C084FC',
                      isEnemy: true,
                    });
                  });
                } else {
                  e.fireCooldown = e.kind === 'fighter' ? 2.45 : 2.1;
                  lasersRef.current.push({
                    id: sim.nextEntityId++,
                    ownerId: e.kind,
                    x: e.x,
                    y: e.y + 0.03,
                    vx: 0,
                    vy: 0.42,
                    damage: 1,
                    coreColor: '#FFFFFF',
                    outerColor: '#F43F5E',
                    isEnemy: true,
                  });
                }
              }
            }
          }

          // MEGA BEAM continuous pillar damage!
          for (const f of fighters) {
            if (f.megaBeamTimer > 0 && Math.abs(e.x - f.x) < e.radiusNorm + 0.065 && e.y < f.y) {
              const sSpec = getSpaceShipSpec(f.shipId);
              const beamDmg = 440 * sSpec.beamPower * simDt;
              if ((e.shieldHp ?? 0) > 0) {
                e.shieldHp = (e.shieldHp ?? 0) - beamDmg;
                if (e.shieldHp <= 0) {
                  e.hp += e.shieldHp;
                  e.shieldHp = 0;
                }
              } else {
                e.hp -= beamDmg;
              }
              e.hitFlash = 0.1;
              sim.score += Math.round(90 * simDt);
            }
          }

          // Enemy destroyed!
          if (e.hp <= 0) {
            const wasBoss = e.kind === 'boss';
            const wasCruiser = e.kind === 'cruiser';
            const bossIsDreadnought = e.bossTier === 'dreadnought';
            const ex = e.x;
            const ey = e.y;
            enemiesRef.current.splice(i, 1);
            sim.kills += 1;
            sim.score += wasBoss
              ? bossIsDreadnought
                ? 4000
                : 2200
              : wasCruiser
                ? 380
                : e.kind === 'drone'
                  ? 220
                  : e.kind === 'fighter'
                    ? 180
                    : 140;
            sim.beamCharge = Math.min(100, sim.beamCharge + (wasBoss ? 50 : wasCruiser ? 18 : 10));
            sim.shake = Math.max(sim.shake, wasBoss ? 22 : wasCruiser ? 10 : 5);
            if (wasBoss) {
              audioRef.current?.playBossDestroy();
            } else {
              audioRef.current?.playExplosion(false);
            }
            spawnExplosion(ex, ey, wasBoss || wasCruiser);

            if (Math.random() < (wasCruiser ? 0.58 : 0.24) || wasBoss) {
              const pKinds: SpacePowerup['kind'][] = ['spread', 'missile', 'shield', 'beam', 'coin'];
              powerupsRef.current.push({
                id: sim.nextEntityId++,
                kind: pKinds[Math.floor(Math.random() * pKinds.length)],
                x: ex,
                y: ey,
                vy: 0.18,
                pulse: Math.random() * 6,
              });
            }

            if (wasBoss && sim.mode !== 'endless') {
              // Trigger 1.5-second dramatic slow-motion explosion delay before victory modal!
              sim.victoryPending = true;
              sim.slowMoVictoryTimer = 1.5;
              sim.slowMoExplosionTick = 0.18;
              sim.lastBossX = ex;
              sim.lastBossY = ey;
              lasersRef.current = lasersRef.current.filter((bolt) => !bolt.isEnemy);
              pushAlert(
                bossIsDreadnought
                  ? isAr
                    ? '💥 تم تدمير الزعيم المدرع العملاق!'
                    : '💥 GIANT DREADNOUGHT DESTROYED!'
                  : isAr
                    ? '💥 تم القضاء على قائد المرحلة!'
                    : '💥 STAGE COMMANDER DESTROYED!',
                '#FDE047'
              );
              break;
            }
            continue;
          }

          // Enemy escapes bottom
          if (e.y > 1.08) {
            enemiesRef.current.splice(i, 1);
            continue;
          }

          // Collision with Player Fighter
          if (!sim.victoryPending) {
            for (const f of fighters) {
              if (!f.isPlayer) continue;
              if (Math.hypot(e.x - f.x, e.y - f.y) < e.radiusNorm + 0.042) {
                if (e.kind !== 'boss') enemiesRef.current.splice(i, 1);
                spawnExplosion(e.x, e.y, false);
                if (f.plasmaShieldTimer > 0) {
                  f.shieldFlash = 0.6;
                } else if (f.megaBeamTimer <= 0 && f.shieldFlash <= 0.1) {
                  f.shields = Math.max(0, f.shields - 1);
                  f.shieldFlash = 1.0;
                  sim.shake = Math.max(sim.shake, 13);
                  audioRef.current?.playShieldHit();
                  if (f.id === p1?.id && f.shields <= 0) {
                    finishMission(false);
                  }
                }
                break;
              }
            }
          }
        }

        // 5. Update Powerups ('spread', 'missile', 'shield', 'beam', 'coin')
        for (let i = powerupsRef.current.length - 1; i >= 0; i--) {
          const p = powerupsRef.current[i];
          p.y += p.vy * simDt;
          if (p.y > 1.08) {
            powerupsRef.current.splice(i, 1);
            continue;
          }
          for (const f of fighters) {
            if (!f.isPlayer) continue;
            if (Math.hypot(p.x - f.x, p.y - f.y) < 0.078) {
              powerupsRef.current.splice(i, 1);
              audioRef.current?.playPowerup();
              if (p.kind === 'shield') {
                f.shields = Math.min(f.maxShields, f.shields + 1);
                f.plasmaShieldTimer = 7.0;
                pushAlert(isAr ? '🛡️ درع بلازما مفعّل!' : '🛡️ PLASMA SHIELD ENGAGED!', '#34D399');
              } else if (p.kind === 'beam') {
                sim.beamCharge = 100;
                pushAlert(isAr ? '⚡ شحن الليزر الفائق 100%!' : '⚡ SUPER LASER CHARGED!', '#22D3EE');
              } else if (p.kind === 'missile') {
                f.missileTimer = 11.5;
                pushAlert(isAr ? '🚀 صواريخ موجهة مفعّلة!' : '🚀 HOMING MISSILES ENGAGED!', '#FB7185');
              } else if (p.kind === 'spread') {
                f.spreadLevel = f.spreadLevel >= 2 ? 3 : 2;
                f.spreadTimer = 11.0;
                pushAlert(
                  f.spreadLevel === 3
                    ? isAr
                      ? '🔥 مدفع خماسي خارق!'
                      : '🔥 PENTA SPREAD BLASTER!'
                    : isAr
                      ? '🔥 مدفع ثلاثي مفعّل!'
                      : '🔥 TRIPLE SPREAD BLASTER!',
                  '#F97316'
                );
              } else {
                sim.score += 350;
                updateSave((prev) => ({...prev, coins: prev.coins + 75}));
                pushAlert(isAr ? '🪙 +75 عملة ذهبية!' : '🪙 +75 GOLD COINS!', '#FDE047');
              }
              break;
            }
          }
        }

        // Recycled particle pool updates & shake decay (zero allocations)
        const pool = particlesRef.current;
        for (let i = 0; i < pool.length; i++) {
          const pt = pool[i];
          if (!pt.active) continue;
          pt.life -= simDt;
          if (pt.life <= 0) {
            pt.active = false;
            continue;
          }
          pt.x += pt.vx * simDt;
          pt.y += pt.vy * simDt;
        }
        sim.shake = Math.max(0, sim.shake - dt * 28);
        sim.beamCharge = Math.min(100, sim.beamCharge + simDt * 6.5);

        // Online sync
        if (sim.mode === 'online' && p1 && now - sim.lastNetSync > 90) {
          sim.lastNetSync = now;
          online.sendMessage({
            kind: 'squad_update',
            senderId: online.clientId,
            name: online.playerName,
            shipId: p1.shipId,
            x: p1.x,
            y: p1.y,
            score: sim.score,
            kills: sim.kills,
            megaBeam: p1.megaBeamTimer > 0,
            finished: sim.finished,
          });
        }

        // Throttled HUD sync
        if (now - sim.lastHudSync > 65 && p1) {
          sim.lastHudSync = now;
          const boss = enemiesRef.current.find((e) => e.kind === 'boss');
          setHud({
            score: sim.score,
            shields: p1.shields,
            maxShields: p1.maxShields,
            beamCharge: Math.round(sim.beamCharge),
            megaBeamActive: p1.megaBeamTimer > 0,
            machLabel: stageCfg.machLabel,
            stage: sim.stage,
            isBoss: sim.isBossStage,
            bossTier: boss?.bossTier ?? sim.bossTier,
            kills: sim.kills,
            targetKills: sim.targetKills,
            bossSpawned: Boolean(boss),
            bossHpPct: boss ? Math.max(0, Math.round((boss.hp / boss.maxHp) * 100)) : 0,
            spreadLevel: p1.spreadLevel,
            missileActive: p1.missileTimer > 0,
            plasmaShieldActive: p1.plasmaShieldTimer > 0,
            victoryPending: sim.victoryPending,
          });
        }
      }

      // RENDER CANVAS
      const canvas = canvasRef.current;
      if (canvas) {
        const {w, h, dpr} = canvasSizeRef.current;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const shakeX = sim.shake > 0 ? (Math.random() - 0.5) * sim.shake : 0;
          const shakeY = sim.shake > 0 ? (Math.random() - 0.5) * sim.shake : 0;

          if (sim.mode === 'split2' && screenRef.current === 'playing') {
            const p1 = fightersRef.current[0];
            const p2 = fightersRef.current[1] ?? p1;
            const halfW = Math.floor(w / 2);
            renderSpaceViewport({
              ctx,
              vx: 0,
              vy: 0,
              vw: halfW,
              vh: h,
              time: tSec,
              fighters: [p1],
              cameraFighter: p1,
              lasers: lasersRef.current,
              enemies: enemiesRef.current,
              powerups: powerupsRef.current,
              particles: particlesRef.current,
              shakeX,
              shakeY,
              labelBadge: isAr ? 'اللاعب 1 · WASD' : 'P1 · WASD',
            });
            renderSpaceViewport({
              ctx,
              vx: halfW,
              vy: 0,
              vw: w - halfW,
              vh: h,
              time: tSec,
              fighters: [p2],
              cameraFighter: p2,
              lasers: lasersRef.current,
              enemies: enemiesRef.current,
              powerups: powerupsRef.current,
              particles: particlesRef.current,
              shakeX: 0,
              shakeY: 0,
              labelBadge: isAr ? 'اللاعب 2 · الأسهم' : 'P2 · ARROWS',
            });
            ctx.fillStyle = '#F5B942';
            ctx.fillRect(halfW - 2, 0, 4, h);
          } else {
            const cam =
              fightersRef.current.find(
                (f) => f.id === (sim.mode === 'online' ? online.clientId : 'p1')
              ) ?? fightersRef.current[0];
            if (cam) {
              renderSpaceViewport({
                ctx,
                vx: 0,
                vy: 0,
                vw: w,
                vh: h,
                time: tSec,
                fighters: fightersRef.current,
                cameraFighter: cam,
                lasers: lasersRef.current,
                enemies: enemiesRef.current,
                powerups: powerupsRef.current,
                particles: particlesRef.current,
                shakeX,
                shakeY,
              });
            }
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [finishMission, isAr, online, pushAlert, spawnExplosion, updateSave]);

  // Instant zero-lag 1-Finger Drag Pointer Handlers on Canvas
  const updatePointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.24, Math.min(0.9, (e.clientY - rect.top) / rect.height));
    simRef.current.pointerX = nx;
    simRef.current.pointerY = ny;
    // Immediately snap player fighter position for zero touch lag
    const p1Id = simRef.current.mode === 'online' ? online.clientId : 'p1';
    const p1 = fightersRef.current.find((f) => f.id === p1Id);
    if (p1) {
      p1.bank = Math.max(-1, Math.min(1, (nx - p1.x) * 18));
      p1.x = nx;
      p1.y = ny;
    }
  };

  const handleSelectOrBuyShip = (shipId: SpaceShipId) => {
    const ship = SPACE_SHIPS.find((s) => s.id === shipId);
    if (!ship) return;
    if (save.unlockedShips.includes(shipId)) {
      updateSave((prev) => ({...prev, selectedShip: shipId}));
      return;
    }
    if (save.coins >= ship.cost) {
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - ship.cost,
        unlockedShips: [...prev.unlockedShips, shipId],
        selectedShip: shipId,
      }));
      audioRef.current?.playPowerup();
    }
  };

  const stageCfg = useMemo(() => getSpaceStageConfig(save.selectedStage), [save.selectedStage]);

  return (
    <div
      ref={containerRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        isFullscreen
          ? 'juzoor-fs-active overflow-hidden bg-[#040710] select-none touch-none'
          : 'relative h-[78vh] min-h-[540px] max-h-[820px] w-full overflow-hidden rounded-3xl border-2 border-amber-500/45 bg-[#040710] shadow-[0_24px_80px_rgba(0,0,0,0.85)] select-none touch-none'
      }
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Full-Viewport 3D Space Arena Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (screenRef.current !== 'playing') return;
          try {
            e.currentTarget.setPointerCapture?.(e.pointerId);
          } catch {
            // ignore if unsupported
          }
          audioRef.current?.unlock();
          simRef.current.pointerActive = true;
          updatePointerPos(e);
        }}
        onPointerMove={(e) => {
          if (screenRef.current !== 'playing' || !simRef.current.pointerActive) return;
          updatePointerPos(e);
        }}
        onPointerUp={() => {
          simRef.current.pointerActive = false;
        }}
        onPointerCancel={() => {
          simRef.current.pointerActive = false;
        }}
        className="block h-full w-full cursor-crosshair"
      />

      {/* ================================================================ */}
      {/* TOP LUXURY GOLD & OBSIDIAN HUD (EXACT REFERENCE IMAGE LAYOUT)     */}
      {/* ================================================================ */}
      <header
        dir="ltr"
        className={`pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-1.5 ${
          isFullscreen ? 'juzoor-fs-safe-top juzoor-fs-safe-x' : ''
        }`}
      >
        <div className="flex w-full items-start justify-between gap-1.5 p-2 sm:gap-2.5 sm:p-4">
        {/* Top-Left: Score + 3 Golden Shields OR Prominent Fullscreen on Menu */}
        <div className="pointer-events-auto flex shrink-0 flex-col gap-1.5 sm:gap-2">
          {screen === 'playing' ? (
            <>
              <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/55 bg-[#090d16]/88 px-2 py-1 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.7)] sm:gap-2 sm:px-3 sm:py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-300 bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)] sm:h-7 sm:w-7">
                  <Star className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
                </div>
                <span className="font-mono text-base font-black tracking-tight text-white tabular-nums sm:text-2xl">
                  {hud.score.toLocaleString()}
                </span>
              </div>

              {/* 3 Golden Shield Icons */}
              <div className="flex items-center gap-1 px-0.5 sm:gap-1.5 sm:px-1">
                {Array.from({length: hud.maxShields}).map((_, i) => (
                  <Shield
                    key={i}
                    className={`h-5 w-5 transition-all sm:h-7 sm:w-7 ${
                      i < hud.shields
                        ? 'fill-amber-400 text-amber-200 drop-shadow-[0_0_10px_rgba(245,185,66,0.7)]'
                        : 'fill-slate-900/80 text-slate-700'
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

        {/* Top-Center: Ornate Gold & Obsidian Banner + 'تقدم المرحلة' Progress Bar + Animated Boss Health Bar */}
        {screen === 'playing' && (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="flex min-w-[130px] max-w-[360px] flex-1 flex-col items-center gap-1.5"
          >
            <div className="w-full rounded-2xl border-2 border-amber-400/65 bg-gradient-to-b from-[#171C28]/95 to-[#090D16]/95 px-2.5 py-1.5 text-center shadow-[0_10px_34px_rgba(0,0,0,0.8)] backdrop-blur-md sm:px-4 sm:py-2">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-black leading-tight text-amber-200 sm:text-xs">
                {hud.isBoss && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />}
                <span className="whitespace-nowrap">
                  {activeMode === 'endless' ? (
                    isAr ? (
                      `البقاء اللانهائي · ${hud.kills} 💥`
                    ) : (
                      `Endless · ${hud.kills} 💥`
                    )
                  ) : isAr ? (
                    <>
                      <span>المرحلة </span>
                      <span dir="ltr" className="inline-block font-mono tabular-nums text-amber-100">
                        {`${hud.stage} / ${MAX_SPACE_STAGE}`}
                      </span>
                    </>
                  ) : (
                    `Stage ${hud.stage} / ${MAX_SPACE_STAGE}`
                  )}
                </span>
              </div>

              {activeMode !== 'endless' && (
                <div className="mt-1 space-y-1">
                  <div className="flex items-center justify-center whitespace-nowrap text-[10px] font-bold leading-tight text-slate-200 sm:text-[11px]">
                    {hud.bossSpawned ? (
                      <span className="text-rose-300">
                        {hud.bossTier === 'dreadnought'
                          ? isAr
                            ? '👑 الزعيم المدرع · 100%'
                            : '👑 DREADNOUGHT · 100%'
                          : isAr
                            ? '⚔️ قائد المرحلة · 100%'
                            : '⚔️ COMMANDER · 100%'}
                      </span>
                    ) : isAr ? (
                      <span>
                        <span>تقدم المرحلة </span>
                        <span dir="ltr" className="inline-block font-mono tabular-nums text-amber-300">
                          {`${Math.min(100, Math.round((hud.kills / Math.max(1, hud.targetKills)) * 100))}%`}
                        </span>
                      </span>
                    ) : (
                      <span>
                        {`Stage Progress ${Math.min(100, Math.round((hud.kills / Math.max(1, hud.targetKills)) * 100))}%`}
                      </span>
                    )}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full border border-amber-400/35 bg-slate-900">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        hud.bossSpawned
                          ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-300'
                          : 'bg-gradient-to-r from-amber-500 via-yellow-300 to-cyan-300'
                      }`}
                      style={{
                        width: `${
                          hud.bossSpawned
                            ? 100
                            : Math.min(100, Math.max(3, (hud.kills / Math.max(1, hud.targetKills)) * 100))
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Animated Top Boss Health Bar (Mandatory Commander & Dreadnought Boss) */}
            {hud.bossSpawned && (
              <div className="w-full animate-pulse rounded-xl border-2 border-rose-500/80 bg-[#120911]/95 px-3 py-1.5 shadow-[0_0_24px_rgba(244,63,94,0.45)] backdrop-blur-md">
                <div className="flex items-center justify-between text-[10px] font-black text-rose-200 sm:text-xs">
                  <span className="flex items-center gap-1">
                    <Crown className="h-3.5 w-3.5 text-amber-300" />
                    {hud.bossTier === 'dreadnought'
                      ? isAr
                        ? 'الزعيم المدرع العملاق'
                        : 'GIANT DREADNOUGHT BOSS'
                      : isAr
                        ? 'قائد الفضاء المعادي'
                        : 'ALIEN STAGE COMMANDER'}
                  </span>
                  <span className="font-mono tabular-nums text-amber-200">{`${hud.bossHpPct}%`}</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full border border-rose-400/50 bg-black/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-400 transition-all duration-100"
                    style={{width: `${Math.max(0, hud.bossHpPct)}%`}}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top-Right: Circular Gold-Rimmed Share, Pause, Sound, Fullscreen */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <DeepLinkShareButton
            lang={lang}
            gameId="laser_defender"
            compact
            variant="gold"
            className="h-8 w-8 rounded-full sm:h-11 sm:w-11"
          />
          {screen === 'playing' && (
            <button
              type="button"
              onClick={() => setScreen('paused')}
              aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-amber-400/70 bg-[#090d16]/90 text-amber-200 backdrop-blur-md transition hover:border-amber-300 hover:text-white active:scale-95 sm:h-11 sm:w-11"
            >
              <Pause className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => updateSave((prev) => ({...prev, muted: !prev.muted}))}
            aria-label={effectiveMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-amber-400/70 bg-[#090d16]/90 text-amber-200 backdrop-blur-md transition hover:border-amber-300 hover:text-white active:scale-95 sm:h-11 sm:w-11"
          >
            {effectiveMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400 sm:h-5 sm:w-5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            )}
          </button>
          {screen === 'playing' && (
            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={isFullscreen}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={toggleFullscreen}
              variant="floating"
              compact
              className="h-8 w-8 rounded-full sm:h-11 sm:w-11"
            />
          )}
        </div>
        </div>
      </header>

      {/* Alert Banner (Boss / Mega Beam / Powerups) */}
      {screen === 'playing' && bannerAlert && (
        <div
          key={bannerAlert.id}
          className={`pointer-events-none absolute inset-x-0 z-30 flex justify-center px-4 ${
            hud.bossSpawned ? 'top-32 sm:top-36' : 'top-20 sm:top-24'
          }`}
        >
          <div className="rounded-xl border-2 border-amber-400/80 bg-[#090d16]/95 px-4 py-2 text-xs font-black shadow-[0_10px_34px_rgba(0,0,0,0.85)] backdrop-blur-md sm:text-sm" style={{color: bannerAlert.color}}>
            {bannerAlert.text}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* BOTTOM LUXURY HUD (SPEED + ACTIVE WEAPONS + MEGA BEAM BUTTON)     */}
      {/* ================================================================ */}
      {screen === 'playing' && (
        <div
          dir="ltr"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 p-3 sm:p-5"
        >
          {/* Bottom-Left: Rocket Speed Bar + Active Powerup Indicators */}
          <div className="flex flex-col gap-1.5">
            {(hud.spreadLevel > 1 || hud.missileActive || hud.plasmaShieldActive) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {hud.spreadLevel > 1 && (
                  <span className="rounded-lg border border-orange-400/70 bg-[#1a0e06]/90 px-2 py-0.5 text-[10px] font-black text-orange-300">
                    {hud.spreadLevel === 3
                      ? isAr
                        ? '🔥 خماسي'
                        : '🔥 PENTA'
                      : isAr
                        ? '🔥 ثلاثي'
                        : '🔥 TRIPLE'}
                  </span>
                )}
                {hud.missileActive && (
                  <span className="rounded-lg border border-rose-400/70 bg-[#1c0812]/90 px-2 py-0.5 text-[10px] font-black text-rose-300">
                    {isAr ? '🚀 صواريخ موجهة' : '🚀 HOMING'}
                  </span>
                )}
                {hud.plasmaShieldActive && (
                  <span className="rounded-lg border border-emerald-400/70 bg-[#061c15]/90 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                    {isAr ? '🛡️ درع بلازما' : '🛡️ PLASMA'}
                  </span>
                )}
              </div>
            )}
            <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/50 bg-[#090d16]/90 px-3 py-2 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.75)]">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-400/70 bg-amber-500/15 text-amber-300">
                <Rocket className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <span className="block font-mono text-[11px] font-black tracking-wide text-slate-100 tabular-nums sm:text-xs">
                  {`SPEED: ${hud.machLabel}`}
                </span>
                <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800 sm:w-36">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-cyan-300 to-white transition-all duration-150"
                    style={{width: `${Math.max(15, hud.beamCharge)}%`}}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-Right: Glowing Circular MEGA BEAM Button with Radial Charge Ring */}
          <div className="pointer-events-auto relative flex h-22 w-22 items-center justify-center sm:h-26 sm:w-26">
            {/* Cyan-Gold Pulsing Halo when 100% Ready */}
            {(hud.beamCharge >= 100 || hud.megaBeamActive) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 animate-pulse rounded-full bg-gradient-to-tr from-cyan-400/45 via-sky-300/35 to-amber-400/45 blur-md"
              />
            )}

            {/* SVG Radial Charge Progress Ring (0%–100%) */}
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90 drop-shadow-[0_0_10px_rgba(34,211,238,0.65)]"
            >
              <defs>
                <linearGradient id="megaBeamChargeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="55%" stopColor="#67E8F9" />
                  <stop offset="100%" stopColor="#FDE047" />
                </linearGradient>
              </defs>
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="rgba(148, 163, 184, 0.2)"
                strokeWidth="5.5"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="url(#megaBeamChargeGrad)"
                strokeWidth={hud.beamCharge >= 100 ? '6.5' : '5.5'}
                strokeLinecap="round"
                strokeDasharray={282.74}
                strokeDashoffset={
                  282.74 * (1 - Math.max(0, Math.min(100, hud.beamCharge)) / 100)
                }
                className="transition-[stroke-dashoffset] duration-150 ease-out"
              />
            </svg>

            <button
              type="button"
              onClick={() => triggerMegaBeam('p1')}
              disabled={hud.beamCharge < 100 && !hud.megaBeamActive}
              className={`relative z-10 flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border text-center backdrop-blur-md transition active:scale-90 sm:h-[84px] sm:w-[84px] ${
                hud.megaBeamActive
                  ? 'border-white bg-cyan-500/45 text-white shadow-[0_0_36px_rgba(34,211,238,0.95)]'
                  : hud.beamCharge >= 100
                    ? 'animate-pulse border-amber-300/90 bg-gradient-to-b from-[#0C2135]/95 to-[#07101E]/95 text-cyan-100 shadow-[0_0_26px_rgba(34,211,238,0.85),0_0_40px_rgba(251,191,36,0.45)] hover:scale-105'
                    : 'cursor-not-allowed border-slate-700/80 bg-[#090d16]/90 text-slate-400'
              }`}
            >
              <Zap
                className={`h-4 w-4 sm:h-5 sm:w-5 ${
                  hud.beamCharge >= 100 ? 'text-amber-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]' : 'text-cyan-400/60'
                }`}
              />
              <span className="mt-0.5 text-[9px] font-black leading-tight sm:text-[11px]">
                MEGA
                <br />
                BEAM
              </span>
              <span
                className={`font-mono text-[9px] font-black tabular-nums ${
                  hud.beamCharge >= 100 ? 'text-cyan-300' : 'text-amber-300'
                }`}
              >
                {`${Math.min(100, Math.max(0, hud.beamCharge))}%`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SOLID DARK-OBSIDIAN START MENU                                    */}
      {/* ================================================================ */}
      {screen === 'menu' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#0B1120]/85 p-3 pt-16 backdrop-blur-[2px] sm:p-6">
          <div className="w-full max-w-2xl space-y-4 rounded-3xl border-2 border-[#1E293B] bg-[#0B1120]/95 p-4 text-slate-50 shadow-[0_24px_80px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-black tracking-tight text-amber-200 sm:text-3xl">
                  {isAr ? 'حامي المجرة بالليزر 3D' : 'Galactic Laser Defender 3D'}
                </h1>
                <p className="text-xs font-medium text-slate-300 sm:text-sm">
                  {isAr
                    ? 'قائد معادي نهاية كل مرحلة · زعيم مدرع عملاق كل 5 مراحل · مدافع ثلاثية وخماسية وصواريخ موجهة'
                    : 'Stage Commander every stage · Giant Dreadnought Boss every 5 stages · Spread Blasters & Homing Missiles'}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-mono text-sm font-black tabular-nums text-amber-200">
                <Coins className="h-4 w-4 text-amber-300" />
                <span>{save.coins.toLocaleString()}</span>
              </div>
            </div>

            {/* 4 Modes Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Mode 1: 150 Career Stages */}
              <button
                type="button"
                onClick={() => startMissionInternal('career', {stage: save.selectedStage})}
                className="group flex flex-col justify-between gap-2 rounded-2xl border-2 border-[#F59E0B]/70 bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B] hover:brightness-110 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Trophy className="h-5 w-5 text-[#F59E0B]" />
                  <span className="font-mono text-[11px] font-black text-amber-200 tabular-nums">
                    {`${save.selectedStage} / ${MAX_SPACE_STAGE}`}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? `🏆 ${MAX_SPACE_STAGE} مرحلة غزو المجرة` : `🏆 ${MAX_SPACE_STAGE} Galactic Stages`}
                  </p>
                  <p className="text-[11px] text-amber-100/80">
                    {stageCfg.isBoss
                      ? isAr
                        ? `👑 ${stageCfg.targetKills} هدف + الزعيم المدرع العملاق!`
                        : `👑 ${stageCfg.targetKills} enemies + Giant Dreadnought Boss!`
                      : isAr
                        ? `⚔️ ${stageCfg.targetKills} هدف + قائد المرحلة المعادي`
                        : `⚔️ ${stageCfg.targetKills} enemies + Alien Commander`}
                  </p>
                </div>
              </button>

              {/* Mode 2: Endless Asteroid Survival */}
              <button
                type="button"
                onClick={() => startMissionInternal('endless')}
                className="group flex flex-col justify-between gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]/60 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Flame className="h-5 w-5 text-cyan-300" />
                  <span className="font-mono text-[11px] font-black text-cyan-200 tabular-nums">
                    {save.endlessBest > 0 ? save.endlessBest.toLocaleString() : isAr ? 'مفتوح' : 'OPEN'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? '🔥 البقاء في حقل النيازك' : '🔥 Endless Asteroid Survival'}
                  </p>
                  <p className="text-[11px] text-cyan-100/80">
                    {isAr ? 'موجات متسارعة وكرات طاقة مستمرة' : 'Relentless asteroid waves & power-up drops'}
                  </p>
                </div>
              </button>

              {/* Mode 3: 2-4 Player Space Squad */}
              <button
                type="button"
                onClick={() => setActiveMode('squad_ai')}
                className={`group flex flex-col justify-between gap-2 rounded-2xl border p-3.5 text-start transition active:scale-[0.98] ${
                  activeMode === 'squad_ai' || activeMode === 'split2' || activeMode === 'online'
                    ? 'border-[#F59E0B] bg-[#151F32] ring-1 ring-[#F59E0B]/30'
                    : 'border-[#1E293B] bg-[#151F32] hover:border-[#F59E0B]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Users className="h-5 w-5 text-[#F59E0B]" />
                  <span className="text-[11px] font-black text-[#F59E0B]">
                    {isAr ? '2–4 لاعبين' : '2–4 PLAYERS'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? '👥 تحدي 2 إلى 4 لاعبين' : '👥 2–4 Player Space Squad'}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {isAr ? 'سرب 4 طائرات AI · شاشة مقسمة · أونلاين' : '1+3 AI Wingmen · Split-Screen · Friend Rooms'}
                  </p>
                </div>
              </button>

              {/* Mode 4: Free Starfighter Hangar */}
              <button
                type="button"
                onClick={() => setHangarOpen(true)}
                className="group flex flex-col justify-between gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5 text-start transition hover:border-[#F59E0B]/60 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Rocket className="h-5 w-5 text-amber-300" />
                  <span className="font-mono text-[11px] font-black text-amber-200 tabular-nums">
                    {`${save.unlockedShips.length}/3`}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-black text-white">
                    {isAr ? '🚀 متجر السفن الفضائية' : '🚀 Free Starfighter Hangar'}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {isAr
                      ? getSpaceShipSpec(save.selectedShip).nameAr
                      : getSpaceShipSpec(save.selectedShip).nameEn}
                  </p>
                </div>
              </button>
            </div>

            {/* Stage switcher if > 1 unlocked */}
            {save.unlockedStage > 1 && (
              <div className="flex items-center justify-between rounded-xl border border-[#1E293B] bg-[#151F32] px-3 py-2 text-xs">
                <span className="font-bold text-amber-200">
                  {isAr ? `المرحلة المحددة: ${save.selectedStage} (المفتوحة: ${save.unlockedStage})` : `Selected Stage: ${save.selectedStage} (Unlocked: ${save.unlockedStage})`}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSave((p) => ({...p, selectedStage: Math.max(1, p.selectedStage - 1)}))}
                    className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-2.5 py-0.5 font-black hover:border-[#F59E0B]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSave((p) => ({...p, selectedStage: Math.min(p.unlockedStage, p.selectedStage + 1)}))}
                    className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-2.5 py-0.5 font-black hover:border-[#F59E0B]"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Multiplayer Sub-Panel */}
            {(activeMode === 'squad_ai' || activeMode === 'split2' || activeMode === 'online') && (
              <div className="space-y-3 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3.5">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMultiTab('ai')}
                    className={`rounded-xl py-2 text-xs font-black transition ${
                      multiTab === 'ai' ? 'bg-[#F59E0B] text-[#0B1120]' : 'bg-[#0B1120] text-slate-400 border border-[#1E293B]'
                    }`}
                  >
                    {isAr ? 'مع 3 طيارين AI' : '4-Ship AI Squad'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiTab('split2')}
                    className={`rounded-xl py-2 text-xs font-black transition ${
                      multiTab === 'split2' ? 'bg-[#F59E0B] text-[#0B1120]' : 'bg-[#0B1120] text-slate-400 border border-[#1E293B]'
                    }`}
                  >
                    {isAr ? 'شاشة مقسمة 2P' : '2P Split-Screen'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiTab('online')}
                    className={`rounded-xl py-2 text-xs font-black transition ${
                      multiTab === 'online' ? 'bg-[#F59E0B] text-[#0B1120]' : 'bg-[#0B1120] text-slate-400 border border-[#1E293B]'
                    }`}
                  >
                    {isAr ? 'غرفة أونلاين' : 'Online Room'}
                  </button>
                </div>

                {multiTab === 'ai' && (
                  <button
                    type="button"
                    onClick={() => startMissionInternal('squad_ai', {stage: save.selectedStage})}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isAr ? 'إقلاع سرب 4 مقاتلات!' : 'Launch 4-Fighter Squad!'}</span>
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
                      onClick={() => startMissionInternal('split2', {stage: save.selectedStage})}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>{isAr ? 'بدء تحدي الشاشة المقسمة!' : 'Launch 2P Split-Screen!'}</span>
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
                          className="flex-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-950"
                        >
                          {isAr ? 'إنشاء غرفة أصدقاء' : 'Create Room'}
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
                          className="rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-4 py-2 text-xs font-black text-cyan-200"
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
                            ? `الطيارون (${online.peers.length}/4): ${online.peers.map((p) => p.name).join(' · ')}`
                            : `Pilots (${online.peers.length}/4): ${online.peers.map((p) => p.name).join(' · ')}`}
                        </p>
                        {online.isHost && (
                          <button
                            type="button"
                            onClick={launchOnlineMission}
                            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-xs font-black text-slate-950"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>{isAr ? 'إطلاق المهمة الأونلاين!' : 'Launch Online Squad!'}</span>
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
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-xs space-y-3 rounded-3xl border-2 border-amber-500/50 bg-[#090d16]/95 p-6 text-center text-white shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
            <h2 className="text-xl font-black text-amber-200">{isAr ? 'إيقاف مؤقت' : 'Paused'}</h2>
            <button
              type="button"
              onClick={() => setScreen('playing')}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-sm font-black text-slate-950"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{isAr ? 'استئناف القتال' : 'Resume Battle'}</span>
            </button>
            <button
              type="button"
              onClick={() => startMissionInternal(activeMode, {stage: simRef.current.stage})}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:border-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isAr ? 'إعادة المرحلة' : 'Restart Stage'}</span>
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
      {/* SOLID DARK-OBSIDIAN VICTORY / GAME-OVER MODAL                     */}
      {/* ================================================================ */}
      {screen === 'results' && summary && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-md space-y-4 rounded-3xl border-2 border-amber-500/55 bg-[#090d16]/95 p-6 text-center text-white shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-400 bg-amber-500/20 text-amber-300 shadow-[0_0_28px_rgba(245,185,66,0.45)]">
              {summary.won ? <Crown className="h-8 w-8" /> : <Shield className="h-8 w-8 text-rose-400" />}
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-amber-200">
                {summary.won
                  ? isAr
                    ? 'تم تأمين المجرة! نصر ملكي'
                    : 'Sector Cleared! Victory!'
                  : isAr
                    ? 'تحطمت الدروع!'
                    : 'Shields Depleted!'}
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

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">{isAr ? 'النقاط' : 'Score'}</span>
                <strong className="font-mono text-base font-black text-white tabular-nums">
                  {summary.score.toLocaleString()}
                </strong>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">{isAr ? 'الأهداف' : 'Kills'}</span>
                <strong className="font-mono text-base font-black text-cyan-300 tabular-nums">
                  {summary.kills}
                </strong>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-2.5">
                <span className="block text-slate-400">{isAr ? 'العملات' : 'Coins'}</span>
                <strong className="font-mono text-base font-black text-amber-300 tabular-nums">
                  {`+${summary.coinsEarned.toLocaleString()}`}
                </strong>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {summary.mode === 'career' && summary.won && summary.nextStage !== undefined ? (
                <button
                  type="button"
                  onClick={() => startMissionInternal('career', {stage: summary.nextStage})}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {isAr ? `ابدأ المرحلة ${summary.nextStage}` : `Start Stage ${summary.nextStage}`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    startMissionInternal(summary.mode, {
                      stage: summary.completedStage ?? save.selectedStage,
                    })
                  }
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'أعد المحاولة' : 'Try Again'}</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHangarOpen(true)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-[#0D1322] text-xs font-bold text-amber-200"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  <span>{isAr ? 'متجر السفن' : 'Hangar'}</span>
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

      {/* Free Starfighter Hangar Modal */}
      <SpaceHangarModal
        isOpen={hangarOpen}
        isAr={isAr}
        save={save}
        onClose={() => setHangarOpen(false)}
        onSelectOrBuyShip={handleSelectOrBuyShip}
      />
    </div>
  );
}
