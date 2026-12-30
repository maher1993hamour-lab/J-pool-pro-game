import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildLanesForTopology,
  VEHICLE_ARCHETYPES,
} from './trafficTypes';
import type {
  BarrierDef,
  CameraPreset,
  CrosswalkDef,
  LaneDef,
  TrafficStageConfig,
  TrafficTheme,
  TrafficTopology,
  VehicleKind,
} from './trafficTypes';

const PARTICLE_POOL_SIZE = 96;
const RAIN_COUNT = 220;

export interface ActiveVehicle {
  id: number;
  kind: VehicleKind;
  lane: LaneDef;
  x: number;
  z: number;
  speed: number;
  maxSpeed: number;
  manualStopped: boolean;
  autoQueued: boolean;
  waitSeconds: number;
  patienceSec: number;
  hornWarned: boolean;
  nearMissAwardedIds: Set<number>;
  crashed: boolean;
  group: THREE.Group;
  bodyTiltGroup: THREE.Group;
  wheels: THREE.Object3D[];
  brakeLightsMat: THREE.MeshStandardMaterial;
  headLightsMat: THREE.MeshStandardMaterial;
  stopSignGroup: THREE.Group;
  goRingMesh: THREE.Mesh;
  emergencyLightRed?: THREE.MeshBasicMaterial;
  emergencyLightBlue?: THREE.MeshBasicMaterial;
  hitboxMesh: THREE.Mesh;
}

interface ActivePedestrian {
  id: number;
  crosswalk: CrosswalkDef;
  progress: number; // -1 to +1 across spanHalf
  dir: 1 | -1;
  curbWait: number;
  walkPhase: number;
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  x: number;
  z: number;
  active: boolean;
}

interface SparkSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

export interface TrafficHudSnapshot {
  clearedCount: number;
  targetCount: number;
  score: number;
  combo: number;
  timeRemaining: number;
  activeCount: number;
  stoppedCount: number;
  cleanRun: boolean;
  patienceAlerts: number;
}

export interface TrafficCrashInfo {
  reason: 'vehicle_vehicle' | 'vehicle_pedestrian' | 'vehicle_barrier';
  x: number;
  z: number;
}

export interface TrafficEngineCallbacks {
  onHudTick?: (hud: TrafficHudSnapshot) => void;
  onTapFeedback?: (kind: VehicleKind, stopped: boolean) => void;
  onVehicleCleared?: (kind: VehicleKind, points: number, isEmergency: boolean) => void;
  onNearMiss?: (bonus: number) => void;
  onPatiencePenalty?: (penalty: number) => void;
  onCrash?: (info: TrafficCrashInfo) => void;
  onStageWin?: (hud: TrafficHudSnapshot) => void;
  onTimeExpired?: (hud: TrafficHudSnapshot) => void;
  onContextLost?: (lost: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(renderer);
  } catch {
    return false;
  }
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        disposeMaterialTextures(m);
        m.dispose();
      });
    } else if (mat) {
      disposeMaterialTextures(mat);
      mat.dispose();
    }
  });
}

function disposeMaterialTextures(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  std.map?.dispose();
  std.roughnessMap?.dispose();
  std.bumpMap?.dispose();
  std.emissiveMap?.dispose();
}

