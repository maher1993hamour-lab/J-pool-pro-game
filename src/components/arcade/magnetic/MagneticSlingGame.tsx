import {useCallback, useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {
  Flame,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {Language} from '../../../types';
import {earnGameCoins} from '../../campaign/gameJuice';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../../../hooks/useStudioMode';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {DeepLinkShareButton} from '../../common/DeepLinkShareButton';
import {StudioModeButton} from '../../common/StudioModeButton';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {trackGameOver} from '../../../utils/gtagEvents';
import {MagneticAudioEngine} from './magneticAudio';
import {MagneticSlingEngine} from './magneticScene3d';
import {
  generatePlanetAt,
  loadMagneticSave,
  saveMagneticSave,
} from './magneticTypes';
import type {MagneticPlanet, MagneticSaveState, ShipState} from './magneticTypes';

export interface MagneticSlingGameProps {
  lang: Language;
  muted?: boolean;
  onScoreUpdate?: (bestScore: number, latestScore: number) => void;
}

type GamePhase = 'MENU' | 'PLAYING' | 'PAUSED' | 'EXPLODING' | 'GAMEOVER';

interface HudSnapshot {
  score: number;
  combo: number;
  maxCombo: number;
  planetsCleared: number;
  speedPct: number;
  chargePct: number;
  orbiting: boolean;
  superBanner: {text: string; mult: number; key: number} | null;
}

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  combo: 0,
  maxCombo: 0,
  planetsCleared: 0,
  speedPct: 35,
  chargePct: 0,
  orbiting: false,
  superBanner: null,
};

export function MagneticSlingGame({
  lang,
  muted: parentMuted = false,
  onScoreUpdate,
}: MagneticSlingGameProps) {
  const isAr = lang === 'ar';
  const {studioMode} = useStudioMode();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MagneticSlingEngine | null>(null);
  const audioRef = useRef<MagneticAudioEngine | null>(null);

  const [save, setSave] = useState<MagneticSaveState>(() => loadMagneticSave());
  const saveRef = useRef<MagneticSaveState>(save);
  saveRef.current = save;
  const [phase, setPhase] = useState<GamePhase>('MENU');
  const phaseRef = useRef<GamePhase>('MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [failReason, setFailReason] = useState<'core' | 'drift'>('drift');

  // Mutable live simulation refs
  const planetsRef = useRef<MagneticPlanet[]>([]);
  const shipRef = useRef<ShipState>({
    x: 0,
    y: 0,
    z: 0,
    vx: 12,
    vy: 0,
    speed: 12,
    heading: 0,
    bankAngle: 0,
    capturedPlanetId: null,
    orbitAngle: 0,
    orbitDir: 1,
    orbitRadiusCurrent: 2.8,
    orbitCharge: 0,
    goldenAuraTimer: 0,
    alive: true,
  });
  const holdingRef = useRef(false);
  const prevHoldingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const keyboardHeldRef = useRef(false);
  const lastReleasedPlanetIdRef = useRef<number | null>(null);
  const releaseCooldownRef = useRef(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const clearedRef = useRef(0);
  const slowMoTimerRef = useRef(0);
  const explodeTimerRef = useRef(0);
  const bannerTimerRef = useRef(0);
  const bannerKeyRef = useRef(0);
  const elapsedRef = useRef(0);

  const effectiveMuted = save.muted || parentMuted;

  const setGamePhase = useCallback((next: GamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const setupWorldForMenu = useCallback(() => {
    const list: MagneticPlanet[] = [];
    for (let i = 0; i < 6; i++) {
      list.push(generatePlanetAt(i, list[i - 1] ?? null));
    }
    planetsRef.current = list;
    const first = list[0];
    shipRef.current = {
      x: first.x,
      y: first.y - first.orbitRadius,
      z: first.z,
      vx: 12,
      vy: 0,
      speed: 12,
      heading: 0,
      bankAngle: 0.6,
      capturedPlanetId: first.id,
      orbitAngle: -Math.PI / 2,
      orbitDir: 1,
      orbitRadiusCurrent: first.orbitRadius,
      orbitCharge: 0.35,
      goldenAuraTimer: 0,
      alive: true,
    };
    engineRef.current?.resetTrails();
    engineRef.current?.snapCamera(first.x, first.y);
  }, []);

  const startNewRun = useCallback(() => {
    const list: MagneticPlanet[] = [];
    for (let i = 0; i < 8; i++) {
      list.push(generatePlanetAt(i, list[i - 1] ?? null));
    }
    planetsRef.current = list;

    shipRef.current = {
      x: 1.8,
      y: 0.45,
      z: 0,
      vx: 12.6,
      vy: 0.45,
      speed: 12.6,
      heading: Math.atan2(0.45, 12.6),
      bankAngle: 0,
      capturedPlanetId: null,
      orbitAngle: 0,
      orbitDir: 1,
      orbitRadiusCurrent: 2.8,
      orbitCharge: 0,
      goldenAuraTimer: 0,
      alive: true,
    };

    holdingRef.current = false;
    prevHoldingRef.current = false;
    activePointerIdRef.current = null;
    keyboardHeldRef.current = false;
    lastReleasedPlanetIdRef.current = null;
    releaseCooldownRef.current = 0;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    clearedRef.current = 0;
    slowMoTimerRef.current = 0;
    explodeTimerRef.current = 0;
    bannerTimerRef.current = 0;
    setIsNewRecord(false);
    setHud(INITIAL_HUD);

    engineRef.current?.resetTrails();
    engineRef.current?.snapCamera(1.8, 0.45);
    audioRef.current?.unlockAndStartMusic(true);
    setGamePhase('PLAYING');
  }, [setGamePhase]);

  const finishGameOver = useCallback(
    (reason: 'core' | 'drift') => {
      setFailReason(reason);
      const finalScore = scoreRef.current;
      const finalCombo = maxComboRef.current;
      const finalPlanets = clearedRef.current;

      const prev = saveRef.current;
      const recordBroken = finalScore > prev.bestScore;
      const updated: MagneticSaveState = {
        ...prev,
        bestScore: Math.max(prev.bestScore, finalScore),
        bestCombo: Math.max(prev.bestCombo, finalCombo),
        bestPlanets: Math.max(prev.bestPlanets, finalPlanets),
        gamesPlayed: prev.gamesPlayed + 1,
      };
      saveRef.current = updated;
      setSave(updated);
      saveMagneticSave(updated);
      setIsNewRecord(recordBroken);
      onScoreUpdate?.(updated.bestScore, finalScore);

      if (finalScore > 0) {
        earnGameCoins(Math.min(25, 3 + Math.floor(finalScore / 8)));
      }
      trackGameOver('magnetic_sling');
      setGamePhase('GAMEOVER');
    },
    [onScoreUpdate, setGamePhase]
  );

  // Audio sync
  useEffect(() => {
    const audio = new MagneticAudioEngine();
    audio.setMuted(effectiveMuted);
    audio.setMusicEnabled(save.musicEnabled);
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(effectiveMuted);
  }, [effectiveMuted]);

  useEffect(() => {
    audioRef.current?.setMusicEnabled(save.musicEnabled);
  }, [save.musicEnabled]);

  // Tab visibility / blur auto-pause
  useEffect(() => {
    const pauseIfActive = () => {
      holdingRef.current = false;
      prevHoldingRef.current = false;
      activePointerIdRef.current = null;
      keyboardHeldRef.current = false;
      audioRef.current?.stopOrbitHum();
      if (phaseRef.current === 'PLAYING') {
        setGamePhase('PAUSED');
      }
    };
    const onVisibility = () => {
      if (document.hidden) pauseIfActive();
    };
    window.addEventListener('blur', pauseIfActive);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', pauseIfActive);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [setGamePhase]);

  // Unified fullscreen controller (native API + honest in-page expanded fallback)
  const fs = useUnifiedFullscreen({
    targetRef: wrapperRef,
    exitOnEscape: false,
    onResize: () => engineRef.current?.handleResize(),
  });
  const isFullscreen = fs.isFullscreen;
  const toggleFullscreen = useCallback(() => {
    void fs.toggle();
  }, [fs]);

  // Mount Three.js scene + adaptive RAF / Software-WebGL loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new MagneticSlingEngine(host, () => setWebglLost(true));
    engineRef.current = engine;
    setupWorldForMenu();

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const stepSimulation = (rawDt: number) => {
      const currentPhase = phaseRef.current;
      elapsedRef.current += rawDt;

      // Menu Idle Orbit Showcase
      if (currentPhase === 'MENU') {
        const ship = shipRef.current;
        const p = planetsRef.current[0];
        if (p) {
          ship.orbitAngle += 1.65 * rawDt;
          ship.x = p.x + Math.cos(ship.orbitAngle) * p.orbitRadius;
          ship.y = p.y + Math.sin(ship.orbitAngle) * p.orbitRadius;
          ship.z = p.z;
          ship.heading = Math.atan2(Math.cos(ship.orbitAngle), -Math.sin(ship.orbitAngle));
          ship.bankAngle = 0.6;
        }
        engine.updateAndRender(rawDt, elapsedRef.current, ship, planetsRef.current, null, true);
        return;
      }

      if (currentPhase === 'PAUSED' || currentPhase === 'GAMEOVER') {
        engine.updateAndRender(
          rawDt * 0.2,
          elapsedRef.current,
          shipRef.current,
          planetsRef.current,
          null,
          false
        );
        return;
      }

      if (currentPhase === 'EXPLODING') {
        explodeTimerRef.current -= rawDt;
        engine.updateAndRender(
          rawDt,
          elapsedRef.current,
          shipRef.current,
          planetsRef.current,
          null,
          false
        );
        if (explodeTimerRef.current <= 0) {
          finishGameOver(
            shipRef.current.capturedPlanetId === -1 ? 'core' : 'drift'
          );
        }
        return;
      }

      // PLAYING simulation step with brief Slow-Mo support on Super Slingshot!
      let timeScale = 1;
      if (slowMoTimerRef.current > 0) {
        slowMoTimerRef.current = Math.max(0, slowMoTimerRef.current - rawDt);
        timeScale = 0.36;
      }
      const dt = rawDt * timeScale;

      const ship = shipRef.current;
      const planets = planetsRef.current;

      if (ship.goldenAuraTimer > 0) {
        ship.goldenAuraTimer = Math.max(0, ship.goldenAuraTimer - rawDt);
      }
      if (bannerTimerRef.current > 0) {
        bannerTimerRef.current = Math.max(0, bannerTimerRef.current - rawDt);
      }
      if (releaseCooldownRef.current > 0) {
        releaseCooldownRef.current = Math.max(0, releaseCooldownRef.current - rawDt);
      }

      // Update moving planets
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        if (p.moveAmp > 0) {
          p.y = p.baseY + Math.sin(elapsedRef.current * p.moveSpeed + p.movePhase) * p.moveAmp;
        }
      }

      // Spawn ahead planets cleanly without ever evicting a currently captured planet
      const lastPlanet = planets[planets.length - 1];
      if (lastPlanet && ship.x > lastPlanet.x - 44) {
        planets.push(generatePlanetAt(lastPlanet.id + 1, lastPlanet));
        while (
          planets.length > 16 &&
          planets[0].id !== ship.capturedPlanetId &&
          planets[0].x < ship.x - 32
        ) {
          planets.shift();
        }
      }

      // Find next unscored forward planet for UI beacon + alignment check
      let nextTarget: MagneticPlanet | null = null;
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        if (!p.scored && p.id !== ship.capturedPlanetId && p.x > ship.x - 2.5) {
          nextTarget = p;
          break;
        }
      }
      if (!nextTarget && planets.length > 0) {
        nextTarget = planets[planets.length - 1];
      }

      const holding = holdingRef.current;
      const justReleased = prevHoldingRef.current && !holding;
      prevHoldingRef.current = holding;

      // 1. Handle Release from Orbit -> Exact Tangential Velocity Launch
      if (justReleased && ship.capturedPlanetId !== null) {
        const tx = -ship.orbitDir * Math.sin(ship.orbitAngle);
        const ty = ship.orbitDir * Math.cos(ship.orbitAngle);
        let launchSpeed = ship.speed * (1.08 + ship.orbitCharge * 0.2);

        // Evaluate alignment with next target planet
        let superMult = 1;
        if (nextTarget) {
          const dx = nextTarget.x - ship.x;
          const dy = nextTarget.y - ship.y;
          const dist = Math.hypot(dx, dy) || 1;
          const align = (tx * dx + ty * dy) / dist;
          if (align >= 0.96 && ship.orbitCharge >= 0.32) {
            superMult = 5;
          } else if (align >= 0.92 && ship.orbitCharge >= 0.18) {
            superMult = 3;
          } else if (align >= 0.88) {
            superMult = 2;
          }
        }

        if (superMult > 1) {
          launchSpeed *= 1.15;
          ship.goldenAuraTimer = 1.65;
          slowMoTimerRef.current = 0.24;
          const bonusPts = superMult;
          scoreRef.current += bonusPts;
          bannerKeyRef.current += 1;
          bannerTimerRef.current = 1.35;
          setHud((prev) => ({
            ...prev,
            score: scoreRef.current,
            superBanner: {
              text:
                superMult >= 5
                  ? 'SUPER SLINGSHOT x5!'
                  : superMult >= 3
                    ? 'MEGA SLING x3!'
                    : 'PERFECT LAUNCH x2!',
              mult: superMult,
              key: bannerKeyRef.current,
            },
          }));
          engine.spawnBurst(ship.x, ship.y, ship.z, 0xfacc15, 28, 12, 1.25);
          engine.triggerShake(0.32, 0.2);
          audioRef.current?.stopOrbitHum();
          audioRef.current?.playSuperSlingshot(superMult);
        } else {
          engine.spawnBurst(ship.x, ship.y, ship.z, 0x22d3ee, 14, 8, 0.9);
          audioRef.current?.playSlingLaunch(ship.orbitCharge);
        }

        lastReleasedPlanetIdRef.current = ship.capturedPlanetId;
        releaseCooldownRef.current = 0.26;
        ship.vx = tx * launchSpeed;
        ship.vy = ty * launchSpeed;
        ship.speed = launchSpeed;
        ship.capturedPlanetId = null;
        ship.orbitCharge = 0;
      }

      // 2. Check Magnetic Capture while Holding (Locks immediately & holds unconditionally!)
      if (holding && ship.capturedPlanetId === null) {
        let bestCandidate: MagneticPlanet | null = null;
        let bestDist = Infinity;

        for (let i = 0; i < planets.length; i++) {
          const p = planets[i];
          if (p.id === lastReleasedPlanetIdRef.current && releaseCooldownRef.current > 0) {
            continue;
          }
          const d = Math.hypot(ship.x - p.x, ship.y - p.y);
          // Generous magnetic capture halo so holding captures reliably on touch & mouse
          if (d <= p.captureRadius * 1.45 && d < bestDist) {
            bestDist = d;
            bestCandidate = p;
          }
        }

        if (bestCandidate) {
          const p = bestCandidate;
          ship.capturedPlanetId = p.id;
          const rx = ship.x - p.x;
          const ry = ship.y - p.y;
          ship.orbitAngle = Math.atan2(ry, rx);
          // Clamp orbital radius safely outside planet core, converging smoothly to p.orbitRadius
          ship.orbitRadiusCurrent = Math.max(
            p.coreRadius + 1.15,
            Math.min(p.captureRadius * 1.25, bestDist)
          );

          // Angular momentum sign: r x v preserves natural CW or CCW orbit direction!
          const cross = rx * ship.vy - ry * ship.vx;
          ship.orbitDir = cross >= 0 ? 1 : -1;
          ship.orbitCharge = 0;
          ship.speed = Math.max(12.2, Math.min(19.5, ship.speed));

          if (!p.scored) {
            p.scored = true;
            p.captured = true;
            clearedRef.current += 1;
            comboRef.current += 1;
            maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
            const planetGain = p.isGolden ? 3 : 1;
            const comboBonus = comboRef.current >= 5 ? 2 : comboRef.current >= 3 ? 1 : 0;
            scoreRef.current += planetGain + comboBonus;
            audioRef.current?.playPlanetScore(comboRef.current);
          } else {
            audioRef.current?.playMagnetLock();
          }

          audioRef.current?.startOrbitHum();
          engine.spawnBurst(
            ship.x,
            ship.y,
            ship.z,
            p.isGolden ? 0xfacc15 : 0x22d3ee,
            18,
            7,
            0.95
          );
          engine.triggerShake(0.16, 0.12);
        }
      }

      // 3. Advance Physics: Strictly Orbit-Locked While Holding, Clean Inertia in Free Flight
      if (ship.capturedPlanetId !== null) {
        if (!holding) {
          // Safety guard: should have already been released above, ensure clean release
          const tx = -ship.orbitDir * Math.sin(ship.orbitAngle);
          const ty = ship.orbitDir * Math.cos(ship.orbitAngle);
          ship.vx = tx * ship.speed;
          ship.vy = ty * ship.speed;
          ship.capturedPlanetId = null;
          ship.orbitCharge = 0;
        } else {
          const p = planets.find((pl) => pl.id === ship.capturedPlanetId);
          if (!p) {
            ship.capturedPlanetId = null;
          } else {
            // Smooth circular damping onto orbital track — NEVER leaves orbit while holding!
            ship.orbitRadiusCurrent +=
              (p.orbitRadius - ship.orbitRadiusCurrent) * (1 - Math.exp(-10 * dt));
            ship.orbitCharge = Math.min(1, ship.orbitCharge + dt * 0.58);

            const difficulty = Math.min(1, clearedRef.current / 40);
            const baseOrbitSpeed = 12.6 + difficulty * 4.0;
            const targetSpeed = baseOrbitSpeed * (1 + ship.orbitCharge * 0.45);
            ship.speed += (targetSpeed - ship.speed) * (1 - Math.exp(-6 * dt));

            const omega = ship.speed / Math.max(1.8, p.orbitRadius);
            ship.orbitAngle += ship.orbitDir * omega * dt;

            ship.x = p.x + Math.cos(ship.orbitAngle) * ship.orbitRadiusCurrent;
            ship.y = p.y + Math.sin(ship.orbitAngle) * ship.orbitRadiusCurrent;
            ship.z = p.z + Math.sin(ship.orbitAngle * 2) * 0.14;

            const tx = -ship.orbitDir * Math.sin(ship.orbitAngle);
            const ty = ship.orbitDir * Math.cos(ship.orbitAngle);
            ship.vx = tx * ship.speed;
            ship.vy = ty * ship.speed;
            ship.heading = Math.atan2(ty, tx);
            ship.bankAngle += (ship.orbitDir * 0.68 - ship.bankAngle) * (1 - Math.exp(-10 * dt));

            audioRef.current?.updateOrbitHum(ship.orbitCharge);
          }
        }
      } else {
        // Free flight: ONLY pull gently toward outer planets when holding to aid capture,
        // NEVER pull into a solid planet core when NOT holding!
        if (holding) {
          let ax = 0;
          let ay = 0;
          for (let i = 0; i < planets.length; i++) {
            const p = planets[i];
            if (p.id === lastReleasedPlanetIdRef.current && releaseCooldownRef.current > 0) {
              continue;
            }
            const dx = p.x - ship.x;
            const dy = p.y - ship.y;
            const distSq = dx * dx + dy * dy;
            const maxTether = p.captureRadius * 2.1;
            if (distSq > 0.8 && distSq < maxTether * maxTether) {
              const dist = Math.sqrt(distSq);
              const pull = (p.magnetStrength * 1.9) / Math.max(14, distSq);
              ax += (dx / dist) * pull;
              ay += (dy / dist) * pull;
            }
          }
          ship.vx += ax * dt;
          ship.vy += ay * dt;
        }

        ship.speed = Math.hypot(ship.vx, ship.vy);
        if (ship.speed > 27) {
          const scale = 27 / ship.speed;
          ship.vx *= scale;
          ship.vy *= scale;
          ship.speed = 27;
        } else if (ship.speed < 10.2) {
          const scale = 10.2 / Math.max(0.1, ship.speed);
          ship.vx *= scale;
          ship.vy *= scale;
          ship.speed = 10.2;
        }

        ship.x += ship.vx * dt;
        ship.y += ship.vy * dt;
        ship.z *= Math.max(0, 1 - dt * 5);
        ship.heading = Math.atan2(ship.vy, ship.vx);
        ship.bankAngle *= Math.max(0, 1 - dt * 7);
      }

      // 4. Fair Collision & Deep-Space Corridor Checks (ONLY when NOT securely locked in orbit!)
      let crashedCore = false;
      let driftedOut = false;

      if (ship.capturedPlanetId === null) {
        let nearestPlanetY = 0;
        let minPlanetX = Infinity;
        let maxPlanetX = -Infinity;
        let minDistToNearest = Infinity;

        for (let i = 0; i < planets.length; i++) {
          const p = planets[i];
          if (p.x < minPlanetX) minPlanetX = p.x;
          if (p.x > maxPlanetX) maxPlanetX = p.x;

          const d = Math.hypot(ship.x - p.x, ship.y - p.y);
          // Only core-crash if NOT holding to lock onto that planet
          if (!holding && d < p.coreRadius + 0.24) {
            crashedCore = true;
            break;
          }
          if (d < minDistToNearest) {
            minDistToNearest = d;
            nearestPlanetY = p.y;
          }
        }

        if (
          !crashedCore &&
          (ship.x < minPlanetX - 24 ||
            ship.x > maxPlanetX + 18 ||
            Math.abs(ship.y - nearestPlanetY) > 22)
        ) {
          driftedOut = true;
        }
      }

      if (crashedCore || driftedOut) {
        ship.alive = false;
        ship.capturedPlanetId = crashedCore ? -1 : -2;
        holdingRef.current = false;
        prevHoldingRef.current = false;
        activePointerIdRef.current = null;
        keyboardHeldRef.current = false;
        audioRef.current?.playExplosion();
        engine.spawnBurst(ship.x, ship.y, ship.z, 0xf97316, 48, 15, 1.35);
        engine.spawnBurst(ship.x, ship.y, ship.z, 0x22d3ee, 32, 11, 1.0);
        engine.triggerShake(0.95, 0.5);
        explodeTimerRef.current = 0.72;
        setGamePhase('EXPLODING');
      }

      // Throttled HUD sync (~15Hz)
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.065) {
        hudSyncAccum = 0;
        const speedPct = Math.round(
          Math.max(12, Math.min(100, ((ship.speed - 9) / 18) * 100))
        );
        const chargePct = Math.round(ship.orbitCharge * 100);
        setHud((prev) => ({
          ...prev,
          score: scoreRef.current,
          combo: comboRef.current,
          maxCombo: maxComboRef.current,
          planetsCleared: clearedRef.current,
          speedPct,
          chargePct,
          orbiting: ship.capturedPlanetId !== null,
          superBanner: bannerTimerRef.current > 0 ? prev.superBanner : null,
        }));
      }

      engine.updateAndRender(
        rawDt,
        elapsedRef.current,
        ship,
        planets,
        nextTarget ? nextTarget.id : null,
        false
      );
    };

    const FIXED_STEP = 1 / 60;
    let accum = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (phaseRef.current === 'PLAYING' && !engine.isSoftwareGl) {
        accum += rawDt;
        let steps = 0;
        while (accum >= FIXED_STEP && steps < 4) {
          stepSimulation(FIXED_STEP);
          accum -= FIXED_STEP;
          steps += 1;
          if (phaseRef.current !== 'PLAYING') {
            accum = 0;
            break;
          }
        }
        if (steps >= 4) accum = 0;
      } else {
        accum = 0;
        stepSimulation(rawDt);
      }

      if (engine.isSoftwareGl) {
        engine.afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (engine.isSoftwareGl) {
      engine.afterDraw(tick);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      engine.dispose();
      engineRef.current = null;
    };
  }, [finishGameOver, setGamePhase, setupWorldForMenu]);

  // Pointer & Keyboard Single-Finger Hold/Release Controls with Pointer Capture
  const handlePointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'PLAYING') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
      return;
    }
    activePointerIdRef.current = e.pointerId;
    holdingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointers
    }
  }, []);

  const handlePointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      e.preventDefault();
      // Keep hold active while moving finger anywhere on screen
      if (phaseRef.current === 'PLAYING') {
        holdingRef.current = true;
      }
    }
  }, []);

  const handlePointerRelease = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    activePointerIdRef.current = null;
    holdingRef.current = keyboardHeldRef.current;
  }, []);

  useEffect(() => {
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (activePointerIdRef.current === e.pointerId) {
        activePointerIdRef.current = null;
        holdingRef.current = keyboardHeldRef.current;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        if (phaseRef.current === 'PLAYING') {
          e.preventDefault();
          keyboardHeldRef.current = true;
          holdingRef.current = true;
        }
      } else if (e.code === 'Escape' && phaseRef.current === 'PLAYING') {
        activePointerIdRef.current = null;
        keyboardHeldRef.current = false;
        holdingRef.current = false;
        setGamePhase('PAUSED');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        keyboardHeldRef.current = false;
        holdingRef.current = activePointerIdRef.current !== null;
      }
    };

    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setGamePhase]);

  const toggleSound = () => {
    setSave((prev) => {
      const next = {...prev, muted: !prev.muted};
      saveMagneticSave(next);
      return next;
    });
  };

  const toggleMusic = () => {
    setSave((prev) => {
      const next = {...prev, musicEnabled: !prev.musicEnabled};
      saveMagneticSave(next);
      return next;
    });
  };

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
      className={`relative w-full overflow-hidden rounded-2xl border border-cyan-400/55 bg-[#0B1538] select-none touch-none overscroll-none transition-all duration-300 ${
        isFullscreen ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x border-0' : 'h-[540px] sm:h-[620px]'
      } ${studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''}`}
    >
      {/* 3D WebGL Canvas Host with Single-Touch Pointer Capture */}
      <div
        ref={canvasHostRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          touchAction: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        className="absolute inset-0 h-full w-full cursor-pointer touch-none select-none"
      />

      {/* WebGL Context Lost Recovery */}
      {webglLost && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#030612]/95 p-6 text-center">
          <p className="text-base font-bold text-rose-300">
            {isAr ? 'تم فقدان سياق الرسوميات 3D مؤقتاً' : '3D Graphics context interrupted'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-500 px-5 text-sm font-black text-slate-950"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isAr ? 'إعادة تحميل المشهد' : 'Reload 3D View'}</span>
          </button>
        </div>
      )}

      {/* IN-GAME HUD (Crisp Solid Panels — Zero backdrop-blur over WebGL) */}
      {(phase === 'PLAYING' || phase === 'PAUSED' || phase === 'EXPLODING') && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-3 sm:p-4">
          <div className="flex items-start justify-between gap-2">
            {/* Score & Combo Cluster */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-xl border border-cyan-500/45 bg-[#050B1C]/90 px-3.5 py-1.5 shadow-lg">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  {isAr ? 'النقاط' : 'SCORE'}
                </span>
                <strong className="font-mono text-2xl font-black tabular-nums text-white sm:text-3xl">
                  {hud.score}
                </strong>
              </div>

              {hud.combo > 1 && (
                <div className="rounded-xl border border-amber-400/60 bg-[#1A1205]/92 px-3 py-1.5 shadow-lg">
                  <span className="block text-[10px] font-extrabold text-amber-300">
                    {isAr ? 'سلسلة كومبو' : 'COMBO'}
                  </span>
                  <strong className="font-mono text-lg font-black tabular-nums text-amber-200">
                    {`x${hud.combo}`}
                  </strong>
                </div>
              )}
            </div>

            {/* Center Speed + Orbital Charge Meter */}
            <div className="hidden flex-col items-center gap-1 rounded-xl border border-slate-700/70 bg-[#050B1C]/90 px-4 py-1.5 sm:flex">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
                <Zap className="h-3.5 w-3.5 text-cyan-400" />
                <span>{isAr ? 'طاقة المدار والسرعة' : 'ORBITAL VELOCITY'}</span>
              </div>
              <div className="h-2 w-36 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.orbiting && hud.chargePct > 65
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                      : 'bg-gradient-to-r from-cyan-400 to-violet-500'
                  }`}
                  style={{width: `${hud.orbiting ? Math.max(25, hud.chargePct) : hud.speedPct}%`}}
                />
              </div>
            </div>

            {/* Top-Right Action Controls */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
              <StudioModeButton lang={lang} compact className="h-11 px-3 text-xs" />

              <button
                type="button"
                onClick={toggleSound}
                aria-label={isAr ? 'الصوت' : 'Toggle sound'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/40 bg-[#0A1738]/90 text-slate-100 transition hover:border-cyan-300"
              >
                {effectiveMuted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setGamePhase(phase === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                aria-label={isAr ? 'إيقاف مؤقت' : 'Pause'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/40 bg-[#0A1738]/90 text-slate-100 transition hover:border-amber-400"
              >
                {phase === 'PAUSED' ? (
                  <Play className="h-4 w-4 text-amber-300" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>

              <DeepLinkShareButton
                lang={lang}
                gameId="magnetic_sling"
                compact
                variant="hud"
                className="h-11 w-11"
              />

              <UnifiedFullscreenButton
                lang={lang}
                isFullscreen={isFullscreen}
                mode={fs.mode}
                supportsNative={fs.supportsNative}
                onClick={toggleFullscreen}
                variant="subtle"
                compact
                className="h-11 w-11"
              />
            </div>
          </div>

          {/* Dynamic Super Slingshot Bonus Banner */}
          {hud.superBanner && (
            <div
              key={hud.superBanner.key}
              className="mx-auto mt-1 inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-[#231704]/95 px-4 py-1 text-xs font-black tracking-wide text-amber-200 shadow-[0_0_24px_rgba(250,204,21,0.5)] sm:text-sm"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>{hud.superBanner.text}</span>
            </div>
          )}
        </div>
      )}

      {/* Subtle Bottom Control Cue During First Planets */}
      {phase === 'PLAYING' && hud.planetsCleared < 2 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
          <div className="rounded-xl border border-cyan-500/45 bg-[#040919]/90 px-4 py-2 text-center text-xs font-bold text-cyan-100 shadow-lg">
            {hud.orbiting
              ? isAr
                ? '⚡ ارفع إصبعك عند توجّه المركبة نحو الكوكب التالي!'
                : '⚡ Release when your nose aims toward the next planet!'
              : isAr
                ? '🧲 اضغط واستمر عند الاقتراب من حلقة الكوكب للدوران!'
                : '🧲 Press & Hold near a planet ring to lock into magnetic orbit!'}
          </div>
        </div>
      )}

      {/* START SCREEN OVERLAY (Over Live 3D Orbit Backdrop) */}
      {phase === 'MENU' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1120]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-5 text-center shadow-2xl sm:p-7">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-cyan-900/70 px-3 py-1 text-[11px] font-extrabold text-cyan-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>JuzoorPlay · 3D Arcade</span>
              </div>
              <StudioModeButton lang={lang} compact />
            </div>

            <h2 className="bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-300 bg-clip-text text-2xl font-black tracking-tight text-transparent sm:text-3xl">
              NEON MAGNETIC SLING
            </h2>
            <p className="mt-1 text-sm font-extrabold text-amber-300">
              {isAr ? 'المغناطيس المداري 3D' : '3D Orbital Gravity Slingshot'}
            </p>

            {/* High Score Pill */}
            <div className="mt-4 flex items-center justify-center gap-4 rounded-2xl border border-[#1E293B] bg-[#0B1120] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-1.5 text-amber-300">
                <Trophy className="h-4 w-4" />
                <span className="font-bold">{isAr ? 'أعلى نتيجة:' : 'HIGH SCORE:'}</span>
                <strong className="font-mono text-base font-black tabular-nums text-white">
                  {save.bestScore}
                </strong>
              </div>
              {save.bestCombo > 1 && (
                <div className="flex items-center gap-1 text-cyan-300">
                  <Flame className="h-3.5 w-3.5" />
                  <span className="font-mono font-bold">{`x${save.bestCombo}`}</span>
                </div>
              )}
            </div>

            {/* Compact 3-Step Visual How-To-Play */}
            <div className="mt-4 space-y-1.5 rounded-2xl border border-[#1E293B] bg-[#0B1120] p-3 text-start text-xs text-slate-100">
              <p className="font-bold text-cyan-300">
                {isAr ? '1. اضغط واستمر للدوران في المجال المغناطيسي' : '1. Press & Hold to lock into magnetic orbit'}
              </p>
              <p className="font-bold text-sky-300">
                {isAr ? '2. ارفع إصبعك للانطلاق المماسي بالزخم' : '2. Release to slingshot along your tangent velocity'}
              </p>
              <p className="font-bold text-[#F59E0B]">
                {isAr ? '3. الإطلاق المتقن نحو الهدف يمنحك دفعة ذهبية x5!' : '3. Aligned launch triggers Golden Super Sling x5!'}
              </p>
            </div>

            {/* Primary Play + Sound Controls */}
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={startNewRun}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] text-base font-black text-[#0B1120] shadow-xl shadow-[#F59E0B]/20 transition hover:bg-[#FBBF24] active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>{isAr ? 'ابدأ اللعب (PLAY)' : 'PLAY NOW'}</span>
              </button>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={toggleSound}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#09132B] px-2 text-xs font-bold text-slate-200 transition hover:border-cyan-400"
                >
                  {effectiveMuted ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-cyan-300" />
                  )}
                  <span>{effectiveMuted ? (isAr ? 'صامت' : 'Muted') : isAr ? 'صوت' : 'Sound'}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleMusic}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#0B1120] px-2 text-xs font-bold text-slate-200 transition hover:border-[#F59E0B]"
                >
                  <Music
                    className={`h-4 w-4 ${save.musicEnabled ? 'text-[#F59E0B]' : 'text-slate-500'}`}
                  />
                  <span>{save.musicEnabled ? (isAr ? 'موسيقى' : 'Music') : isAr ? 'بلا موسيقى' : 'No Music'}</span>
                </button>

                <DeepLinkShareButton
                  lang={lang}
                  gameId="magnetic_sling"
                  compact
                  variant="hud"
                  className="h-11 w-full rounded-xl"
                />

                <UnifiedFullscreenButton
                  lang={lang}
                  isFullscreen={isFullscreen}
                  mode={fs.mode}
                  supportsNative={fs.supportsNative}
                  onClick={toggleFullscreen}
                  variant="gold"
                  className="h-11 px-2"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {phase === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl border border-cyan-500/45 bg-[#050B1C]/95 p-6 text-center shadow-2xl">
            <h3 className="text-xl font-black text-white">
              {isAr ? 'اللعبة متوقفة مؤقتاً' : 'PAUSED'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {isAr ? `النتيجة الحالية: ${hud.score}` : `Current Score: ${hud.score}`}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setGamePhase('PLAYING')}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-sm font-black text-slate-950"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isAr ? 'استئناف اللعب' : 'RESUME'}</span>
              </button>
              <button
                type="button"
                onClick={startNewRun}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0B1633] text-sm font-bold text-slate-200 hover:border-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة الجولة' : 'RESTART'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.stopAll();
                  setupWorldForMenu();
                  setGamePhase('MENU');
                }}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-slate-800 bg-[#030816] text-xs font-bold text-slate-400 hover:text-white"
              >
                {isAr ? 'القائمة الرئيسية' : 'MAIN MENU'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {phase === 'GAMEOVER' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border border-rose-500/45 bg-[#060B1D]/94 p-6 text-center shadow-[0_0_50px_rgba(244,63,94,0.28)]">
            {isNewRecord && (
              <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/70 bg-amber-950/80 px-3 py-0.5 text-xs font-black text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                <span>{isAr ? 'رقم قياسي جديد!' : 'NEW HIGH SCORE!'}</span>
              </div>
            )}

            <h3 className="text-2xl font-black text-white">
              {failReason === 'core'
                ? isAr
                  ? '💥 اصطدام بنواة الكوكب!'
                  : '💥 PLANET CORE IMPACT!'
                : isAr
                  ? '🌌 انحراف خارج المدار!'
                  : '🌌 LOST IN DEEP SPACE!'}
            </h3>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-[#030714] p-3">
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'النتيجة' : 'SCORE'}
                </span>
                <strong className="font-mono text-xl font-black tabular-nums text-cyan-300">
                  {hud.score}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'الأفضل' : 'BEST'}
                </span>
                <strong className="font-mono text-xl font-black tabular-nums text-amber-300">
                  {save.bestScore}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400">
                  {isAr ? 'الكومبو' : 'MAX COMBO'}
                </span>
                <strong className="font-mono text-xl font-black tabular-nums text-violet-300">
                  {`x${Math.max(1, hud.maxCombo)}`}
                </strong>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={startNewRun}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 text-base font-black text-slate-950 shadow-lg transition hover:scale-[1.02] active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'العب مجدداً (RETRY)' : 'RETRY NOW'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioRef.current?.stopAll();
                  setupWorldForMenu();
                  setGamePhase('MENU');
                }}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-slate-700/80 bg-[#09132B] text-xs font-bold text-slate-200 hover:border-cyan-400"
              >
                {isAr ? 'العودة للقائمة' : 'Back to Menu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
