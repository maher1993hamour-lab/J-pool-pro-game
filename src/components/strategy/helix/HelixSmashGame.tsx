import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Flame,
  Grid3X3,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Language} from '../../../types';
import {useGameExit} from '../../campaign/GameExitContext';
import {useUnifiedFullscreen} from '../../../hooks/useUnifiedFullscreen';
import {UnifiedFullscreenButton} from '../../common/UnifiedFullscreenButton';
import {incrementGameAttempt} from '../../campaign/ViralChallengeBar';
import {trackGameOver} from '../../../utils/gtagEvents';
import {CopyInviteLinkButton} from '../../CopyInviteLinkButton';
import {HowToPlayModal} from '../HowToPlayModal';
import {
  playHelixBounce,
  playHelixDangerCrash,
  playHelixGapPass,
  playHelixRingShatter,
  playHelixSmashReady,
  playHelixVictory,
} from './helixAudio';
import {
  MAX_HELIX_STAGE,
  generateHelixStage,
  loadHelixProgress,
  recordHelixRun,
} from './helixTypes';
import type {
  HelixProgressData,
  HelixSafeColorKey,
  HelixStageConfig,
} from './helixTypes';

interface HelixSmashGameProps {
  lang: Language;
  onBackToHub?: () => void;
}

type GamePhase = 'ready' | 'playing' | 'paused' | 'gameover' | 'victory';

interface HudSnapshot {
  score: number;
  combo: number;
  maxCombo: number;
  smashActive: boolean;
  progressPct: number;
  ringsCleared: number;
  totalRings: number;
}

const PILLAR_RADIUS = 0.72;
const RING_INNER_RADIUS = 0.76;
const RING_OUTER_RADIUS = 2.48;
const RING_THICKNESS = 0.34;
const BALL_RADIUS = 0.27;
const BALL_ORBIT_R = 1.62;
const POOL_RINGS = 22;
const MAX_SEGMENTS = 12;
const TRAIL_POOL_SIZE = 18;
const SPLATTER_POOL_SIZE = 28;
const SHARD_POOL_SIZE = 84;

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  const mod = rad % twoPi;
  return mod < 0 ? mod + twoPi : mod;
}

function createWedgeGeometry(segmentCount: 8 | 10 | 12): THREE.ExtrudeGeometry {
  const gapRad = 0.045;
  const span = (Math.PI * 2) / segmentCount - gapRad;
  const halfGap = gapRad * 0.5;
  const startA = halfGap;
  const endA = halfGap + span;

  const shape = new THREE.Shape();
  shape.absarc(0, 0, RING_OUTER_RADIUS, startA, endA, false);
  shape.absarc(0, 0, RING_INNER_RADIUS, endA, startA, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: RING_THICKNESS,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 10,
  });

  // Map XY shape plane onto XZ horizontal ring plane with top at +RING_THICKNESS/2
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -RING_THICKNESS * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

function createSpikeClusterGeometry(): THREE.BufferGeometry {
  // Build 3 crisp spikes positioned relative to wedge center (radius ~1.62 along +X rotated later)
  const cone = new THREE.ConeGeometry(0.11, 0.28, 6);
  cone.translate(0, 0.14, 0);
  return cone;
}

function createGridBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.13)';
    ctx.lineWidth = 1.5;
    const step = 64;
    for (let x = 0; x <= 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSplatterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(64, 64, 28, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const dist = 28 + (i % 3) * 10;
      const r = 6 + (i % 2) * 5;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * dist, 64 + Math.sin(a) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function HelixSmashGame({lang, onBackToHub}: HelixSmashGameProps) {
  const isAr = lang === 'ar';
  const exitToGames = useGameExit();
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [progress, setProgress] = useState<HelixProgressData>(() => loadHelixProgress());
  const [stageNum, setStageNum] = useState<number>(() =>
    Math.min(MAX_HELIX_STAGE, loadHelixProgress().highestUnlocked)
  );
  const [phase, setPhase] = useState<GamePhase>('ready');
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen: fullscreen,
    exitOnEscape: true,
    onChange: setFullscreen,
  });
  const [showStagePicker, setShowStagePicker] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageConfig = useMemo<HelixStageConfig>(() => generateHelixStage(stageNum), [stageNum]);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    combo: 0,
    maxCombo: 0,
    smashActive: false,
    progressPct: 0,
    ringsCleared: 0,
    totalRings: stageConfig.ringCount,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const mutedRef = useRef(muted);
  const stageConfigRef = useRef<HelixStageConfig>(stageConfig);
  const progressRef = useRef<HelixProgressData>(progress);
  const hudThrottleRef = useRef(0);

  phaseRef.current = phase;
  mutedRef.current = muted;
  stageConfigRef.current = stageConfig;
  progressRef.current = progress;

  // Mutable simulation state (zero allocations during gameplay loop)
  const simRef = useRef({
    towerAngle: 0,
    towerVel: 0,
    ballY: 1.4,
    ballVy: 0,
    ballSquash: 1,
    combo: 0,
    maxCombo: 0,
    smashActive: false,
    score: 0,
    ringsCleared: 0,
    camY: 1.4,
    shakeTime: 0,
    shakeAmp: 0,
    ringStates: [] as Array<{
      broken: boolean;
      breakTimer: number;
      angleOffset: number;
    }>,
    dragging: false,
    lastPointerX: 0,
    keys: {left: false, right: false},
    trailHead: 0,
    splatterHead: 0,
    shardPool: [] as Array<{
      active: boolean;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      life: number;
      maxLife: number;
    }>,
  });

  // Callback bridge to trigger Three.js scene reset from React UI buttons
  const resetSceneStateRef = useRef<((cfg: HelixStageConfig) => void) | null>(null);

  const resetRun = useCallback((nextStage: number, autoStart: boolean) => {
    const safeStage = Math.max(1, Math.min(MAX_HELIX_STAGE, nextStage));
    const nextCfg = generateHelixStage(safeStage);
    stageConfigRef.current = nextCfg;
    setStageNum(safeStage);
    setShowStagePicker(false);
    setShowLeaderboard(false);

    if (resetSceneStateRef.current) {
      resetSceneStateRef.current(nextCfg);
    }

    setHud({
      score: 0,
      combo: 0,
      maxCombo: 0,
      smashActive: false,
      progressPct: 0,
      ringsCleared: 0,
      totalRings: nextCfg.ringCount,
    });
    setPhase(autoStart ? 'playing' : 'ready');
  }, []);

  const handleRetry = useCallback(() => {
    incrementGameAttempt('helix');
    resetRun(stageNum, true);
  }, [resetRun, stageNum]);

  const handleNextStage = useCallback(() => {
    const next = stageNum < MAX_HELIX_STAGE ? stageNum + 1 : 1;
    resetRun(next, true);
  }, [resetRun, stageNum]);

  const handleExitFullscreen = useCallback(() => {
    if (fullscreen) {
      setFullscreen(false);
      return;
    }
    if (onBackToHub) {
      onBackToHub();
    } else if (exitToGames) {
      exitToGames();
    }
  }, [fullscreen, onBackToHub, exitToGames]);

  // Mount Three.js WebGL Engine with full Object Pooling
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;
    try {
      const testCanvas = document.createElement('canvas');
      const gl = (
        testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl')
      ) as WebGLRenderingContext | null;
      if (!gl) {
        setWebglError(true);
        return;
      }
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpuName = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(gpuName);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x050914, 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 140);
    camera.position.set(0, 5.2, 9.2);

    // Studio Neon Lighting
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(5, 12, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 0.7);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    const ballPointLight = new THREE.PointLight(0x22d3ee, 2.2, 9.5, 1.8);
    scene.add(ballPointLight);

    // Cyber Blueprint Grid Backdrop Cylinder (infinite scrolling illusion)
    const gridTex = createGridBackdropTexture();
    const backdropGeo = new THREE.CylinderGeometry(24, 24, 140, 32, 1, true);
    const backdropMat = new THREE.MeshBasicMaterial({
      map: gridTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
    scene.add(backdropMesh);

    // Central Glossy Obsidian Tower Pillar + Neon Flutes
    const pillarGroup = new THREE.Group();
    const pillarHeight = 175;
    const pillarGeo = new THREE.CylinderGeometry(PILLAR_RADIUS, PILLAR_RADIUS, pillarHeight, 28);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x0d1528,
      metalness: 0.78,
      roughness: 0.22,
    });
    const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
    pillarGroup.add(pillarMesh);

    const fluteGeo = new THREE.BoxGeometry(0.045, pillarHeight, 0.05);
    const fluteMat = new THREE.MeshBasicMaterial({color: 0x22d3ee, transparent: true, opacity: 0.35});
    for (let f = 0; f < 6; f++) {
      const angle = (f / 6) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeo, fluteMat);
      flute.position.set(Math.cos(angle) * (PILLAR_RADIUS - 0.01), 0, Math.sin(angle) * (PILLAR_RADIUS - 0.01));
      flute.rotation.y = -angle;
      pillarGroup.add(flute);
    }
    scene.add(pillarGroup);

    // Golden Crown Finish Platform at Tower Bottom
    const finishGroup = new THREE.Group();
    const finishGeo = new THREE.CylinderGeometry(RING_OUTER_RADIUS + 0.18, RING_OUTER_RADIUS + 0.24, 0.55, 36);
    const finishMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.7,
      roughness: 0.2,
    });
    const finishDisc = new THREE.Mesh(finishGeo, finishMat);
    finishGroup.add(finishDisc);

    const finishHaloGeo = new THREE.TorusGeometry(RING_OUTER_RADIUS + 0.22, 0.06, 10, 48);
    finishHaloGeo.rotateX(Math.PI / 2);
    const finishHaloMat = new THREE.MeshBasicMaterial({color: 0xfef08a});
    const finishHalo = new THREE.Mesh(finishHaloGeo, finishHaloMat);
    finishHalo.position.y = 0.28;
    finishGroup.add(finishHalo);
    scene.add(finishGroup);

    // Pre-Built Shared Wedge & Spike Geometries (Zero Runtime Allocation!)
    const wedgeGeos: Record<8 | 10 | 12, THREE.ExtrudeGeometry> = {
      8: createWedgeGeometry(8),
      10: createWedgeGeometry(10),
      12: createWedgeGeometry(12),
    };
    const spikeGeo = createSpikeClusterGeometry();

    // Shared Neon Materials
    const safeMats: Record<HelixSafeColorKey, THREE.MeshStandardMaterial> = {
      emerald: new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
        metalness: 0.3,
        roughness: 0.18,
      }),
      cyan: new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.55,
        metalness: 0.3,
        roughness: 0.18,
      }),
      violet: new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.55,
        metalness: 0.3,
        roughness: 0.18,
      }),
      blue: new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.55,
        metalness: 0.3,
        roughness: 0.18,
      }),
    };
    const dangerMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      metalness: 0.35,
      roughness: 0.2,
    });
    const spikeMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 0.9,
      metalness: 0.4,
      roughness: 0.25,
    });

    // Ring Object Pool (22 rings max visible simultaneously)
    interface PooledRing {
      group: THREE.Group;
      wedges: THREE.Mesh[];
      spikes: THREE.Group[];
      assignedRingIndex: number;
    }

    const ringPool: PooledRing[] = [];
    for (let p = 0; p < POOL_RINGS; p++) {
      const group = new THREE.Group();
      group.visible = false;
      const wedges: THREE.Mesh[] = [];
      const spikes: THREE.Group[] = [];

      for (let s = 0; s < MAX_SEGMENTS; s++) {
        const wedge = new THREE.Mesh(wedgeGeos[8], safeMats.emerald);
        wedge.visible = false;
        group.add(wedge);
        wedges.push(wedge);

        // 3 spikes per danger segment
        const spikeCluster = new THREE.Group();
        spikeCluster.visible = false;
        for (let k = 0; k < 3; k++) {
          const sp = new THREE.Mesh(spikeGeo, spikeMat);
          const radial = RING_INNER_RADIUS + 0.42 + k * 0.44;
          sp.position.set(radial, RING_THICKNESS * 0.5, 0);
          spikeCluster.add(sp);
        }
        group.add(spikeCluster);
        spikes.push(spikeCluster);
      }

      scene.add(group);
      ringPool.push({group, wedges, spikes, assignedRingIndex: -1});
    }

    // Glowing Energy Ball + Outer Aura Halo
    const ballGroup = new THREE.Group();
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 24);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.2,
      metalness: 0.2,
      roughness: 0.1,
    });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballGroup.add(ballMesh);

    const haloGeo = new THREE.SphereGeometry(BALL_RADIUS * 1.48, 16, 16);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ballHalo = new THREE.Mesh(haloGeo, haloMat);
    ballGroup.add(ballHalo);
    scene.add(ballGroup);

    // Pooled Trail Spheres
    const trailGeo = new THREE.SphereGeometry(BALL_RADIUS * 0.72, 10, 10);
    const trailPool: Array<{mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial}> = [];
    for (let t = 0; t < TRAIL_POOL_SIZE; t++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(trailGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      trailPool.push({mesh, mat});
    }

    // Pooled Paint Splatters (parented to scene or active ring dynamically via pool)
    const splatterTex = createSplatterTexture();
    const splatterGeo = new THREE.PlaneGeometry(0.68, 0.68);
    splatterGeo.rotateX(-Math.PI / 2);
    const splatterColors = [0x22d3ee, 0x34d399, 0xfbbf24, 0xc084fc];
    const splatterPool: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      ringIndex: number;
      localAngle: number;
    }> = [];
    for (let sp = 0; sp < SPLATTER_POOL_SIZE; sp++) {
      const mat = new THREE.MeshBasicMaterial({
        map: splatterTex,
        color: splatterColors[sp % splatterColors.length],
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(splatterGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      splatterPool.push({mesh, mat, ringIndex: -1, localAngle: 0});
    }

    // Pooled 3D Shatter Crystal Shards (Zero GC!)
    const shardGeo = new THREE.TetrahedronGeometry(0.24, 0);
    const shardMats = [
      new THREE.MeshStandardMaterial({color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.7, roughness: 0.2}),
      new THREE.MeshStandardMaterial({color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.7, roughness: 0.2}),
      new THREE.MeshStandardMaterial({color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.7, roughness: 0.2}),
      new THREE.MeshStandardMaterial({color: 0xfb7185, emissive: 0xef4444, emissiveIntensity: 0.85, roughness: 0.2}),
      new THREE.MeshStandardMaterial({color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2}),
    ];
    const shardMeshes: THREE.Mesh[] = [];
    simRef.current.shardPool = [];
    for (let sh = 0; sh < SHARD_POOL_SIZE; sh++) {
      const m = new THREE.Mesh(shardGeo, shardMats[sh % shardMats.length]);
      m.visible = false;
      scene.add(m);
      shardMeshes.push(m);
      simRef.current.shardPool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        life: 0,
        maxLife: 0.65,
      });
    }

    // Floating Neon Ambient Sparkles (single static Points buffer)
    const ambientCount = 140;
    const ambientPos = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.2 + Math.random() * 8;
      ambientPos[i * 3] = Math.cos(a) * r;
      ambientPos[i * 3 + 1] = -Math.random() * 145 + 10;
      ambientPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
    const ambientMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
    scene.add(ambientPoints);

    // Helper: spawn pooled shatter burst
    const triggerShatterBurst = (ringY: number, isSmash: boolean, forceRed = false) => {
      const count = isSmash ? 24 : 10;
      let spawned = 0;
      for (let i = 0; i < SHARD_POOL_SIZE && spawned < count; i++) {
        const s = simRef.current.shardPool[i];
        if (s.active) continue;
        const a = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
        const r = RING_INNER_RADIUS + 0.5 + Math.random() * 1.1;
        s.active = true;
        s.x = Math.cos(a) * r;
        s.y = ringY;
        s.z = Math.sin(a) * r;
        const speed = (isSmash ? 4.8 : 2.6) + Math.random() * 3.8;
        s.vx = Math.cos(a) * speed;
        s.vy = (isSmash ? 2.5 : 1.1) + Math.random() * 3.2;
        s.vz = Math.sin(a) * speed;
        s.rx = (Math.random() - 0.5) * 14;
        s.ry = (Math.random() - 0.5) * 14;
        s.life = 0;
        s.maxLife = isSmash ? 0.72 : 0.48;
        shardMeshes[i].material = shardMats[forceRed ? 3 : isSmash ? 4 : spawned % 3];
        shardMeshes[i].visible = true;
        shardMeshes[i].scale.setScalar(isSmash ? 1.25 : 0.85);
        spawned++;
      }
    };

    // Helper: place paint splatter on bounce
    const spawnSplatter = (ringIndex: number, localAngle: number, smashMode: boolean) => {
      const s = simRef.current;
      const idx = s.splatterHead;
      s.splatterHead = (idx + 1) % SPLATTER_POOL_SIZE;
      const slot = splatterPool[idx];
      slot.ringIndex = ringIndex;
      slot.localAngle = localAngle;
      slot.mat.color.setHex(smashMode ? 0xfbbf24 : 0x22d3ee);
      slot.mesh.visible = true;
    };

    // Sync a pooled ring group with a stage ring spec
    const syncPoolRings = (cfg: HelixStageConfig, topVisibleRingIdx: number) => {
      const states = simRef.current.ringStates;
      for (let p = 0; p < POOL_RINGS; p++) {
        const ringIdx = topVisibleRingIdx + p;
        const pooled = ringPool[p];
        if (ringIdx < 0 || ringIdx >= cfg.ringCount) {
          pooled.group.visible = false;
          pooled.assignedRingIndex = -1;
          continue;
        }
        const spec = cfg.rings[ringIdx];
        const st = states[ringIdx];
        if (st && st.broken && st.breakTimer <= 0) {
          pooled.group.visible = false;
          pooled.assignedRingIndex = ringIdx;
          continue;
        }

        pooled.group.visible = true;
        pooled.group.position.y = spec.y;
        pooled.assignedRingIndex = ringIdx;

        const segAngle = (Math.PI * 2) / spec.segmentCount;
        const geo = wedgeGeos[spec.segmentCount];
        const totalAngle = simRef.current.towerAngle + (st ? st.angleOffset : spec.initialAngle);
        pooled.group.rotation.y = totalAngle;
        const scaleBreak = st && st.broken ? Math.max(0.01, st.breakTimer / 0.16) : 1;
        pooled.group.scale.set(1 + (1 - scaleBreak) * 0.3, scaleBreak, 1 + (1 - scaleBreak) * 0.3);

        for (let sIdx = 0; sIdx < MAX_SEGMENTS; sIdx++) {
          const wedge = pooled.wedges[sIdx];
          const spike = pooled.spikes[sIdx];
          if (sIdx >= spec.segmentCount) {
            wedge.visible = false;
            spike.visible = false;
            continue;
          }
          const kind = spec.segments[sIdx];
          if (kind === 'gap') {
            wedge.visible = false;
            spike.visible = false;
            continue;
          }
          wedge.visible = true;
          if (wedge.geometry !== geo) wedge.geometry = geo;
          wedge.rotation.y = sIdx * segAngle;

          if (kind === 'danger') {
            wedge.material = dangerMat;
            spike.visible = true;
            spike.rotation.y = (sIdx + 0.5) * segAngle;
          } else {
            wedge.material = safeMats[spec.safeColors[sIdx]];
            spike.visible = false;
          }
        }
      }
    };

    // Reset function bound to ref
    const resetScene = (cfg: HelixStageConfig) => {
      const s = simRef.current;
      s.towerAngle = 0;
      s.towerVel = 0;
      s.ballY = BALL_RADIUS + RING_THICKNESS * 0.5 + 0.95;
      s.ballVy = 0;
      s.ballSquash = 1;
      s.combo = 0;
      s.maxCombo = 0;
      s.smashActive = false;
      s.score = 0;
      s.ringsCleared = 0;
      s.camY = 0;
      s.shakeTime = 0;
      s.shakeAmp = 0;
      s.ringStates = cfg.rings.map((r) => ({
        broken: false,
        breakTimer: 0.16,
        angleOffset: r.initialAngle,
      }));
      for (const t of trailPool) {
        t.mesh.visible = false;
        t.mat.opacity = 0;
      }
      for (const sp of splatterPool) {
        sp.mesh.visible = false;
        sp.ringIndex = -1;
      }
      for (let i = 0; i < SHARD_POOL_SIZE; i++) {
        s.shardPool[i].active = false;
        shardMeshes[i].visible = false;
      }
      pillarGroup.position.y = -pillarHeight * 0.5 + 8;
      finishGroup.position.y = cfg.finishY;
      ballGroup.visible = true;
      ballMat.color.setHex(0x67e8f9);
      ballMat.emissive.setHex(0x06b6d4);
      haloMat.color.setHex(0x22d3ee);
      ballPointLight.color.setHex(0x22d3ee);
      syncPoolRings(cfg, 0);
    };
    resetSceneStateRef.current = resetScene;
    resetScene(stageConfigRef.current);

    // Input Handling: 1:1 Pointer Drag + Keyboard
    const canvasEl = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current === 'ready') {
        setPhase('playing');
      }
      if (phaseRef.current !== 'playing' && phaseRef.current !== 'ready') return;
      simRef.current.dragging = true;
      simRef.current.lastPointerX = e.clientX;
      try {
        canvasEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture errors
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!simRef.current.dragging) return;
      if (phaseRef.current !== 'playing') return;
      const dx = e.clientX - simRef.current.lastPointerX;
      simRef.current.lastPointerX = e.clientX;
      const sensitivity = 3.6 / Math.max(280, container.clientWidth);
      const dAngle = dx * sensitivity * Math.PI;
      simRef.current.towerAngle += dAngle;
      simRef.current.towerVel = dAngle * 18;
    };
    const onPointerUp = (e: PointerEvent) => {
      simRef.current.dragging = false;
      try {
        if (canvasEl.hasPointerCapture(e.pointerId)) {
          canvasEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = true;
        if (phaseRef.current === 'ready') setPhase('playing');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = true;
        if (phaseRef.current === 'ready') setPhase('playing');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = false;
      }
    };

    const clearInputsAndPause = () => {
      simRef.current.dragging = false;
      simRef.current.keys.left = false;
      simRef.current.keys.right = false;
      if (phaseRef.current === 'playing') {
        setPhase('paused');
      }
    };
    const onWindowBlur = () => clearInputsAndPause();
    const onVisibilityChange = () => {
      if (document.hidden) clearInputsAndPause();
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      simRef.current.dragging = false;
      simRef.current.keys.left = false;
      simRef.current.keys.right = false;
      setContextLost(true);
      if (phaseRef.current === 'playing') {
        setPhase('paused');
      }
    };
    const onContextRestored = () => {
      lastTime = performance.now();
      setContextLost(false);
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointercancel', onPointerUp);
    canvasEl.addEventListener('webglcontextlost', onContextLost, false);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored, false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // ResizeObserver for crisp responsive iPhone/Tablet/Desktop rendering
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      // Pull camera slightly back on very narrow portrait screens so full ring width fits cleanly
      const portraitZoom = w < h ? Math.min(11.6, 9.2 + (h / w - 1) * 1.1) : 8.9;
      camera.position.z = portraitZoom;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Main 60 FPS Animation Loop
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const stepSimulation = (dt: number) => {
      const s = simRef.current;
      const cfg = stageConfigRef.current;
      const curPhase = phaseRef.current;

      // Idle bounce preview while on 'ready' overlay
      if (curPhase === 'ready') {
        const t = performance.now() * 0.004;
        const baseTop = cfg.rings[0].y + RING_THICKNESS * 0.5 + BALL_RADIUS;
        s.ballY = baseTop + Math.abs(Math.sin(t)) * 1.15;
        s.towerAngle += dt * 0.42;
      } else if (curPhase === 'playing') {
        // Keyboard tower spin
        if (s.keys.left) {
          s.towerAngle -= dt * 3.8;
        }
        if (s.keys.right) {
          s.towerAngle += dt * 3.8;
        }
        if (!s.dragging && !s.keys.left && !s.keys.right) {
          s.towerAngle += s.towerVel * dt * 0.14;
          s.towerVel *= Math.pow(0.06, dt);
        }

        // Advance individual auto-rotating rings
        for (let r = 0; r < cfg.ringCount; r++) {
          const speed = cfg.rings[r].autoRotateSpeed;
          if (speed !== 0 && !s.ringStates[r]?.broken) {
            s.ringStates[r].angleOffset += speed * dt;
          }
        }

        // Sub-step vertical ball physics (3 substeps prevent tunneling at high drop speed)
        const subSteps = 3;
        const subDt = dt / subSteps;
        const gravity = -29.5;
        const bounceVy = 9.4;

        for (let step = 0; step < subSteps; step++) {
          if (phaseRef.current !== 'playing') break;

          const prevY = s.ballY;
          s.ballVy = Math.max(-24, s.ballVy + gravity * subDt);
          s.ballY += s.ballVy * subDt;

          // Check Finish Disc at bottom
          const finishTopY = cfg.finishY + 0.28 + BALL_RADIUS;
          if (s.ballY <= finishTopY) {
            s.ballY = finishTopY;
            s.ballVy = 0;
            const winBonus = 500 + cfg.stage * 25;
            s.score += winBonus;
            const updated = recordHelixRun(
              progressRef.current,
              cfg.stage,
              s.score,
              s.maxCombo,
              true
            );
            setProgress(updated);
            playHelixVictory(mutedRef.current);
            triggerShatterBurst(cfg.finishY + 0.4, true, false);
            setHud({
              score: s.score,
              combo: s.combo,
              maxCombo: s.maxCombo,
              smashActive: false,
              progressPct: 100,
              ringsCleared: cfg.ringCount,
              totalRings: cfg.ringCount,
            });
            trackGameOver('helix');
            setPhase('victory');
            break;
          }

          // Check collision / pass-through against nearby active rings
          if (s.ballVy < 0) {
            const approxRing = Math.max(
              0,
              Math.min(cfg.ringCount - 1, Math.round(-s.ballY / cfg.ringSpacing))
            );
            const checkStart = Math.max(0, approxRing - 1);
            const checkEnd = Math.min(cfg.ringCount - 1, approxRing + 1);

            for (let rIdx = checkStart; rIdx <= checkEnd; rIdx++) {
              const rState = s.ringStates[rIdx];
              if (!rState || rState.broken) continue;

              const spec = cfg.rings[rIdx];
              const ringTopSurface = spec.y + RING_THICKNESS * 0.5 + BALL_RADIUS;

              if (prevY >= ringTopSurface - 0.14 && s.ballY <= ringTopSurface) {
                const totalRingAngle = s.towerAngle + rState.angleOffset;
                const localTheta = normalizeAngle(1.5 * Math.PI - totalRingAngle);
                const segAngle = (Math.PI * 2) / spec.segmentCount;
                const segIdx = Math.min(
                  spec.segmentCount - 1,
                  Math.floor(localTheta / segAngle)
                );
                const kind = spec.segments[segIdx];

                if (kind === 'gap') {
                  // Passed cleanly through gap -> break cleared ring + escalate combo!
                  rState.broken = true;
                  rState.breakTimer = 0.16;
                  s.ringsCleared = Math.max(s.ringsCleared, rIdx + 1);
                  s.combo += 1;
                  if (s.combo > s.maxCombo) s.maxCombo = s.combo;

                  const wasSmash = s.smashActive;
                  s.smashActive = s.combo >= 3;
                  s.score += 45 * Math.max(1, s.combo);

                  playHelixGapPass(mutedRef.current, s.combo);
                  if (!wasSmash && s.smashActive) {
                    playHelixSmashReady(mutedRef.current);
                  }
                  playHelixRingShatter(mutedRef.current, false);
                  triggerShatterBurst(spec.y, false, false);
                } else if (s.smashActive) {
                  // SMASH FIREBALL! Obliterates ANY ring (even red danger wedges!)
                  rState.broken = true;
                  rState.breakTimer = 0.14;
                  s.ringsCleared = Math.max(s.ringsCleared, rIdx + 1);
                  s.score += 150 * Math.max(3, s.combo);
                  s.combo = 0;
                  s.smashActive = false;
                  s.ballY = ringTopSurface;
                  s.ballVy = bounceVy * 1.05;
                  s.ballSquash = 0.65;
                  s.shakeTime = 0.24;
                  s.shakeAmp = 0.26;
                  playHelixRingShatter(mutedRef.current, true);
                  triggerShatterBurst(spec.y, true, kind === 'danger');
                  spawnSplatter(rIdx, localTheta, true);
                  break;
                } else if (kind === 'danger') {
                  // Normal ball hit Red Danger Zone -> Shatter & Game Over
                  s.ballY = ringTopSurface;
                  s.ballVy = 0;
                  s.shakeTime = 0.32;
                  s.shakeAmp = 0.32;
                  ballGroup.visible = false;
                  triggerShatterBurst(spec.y + 0.3, true, true);
                  playHelixDangerCrash(mutedRef.current);
                  const updated = recordHelixRun(
                    progressRef.current,
                    cfg.stage,
                    s.score,
                    s.maxCombo,
                    false
                  );
                  setProgress(updated);
                  setHud({
                    score: s.score,
                    combo: s.combo,
                    maxCombo: s.maxCombo,
                    smashActive: false,
                    progressPct: Math.min(99, Math.round((s.ringsCleared / cfg.ringCount) * 100)),
                    ringsCleared: s.ringsCleared,
                    totalRings: cfg.ringCount,
                  });
                  trackGameOver('helix');
                  setPhase('gameover');
                  break;
                } else {
                  // Safe neon bounce + paint splatter
                  s.ballY = ringTopSurface;
                  s.ballVy = bounceVy;
                  s.ballSquash = 0.72;
                  s.combo = 0;
                  s.smashActive = false;
                  playHelixBounce(mutedRef.current);
                  spawnSplatter(rIdx, localTheta, false);
                  break;
                }
              }
            }
          }
        }
      }

      // Animate breaking rings fade-out
      for (let i = 0; i < cfg.ringCount; i++) {
        const rs = s.ringStates[i];
        if (rs && rs.broken && rs.breakTimer > 0) {
          rs.breakTimer = Math.max(0, rs.breakTimer - dt);
        }
      }

      // Squash & stretch recovery
      s.ballSquash += (1 - s.ballSquash) * Math.min(1, dt * 16);

      // Update Ball Color & PointLight (Cyan vs Blazing Fireball Smash)
      if (s.smashActive) {
        ballMat.color.setHex(0xfde047);
        ballMat.emissive.setHex(0xf97316);
        haloMat.color.setHex(0xf59e0b);
        ballPointLight.color.setHex(0xf97316);
        ballPointLight.intensity = 3.2;
      } else {
        ballMat.color.setHex(0x67e8f9);
        ballMat.emissive.setHex(0x06b6d4);
        haloMat.color.setHex(0x22d3ee);
        ballPointLight.color.setHex(0x22d3ee);
        ballPointLight.intensity = 2.0;
      }

      ballGroup.position.set(0, s.ballY, BALL_ORBIT_R);
      ballGroup.scale.set(1 + (1 - s.ballSquash) * 0.45, s.ballSquash, 1 + (1 - s.ballSquash) * 0.45);
      ballPointLight.position.set(0, s.ballY + 0.6, BALL_ORBIT_R + 0.9);

      // Update Pooled Trail
      const trailSlot = trailPool[s.trailHead];
      s.trailHead = (s.trailHead + 1) % TRAIL_POOL_SIZE;
      if (curPhase === 'playing' && ballGroup.visible) {
        trailSlot.mesh.visible = true;
        trailSlot.mesh.position.set(0, s.ballY, BALL_ORBIT_R);
        trailSlot.mat.opacity = s.smashActive ? 0.85 : 0.48;
        trailSlot.mat.color.setHex(s.smashActive ? 0xfb923c : 0x22d3ee);
        trailSlot.mesh.scale.setScalar(s.smashActive ? 1.25 : 0.92);
      }
      for (let t = 0; t < TRAIL_POOL_SIZE; t++) {
        const tr = trailPool[t];
        if (!tr.mesh.visible) continue;
        tr.mat.opacity = Math.max(0, tr.mat.opacity - dt * 2.8);
        tr.mesh.scale.multiplyScalar(Math.pow(0.25, dt));
        if (tr.mat.opacity <= 0.02) {
          tr.mesh.visible = false;
        }
      }

      // Update Pooled Paint Splatters (rotate with their assigned ring)
      for (let sp = 0; sp < SPLATTER_POOL_SIZE; sp++) {
        const slot = splatterPool[sp];
        if (!slot.mesh.visible || slot.ringIndex < 0 || slot.ringIndex >= cfg.ringCount) {
          slot.mesh.visible = false;
          continue;
        }
        const rs = s.ringStates[slot.ringIndex];
        if (rs && rs.broken) {
          slot.mesh.visible = false;
          continue;
        }
        const spec = cfg.rings[slot.ringIndex];
        const totalAngle = s.towerAngle + (rs ? rs.angleOffset : spec.initialAngle);
        const worldTheta = slot.localAngle + totalAngle;
        // Local (r cos(t), -r sin(t)) rotated by totalAngle around +Y -> (r cos(t + totalAngle), -r sin(t + totalAngle))
        slot.mesh.position.set(
          BALL_ORBIT_R * Math.cos(worldTheta),
          spec.y + RING_THICKNESS * 0.5 + 0.015,
          -BALL_ORBIT_R * Math.sin(worldTheta)
        );
        slot.mesh.rotation.y = worldTheta;
      }

      // Update Pooled Shatter Shards
      for (let sh = 0; sh < SHARD_POOL_SIZE; sh++) {
        const shd = s.shardPool[sh];
        if (!shd.active) continue;
        shd.life += dt;
        if (shd.life >= shd.maxLife) {
          shd.active = false;
          shardMeshes[sh].visible = false;
          continue;
        }
        shd.vy -= 18 * dt;
        shd.x += shd.vx * dt;
        shd.y += shd.vy * dt;
        shd.z += shd.vz * dt;
        const m = shardMeshes[sh];
        m.position.set(shd.x, shd.y, shd.z);
        m.rotation.x += shd.rx * dt;
        m.rotation.y += shd.ry * dt;
        const k = 1 - shd.life / shd.maxLife;
        m.scale.setScalar(Math.max(0.01, k));
      }

      // Smooth Camera Follow (tracks downward descent smoothly, never bounces up jarringly)
      const targetCamY = Math.min(s.camY, s.ballY + 0.35);
      if (curPhase === 'ready') {
        s.camY = 0;
      } else {
        s.camY += (targetCamY - s.camY) * Math.min(1, dt * 8.5);
      }

      let shakeX = 0;
      let shakeY = 0;
      if (s.shakeTime > 0) {
        s.shakeTime = Math.max(0, s.shakeTime - dt);
        shakeX = (Math.random() - 0.5) * s.shakeAmp;
        shakeY = (Math.random() - 0.5) * s.shakeAmp;
      }

      camera.position.x = shakeX;
      camera.position.y = s.camY + 4.35 + shakeY;
      camera.lookAt(0, s.camY - 2.2, 0);

      // Rotate central pillar + keep cyber grid backdrop centered on camera height
      pillarGroup.rotation.y = s.towerAngle;
      backdropMesh.position.y = s.camY - 12;

      // Sync visible ring window via Object Pool
      const camRingTop = Math.max(0, Math.floor(-s.camY / cfg.ringSpacing) - 3);
      syncPoolRings(cfg, camRingTop);

      // Throttled React HUD sync (~16Hz to avoid React re-render overhead on 60fps loop)
      const now = performance.now();
      if (now - hudThrottleRef.current > 65 && curPhase === 'playing') {
        hudThrottleRef.current = now;
        setHud({
          score: s.score,
          combo: s.combo,
          maxCombo: s.maxCombo,
          smashActive: s.smashActive,
          progressPct: Math.min(99, Math.round((s.ringsCleared / cfg.ringCount) * 100)),
          ringsCleared: s.ringsCleared,
          totalRings: cfg.ringCount,
        });
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      stepSimulation(dt);
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 42);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost, false);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored, false);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      // Dispose all geometries, materials, textures, and renderer
      pillarGeo.dispose();
      pillarMat.dispose();
      fluteGeo.dispose();
      fluteMat.dispose();
      finishGeo.dispose();
      finishMat.dispose();
      finishHaloGeo.dispose();
      finishHaloMat.dispose();
      backdropGeo.dispose();
      backdropMat.dispose();
      gridTex.dispose();
      splatterTex.dispose();
      splatterGeo.dispose();
      splatterPool.forEach((s) => s.mat.dispose());
      Object.values(wedgeGeos).forEach((g) => g.dispose());
      spikeGeo.dispose();
      Object.values(safeMats).forEach((m) => m.dispose());
      dangerMat.dispose();
      spikeMat.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      trailGeo.dispose();
      trailPool.forEach((t) => t.mat.dispose());
      shardGeo.dispose();
      shardMats.forEach((m) => m.dispose());
      ambientGeo.dispose();
      ambientMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  const totalCompleted = Object.keys(progress.completed).length;
  const comboFillPct = hud.smashActive
    ? 100
    : Math.min(100, Math.round((hud.combo / 3) * 100));

  return (
    <div
      ref={rootRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        fullscreen
          ? 'juzoor-fs-active juzoor-fs-safe-top juzoor-fs-safe-x juzoor-fs-safe-bottom flex flex-col overflow-hidden bg-[#050914] text-slate-100'
          : 'relative flex h-full min-h-[540px] w-full flex-col overflow-hidden rounded-3xl border border-cyan-500/30 bg-[#050914] text-slate-100'
      }
    >
      {/* Top Neon HUD Bar (No backdrop-blur over WebGL!) */}
      <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 bg-[#060C1C] px-3 py-2 sm:px-4">
        {/* Left Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExitFullscreen}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-slate-700/70 bg-slate-900 px-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/60 hover:text-white"
          >
            {fullscreen ? <X className="h-3.5 w-3.5" /> : <BackIcon className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{fullscreen ? (isAr ? 'خروج' : 'Exit') : isAr ? 'الألعاب' : 'Games'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowStagePicker(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-950/50 px-2.5 text-xs font-bold tabular-nums text-cyan-200 hover:border-cyan-400"
            title={isAr ? 'المراحل 1 - 150' : 'Stages 1 - 150'}
          >
            <Grid3X3 className="h-3.5 w-3.5 text-cyan-300" />
            <span>{stageNum}/150</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLeaderboard(true)}
            aria-label={isAr ? 'لوحة الصدارة' : 'Leaderboard'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-950/40 text-amber-300 hover:border-amber-300"
          >
            <Trophy className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Center Level Progress Pill */}
        <div className="flex min-w-[132px] flex-col items-center gap-1">
          <div className="flex items-center gap-2 text-[11px] font-extrabold tracking-wide text-cyan-200 tabular-nums">
            <span>{isAr ? `المرحلة ${stageNum}` : `LEVEL ${stageNum}`}</span>
            <span className="text-slate-400">·</span>
            <span className="text-emerald-300">{hud.progressPct}%</span>
          </div>
          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-800 sm:w-44">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-amber-400 to-sky-400 transition-all duration-100"
              style={{width: `${Math.max(4, hud.progressPct)}%`}}
            />
          </div>
        </div>

        {/* Right Score, Combo & Utilities */}
        <div className="flex items-center gap-1.5">
          {/* Score Badge */}
          <div className="flex h-8 items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] px-2.5 text-xs font-extrabold tabular-nums text-white">
            <span className="text-[#F59E0B]">💎</span>
            <span>{hud.score.toLocaleString()}</span>
          </div>

          {/* Fiery Combo Pill */}
          <div
            className={`hidden h-8 items-center gap-1.5 rounded-xl border px-2.5 sm:flex ${
              hud.smashActive
                ? 'border-orange-400 bg-orange-950/70 text-amber-200'
                : 'border-[#1E293B] bg-[#151F32] text-[#F59E0B]'
            }`}
          >
            <Flame className={`h-3.5 w-3.5 ${hud.smashActive ? 'text-orange-400 animate-pulse' : 'text-[#F59E0B]'}`} />
            <div className="flex flex-col">
              <span className="text-[10px] font-black leading-none tabular-nums">
                {hud.smashActive
                  ? isAr
                    ? '🔥 تدمير!'
                    : 'SMASH!'
                  : `COMBO x${Math.max(1, hud.combo)}`}
              </span>
              <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-sky-400 transition-all duration-100"
                  style={{width: `${comboFillPct}%`}}
                />
              </div>
            </div>
          </div>

          {phase === 'playing' || phase === 'paused' ? (
            <button
              type="button"
              onClick={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
              aria-label={phase === 'paused' ? (isAr ? 'استئناف' : 'Resume') : isAr ? 'إيقاف مؤقت' : 'Pause'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900 text-slate-200 hover:border-cyan-400"
            >
              {phase === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          ) : null}

          <CopyInviteLinkButton lang={lang} gameId="helix" compact className="h-8 rounded-xl" />

          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            aria-label={isAr ? 'طريقة اللعب' : 'How to Play'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900 text-cyan-300 hover:border-cyan-400"
          >
            <BookOpen className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900 text-slate-300 hover:text-white"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <UnifiedFullscreenButton
            lang={lang}
            isFullscreen={fullscreen}
            mode={fs.mode}
            supportsNative={fs.supportsNative}
            onClick={() => void fs.toggle()}
            variant="subtle"
            compact
            className="h-8 w-8"
          />
        </div>
      </div>

      {/* 3D WebGL Canvas Stage */}
      <div className="relative min-h-0 flex-1 overflow-hidden select-none touch-none">
        <div ref={mountRef} className="h-full w-full touch-none" />

        {/* Mobile Floating Combo Indicator */}
        {phase === 'playing' && (hud.combo > 0 || hud.smashActive) && (
          <div className="pointer-events-none absolute top-3 inset-x-0 z-10 flex justify-center sm:hidden">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black tracking-wide ${
                hud.smashActive
                  ? 'border-orange-400 bg-orange-950/90 text-amber-200'
                  : 'border-cyan-400/60 bg-[#081228]/90 text-cyan-200'
              }`}
            >
              <Flame className={`h-3.5 w-3.5 ${hud.smashActive ? 'text-orange-400' : 'text-cyan-300'}`} />
              <span>
                {hud.smashActive
                  ? isAr
                    ? '🔥 كرة التدمير جاهزة!'
                    : '🔥 SMASH BALL READY!'
                  : `COMBO x${hud.combo}`}
              </span>
            </div>
          </div>
        )}

        {/* WebGL Unsupported Fallback */}
        {webglError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050914] p-6 text-center">
            <div className="max-w-sm space-y-3 rounded-2xl border border-rose-500/40 bg-[#0C142B] p-6">
              <p className="text-sm font-bold text-rose-200">
                {isAr
                  ? 'المتصفح الحالي لا يدعم WebGL ثلاثي الأبعاد.'
                  : 'WebGL 3D rendering is unavailable in this browser.'}
              </p>
              <button
                type="button"
                onClick={handleExitFullscreen}
                className="h-10 rounded-xl bg-cyan-400 px-5 text-xs font-bold text-slate-950"
              >
                {isAr ? 'العودة للساحة' : 'Back to Arena'}
              </button>
            </div>
          </div>
        )}

        {/* WebGL Context Lost Recovery Overlay */}
        {contextLost && !webglError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050914]/92 p-6 text-center">
            <div className="max-w-sm space-y-3 rounded-2xl border border-amber-400/45 bg-[#0C142B] p-6">
              <p className="text-sm font-bold text-amber-200">
                {isAr
                  ? 'انقطع سياق الرسوميات مؤقتاً، جارٍ الاستعادة…'
                  : 'Graphics context interrupted — restoring…'}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="h-10 rounded-xl bg-amber-400 px-5 text-xs font-bold text-slate-950"
              >
                {isAr ? 'إعادة المحاولة' : 'Reload Stage'}
              </button>
            </div>
          </div>
        )}

        {/* Ready / Start Overlay (Solid translucent, no backdrop-blur) */}
        {phase === 'ready' && !webglError && !contextLost && (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center px-4">
            <div className="pointer-events-auto flex w-full max-w-md flex-col items-center gap-3 rounded-3xl border border-[#1E293B] bg-[#151F32]/95 p-5 text-center shadow-2xl">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F59E0B]">
                <Layers className="h-4 w-4" />
                <span>
                  {isAr
                    ? `تدمير البرج الحلزوني 3D · المرحلة ${stageNum}`
                    : `Neon Helix Smash 3D · Level ${stageNum}`}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {isAr
                  ? 'اسحب أفقياً لتدوير البرج وتمرير الكرة عبر الفتحات. تجاوز 3 حلقات متتالية لتحطيم أي منصة حمراء!'
                  : 'Drag horizontally to twist the tower & drop through gaps. Clear 3+ rings in a row to ignite Fireball Smash!'}
              </p>
              <div className="flex w-full items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPhase('playing')}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] text-sm font-black text-[#0B1120] shadow-lg transition"
                >
                  <Play className="h-4 w-4 fill-[#0B1120]" />
                  <span>{isAr ? 'ابدأ السقوط الآن' : 'Drop & Smash Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStagePicker(true)}
                  className="flex h-11 items-center justify-center rounded-2xl border border-[#1E293B] bg-[#0B1120] px-4 text-xs font-bold text-slate-200 hover:border-[#F59E0B]"
                >
                  {isAr ? 'المراحل' : 'Stages'}
                </button>
              </div>
              {progress.bestScore > 0 && (
                <p className="text-[11px] font-semibold text-amber-300 tabular-nums">
                  {isAr
                    ? `أعلى نتيجة: ${progress.bestScore.toLocaleString()} · مراحل مكتملة: ${totalCompleted}/150`
                    : `Best Score: ${progress.bestScore.toLocaleString()} · Cleared: ${totalCompleted}/150`}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {phase === 'paused' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1120]/88 p-4">
            <div className="w-full max-w-xs space-y-4 rounded-3xl border border-[#1E293B] bg-[#151F32] p-6 text-center shadow-2xl">
              <h4 className="text-lg font-extrabold text-white">
                {isAr ? 'اللعبة متوقفة مؤقتاً' : 'Game Paused'}
              </h4>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => setPhase('playing')}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-xs font-black text-[#0B1120]"
                >
                  <Play className="h-4 w-4 fill-[#0B1120]" />
                  <span>{isAr ? 'استئناف اللعب' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#0B1120] text-xs font-bold text-slate-200 hover:border-slate-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'إعادة المرحلة' : 'Restart Level'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {phase === 'gameover' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050914]/90 p-4">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-rose-500/45 bg-[#091126] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
                <Flame className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-black text-rose-200">
                  {isAr ? 'اصطدام بالمنطقة الحمراء!' : 'Hazard Zone Crash!'}
                </h4>
                <p className="text-xs text-slate-400 tabular-nums">
                  {isAr
                    ? `المرحلة ${stageNum} · التقدم ${hud.progressPct}% · النقاط ${hud.score.toLocaleString()}`
                    : `Level ${stageNum} · Progress ${hud.progressPct}% · Score ${hud.score.toLocaleString()}`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-[#060B1A] p-3 text-xs tabular-nums">
                <div>
                  <p className="text-[10px] text-slate-400">{isAr ? 'نتيجتك' : 'Score'}</p>
                  <p className="font-black text-cyan-300">{hud.score.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">{isAr ? 'أفضل نتيجة' : 'Best Score'}</p>
                  <p className="font-black text-amber-300">{progress.bestScore.toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-xs font-black text-white shadow-lg hover:brightness-110"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isAr ? 'حاول مرة أخرى' : 'Try Again'}</span>
                </button>
                <CopyInviteLinkButton lang={lang} gameId="helix" className="h-11 rounded-xl" />
              </div>
            </div>
          </div>
        )}

        {/* Victory Overlay */}
        {phase === 'victory' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050914]/90 p-4">
            <div className="w-full max-w-sm space-y-4 rounded-3xl border border-emerald-400/50 bg-[#09132B] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                <Trophy className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-black text-white">
                  {isAr ? `سحق أسطوري! فُزت بالمرحلة ${stageNum}` : `Stage ${stageNum} Smashed!`}
                </h4>
                <p className="text-xs text-slate-300 tabular-nums">
                  {isAr
                    ? `النقاط: ${hud.score.toLocaleString()} · أعلى كومبو: x${Math.max(1, hud.maxCombo)}`
                    : `Score: ${hud.score.toLocaleString()} · Max Combo: x${Math.max(1, hud.maxCombo)}`}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((st) => {
                  const earned = hud.maxCombo >= 6 ? 3 : hud.maxCombo >= 3 ? 2 : 1;
                  return (
                    <Star
                      key={st}
                      className={`h-8 w-8 ${
                        st <= earned ? 'fill-amber-400 text-amber-300' : 'fill-slate-800 text-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إعادة' : 'Replay'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextStage}
                  className="flex h-11 flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-xs font-black text-slate-950 hover:brightness-110"
                >
                  <span>
                    {stageNum < MAX_HELIX_STAGE
                      ? isAr
                        ? 'المرحلة التالية'
                        : 'Next Level'
                      : isAr
                        ? 'ابدأ من جديد'
                        : 'Play Again'}
                  </span>
                  {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 150-Stage Picker Modal */}
      {showStagePicker && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/90 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[84dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-cyan-500/40 bg-[#081228] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <h4 className="text-base font-bold text-white">
                  {isAr ? 'مراحل البرج الحلزوني 3D (1 – 150)' : 'Neon Helix Stages (1 – 150)'}
                </h4>
                <p className="text-xs text-slate-400 tabular-nums">
                  {isAr ? `مفتوح حتى المرحلة ${progress.highestUnlocked} · مكتمل ${totalCompleted}/150` : `Unlocked up to ${progress.highestUnlocked} · Completed ${totalCompleted}/150`}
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
              {Array.from({length: MAX_HELIX_STAGE}).map((_, idx) => {
                const n = idx + 1;
                const info = progress.completed[n];
                const unlocked = n <= progress.highestUnlocked;
                const isCurrent = n === stageNum;
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => resetRun(n, false)}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 text-xs font-bold tabular-nums transition ${
                      isCurrent
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : info
                          ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400'
                          : unlocked
                            ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50'
                            : 'cursor-not-allowed border-slate-800/60 bg-slate-900/40 text-slate-600'
                    }`}
                  >
                    <span>{n}</span>
                    {info && (
                      <span className="mt-0.5 flex items-center gap-0.5">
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

      {/* Local Best Runs Leaderboard Modal */}
      {showLeaderboard && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/90 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-amber-400/40 bg-[#081228] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-300" />
                <h4 className="text-base font-bold text-white">
                  {isAr ? 'أفضل أرقام البرج الحلزوني' : 'Top Helix Smash Runs'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaderboard(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {progress.leaderboard.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                {isAr ? 'العب جولة لتسجيل رقمك الأول في لوحة الصدارة!' : 'Complete a run to record your first high score!'}
              </p>
            ) : (
              <div className="space-y-2">
                {progress.leaderboard.map((entry, idx) => (
                  <div
                    key={`${entry.score}-${idx}`}
                    className="flex items-center justify-between rounded-2xl border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-xs tabular-nums"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/15 font-black text-amber-300">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-white">{entry.score.toLocaleString()} pts</p>
                        <p className="text-[10px] text-slate-400">
                          {isAr ? `المرحلة ${entry.stage} · كومبو x${Math.max(1, entry.maxCombo)}` : `Level ${entry.stage} · Combo x${Math.max(1, entry.maxCombo)}`}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500">{entry.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <HowToPlayModal
        open={showHowToPlay}
        gameId="helix"
        lang={lang}
        onClose={() => setShowHowToPlay(false)}
      />
    </div>
  );
}