function createAsphaltTexture(rain: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = rain ? '#181e2b' : '#252b38';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 137) % 256;
      const shade = rain ? 22 + (i % 18) : 34 + (i % 24);
      ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      ctx.fillRect(gx, gy, 2, 2);
    }
    if (rain) {
      ctx.fillStyle = 'rgba(110,165,245,0.08)';
      ctx.beginPath();
      ctx.ellipse(90, 120, 46, 26, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(190, 60, 32, 18, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createSidewalkTexture(theme: TrafficTheme): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const base = theme === 'night_neon' ? '#242c3f' : theme === 'sunset' ? '#6a6568' : '#7b8494';
    const line = theme === 'night_neon' ? '#161c29' : '#575f6d';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createBuildingFacadeTexture(
  wallColor: string,
  litColor: string,
  nightLitChance: number,
  seed: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 128, 256);
    const cols = 4;
    const rows = 9;
    const padX = 10;
    const padY = 12;
    const cellW = (128 - padX * 2) / cols;
    const cellH = (256 - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const h = Math.sin((r * 17 + col * 31 + seed * 7) * 12.9898) * 43758.5453;
        const frac = h - Math.floor(h);
        const lit = frac < nightLitChance;
        ctx.fillStyle = lit ? litColor : '#1a2335';
        ctx.fillRect(padX + col * cellW + 3, padY + r * cellH + 3, cellW - 6, cellH - 7);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SEDAN_PAINTS = ['#2563eb', '#dc2626', '#10b981', '#8b5cf6', '#f97316', '#0ea5e9', '#e11d48'];
const SPORTS_PAINTS = ['#ef4444', '#facc15', '#22d3ee', '#ec4899', '#84cc16'];

export class TrafficSceneEngine {
  private host: HTMLElement;
  private callbacks: TrafficEngineCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget;

  private isSoftwareGl: boolean;
  private disposed = false;
  private rafId: number | null = null;
  private softTimerId: number | null = null;
  private lastFrameMs = 0;

  // Dynamic world groups
  private cityGroup: THREE.Group;
  private entitiesGroup: THREE.Group;
  private fxGroup: THREE.Group;
  private rainPoints: THREE.Points | null = null;
  private rainPositions: Float32Array | null = null;

  // Particle spark pool
  private sparkInstanced: THREE.InstancedMesh;
  private sparks: SparkSlot[] = [];
  private sparkDummy = new THREE.Object3D();

  // Simulation state
  private running = false;
  private paused = false;
  private endlessMode = false;
  private speedMultiplier = 1;
  private cameraPreset: CameraPreset = 'isometric';
  private stage!: TrafficStageConfig;
  private lanes: LaneDef[] = [];
  private crosswalks: CrosswalkDef[] = [];
  private barriers: BarrierDef[] = [];
  private roadHalfWidth = 3.8;
  private junctionCenters: Array<{x: number; z: number}> = [{x: 0, z: 0}];

  private vehicles: ActiveVehicle[] = [];
  private pedestrians: ActivePedestrian[] = [];
  private curbBeaconMats: THREE.MeshBasicMaterial[] = [];
  private signalRedMats: THREE.MeshBasicMaterial[] = [];
  private signalGreenMats: THREE.MeshBasicMaterial[] = [];
  private emergencyTime = 0;

  private nextEntityId = 1;
  private spawnTimer = 0.6;
  private pedSpawnTimer = 3.2;
  private clearedCount = 0;
  private score = 0;
  private combo = 0;
  private timeRemaining = 70;
  private endlessElapsed = 0;
  private cleanRun = true;
  private patienceAlerts = 0;
  private hudThrottle = 0;
  private shakeIntensity = 0;
  private hoveredVehicleId: number | null = null;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private cameraBasePos = new THREE.Vector3(24, 24, 26);
  private cameraLookTarget = new THREE.Vector3(0, 0, 0);

  // Lights kept so theme can update them cleanly
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;

  constructor(host: HTMLElement, callbacks: TrafficEngineCallbacks) {
    this.host = host;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#8ec5f4');
    this.scene.fog = new THREE.FogExp2('#8ec5f4', 0.008);

    const w = Math.max(host.clientWidth || 640, 320);
    const h = Math.max(host.clientHeight || 480, 300);
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 220);
    this.camera.position.copy(this.cameraBasePos);
    this.camera.lookAt(this.cameraLookTarget);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    host.appendChild(this.renderer.domElement);

    // WebGL Context Lost / Restored listeners
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    // PMREM Environment for crisp automotive reflections
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.72;

    // 3-point atmospheric lighting
    this.hemiLight = new THREE.HemisphereLight('#dff1ff', '#3a4254', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff4df', 1.85);
    this.sunLight.position.set(22, 34, 18);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 6;
      this.sunLight.shadow.camera.far = 96;
      const d = 28;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#7dd3fc', 0.45);
    this.fillLight.position.set(-20, 14, -22);
    this.scene.add(this.fillLight);

    this.cityGroup = new THREE.Group();
    this.entitiesGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.cityGroup, this.entitiesGroup, this.fxGroup);

    // Pre-allocated particle spark instanced mesh
    const sparkGeo = new THREE.OctahedronGeometry(0.22, 0);
    const sparkMat = new THREE.MeshBasicMaterial({color: '#ffffff'});
    this.sparkInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, PARTICLE_POOL_SIZE);
    this.sparkInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkInstanced.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color('#fbbf24'),
      });
      this.sparkDummy.position.set(0, -50, 0);
      this.sparkDummy.scale.setScalar(0.001);
      this.sparkDummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
      this.sparkInstanced.setColorAt(i, new THREE.Color('#fbbf24'));
    }
    this.fxGroup.add(this.sparkInstanced);

    this.exposeDebugTargets();
    this.startLoop();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost?.(false);
  };

  private exposeDebugTargets(): void {
    const win = window as unknown as {
      __TRAFFIC_MASTER_VIEW__?: {
        getVehicleTargets: () => Array<{
          id: number;
          kind: VehicleKind;
          manualStopped: boolean;
          screenX: number;
          screenY: number;
          inView: boolean;
        }>;
        getState: () => {
          clearedCount: number;
          activeCount: number;
          stoppedCount: number;
          score: number;
          running: boolean;
        };
      };
    };
    win.__TRAFFIC_MASTER_VIEW__ = {
      getVehicleTargets: () => {
        const rect = this.renderer.domElement.getBoundingClientRect();
        const v = new THREE.Vector3();
        return this.vehicles
          .filter((car) => !car.crashed)
          .map((car) => {
            v.set(car.x, 1.0, car.z).project(this.camera);
            const sx = rect.left + (v.x * 0.5 + 0.5) * rect.width;
            const sy = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
            const inView =
              v.z < 1 &&
              sx >= rect.left + 12 &&
              sx <= rect.right - 12 &&
              sy >= rect.top + 12 &&
              sy <= rect.bottom - 12;
            return {
              id: car.id,
              kind: car.kind,
              manualStopped: car.manualStopped,
              screenX: Math.round(sx),
              screenY: Math.round(sy),
              inView,
            };
          });
      },
      getState: () => ({
        clearedCount: this.clearedCount,
        activeCount: this.vehicles.length,
        stoppedCount: this.vehicles.filter((v) => v.manualStopped).length,
        score: this.score,
        running: this.running,
      }),
    };
  }

  public loadStage(stage: TrafficStageConfig, endlessMode: boolean): void {
    this.stage = stage;
    this.endlessMode = endlessMode;
    this.running = false;
    this.paused = false;

    // Clear existing dynamic entities
    this.vehicles.forEach((v) => disposeObject3D(v.group));
    this.pedestrians.forEach((p) => disposeObject3D(p.group));
    this.vehicles = [];
    this.pedestrians = [];
    this.curbBeaconMats = [];
    this.signalRedMats = [];
    this.signalGreenMats = [];
    this.barriers = [];
    this.entitiesGroup.clear();

    // Clear city & rain
    disposeObject3D(this.cityGroup);
    this.cityGroup.clear();
    if (this.rainPoints) {
      disposeObject3D(this.rainPoints);
      this.fxGroup.remove(this.rainPoints);
      this.rainPoints = null;
      this.rainPositions = null;
    }

    // Reset sparks
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.sparks[i].active = false;
      this.sparkDummy.position.set(0, -50, 0);
      this.sparkDummy.scale.setScalar(0.001);
      this.sparkDummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
    }
    this.sparkInstanced.instanceMatrix.needsUpdate = true;

    const layout = buildLanesForTopology(stage.topology);
    this.lanes = layout.lanes;
    this.crosswalks = layout.crosswalks;
    this.roadHalfWidth = layout.roadHalfWidth;
    this.junctionCenters = layout.junctionCenters;

    this.clearedCount = 0;
    this.score = 0;
    this.combo = 0;
    this.timeRemaining = stage.timeLimitSec;
    this.endlessElapsed = 0;
    this.cleanRun = true;
    this.patienceAlerts = 0;
    this.spawnTimer = 0.25;
    this.pedSpawnTimer = stage.pedestrianIntervalSec ? stage.pedestrianIntervalSec * 0.55 : 999;
    this.shakeIntensity = 0;

    this.applyThemeAtmosphere(stage.theme);
    this.buildCityGeometry(stage.topology, stage.theme, stage.rain, stage.barrierCount);
    if (stage.rain) {
      this.buildRainParticles();
    }
    this.updateCameraTransform();

    // Pre-seed 2 showcase vehicles nicely spaced so the scene is vibrant immediately on load
    this.spawnInitialShowcaseVehicles();
    this.emitHud();
  }

  public startRun(): void {
    this.running = true;
    this.paused = false;
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setSpeedMultiplier(mult: number): void {
    this.speedMultiplier = mult;
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
    this.updateCameraTransform();
  }

  public toggleAllVehicles(stopAll: boolean): void {
    if (!this.running || this.paused) return;
    for (const v of this.vehicles) {
      if (!v.crashed) {
        v.manualStopped = stopAll;
        if (!stopAll) {
          v.hornWarned = false;
        }
        this.syncVehicleStopVisuals(v);
      }
    }
  }

  private updateCameraTransform(): void {
    const isTwin = this.stage?.topology === 'twin_avenue';
    const rect = this.renderer.domElement.getBoundingClientRect();
    const aspect = Math.max(0.45, (rect.width || 640) / Math.max(300, rect.height || 480));
    const portraitZoom = aspect < 0.8 ? 1.28 : aspect < 1.0 ? 1.14 : 1.0;

    if (this.cameraPreset === 'tactical') {
      this.cameraBasePos.set(0, (isTwin ? 35 : 30) * portraitZoom, 8.5 * portraitZoom);
      this.cameraLookTarget.set(0, 0, 0);
    } else if (this.cameraPreset === 'elevated') {
      this.cameraBasePos.set(
        (isTwin ? 20 : 17) * portraitZoom,
        (isTwin ? 29 : 25) * portraitZoom,
        (isTwin ? 23 : 20) * portraitZoom
      );
      this.cameraLookTarget.set(0, 0, 0);
    } else {
      // Classic Isometric
      this.cameraBasePos.set(
        (isTwin ? 24 : 20) * portraitZoom,
        (isTwin ? 24 : 20) * portraitZoom,
        (isTwin ? 26 : 22) * portraitZoom
      );
      this.cameraLookTarget.set(0, 0, 0);
    }
    this.camera.position.copy(this.cameraBasePos);
    this.camera.lookAt(this.cameraLookTarget);
  }

  private applyThemeAtmosphere(theme: TrafficTheme): void {
    if (theme === 'night_neon') {
      this.scene.background = new THREE.Color('#091024');
      this.scene.fog = new THREE.FogExp2('#091024', 0.0085);
      this.hemiLight.color.set('#38bdf8');
      this.hemiLight.groundColor.set('#0f172a');
      this.hemiLight.intensity = 0.65;
      this.sunLight.color.set('#93c5fd');
      this.sunLight.intensity = 1.05;
      this.fillLight.color.set('#f472b6');
      this.fillLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.9;
    } else if (theme === 'sunset') {
      this.scene.background = new THREE.Color('#d98664');
      this.scene.fog = new THREE.FogExp2('#d98664', 0.0075);
      this.hemiLight.color.set('#fed7aa');
      this.hemiLight.groundColor.set('#3b2f42');
      this.hemiLight.intensity = 0.85;
      this.sunLight.color.set('#ffb46b');
      this.sunLight.intensity = 2.0;
      this.fillLight.color.set('#818cf8');
      this.fillLight.intensity = 0.5;
      this.scene.environmentIntensity = 0.78;
    } else {
      // morning
      this.scene.background = new THREE.Color('#8ec7f7');
      this.scene.fog = new THREE.FogExp2('#8ec7f7', 0.0068);
      this.hemiLight.color.set('#e0f2fe');
      this.hemiLight.groundColor.set('#334155');
      this.hemiLight.intensity = 0.95;
      this.sunLight.color.set('#fff7e2');
      this.sunLight.intensity = 1.95;
      this.fillLight.color.set('#93c5fd');
      this.fillLight.intensity = 0.45;
      this.scene.environmentIntensity = 0.72;
    }
  }

  private buildCityGeometry(
    topology: TrafficTopology,
    theme: TrafficTheme,
    rain: boolean,
    barrierCount: number
  ): void {
    const isNight = theme === 'night_neon';
    const sidewalkTex = createSidewalkTexture(theme);
    const asphaltTex = createAsphaltTexture(rain);

    // Base grass / ground plaza
    const groundMat = new THREE.MeshStandardMaterial({
      color: isNight ? '#12221e' : theme === 'sunset' ? '#3a5741' : '#3d7349',
      roughness: 0.92,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = !this.isSoftwareGl;
    this.cityGroup.add(ground);

    // Raised city sidewalk blocks around roads
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      roughness: 0.82,
      metalness: 0.05,
    });

    const rw = this.roadHalfWidth;
    const roadLen = 68;
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: rain ? 0.25 : 0.78,
      metalness: rain ? 0.28 : 0.05,
    });

    // East-West road
    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(roadLen, 0.06, rw * 2), asphaltMat);
    ewRoad.position.set(0, -0.03, 0);
    ewRoad.receiveShadow = !this.isSoftwareGl;
    this.cityGroup.add(ewRoad);

    // North-South road(s)
    const nsCenters = topology === 'twin_avenue' ? [-8.5, 8.5] : [0];
    for (const cx of nsCenters) {
      const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(rw * 2, 0.06, roadLen), asphaltMat);
      nsRoad.position.set(cx, -0.029, 0);
      nsRoad.receiveShadow = !this.isSoftwareGl;
      this.cityGroup.add(nsRoad);
    }

    // Center divider lines & dual-lane dashes
    const yellowLineMat = new THREE.MeshBasicMaterial({color: '#fbbf24'});
    const whiteDashMat = new THREE.MeshBasicMaterial({color: '#e2e8f0'});

    // EW center double stripe segments outside junctions
    for (let x = -30; x <= 30; x += 2.6) {
      const insideJunc = nsCenters.some((cx) => Math.abs(x - cx) < rw + 0.8);
      if (insideJunc) continue;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.015, 0.14), yellowLineMat);
      stripe.position.set(x, 0.01, 0);
      this.cityGroup.add(stripe);

      if (topology === 'dual_lane') {
        const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.012, 0.1), whiteDashMat);
        dashTop.position.set(x, 0.01, -2.95);
        const dashBot = dashTop.clone();
        dashBot.position.set(x, 0.01, 2.95);
        this.cityGroup.add(dashTop, dashBot);
      }
    }

    // NS center stripes
    for (const cx of nsCenters) {
      for (let z = -30; z <= 30; z += 2.6) {
        if (Math.abs(z) < rw + 0.8) continue;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 1.5), yellowLineMat);
        stripe.position.set(cx, 0.01, z);
        this.cityGroup.add(stripe);

        if (topology === 'dual_lane') {
          const dashL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 1.2), whiteDashMat);
          dashL.position.set(cx - 2.95, 0.01, z);
          const dashR = dashL.clone();
          dashR.position.set(cx + 2.95, 0.01, z);
          this.cityGroup.add(dashL, dashR);
        }
      }
    }

    // Zebra Crosswalks + Curb Caution Beacons
    for (const cw of this.crosswalks) {
      const stripeCount = 6;
      const widthSpan = rw * 1.75;
      const step = widthSpan / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        const offset = -widthSpan / 2 + step * (i + 0.5);
        const stripe = new THREE.Mesh(
          cw.axis === 'x'
            ? new THREE.BoxGeometry(1.45, 0.016, step * 0.55)
            : new THREE.BoxGeometry(step * 0.55, 0.016, 1.45),
          whiteDashMat
        );
        stripe.position.set(
          cw.axis === 'x' ? cw.coordAlongRoad : offset,
          0.012,
          cw.axis === 'x' ? offset : cw.coordAlongRoad
        );
        this.cityGroup.add(stripe);
      }

      // Caution warning beacon posts at ends of crosswalk
      for (const side of [-1, 1]) {
        const postGroup = new THREE.Group();
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 1.4, 8),
          new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.6, roughness: 0.4})
        );
        pole.position.y = 0.7;
        const orbMat = new THREE.MeshBasicMaterial({color: '#f59e0b'});
        this.curbBeaconMats.push(orbMat);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), orbMat);
        orb.position.y = 1.45;
        postGroup.add(pole, orb);

        const bx = cw.axis === 'x' ? cw.coordAlongRoad : side * (rw + 0.65);
        const bz = cw.axis === 'x' ? side * (rw + 0.65) : cw.coordAlongRoad;
        postGroup.position.set(bx, 0, bz);
        this.cityGroup.add(postGroup);
      }
    }

    // Sidewalk Curb Platforms & Building Zones (safely outside roads!)
    const blockCoords: Array<{x: number; z: number; w: number; d: number}> = [];
    if (topology === 'twin_avenue') {
      // 6 outer/middle city blocks separated by x=-8.5, x=+8.5 and z=0
      const xBands = [
        {x: -23, w: 20},
        {x: 0, w: 8.6},
        {x: 23, w: 20},
      ];
      const zBands = [
        {z: -19, d: 29},
        {z: 19, d: 29},
      ];
      for (const xb of xBands) {
        for (const zb of zBands) {
          blockCoords.push({x: xb.x, z: zb.z, w: xb.w, d: zb.d});
        }
      }
    } else {
      const offset = rw + 14.5;
      const size = 28;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          blockCoords.push({x: sx * offset, z: sz * offset, w: size, d: size});
        }
      }
    }

    const buildingPalette = isNight
      ? ['#1e293b', '#172554', '#312e81', '#1f2937']
      : theme === 'sunset'
        ? ['#7c5c58', '#575366', '#6b5e62', '#475569']
        : ['#cbd5e1', '#94a3b8', '#e2e8f0', '#64748b'];

    let bSeed = 1;
    for (const blk of blockCoords) {
      // Sidewalk curb slab
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(blk.w, 0.14, blk.d),
        sidewalkMat
      );
      slab.position.set(blk.x, 0.04, blk.z);
      slab.receiveShadow = !this.isSoftwareGl;
      this.cityGroup.add(slab);

      // Populate multi-part procedural buildings & stylized trees inside each block
      const innerEdgeX = blk.x === 0 ? 0 : blk.x > 0 ? blk.x - blk.w * 0.3 : blk.x + blk.w * 0.3;
      const innerEdgeZ = blk.z > 0 ? blk.z - blk.d * 0.32 : blk.z + blk.d * 0.32;

      if (blk.w < 10) {
        // Middle narrow median block on twin_avenue -> kiosk + trees + bench
        this.addCompositeBuilding(
          blk.x,
          blk.z > 0 ? 10.5 : -10.5,
          4.2,
          5.2,
          7.5,
          buildingPalette[bSeed % buildingPalette.length],
          isNight,
          bSeed++
        );
        this.addStylizedTree(blk.x - 2.2, blk.z > 0 ? 6.2 : -6.2, isNight);
        this.addStylizedTree(blk.x + 2.2, blk.z > 0 ? 6.2 : -6.2, isNight);
      } else {
        // Corner anchor skyscraper + secondary tower + park trees
        const h1 = 9 + (bSeed % 4) * 3.2;
        const h2 = 6 + ((bSeed + 2) % 4) * 2.4;
        this.addCompositeBuilding(
          innerEdgeX + (blk.x > 0 ? 1.5 : -1.5),
          innerEdgeZ + (blk.z > 0 ? 1.5 : -1.5),
          6.4,
          6.4,
          h1,
          buildingPalette[bSeed % buildingPalette.length],
          isNight,
          bSeed++
        );
        this.addCompositeBuilding(
          innerEdgeX + (blk.x > 0 ? 9.2 : -9.2),
          innerEdgeZ + (blk.z > 0 ? 2.4 : -2.4),
          5.4,
          5.8,
          h2,
          buildingPalette[(bSeed + 1) % buildingPalette.length],
          isNight,
          bSeed++
        );
        this.addStylizedTree(
          innerEdgeX + (blk.x > 0 ? -2.2 : 2.2),
          innerEdgeZ + (blk.z > 0 ? -3.0 : 3.0),
          isNight
        );
        this.addStylizedTree(
          innerEdgeX + (blk.x > 0 ? 5.6 : -5.6),
          innerEdgeZ + (blk.z > 0 ? -2.8 : 2.8),
          isNight
        );
      }
    }

    // 3D Traffic Signal Gantries at junctions
    for (const jc of this.junctionCenters) {
      this.addTrafficSignalGantry(jc.x - rw - 0.85, jc.z + rw + 0.85, 0);
      this.addTrafficSignalGantry(jc.x + rw + 0.85, jc.z - rw - 0.85, Math.PI);
      if (isNight || theme === 'sunset') {
        this.addStreetLamp(jc.x + rw + 1.1, jc.z + rw + 1.1, -Math.PI * 0.75);
        this.addStreetLamp(jc.x - rw - 1.1, jc.z - rw - 1.1, Math.PI * 0.25);
      }
    }

    // Roadwork Construction Barriers & Cones along shoulder curb edges
    if (barrierCount > 0) {
      const shoulder = rw + 0.25;
      const candidates: Array<{x: number; z: number; rot: number}> = [
        {x: (this.junctionCenters[0]?.x ?? 0) + rw + 3.2, z: shoulder, rot: 0},
        {x: (this.junctionCenters[0]?.x ?? 0) - shoulder, z: -(rw + 3.4), rot: Math.PI / 2},
      ];
      for (let i = 0; i < Math.min(barrierCount, candidates.length); i++) {
        const c = candidates[i];
        this.addRoadworkBarrier(c.x, c.z, c.rot);
        this.barriers.push({x: c.x, z: c.z, radius: 0.72, rotation: c.rot});
      }
    }
  }

  private addCompositeBuilding(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    wallHex: string,
    isNight: boolean,
    seed: number
  ): void {
    const group = new THREE.Group();
    const litHex = isNight ? (seed % 2 === 0 ? '#fde68a' : '#7dd3fc') : '#93c5fd';
    const facadeTex = createBuildingFacadeTexture(wallHex, litHex, isNight ? 0.58 : 0.35, seed);

    const wallMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.65,
      metalness: 0.15,
      emissive: isNight ? new THREE.Color('#1e293b') : new THREE.Color('#000000'),
      emissiveIntensity: isNight ? 0.4 : 0,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isNight ? '#334155' : '#475569',
      roughness: 0.45,
      metalness: 0.35,
    });

    // Ground lobby podium
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.4, d + 0.5), trimMat);
    podium.position.y = 0.7;
    podium.castShadow = !this.isSoftwareGl;
    podium.receiveShadow = !this.isSoftwareGl;
    group.add(podium);

    // Main tower shaft
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    tower.position.y = 1.4 + h / 2;
    tower.castShadow = !this.isSoftwareGl;
    tower.receiveShadow = !this.isSoftwareGl;
    group.add(tower);

    // Rooftop crown parapet & HVAC box
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.45, d + 0.25), trimMat);
    crown.position.y = 1.4 + h + 0.22;
    group.add(crown);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.75, d * 0.42), trimMat);
    hvac.position.set(w * 0.15, 1.4 + h + 0.75, -d * 0.1);
    group.add(hvac);

    // Neon accent cornice at night
    if (isNight) {
      const neonMat = new THREE.MeshBasicMaterial({
        color: seed % 2 === 0 ? '#38bdf8' : '#f59e0b',
      });
      const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.14, d + 0.3), neonMat);
      neonStrip.position.y = 1.4 + h + 0.45;
      group.add(neonStrip);
    }

    group.position.set(x, 0.08, z);
    this.cityGroup.add(group);
  }

  private addStylizedTree(x: number, z: number, isNight: boolean): void {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 1.2, 7),
      new THREE.MeshStandardMaterial({color: '#6d4c3d', roughness: 0.9})
    );
    trunk.position.y = 0.6;
    const crownMat = new THREE.MeshStandardMaterial({
      color: isNight ? '#115e59' : '#22c55e',
      roughness: 0.78,
      flatShading: true,
    });
    const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), crownMat);
    crown1.position.y = 1.55;
    crown1.castShadow = !this.isSoftwareGl;
    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), crownMat);
    crown2.position.set(0.25, 2.05, -0.15);
    g.add(trunk, crown1, crown2);
    g.position.set(x, 0.08, z);
    this.cityGroup.add(g);
  }

  private addTrafficSignalGantry(x: number, z: number, rotY: number): void {
    const g = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      metalness: 0.7,
      roughness: 0.32,
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 8), metalMat);
    pole.position.y = 2.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), metalMat);
    arm.position.set(1.0, 4.2, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.38), metalMat);
    head.position.set(1.75, 3.85, 0);

    const redMat = new THREE.MeshBasicMaterial({color: '#ef4444'});
    const amberMat = new THREE.MeshBasicMaterial({color: '#f59e0b'});
    const greenMat = new THREE.MeshBasicMaterial({color: '#22c55e'});
    this.signalRedMats.push(redMat);
    this.signalGreenMats.push(greenMat);

    const lensGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const lRed = new THREE.Mesh(lensGeo, redMat);
    lRed.position.set(1.75, 4.15, 0.18);
    const lAmb = new THREE.Mesh(lensGeo, amberMat);
    lAmb.position.set(1.75, 3.85, 0.18);
    const lGrn = new THREE.Mesh(lensGeo, greenMat);
    lGrn.position.set(1.75, 3.55, 0.18);

    g.add(pole, arm, head, lRed, lAmb, lGrn);
    g.position.set(x, 0.08, z);
    g.rotation.y = rotY;
    this.cityGroup.add(g);
  }

  private addStreetLamp(x: number, z: number, rotY: number): void {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.7, roughness: 0.35});
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.8, 8), metal);
    pole.position.y = 2.4;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), metal);
    arm.position.set(0.5, 4.75, 0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 8),
      new THREE.MeshBasicMaterial({color: '#fef08a'})
    );
    bulb.position.set(0.95, 4.65, 0);
    g.add(pole, arm, bulb);
    g.position.set(x, 0.08, z);
    g.rotation.y = rotY;
    this.cityGroup.add(g);
  }

  private addRoadworkBarrier(x: number, z: number, rotY: number): void {
    const g = new THREE.Group();
    const orangeMat = new THREE.MeshStandardMaterial({color: '#f97316', roughness: 0.45});
    const whiteMat = new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.4});
    const darkMat = new THREE.MeshStandardMaterial({color: '#1e293b', roughness: 0.7});

    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.22), orangeMat);
    board.position.y = 0.68;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.24), whiteMat);
    stripe.position.y = 0.68;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.45), darkMat);
    legL.position.set(-0.55, 0.35, 0);
    const legR = legL.clone();
    legR.position.set(0.55, 0.35, 0);

    // Cone alongside barrier
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 10), orangeMat);
    cone.position.set(0.95, 0.31, 0.15);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({color: '#fbbf24'})
    );
    beacon.position.set(-0.55, 1.0, 0);

    g.add(board, stripe, legL, legR, cone, beacon);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    this.cityGroup.add(g);
  }

  private buildRainParticles(): void {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#bae6fd',
      size: 0.22,
      transparent: true,
      opacity: 0.65,
    });
    this.rainPositions = positions;
    this.rainPoints = new THREE.Points(geo, mat);
    this.fxGroup.add(this.rainPoints);
  }

  private createCompositeVehicle(kind: VehicleKind): {
    group: THREE.Group;
    bodyTiltGroup: THREE.Group;
    wheels: THREE.Object3D[];
    brakeLightsMat: THREE.MeshStandardMaterial;
    headLightsMat: THREE.MeshStandardMaterial;
    stopSignGroup: THREE.Group;
    goRingMesh: THREE.Mesh;
    emergencyLightRed?: THREE.MeshBasicMaterial;
    emergencyLightBlue?: THREE.MeshBasicMaterial;
    hitboxMesh: THREE.Mesh;
  } {
    const spec = VEHICLE_ARCHETYPES[kind];
    const group = new THREE.Group();
    const bodyTiltGroup = new THREE.Group();
    group.add(bodyTiltGroup);

    const isNight = this.stage?.theme === 'night_neon' || this.stage?.theme === 'sunset';

    // Pick paint color
    let paintHex = '#3b82f6';
    if (kind === 'taxi') paintHex = '#facc15';
    else if (kind === 'bus') paintHex = '#0ea5e9';
    else if (kind === 'truck') paintHex = '#ea580c';
    else if (kind === 'ambulance') paintHex = '#f8fafc';
    else if (kind === 'police') paintHex = '#0f172a';
    else if (kind === 'sports') {
      paintHex = SPORTS_PAINTS[Math.floor(Math.random() * SPORTS_PAINTS.length)];
    } else {
      paintHex = SEDAN_PAINTS[Math.floor(Math.random() * SEDAN_PAINTS.length)];
    }

    const paintMat = new THREE.MeshStandardMaterial({
      color: paintHex,
      roughness: 0.28,
      metalness: 0.35,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.72,
      metalness: 0.2,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.08,
      metalness: 0.85,
    });
    const headLightsMat = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fef08a',
      emissiveIntensity: isNight ? 2.4 : 0.75,
    });
    const brakeLightsMat = new THREE.MeshStandardMaterial({
      color: '#991b1b',
      emissive: '#ef4444',
      emissiveIntensity: 0.35,
    });

    const L = spec.length;
    const W = spec.width;
    const wheelR = kind === 'bus' || kind === 'truck' ? 0.36 : 0.28;

    // 1. Lower Chassis / Chassis Skirt
    const lowerH = spec.height * 0.48;
    const lower = new THREE.Mesh(
      new THREE.BoxGeometry(W, lowerH, L),
      kind === 'police'
        ? paintMat
        : paintMat
    );
    lower.position.y = wheelR + lowerH / 2 - 0.04;
    lower.castShadow = !this.isSoftwareGl;
    lower.receiveShadow = !this.isSoftwareGl;
    bodyTiltGroup.add(lower);

    // Front & Rear Bumpers
    const bumperGeo = new THREE.BoxGeometry(W * 0.98, 0.2, 0.16);
    const frontBumper = new THREE.Mesh(bumperGeo, darkTrimMat);
    frontBumper.position.set(0, wheelR + 0.05, L / 2 + 0.04);
    const rearBumper = new THREE.Mesh(bumperGeo, darkTrimMat);
    rearBumper.position.set(0, wheelR + 0.05, -L / 2 - 0.04);
    bodyTiltGroup.add(frontBumper, rearBumper);

    // 2. Cabin / Superstructure depending on vehicle archetype
    let emergencyLightRed: THREE.MeshBasicMaterial | undefined;
    let emergencyLightBlue: THREE.MeshBasicMaterial | undefined;

    if (kind === 'bus') {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, spec.height * 0.56, L * 0.96), paintMat);
      upper.position.y = wheelR + lowerH + spec.height * 0.28 - 0.06;
      upper.castShadow = !this.isSoftwareGl;
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(W * 0.99, spec.height * 0.3, L * 0.92), glassMat);
      winBand.position.y = wheelR + lowerH + spec.height * 0.26;
      const acPod = new THREE.Mesh(new THREE.BoxGeometry(W * 0.55, 0.18, L * 0.35), darkTrimMat);
      acPod.position.set(0, wheelR + lowerH + spec.height * 0.56, 0);
      bodyTiltGroup.add(upper, winBand, acPod);
    } else if (kind === 'truck') {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.85, 1.35), paintMat);
      cab.position.set(0, wheelR + lowerH + 0.38, L * 0.29);
      cab.castShadow = !this.isSoftwareGl;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.42, 0.12), glassMat);
      windshield.position.set(0, wheelR + lowerH + 0.42, L * 0.29 + 0.66);
      const cargoMat = new THREE.MeshStandardMaterial({color: '#e2e8f0', roughness: 0.55});
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 1.45, L * 0.62), cargoMat);
      cargo.position.set(0, wheelR + lowerH + 0.65, -L * 0.18);
      cargo.castShadow = !this.isSoftwareGl;
      bodyTiltGroup.add(cab, windshield, cargo);
    } else if (kind === 'ambulance') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(W * 0.96, 1.1, L * 0.86),
        new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.35})
      );
      box.position.set(0, wheelR + lowerH + 0.48, -L * 0.05);
      box.castShadow = !this.isSoftwareGl;
      const redStripe = new THREE.Mesh(
        new THREE.BoxGeometry(W * 0.99, 0.22, L * 0.86),
        new THREE.MeshStandardMaterial({color: '#ef4444', roughness: 0.4})
      );
      redStripe.position.set(0, wheelR + lowerH + 0.12, -L * 0.05);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.44, 0.14), glassMat);
      windshield.position.set(0, wheelR + lowerH + 0.44, L * 0.38);

      emergencyLightRed = new THREE.MeshBasicMaterial({color: '#ef4444'});
      emergencyLightBlue = new THREE.MeshBasicMaterial({color: '#38bdf8'});
      const barL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.24), emergencyLightRed);
      barL.position.set(-0.28, wheelR + lowerH + 1.1, L * 0.24);
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.24), emergencyLightBlue);
      barR.position.set(0.28, wheelR + lowerH + 1.1, L * 0.24);
      bodyTiltGroup.add(box, redStripe, windshield, barL, barR);
    } else {
      // Sedan / Taxi / Sports / Police
      const cabinH = kind === 'sports' ? 0.38 : 0.48;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, cabinH, L * 0.52), glassMat);
      cabin.position.set(0, wheelR + lowerH + cabinH / 2 - 0.06, -L * 0.04);
      cabin.castShadow = !this.isSoftwareGl;
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(W * 0.8, 0.08, L * 0.38),
        kind === 'police'
          ? new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.3})
          : paintMat
      );
      roof.position.set(0, wheelR + lowerH + cabinH - 0.04, -L * 0.04);
      bodyTiltGroup.add(cabin, roof);

      if (kind === 'taxi') {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.16, 0.24),
          new THREE.MeshBasicMaterial({color: '#fef08a'})
        );
        sign.position.set(0, wheelR + lowerH + cabinH + 0.08, -L * 0.02);
        bodyTiltGroup.add(sign);
      } else if (kind === 'sports') {
        const spoiler = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.08, 0.24), darkTrimMat);
        spoiler.position.set(0, wheelR + lowerH + 0.16, -L * 0.44);
        bodyTiltGroup.add(spoiler);
      } else if (kind === 'police') {
        const doorWhite = new THREE.Mesh(
          new THREE.BoxGeometry(W * 1.01, lowerH * 0.72, L * 0.38),
          new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.3})
        );
        doorWhite.position.set(0, wheelR + lowerH * 0.5, 0);
        emergencyLightRed = new THREE.MeshBasicMaterial({color: '#ef4444'});
        emergencyLightBlue = new THREE.MeshBasicMaterial({color: '#38bdf8'});
        const barL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), emergencyLightRed);
        barL.position.set(-0.26, wheelR + lowerH + cabinH + 0.06, -L * 0.02);
        const barR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), emergencyLightBlue);
        barR.position.set(0.26, wheelR + lowerH + cabinH + 0.06, -L * 0.02);
        bodyTiltGroup.add(doorWhite, barL, barR);
      }
    }

    // 3. Headlights (+Z front) & Brake Tail-Lights (-Z back)
    const lightGeo = new THREE.BoxGeometry(0.26, 0.14, 0.08);
    const hlL = new THREE.Mesh(lightGeo, headLightsMat);
    hlL.position.set(-W * 0.34, wheelR + 0.16, L / 2 + 0.01);
    const hlR = new THREE.Mesh(lightGeo, headLightsMat);
    hlR.position.set(W * 0.34, wheelR + 0.16, L / 2 + 0.01);

    const blL = new THREE.Mesh(lightGeo, brakeLightsMat);
    blL.position.set(-W * 0.34, wheelR + 0.16, -L / 2 - 0.01);
    const blR = new THREE.Mesh(lightGeo, brakeLightsMat);
    blR.position.set(W * 0.34, wheelR + 0.16, -L / 2 - 0.01);
    bodyTiltGroup.add(hlL, hlR, blL, blR);

    // 4. 4 Rotating Wheels
    const wheels: THREE.Object3D[] = [];
    const tireMat = new THREE.MeshStandardMaterial({color: '#111827', roughness: 0.88});
    const rimMat = new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.8, roughness: 0.25});
    const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.22, 14);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 0.24, 10);
    rimGeo.rotateZ(Math.PI / 2);

    const wheelCoords = [
      {x: -W * 0.48, z: L * 0.31},
      {x: W * 0.48, z: L * 0.31},
      {x: -W * 0.48, z: -L * 0.31},
      {x: W * 0.48, z: -L * 0.31},
    ];
    for (const wc of wheelCoords) {
      const wGroup = new THREE.Group();
      wGroup.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
      wGroup.position.set(wc.x, wheelR, wc.z);
      group.add(wGroup);
      wheels.push(wGroup);
    }

    // 5. Overhead STOP Indicator + Ground GO Halo
    const stopSignGroup = new THREE.Group();
    const stopDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.14, 8),
      new THREE.MeshBasicMaterial({color: '#ef4444'})
    );
    stopDisc.rotation.x = Math.PI / 2;
    const stopBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.16, 0.18),
      new THREE.MeshBasicMaterial({color: '#ffffff'})
    );
    stopSignGroup.add(stopDisc, stopBar);
    stopSignGroup.position.set(0, spec.height + 0.85, 0);
    stopSignGroup.visible = false;
    group.add(stopSignGroup);

    const goRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(W * 0.68, W * 0.84, 24),
      new THREE.MeshBasicMaterial({
        color: spec.isEmergency ? '#38bdf8' : '#22c55e',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    goRingMesh.rotation.x = -Math.PI / 2;
    goRingMesh.position.y = 0.04;
    group.add(goRingMesh);

    // 6. Enlarged Invisible Raycast Hitbox (Layer 1) for instant effortless touch tapping
    const hitboxMat = new THREE.MeshBasicMaterial({
      visible: false,
    });
    const hitboxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(W * 1.75, 2.8, L * 1.4),
      hitboxMat
    );
    hitboxMesh.position.y = 1.2;
    hitboxMesh.layers.set(1);
    group.add(hitboxMesh);

    return {
      group,
      bodyTiltGroup,
      wheels,
      brakeLightsMat,
      headLightsMat,
      stopSignGroup,
      goRingMesh,
      emergencyLightRed,
      emergencyLightBlue,
      hitboxMesh,
    };
  }

  private createPedestrianMesh(): {
    group: THREE.Group;
    leftLeg: THREE.Object3D;
    rightLeg: THREE.Object3D;
    leftArm: THREE.Object3D;
    rightArm: THREE.Object3D;
  } {
    const g = new THREE.Group();
    const jacketColors = ['#f97316', '#ec4899', '#06b6d4', '#eab308', '#8b5cf6'];
    const jacket = jacketColors[Math.floor(Math.random() * jacketColors.length)];
    const shirtMat = new THREE.MeshStandardMaterial({color: jacket, roughness: 0.6});
    const pantsMat = new THREE.MeshStandardMaterial({color: '#1e293b', roughness: 0.75});
    const skinMat = new THREE.MeshStandardMaterial({color: '#f1c27d', roughness: 0.65});

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.24), shirtMat);
    torso.position.y = 0.92;
    torso.castShadow = !this.isSoftwareGl;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
    head.position.y = 1.38;

    const legGeo = new THREE.BoxGeometry(0.14, 0.52, 0.16);
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.1, 0.62, 0);
    const llMesh = new THREE.Mesh(legGeo, pantsMat);
    llMesh.position.y = -0.26;
    leftLeg.add(llMesh);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.1, 0.62, 0);
    const rlMesh = new THREE.Mesh(legGeo, pantsMat);
    rlMesh.position.y = -0.26;
    rightLeg.add(rlMesh);

    const armGeo = new THREE.BoxGeometry(0.11, 0.44, 0.12);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.28, 1.12, 0);
    const laMesh = new THREE.Mesh(armGeo, shirtMat);
    laMesh.position.y = -0.18;
    leftArm.add(laMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.28, 1.12, 0);
    const raMesh = new THREE.Mesh(armGeo, shirtMat);
    raMesh.position.y = -0.18;
    rightArm.add(raMesh);

    g.add(torso, head, leftLeg, rightLeg, leftArm, rightArm);
    return {group: g, leftLeg, rightLeg, leftArm, rightArm};
  }

  private spawnInitialShowcaseVehicles(): void {
    if (this.lanes.length < 2) return;
    const pickedLanes = [this.lanes[0], this.lanes[Math.min(2, this.lanes.length - 1)]];
    pickedLanes.forEach((lane, idx) => {
      const startDist = -15 + idx * 4;
      this.spawnVehicleInLane(lane, startDist, idx === 0 ? 'sedan' : 'taxi');
    });
  }

  private pickVehicleKind(): VehicleKind {
    const r = Math.random();
    const em = this.stage.emergencyChance + (this.endlessMode ? Math.min(0.12, this.endlessElapsed * 0.0015) : 0);
    const hv = this.stage.heavyChance;
    const sp = this.stage.sportsChance + (this.endlessMode ? Math.min(0.18, this.endlessElapsed * 0.002) : 0);

    if (r < em) {
      return Math.random() < 0.65 ? 'ambulance' : 'police';
    }
    if (r < em + hv) {
      return Math.random() < 0.55 ? 'bus' : 'truck';
    }
    if (r < em + hv + sp) {
      return 'sports';
    }
    return Math.random() < 0.38 ? 'taxi' : 'sedan';
  }

  private spawnVehicleInLane(lane: LaneDef, offsetOverride?: number, kindOverride?: VehicleKind): boolean {
    const kind = kindOverride ?? this.pickVehicleKind();
    const spec = VEHICLE_ARCHETYPES[kind];
    const startCoord = offsetOverride !== undefined ? lane.dir * offsetOverride : lane.spawnCoord;
    const x = lane.axis === 'x' ? startCoord : lane.fixedCoord;
    const z = lane.axis === 'z' ? startCoord : lane.fixedCoord;

    // Ensure safe spawn spacing from any existing car in the same lane
    for (const existing of this.vehicles) {
      if (existing.lane.id !== lane.id) continue;
      const dist = Math.hypot(existing.x - x, existing.z - z);
      if (dist < spec.length * 1.45 + 3.2) {
        return false;
      }
    }

    const id = this.nextEntityId++;
    const visuals = this.createCompositeVehicle(kind);
    visuals.group.position.set(x, 0, z);
    // Heading rotation: model nose points toward +Z
    const dirX = lane.axis === 'x' ? lane.dir : 0;
    const dirZ = lane.axis === 'z' ? lane.dir : 0;
    visuals.group.rotation.y = Math.atan2(dirX, dirZ);
    visuals.hitboxMesh.userData.vehicleId = id;
    visuals.group.userData.vehicleId = id;

    this.entitiesGroup.add(visuals.group);

    const speedBonus = this.endlessMode ? 1 + Math.min(0.45, this.endlessElapsed * 0.004) : 1;
    const vehicle: ActiveVehicle = {
      id,
      kind,
      lane,
      x,
      z,
      speed: spec.maxSpeed * 0.72 * speedBonus,
      maxSpeed: spec.maxSpeed * speedBonus,
      manualStopped: false,
      autoQueued: false,
      waitSeconds: 0,
      patienceSec: this.stage.patienceSec,
      hornWarned: false,
      nearMissAwardedIds: new Set(),
      crashed: false,
      ...visuals,
    };
    this.vehicles.push(vehicle);
    return true;
  }

  private spawnPedestrian(): void {
    if (this.crosswalks.length === 0 || this.pedestrians.length >= 3) return;
    const cw = this.crosswalks[Math.floor(Math.random() * this.crosswalks.length)];
    // Do not spawn on top of another pedestrian on the same crosswalk
    if (this.pedestrians.some((p) => p.crosswalk.id === cw.id)) return;

    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const progress = -dir * cw.spanHalf;
    const x = cw.axis === 'x' ? cw.coordAlongRoad : progress;
    const z = cw.axis === 'x' ? progress : cw.coordAlongRoad;

    const parts = this.createPedestrianMesh();
    parts.group.position.set(x, 0, z);
    parts.group.rotation.y = cw.axis === 'x' ? (dir === 1 ? 0 : Math.PI) : (dir === 1 ? Math.PI / 2 : -Math.PI / 2);
    this.entitiesGroup.add(parts.group);

    this.pedestrians.push({
      id: this.nextEntityId++,
      crosswalk: cw,
      progress,
      dir,
      curbWait: 0.8,
      walkPhase: 0,
      x,
      z,
      active: true,
      ...parts,
    });
  }

  private syncVehicleStopVisuals(v: ActiveVehicle): void {
    const isStopped = v.manualStopped || v.autoQueued;
    v.stopSignGroup.visible = v.manualStopped;
    v.brakeLightsMat.emissiveIntensity = isStopped ? 3.2 : 0.35;
    const ringMat = v.goRingMesh.material as THREE.MeshBasicMaterial;
    if (v.manualStopped) {
      ringMat.color.set('#ef4444');
      ringMat.opacity = 0.72;
    } else if (v.autoQueued) {
      ringMat.color.set('#f59e0b');
      ringMat.opacity = 0.55;
    } else {
      ringMat.color.set(VEHICLE_ARCHETYPES[v.kind].isEmergency ? '#38bdf8' : '#22c55e');
      ringMat.opacity = 0.42;
    }
  }

  public tapAtClientPoint(
    clientX: number,
    clientY: number
  ): {id: number; kind: VehicleKind; manualStopped: boolean} | null {
    if (!this.running || this.paused) return null;
    const vehicle = this.pickVehicleAt(clientX, clientY);
    if (!vehicle || vehicle.crashed) return null;

    vehicle.manualStopped = !vehicle.manualStopped;
    if (!vehicle.manualStopped) {
      vehicle.hornWarned = false;
    }
    this.syncVehicleStopVisuals(vehicle);
    this.callbacks.onTapFeedback?.(vehicle.kind, vehicle.manualStopped);
    this.emitHud();
    return {
      id: vehicle.id,
      kind: vehicle.kind,
      manualStopped: vehicle.manualStopped,
    };
  }

  public hoverAtClientPoint(clientX: number, clientY: number): boolean {
    if (!this.running || this.paused) {
      this.hoveredVehicleId = null;
      return false;
    }
    const v = this.pickVehicleAt(clientX, clientY);
    this.hoveredVehicleId = v ? v.id : null;
    return Boolean(v);
  }

  private pickVehicleAt(clientX: number, clientY: number): ActiveVehicle | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    this.raycaster.layers.set(1);

    const hitboxes = this.vehicles.filter((v) => !v.crashed).map((v) => v.hitboxMesh);
    const hits = this.raycaster.intersectObjects(hitboxes, false);
    if (hits.length > 0) {
      const hitId = hits[0].object.userData.vehicleId as number | undefined;
      if (hitId !== undefined) {
        return this.vehicles.find((v) => v.id === hitId) ?? null;
      }
    }

    // Fallback: closest 2D projected vehicle center within generous 46px radius
    let best: ActiveVehicle | null = null;
    let bestDist = 46;
    const proj = new THREE.Vector3();
    for (const v of this.vehicles) {
      if (v.crashed) continue;
      proj.set(v.x, 0.85, v.z).project(this.camera);
      if (proj.z >= 1) continue;
      const sx = rect.left + (proj.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-proj.y * 0.5 + 0.5) * rect.height;
      const dist = Math.hypot(clientX - sx, clientY - sy);
      if (dist < bestDist) {
        bestDist = dist;
        best = v;
      }
    }
    return best;
  }

  private emitSparks(x: number, y: number, z: number, count: number, colorHex: string): void {
    const baseCol = new THREE.Color(colorHex);
    let spawned = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE && spawned < count; i++) {
      const slot = this.sparks[i];
      if (!slot.active) {
        slot.active = true;
        slot.x = x;
        slot.y = y;
        slot.z = z;
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 6.5;
        slot.vx = Math.cos(ang) * spd;
        slot.vy = 2.2 + Math.random() * 5.2;
        slot.vz = Math.sin(ang) * spd;
        slot.life = 0;
        slot.maxLife = 0.45 + Math.random() * 0.45;
        slot.scale = 0.8 + Math.random() * 1.1;
        slot.color.copy(baseCol);
        spawned++;
      }
    }
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    if (this.isSoftwareGl) {
      const stepSoft = () => {
        if (this.disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.016, (now - this.lastFrameMs) / 1000));
        this.lastFrameMs = now;
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
        this.afterDraw(() => {
          this.softTimerId = window.setTimeout(stepSoft, 80);
        });
      };
      this.softTimerId = window.setTimeout(stepSoft, 16);
    } else {
      const stepRaf = (now: number) => {
        if (this.disposed) return;
        this.rafId = window.requestAnimationFrame(stepRaf);
        const dt = Math.min(0.05, Math.max(0.004, (now - this.lastFrameMs) / 1000));
        this.lastFrameMs = now;
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
      };
      this.rafId = window.requestAnimationFrame(stepRaf);
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (sync) gl.deleteSync(sync);
      }
    } catch {
      // Ignore sync unavailability
    }
    cb();
  }

  private update(rawDt: number): void {
    const dt = this.paused ? 0 : rawDt * this.speedMultiplier;
    this.emergencyTime += rawDt;

    // Update curb beacons & emergency lightbars continuously
    const blinkFast = Math.floor(this.emergencyTime * 8) % 2 === 0;
    const beaconBright = this.pedestrians.some((p) => p.curbWait > 0 || Math.abs(p.progress) < p.crosswalk.spanHalf);
    for (const mat of this.curbBeaconMats) {
      mat.color.set(beaconBright ? (blinkFast ? '#fde047' : '#f97316') : '#78350f');
    }
    for (const v of this.vehicles) {
      if (v.emergencyLightRed && v.emergencyLightBlue) {
        v.emergencyLightRed.color.set(blinkFast ? '#ff1e42' : '#450a0a');
        v.emergencyLightBlue.color.set(blinkFast ? '#0c4a6e' : '#38bdf8');
      }
      if (v.stopSignGroup.visible) {
        v.stopSignGroup.position.y =
          VEHICLE_ARCHETYPES[v.kind].height + 0.85 + Math.sin(this.emergencyTime * 6) * 0.08;
        v.stopSignGroup.rotation.y += rawDt * 2.2;
      }
      const isHovered = v.id === this.hoveredVehicleId;
      v.goRingMesh.scale.setScalar(isHovered ? 1.18 : 1.0);
    }

    // Update sparks even when paused/after crash
    this.updateSparks(rawDt);

    // Camera micro-shake decay
    if (this.shakeIntensity > 0.002) {
      this.camera.position.set(
        this.cameraBasePos.x + (Math.random() - 0.5) * this.shakeIntensity,
        this.cameraBasePos.y + (Math.random() - 0.5) * this.shakeIntensity * 0.7,
        this.cameraBasePos.z + (Math.random() - 0.5) * this.shakeIntensity
      );
      this.shakeIntensity *= Math.pow(0.04, rawDt);
    } else {
      this.camera.position.copy(this.cameraBasePos);
    }
    this.camera.lookAt(this.cameraLookTarget);

    // Animate rain streaks
    if (this.rainPoints && this.rainPositions && !this.paused) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        let y = this.rainPositions[i * 3 + 1] - rawDt * 24;
        if (y < 0) y = 18;
        this.rainPositions[i * 3 + 1] = y;
      }
      (this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    if (!this.running || this.paused) {
      // Gentle showcase movement in MENU before starting
      if (!this.running && !this.paused) {
        for (const v of this.vehicles) {
          const step = v.lane.dir * v.maxSpeed * 0.45 * rawDt;
          const limit = Math.abs(v.lane.exitCoord);
          if (v.lane.axis === 'x') {
            v.x += step;
            if (Math.abs(v.x) > limit) v.x = v.lane.spawnCoord;
          } else {
            v.z += step;
            if (Math.abs(v.z) > limit) v.z = v.lane.spawnCoord;
          }
          v.group.position.set(v.x, 0, v.z);
          for (const w of v.wheels) w.rotation.x += rawDt * 6;
        }
      }
      return;
    }

    // Active Gameplay Simulation
    if (this.endlessMode) {
      this.endlessElapsed += dt;
    } else {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.running = false;
        this.emitHud();
        this.callbacks.onTimeExpired?.(this.buildHudSnapshot());
        return;
      }
    }

    // Spawn vehicles
    const activeMax = this.endlessMode
      ? Math.min(18, this.stage.maxActiveVehicles + Math.floor(this.endlessElapsed / 18))
      : this.stage.maxActiveVehicles;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.vehicles.length < activeMax) {
      const shuffled = [...this.lanes].sort(() => Math.random() - 0.5);
      for (const lane of shuffled) {
        if (this.spawnVehicleInLane(lane)) break;
      }
      const speedScale = this.endlessMode ? Math.max(0.58, 1 - this.endlessElapsed * 0.004) : 1;
      const minI = this.stage.spawnIntervalMin * speedScale;
      const maxI = this.stage.spawnIntervalMax * speedScale;
      this.spawnTimer = minI + Math.random() * (maxI - minI);
    }

    // Spawn pedestrians
    if (this.stage.pedestrianIntervalSec) {
      this.pedSpawnTimer -= dt;
      if (this.pedSpawnTimer <= 0) {
        this.spawnPedestrian();
        this.pedSpawnTimer = this.stage.pedestrianIntervalSec * (0.8 + Math.random() * 0.4);
      }
    }

    // Update pedestrians
    this.updatePedestrians(dt);

    // Update vehicles (same-lane following queue + acceleration/braking + patience)
    this.updateVehicles(dt);

    // Check collisions & near-misses
    this.checkCollisionsAndNearMisses();

    // Throttle HUD React updates cleanly (~12fps UI updates so React stays silky)
    this.hudThrottle += rawDt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private updateSparks(dt: number): void {
    let dirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      dirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.sparkDummy.position.set(0, -50, 0);
        this.sparkDummy.scale.setScalar(0.001);
        this.sparkDummy.updateMatrix();
        this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
        continue;
      }
      s.vy -= 14 * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.05, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const t = 1 - s.life / s.maxLife;
      this.sparkDummy.position.set(s.x, s.y, s.z);
      this.sparkDummy.scale.setScalar(Math.max(0.01, s.scale * t));
      this.sparkDummy.rotation.set(s.life * 6, s.life * 4, 0);
      this.sparkDummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(i, this.sparkDummy.matrix);
      this.sparkInstanced.setColorAt(i, s.color);
    }
    if (dirty) {
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
      if (this.sparkInstanced.instanceColor) {
        this.sparkInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private updatePedestrians(dt: number): void {
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const p = this.pedestrians[i];
      if (p.curbWait > 0) {
        p.curbWait -= dt;
        continue;
      }
      p.progress += p.dir * 2.55 * dt;
      p.walkPhase += dt * 10;
      p.x = p.crosswalk.axis === 'x' ? p.crosswalk.coordAlongRoad : p.progress;
      p.z = p.crosswalk.axis === 'x' ? p.progress : p.crosswalk.coordAlongRoad;
      p.group.position.set(p.x, 0, p.z);

      const swing = Math.sin(p.walkPhase) * 0.55;
      p.leftLeg.rotation.x = swing;
      p.rightLeg.rotation.x = -swing;
      p.leftArm.rotation.x = -swing * 0.7;
      p.rightArm.rotation.x = swing * 0.7;

      if ((p.dir === 1 && p.progress > p.crosswalk.spanHalf) || (p.dir === -1 && p.progress < -p.crosswalk.spanHalf)) {
        disposeObject3D(p.group);
        this.entitiesGroup.remove(p.group);
        this.pedestrians.splice(i, 1);
      }
    }
  }

  private updateVehicles(dt: number): void {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.crashed) continue;
      const spec = VEHICLE_ARCHETYPES[v.kind];

      // Check closest car directly ahead in the SAME lane to form smooth queues behind stopped cars
      let minHeadGap = Infinity;
      for (const other of this.vehicles) {
        if (other.id === v.id || other.lane.id !== v.lane.id) continue;
        const deltaAlong =
          v.lane.axis === 'x'
            ? (other.x - v.x) * v.lane.dir
            : (other.z - v.z) * v.lane.dir;
        if (deltaAlong > 0) {
          const otherLen = VEHICLE_ARCHETYPES[other.kind].length;
          const surfaceGap = deltaAlong - (spec.length * 0.5 + otherLen * 0.5);
          if (surfaceGap < minHeadGap) minHeadGap = surfaceGap;
        }
      }

      const safeQueueDist = 1.65;
      const shouldQueueBehind = minHeadGap < safeQueueDist + v.speed * 0.28;
      if (v.autoQueued !== shouldQueueBehind) {
        v.autoQueued = shouldQueueBehind;
        this.syncVehicleStopVisuals(v);
      }

      const mustStop = v.manualStopped || v.autoQueued;
      if (mustStop) {
        v.speed = Math.max(0, v.speed - spec.brakeDecel * dt);
        if (minHeadGap < 0.75) {
          v.speed = 0;
        }
        // Track driver patience only when held stopped by player
        if (v.manualStopped && v.speed < 0.2) {
          v.waitSeconds += dt;
          if (!v.hornWarned && v.waitSeconds >= v.patienceSec * 0.68) {
            v.hornWarned = true;
            this.callbacks.onPatiencePenalty?.(0); // horn chirp cue only
          }
          if (v.waitSeconds >= v.patienceSec) {
            // Impatient driver honks & creeps back into motion, losing Clean-Run star bonus!
            v.manualStopped = false;
            v.waitSeconds = 0;
            v.hornWarned = false;
            this.cleanRun = false;
            this.patienceAlerts += 1;
            this.score = Math.max(0, this.score - 100);
            this.combo = 0;
            this.syncVehicleStopVisuals(v);
            this.callbacks.onPatiencePenalty?.(100);
          }
        }
      } else {
        v.speed = Math.min(v.maxSpeed, v.speed + spec.accel * dt);
        v.waitSeconds = Math.max(0, v.waitSeconds - dt * 0.45);
      }

      // Advance position
      const step = v.lane.dir * v.speed * dt;
      if (v.lane.axis === 'x') v.x += step;
      else v.z += step;
      v.group.position.set(v.x, 0, v.z);

      // Suspension pitch: nose dips when braking, squats slightly under throttle
      const targetPitch = mustStop && v.speed > 0.4 ? 0.08 : !mustStop && v.speed < v.maxSpeed * 0.75 ? -0.05 : 0;
      v.bodyTiltGroup.rotation.x += (targetPitch - v.bodyTiltGroup.rotation.x) * Math.min(1, dt * 10);

      // Wheel rotation
      const wheelSpin = (v.speed / 0.3) * dt;
      for (const w of v.wheels) {
        w.rotation.x += wheelSpin;
      }

      // Check exit from city
      const coord = v.lane.axis === 'x' ? v.x : v.z;
      const exited =
        (v.lane.dir === 1 && coord > v.lane.exitCoord) ||
        (v.lane.dir === -1 && coord < v.lane.exitCoord);
      if (exited) {
        this.clearedCount += 1;
        this.combo += 1;
        const emBonus = spec.isEmergency && v.waitSeconds < 1.2 ? 60 : 0;
        const comboBonus = Math.min(50, (this.combo - 1) * 5);
        const pts = spec.points + emBonus + comboBonus;
        this.score += pts;

        disposeObject3D(v.group);
        this.entitiesGroup.remove(v.group);
        this.vehicles.splice(i, 1);

        this.callbacks.onVehicleCleared?.(v.kind, pts, Boolean(spec.isEmergency));

        if (!this.endlessMode && this.clearedCount >= this.stage.targetVehicles) {
          this.running = false;
          this.emitHud();
          this.callbacks.onStageWin?.(this.buildHudSnapshot());
          return;
        }
      }
    }
  }

  private getVehicleHalfExtents(v: ActiveVehicle): {hx: number; hz: number} {
    const spec = VEHICLE_ARCHETYPES[v.kind];
    return v.lane.axis === 'x'
      ? {hx: spec.length * 0.44, hz: spec.width * 0.44}
      : {hx: spec.width * 0.44, hz: spec.length * 0.44};
  }

  private checkCollisionsAndNearMisses(): void {
    // 1. Vehicle vs Vehicle (cross-lanes or colliding)
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      if (a.crashed) continue;
      const extA = this.getVehicleHalfExtents(a);

      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (b.crashed) continue;
        const extB = this.getVehicleHalfExtents(b);

        const dx = Math.abs(a.x - b.x);
        const dz = Math.abs(a.z - b.z);
        const overlapX = extA.hx + extB.hx - dx;
        const overlapZ = extA.hz + extB.hz - dz;

        if (overlapX > 0 && overlapZ > 0) {
          // Real collision!
          this.triggerCrash('vehicle_vehicle', (a.x + b.x) * 0.5, (a.z + b.z) * 0.5, [a, b]);
          return;
        }

        // Near-miss bonus between crossing lanes when both moving briskly very close!
        if (
          a.lane.axis !== b.lane.axis &&
          a.speed > 3 &&
          b.speed > 3 &&
          !a.nearMissAwardedIds.has(b.id)
        ) {
          const margin = Math.max(-overlapX, -overlapZ);
          if (margin > 0.05 && margin < 1.15 && Math.min(dx, dz) < 2.8) {
            a.nearMissAwardedIds.add(b.id);
            b.nearMissAwardedIds.add(a.id);
            const bonus = 50;
            this.score += bonus;
            this.emitSparks((a.x + b.x) * 0.5, 1.0, (a.z + b.z) * 0.5, 10, '#fde047');
            this.callbacks.onNearMiss?.(bonus);
          }
        }
      }

      // 2. Vehicle vs Pedestrian
      for (const p of this.pedestrians) {
        if (p.curbWait > 0) continue;
        const dx = Math.abs(a.x - p.x);
        const dz = Math.abs(a.z - p.z);
        if (dx < extA.hx + 0.3 && dz < extA.hz + 0.3 && a.speed > 0.8) {
          this.triggerCrash('vehicle_pedestrian', p.x, p.z, [a]);
          return;
        }
      }

      // 3. Vehicle vs Roadwork Barrier
      for (const bar of this.barriers) {
        const dx = Math.abs(a.x - bar.x);
        const dz = Math.abs(a.z - bar.z);
        if (dx < extA.hx + bar.radius * 0.55 && dz < extA.hz + bar.radius * 0.55) {
          this.triggerCrash('vehicle_barrier', bar.x, bar.z, [a]);
          return;
        }
      }
    }
  }

  private triggerCrash(
    reason: TrafficCrashInfo['reason'],
    cx: number,
    cz: number,
    involved: ActiveVehicle[]
  ): void {
    this.running = false;
    this.cleanRun = false;
    this.shakeIntensity = 1.6;
    for (const v of involved) {
      v.crashed = true;
      v.speed = 0;
      v.bodyTiltGroup.rotation.z = (Math.random() - 0.5) * 0.35;
      v.bodyTiltGroup.position.y = 0.14;
      v.brakeLightsMat.emissiveIntensity = 3.5;
    }
    this.emitSparks(cx, 0.9, cz, 36, '#f97316');
    this.emitSparks(cx, 1.3, cz, 18, '#fef08a');
    this.emitHud();
    this.callbacks.onCrash?.({reason, x: cx, z: cz});
  }

  private buildHudSnapshot(): TrafficHudSnapshot {
    return {
      clearedCount: this.clearedCount,
      targetCount: this.endlessMode ? 0 : this.stage.targetVehicles,
      score: this.score,
      combo: this.combo,
      timeRemaining: Math.ceil(this.timeRemaining),
      activeCount: this.vehicles.length,
      stoppedCount: this.vehicles.filter((v) => v.manualStopped).length,
      cleanRun: this.cleanRun,
      patienceAlerts: this.patienceAlerts,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudTick?.(this.buildHudSnapshot());
  }

  public resize(): void {
    if (this.disposed) return;
    const w = Math.max(this.host.clientWidth || 640, 320);
    const h = Math.max(this.host.clientHeight || 480, 300);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.updateCameraTransform();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    if (this.softTimerId !== null) window.clearTimeout(this.softTimerId);

    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.vehicles.forEach((v) => disposeObject3D(v.group));
    this.pedestrians.forEach((p) => disposeObject3D(p.group));
    disposeObject3D(this.cityGroup);
    disposeObject3D(this.fxGroup);

    this.envTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }

    const win = window as unknown as {__TRAFFIC_MASTER_VIEW__?: unknown};
    if (win.__TRAFFIC_MASTER_VIEW__) {
      delete win.__TRAFFIC_MASTER_VIEW__;
    }
  }
}
