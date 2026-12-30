import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Language} from '../../types';
import {ancientAudio} from './audio';
import {
  buildStageEnvironment,
  createArtifactModel,
  createSkyGradientTexture,
  createSoilTexture,
} from './proceduralAssets';
import type {ExcavationStage, ExcavationTool, StageCellState} from './types';

export interface ExcavationStateSnapshot {
  cleanPercent: number;
  integrity: number;
  artifactExposed: boolean;
  scannerCooldownMs: number;
  cellsRemainingRock: number;
  fragileRemaining: number;
}

export interface EngineCallbacks {
  onStateChange: (snapshot: ExcavationStateSnapshot) => void;
  onFeedback: (msg: {ar: string; en: string; tone: 'info' | 'gold' | 'warn' | 'good'}) => void;
  onStageComplete: (finalIntegrity: number) => void;
  onIntegrityDepleted: () => void;
}

interface ParticleSlot {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

const PIT_HALF = 3.15;

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  } catch {
    return true;
  }
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 91.3458 + 17.13) * 47453.5453;
  return x - Math.floor(x);
}

export class ExcavationEngine {
  private container: HTMLElement;
  private stage: ExcavationStage;
  private callbacks: EngineCallbacks;
  private activeTool: ExcavationTool = 'pickaxe';
  private studioMode = false;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private goldRimLight: THREE.PointLight;
  private pmremTex: THREE.Texture | null = null;
  private skyTex: THREE.Texture | null = null;

  private disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];
  private interactiveTargets: THREE.Object3D[] = [];

  // Trench cells
  private gridSize: number;
  private cellSpan: number;
  private cells: StageCellState[] = [];
  private cellGroups: THREE.Group[] = [];
  private cellTopMeshes: THREE.Mesh[] = [];
  private cellMaterials: THREE.MeshStandardMaterial[] = [];
  private beaconMeshes: THREE.Mesh[] = [];
  private scannerWaveRing: THREE.Mesh;
  private hoverRing: THREE.Mesh;

  // Artifact showcase
  private artifactGroup: THREE.Group;
  private artifactPedestal: THREE.Mesh;
  private artifactCenterX = 0;
  private artifactCenterZ = 0;
  private artifactTargetY = -1.35;
  private artifactExposed = false;
  private stageWon = false;
  private stageLost = false;

  // Stats
  private integrity = 100;
  private cleanPercent = 0;
  private scannerActiveTimer = 0;
  private scannerWaveTimer = 0;
  private scannerCooldownEnd = 0;
  private shakeTimer = 0;
  private hitFlashTimer = 0;

  // Shared geometries & materials for pooled particles (ZERO runtime allocation)
  private particlePool: ParticleSlot[] = [];
  private particleCursor = 0;
  private particleGeo: THREE.BufferGeometry;
  private rockParticleMat: THREE.MeshStandardMaterial;
  private goldParticleMat: THREE.MeshStandardMaterial;
  private warnParticleMat: THREE.MeshStandardMaterial;

  // Pointer & Raycast
  private raycaster = new THREE.Raycaster();
  private pointerVec = new THREE.Vector2();
  private downPos = {x: 0, y: 0};
  private isSoftwareGl: boolean;

  // Loop state
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private baseCameraPos = new THREE.Vector3();
  private baseTargetPos = new THREE.Vector3();

  // Reusable camera orbit targets (no allocations in render loop)
  private readonly defaultCamPos = new THREE.Vector3(0, 6.2, 6.6);
  private readonly defaultTarget = new THREE.Vector3(0, -0.4, 0);

  constructor(
    container: HTMLElement,
    stage: ExcavationStage,
    _lang: Language,
    studioMode: boolean,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.stage = stage;
    this.studioMode = studioMode;
    this.callbacks = callbacks;
    this.gridSize = stage.gridSize;
    this.cellSpan = (PIT_HALF * 2) / this.gridSize;
    this.isSoftwareGl = detectSoftwareGl();

    // 1. Renderer — Strictly capped DPR <= 1.5, shadows OFF for 60 FPS on mobile/iPad
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = studioMode ? 1.48 : 1.24;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 260);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Sky & Warm Bright Golden Environment
    this.scene = new THREE.Scene();
    this.skyTex = createSkyGradientTexture(stage.palette.skyTop, stage.palette.skyHorizon);
    this.scene.background = this.skyTex;
    this.scene.fog = new THREE.FogExp2(stage.palette.fogColor, 0.011);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremTex;
    pmrem.dispose();

    // 3. Camera & Touch-Friendly OrbitControls
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 120);
    this.camera.position.copy(this.defaultCamPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.6;
    this.controls.maxDistance = 12.5;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.16;

    // 4. Warm Bright Golden Lighting
    this.hemiLight = new THREE.HemisphereLight(0xfff4dc, 0x9c7b52, studioMode ? 1.35 : 1.08);
    this.sunLight = new THREE.DirectionalLight(stage.palette.sunColor, studioMode ? 2.85 : 2.35);
    this.sunLight.position.set(7.5, 13, 6.5);
    this.goldRimLight = new THREE.PointLight(0xffcf56, 2.2, 7.5);
    this.goldRimLight.position.set(0, 1.4, 0);
    this.scene.add(this.hemiLight, this.sunLight, this.goldRimLight);

    // 5. Lightweight Regional Environment
    const maxAniso = Math.min(2, this.renderer.capabilities.getMaxAnisotropy());
    const env = buildStageEnvironment(stage, maxAniso);
    this.scene.add(env.group);
    this.disposables.push(...env.disposables);

    // 6. Initialize Grid & Artifact Data
    const {artifactRow, artifactCol} = this.initCellsForStage();

    // Compute world center of the 2x2 artifact footprint
    this.artifactCenterX = -PIT_HALF + (artifactCol + 1) * this.cellSpan;
    this.artifactCenterZ = -PIT_HALF + (artifactRow + 1) * this.cellSpan;
    this.goldRimLight.position.set(this.artifactCenterX, 1.35, this.artifactCenterZ);

    // Pedestal & 3D Artifact
    const pedGeo = new THREE.CylinderGeometry(0.95, 1.12, 0.22, 14);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0xdab260,
      roughness: 0.45,
      metalness: 0.35,
    });
    this.artifactPedestal = new THREE.Mesh(pedGeo, pedMat);
    this.artifactPedestal.position.set(this.artifactCenterX, -1.56, this.artifactCenterZ);
    this.scene.add(this.artifactPedestal);
    this.disposables.push(pedGeo, pedMat);

    this.artifactGroup = createArtifactModel(stage.artifact.modelKind, maxAniso);
    this.artifactGroup.scale.setScalar(1.38);
    this.artifactGroup.position.set(this.artifactCenterX, -1.42, this.artifactCenterZ);
    this.artifactGroup.userData.isArtifact = true;
    this.scene.add(this.artifactGroup);
    this.interactiveTargets.push(this.artifactGroup);

    // 7. Build Trench Cell Columns + Scanner Beacons
    this.buildTrenchMeshes(maxAniso);

    // Hover Ring & Scanner Sweep Wave
    const hoverGeo = new THREE.RingGeometry(this.cellSpan * 0.36, this.cellSpan * 0.46, 4);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.hoverRing = new THREE.Mesh(hoverGeo, hoverMat);
    this.hoverRing.rotation.x = -Math.PI / 2;
    this.hoverRing.rotation.z = Math.PI / 4;
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);

    const waveGeo = new THREE.RingGeometry(0.45, 0.68, 24);
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.scannerWaveRing = new THREE.Mesh(waveGeo, waveMat);
    this.scannerWaveRing.rotation.x = -Math.PI / 2;
    this.scannerWaveRing.position.set(0, 0.12, 0);
    this.scannerWaveRing.visible = false;
    this.scene.add(this.scannerWaveRing);
    this.disposables.push(hoverGeo, hoverMat, waveGeo, waveMat);

    // 8. Pooled Particle System (Pre-allocated once, ZERO allocations during digging)
    this.particleGeo = new THREE.OctahedronGeometry(0.085, 0);
    this.rockParticleMat = new THREE.MeshStandardMaterial({color: 0xc29e6c, roughness: 0.85});
    this.goldParticleMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.85,
    });
    this.warnParticleMat = new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0xdc2626,
      emissiveIntensity: 0.8,
      roughness: 0.4,
    });
    this.disposables.push(
      this.particleGeo,
      this.rockParticleMat,
      this.goldParticleMat,
      this.warnParticleMat
    );

    for (let i = 0; i < 28; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, this.goldParticleMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        active: false,
      });
    }

    // 9. Attach Listeners
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.recomputeMetrics(false);
    this.emitState();
    this.startLoop();
  }

  private initCellsForStage(): {artifactRow: number; artifactCol: number} {
    const N = this.gridSize;
    const total = N * N;

    // Choose a deterministic 2x2 treasure area in the central grid
    const maxStart = N - 2;
    const artifactCol = Math.min(maxStart, Math.floor(seededRand(this.stage.stageNumber * 3 + 1) * (maxStart + 0.99)));
    const artifactRow = Math.min(maxStart, Math.floor(seededRand(this.stage.stageNumber * 7 + 2) * (maxStart + 0.99)));

    const isArt = (c: number, r: number) =>
      c >= artifactCol && c <= artifactCol + 1 && r >= artifactRow && r <= artifactRow + 1;

    this.cells = Array.from({length: total}, (_, idx) => {
      const col = idx % N;
      const row = Math.floor(idx / N);
      const art = isArt(col, row);
      return {
        rock: this.stage.rockLayers,
        sand: this.stage.sandLayers,
        hasArtifact: art,
        isFragile: false,
        fragileCleared: false,
        scanned: false,
        polish: 0,
      };
    });

    // Place fragile/sensitive cells starting with artifact edge cells or adjacent cells
    const candidates: number[] = [];
    const adjacent: number[] = [];
    for (let idx = 0; idx < total; idx++) {
      const c = idx % N;
      const r = Math.floor(idx / N);
      if (this.cells[idx].hasArtifact) {
        candidates.push(idx);
      } else if (
        Math.abs(c - (artifactCol + 0.5)) <= 1.6 &&
        Math.abs(r - (artifactRow + 0.5)) <= 1.6
      ) {
        adjacent.push(idx);
      }
    }

    // Deterministic shuffle using stage seed
    const orderedPool = [...candidates, ...adjacent].sort(
      (a, b) => seededRand(this.stage.stageNumber * 19 + a) - seededRand(this.stage.stageNumber * 19 + b)
    );

    const fragileTarget = Math.min(this.stage.fragileCount, orderedPool.length);
    for (let i = 0; i < fragileTarget; i++) {
      const idx = orderedPool[i];
      this.cells[idx].isFragile = true;
      // Fragile cells have slightly thinner rock so player encounters sensitive sand quickly
      this.cells[idx].rock = Math.max(0, this.stage.rockLayers - 1);
    }

    return {artifactRow, artifactCol};
  }

  private buildTrenchMeshes(maxAniso: number): void {
    const N = this.gridSize;
    const sandTex = createSoilTexture(this.stage.palette.sandColor, this.stage.stageNumber * 5 + 3, maxAniso, 1);
    const rockTex = createSoilTexture(this.stage.palette.rockColors[0], this.stage.stageNumber * 11, maxAniso, 1);
    this.disposables.push(sandTex, rockTex);

    const blockGeo = new THREE.BoxGeometry(this.cellSpan * 0.94, 1.4, this.cellSpan * 0.94);
    const beaconGeo = new THREE.RingGeometry(this.cellSpan * 0.24, this.cellSpan * 0.36, 16);
    this.disposables.push(blockGeo, beaconGeo);

    for (let idx = 0; idx < N * N; idx++) {
      const col = idx % N;
      const row = Math.floor(idx / N);
      const cx = -PIT_HALF + (col + 0.5) * this.cellSpan;
      const cz = -PIT_HALF + (row + 0.5) * this.cellSpan;

      const cellGroup = new THREE.Group();
      cellGroup.position.set(cx, 0, cz);

      const mat = new THREE.MeshStandardMaterial({
        map: rockTex,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.04,
      });
      this.disposables.push(mat);

      const block = new THREE.Mesh(blockGeo, mat);
      block.userData.cellIndex = idx;
      cellGroup.add(block);

      // Scanner / Trap glow ring hovering just above cell top
      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      this.disposables.push(beaconMat);
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.rotation.x = -Math.PI / 2;
      beacon.visible = false;
      cellGroup.add(beacon);

      this.scene.add(cellGroup);
      this.cellGroups.push(cellGroup);
      this.cellTopMeshes.push(block);
      this.cellMaterials.push(mat);
      this.beaconMeshes.push(beacon);
      this.interactiveTargets.push(block);

      this.syncCellVisual(idx);
    }
  }

  private syncCellVisual(idx: number): void {
    const cell = this.cells[idx];
    const block = this.cellTopMeshes[idx];
    const mat = this.cellMaterials[idx];
    const beacon = this.beaconMeshes[idx];
    const maxStrata = this.stage.rockLayers + this.stage.sandLayers;
    const remaining = cell.rock + cell.sand;

    if (remaining <= 0) {
      block.visible = false;
      if (cell.hasArtifact && !this.stageWon) {
        // Show gleaming gold polish target ring on exposed artifact floor
        beacon.visible = true;
        beacon.position.y = -1.48;
        const bMat = beacon.material as THREE.MeshBasicMaterial;
        bMat.color.setHex(cell.polish >= 1 ? 0x34d399 : 0xfde047);
        bMat.opacity = cell.polish >= 1 ? 0.35 : 0.72;
      } else {
        beacon.visible = false;
      }
      return;
    }

    block.visible = true;
    const ratio = remaining / Math.max(1, maxStrata);
    // Excavated trench drops progressively down to y = -1.5
    const topY = -1.5 + ratio * 1.48;
    const height = Math.max(0.2, topY + 1.6);
    block.scale.y = height / 1.4;
    block.position.y = topY - height / 2;

    if (cell.rock > 0) {
      // Solid rock stratum tint
      const rIdx = Math.min(2, Math.max(0, this.stage.rockLayers - cell.rock));
      mat.color.set(this.stage.palette.rockColors[rIdx]);
      mat.roughness = 0.88;
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
    } else {
      // Sand stratum tint; fragile points carry subtle amber warning tint once rock above is broken
      mat.color.set(cell.isFragile && !cell.fragileCleared ? '#f5b87a' : this.stage.palette.sandColor);
      mat.roughness = 0.94;
      if (cell.isFragile && !cell.fragileCleared) {
        mat.emissive.setHex(0xb45309);
        mat.emissiveIntensity = 0.22;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }

    // Beacon visibility when scanned OR when cell is uncovered fragile sand
    const showHazard =
      (cell.scanned && cell.isFragile && !cell.fragileCleared) ||
      (cell.rock === 0 && cell.sand > 0 && cell.isFragile && !cell.fragileCleared);
    const showTreasureScan = cell.scanned && cell.hasArtifact && remaining > 0;

    if (showHazard) {
      beacon.visible = true;
      beacon.position.y = topY + 0.03;
      const bMat = beacon.material as THREE.MeshBasicMaterial;
      bMat.color.setHex(0xf97316);
      bMat.opacity = 0.9;
    } else if (showTreasureScan) {
      beacon.visible = true;
      beacon.position.y = topY + 0.03;
      const bMat = beacon.material as THREE.MeshBasicMaterial;
      bMat.color.setHex(0xfde047);
      bMat.opacity = 0.85;
    } else {
      beacon.visible = false;
    }
  }

  public setTool(tool: ExcavationTool): void {
    this.activeTool = tool;
    if (tool === 'scanner') {
      this.triggerScannerPulse();
    }
  }

  public setStudioMode(enabled: boolean): void {
    this.studioMode = enabled;
    this.renderer.toneMappingExposure = enabled ? 1.48 : 1.24;
    this.sunLight.intensity = enabled ? 2.85 : 2.35;
    this.hemiLight.intensity = enabled ? 1.35 : 1.08;
    this.goldRimLight.intensity = enabled ? 2.9 : 2.2;
  }

  public resetCamera(): void {
    this.camera.position.copy(this.defaultCamPos);
    this.controls.target.copy(this.defaultTarget);
    this.controls.update();
  }

  public triggerScannerPulse(): void {
    if (this.disposed || this.stageWon || this.stageLost) return;
    const now = performance.now();
    if (now < this.scannerCooldownEnd) return;

    this.scannerCooldownEnd = now + 1200;
    this.scannerActiveTimer = 5.5;
    this.scannerWaveTimer = 0.9;
    this.scannerWaveRing.visible = true;
    this.scannerWaveRing.scale.setScalar(0.4);
    this.scannerWaveRing.position.set(0, 0.14, 0);

    let treasuresFound = 0;
    let trapsFound = 0;
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (c.hasArtifact || (c.isFragile && !c.fragileCleared)) {
        c.scanned = true;
        if (c.hasArtifact && c.rock + c.sand > 0) treasuresFound++;
        if (c.isFragile && !c.fragileCleared) trapsFound++;
        this.syncCellVisual(i);
      }
    }

    ancientAudio.playScanner();
    this.callbacks.onFeedback({
      ar:
        trapsFound > 0
          ? `رصد الماسح ${treasuresFound} مواقع للكنز الذهبي و ${trapsFound} نقاط حساسة (استخدم الفرشاة عليها!)`
          : `رصد الماسح موقع الكنز الذهبي باللون الأصفر!`,
      en:
        trapsFound > 0
          ? `Scanner marked ${treasuresFound} artifact spots & ${trapsFound} fragile points (use Brush!).`
          : `Scanner locked onto the buried golden treasure!`,
      tone: 'info',
    });
    this.emitState();
  }

  private spawnParticles(x: number, y: number, z: number, kind: 'rock' | 'gold' | 'warn', count = 8): void {
    const mat =
      kind === 'gold'
        ? this.goldParticleMat
        : kind === 'warn'
          ? this.warnParticleMat
          : this.rockParticleMat;

    for (let i = 0; i < count; i++) {
      const slot = this.particlePool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particlePool.length;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = kind === 'gold' ? 0.72 : 0.48;
      slot.mesh.material = mat;
      slot.mesh.position.set(x + (Math.random() - 0.5) * 0.35, y, z + (Math.random() - 0.5) * 0.35);
      slot.mesh.scale.setScalar(kind === 'gold' ? 0.85 : 1.05);
      slot.mesh.visible = true;
      slot.vel.set(
        (Math.random() - 0.5) * 2.8,
        1.9 + Math.random() * 2.2,
        (Math.random() - 0.5) * 2.8
      );
    }
  }

  private applyToolAtCell(idx: number): void {
    if (this.stageWon || this.stageLost) return;
    const cell = this.cells[idx];
    const col = idx % this.gridSize;
    const row = Math.floor(idx / this.gridSize);
    const wx = -PIT_HALF + (col + 0.5) * this.cellSpan;
    const wz = -PIT_HALF + (row + 0.5) * this.cellSpan;

    // 1. SCANNER tap triggers pulse around trench
    if (this.activeTool === 'scanner') {
      this.triggerScannerPulse();
      return;
    }

    // 2. POLISH EXPOSED ARTIFACT (when cell has rock=0 && sand=0 && hasArtifact)
    if (cell.rock === 0 && cell.sand === 0) {
      if (cell.hasArtifact) {
        if (this.activeTool === 'pickaxe') {
          this.damageIntegrity(20, wx, -1.2, wz, {
            ar: 'احذر! المعول يخدش القطعة الأثرية المكشوفة — استعمل الفرشاة لتلميع الذهب!',
            en: 'Careful! Pickaxe scratches the exposed artifact — switch to Brush to polish gold!',
          });
          return;
        }
        if (cell.polish < 1) {
          const step = Math.min(1, this.stage.gridSize === 4 ? 0.35 : 0.34);
          cell.polish = Math.min(1, cell.polish + step);
          this.spawnParticles(wx, -1.15, wz, 'gold', 10);
          this.syncCellVisual(idx);
          this.recomputeMetrics(true);
          ancientAudio.playBrushGold(this.cleanPercent / 100);
          this.emitState();
          return;
        }
      }
      return;
    }

    // 3. EXCAVATING HARD ROCK LAYER
    if (cell.rock > 0) {
      if (this.activeTool === 'pickaxe') {
        cell.rock -= 1;
        this.spawnParticles(wx, -0.45, wz, 'rock', 8);
        ancientAudio.playPickaxe();
        this.syncCellVisual(idx);
        this.recomputeMetrics(true);
        this.emitState();
      } else {
        // Brush on hard rock gives gentle feedback
        ancientAudio.playBrushSand();
        this.callbacks.onFeedback({
          ar: 'هذه الطبقة صخرية صلبة — استخدم المعول لتكسيرها بسرعة!',
          en: 'Solid rock stratum — use the Pickaxe to break through!',
          tone: 'info',
        });
      }
      return;
    }

    // 4. EXCAVATING SAND / FRAGILE TRAP LAYER (rock === 0 && sand > 0)
    if (cell.isFragile && !cell.fragileCleared) {
      if (this.activeTool === 'pickaxe') {
        cell.fragileCleared = true;
        cell.sand = 0;
        this.syncCellVisual(idx);
        this.damageIntegrity(25, wx, -1.0, wz, {
          ar: 'أصبت نقطة حساسة بالمعول! (-25% سلامة) — استخدم الفرشاة عند الحفر فوق الرمل والكنز.',
          en: 'Pickaxe struck a fragile point! (-25% integrity) — use the Brush on sand & traps.',
        });
        return;
      } else {
        // Brush safely disarms fragile point & clears sand layer!
        cell.fragileCleared = true;
        cell.sand = Math.max(0, cell.sand - 1);
        this.spawnParticles(wx, -0.9, wz, 'gold', 7);
        ancientAudio.playTrapSafe();
        this.syncCellVisual(idx);
        this.recomputeMetrics(true);
        this.callbacks.onFeedback({
          ar: 'أحسنت! تم تنظيف النقطة الحساسة بالفرشاة بأمان.',
          en: 'Well done! Fragile deposit cleared safely with the Brush.',
          tone: 'good',
        });
        this.emitState();
        return;
      }
    }

    // Normal sand stratum
    cell.sand = Math.max(0, cell.sand - 1);
    if (this.activeTool === 'pickaxe') {
      this.spawnParticles(wx, -0.8, wz, 'rock', 6);
      ancientAudio.playPickaxe();
    } else {
      this.spawnParticles(wx, -0.9, wz, 'gold', 5);
      ancientAudio.playBrushSand();
    }
    this.syncCellVisual(idx);
    this.recomputeMetrics(true);
    this.emitState();
  }

  private damageIntegrity(amount: number, x: number, y: number, z: number, msg: {ar: string; en: string}): void {
    this.integrity = Math.max(0, this.integrity - amount);
    this.shakeTimer = 0.28;
    this.hitFlashTimer = 0.35;
    this.spawnParticles(x, y, z, 'warn', 10);
    ancientAudio.playFragileWarning();
    this.callbacks.onFeedback({...msg, tone: 'warn'});
    this.recomputeMetrics(false);
    this.emitState();
    if (this.integrity <= 0 && !this.stageLost) {
      this.stageLost = true;
      this.callbacks.onIntegrityDepleted();
    }
  }

  private recomputeMetrics(allowWinTrigger: boolean): void {
    let artCellsCleared = 0;
    let totalArtDigSteps = 0;
    let doneArtDigSteps = 0;
    let polishSum = 0;
    let artCellCount = 0;

    const perCellDepth = this.stage.rockLayers + this.stage.sandLayers;

    for (const c of this.cells) {
      if (c.hasArtifact) {
        artCellCount++;
        const done = Math.max(0, perCellDepth - (c.rock + c.sand));
        totalArtDigSteps += perCellDepth;
        doneArtDigSteps += done;
        if (c.rock === 0 && c.sand === 0) artCellsCleared++;
        polishSum += c.polish;
      }
    }

    const digRatio = totalArtDigSteps > 0 ? doneArtDigSteps / totalArtDigSteps : 1;
    const polishRatio = artCellCount > 0 ? polishSum / artCellCount : 1;

    // 55% uncovering the treasure + 45% polishing the gold to 100%
    const nextPct = Math.min(100, Math.round(digRatio * 55 + polishRatio * 45));
    this.cleanPercent = nextPct;

    if (!this.artifactExposed && artCellsCleared >= 2) {
      this.artifactExposed = true;
      ancientAudio.playTreasureReveal();
      this.callbacks.onFeedback({
        ar: 'ظهر الكنز! بدّل الآن إلى الفرشاة لتلميع الذهب حتى 100% ✨',
        en: 'Treasure exposed! Switch to Brush to polish the gold to 100% ✨',
        tone: 'gold',
      });
    }

    // Lift artifact steadily as it gets uncovered and polished
    this.artifactTargetY = -1.42 + digRatio * 0.42 + polishRatio * 0.78;

    if (allowWinTrigger && !this.stageWon && nextPct >= 100) {
      this.stageWon = true;
      this.artifactTargetY = -0.05;
      this.spawnParticles(this.artifactCenterX, 0.35, this.artifactCenterZ, 'gold', 24);
      ancientAudio.playStageWin();
      this.callbacks.onStageComplete(this.integrity);
    }
  }

  private emitState(): void {
    let cellsRemainingRock = 0;
    let fragileRemaining = 0;
    for (const c of this.cells) {
      if (c.rock > 0) cellsRemainingRock++;
      if (c.isFragile && !c.fragileCleared) fragileRemaining++;
    }
    this.callbacks.onStateChange({
      cleanPercent: this.cleanPercent,
      integrity: this.integrity,
      artifactExposed: this.artifactExposed,
      scannerCooldownMs: Math.max(0, this.scannerCooldownEnd - performance.now()),
      cellsRemainingRock,
      fragileRemaining,
    });
  }

  private raycastPointer(clientX: number, clientY: number): {cellIndex: number; hitArtifact: boolean} {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return {cellIndex: -1, hitArtifact: false};
    this.pointerVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerVec, this.camera);

    const hits = this.raycaster.intersectObjects(this.interactiveTargets, true);
    if (hits.length === 0) return {cellIndex: -1, hitArtifact: false};

    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (typeof obj.userData.cellIndex === 'number') {
          return {cellIndex: obj.userData.cellIndex, hitArtifact: false};
        }
        if (obj.userData.isArtifact) {
          return {cellIndex: -1, hitArtifact: true};
        }
        obj = obj.parent;
      }
    }
    return {cellIndex: -1, hitArtifact: false};
  }

  private handlePointerDown = (ev: PointerEvent) => {
    this.downPos.x = ev.clientX;
    this.downPos.y = ev.clientY;
  };

  private handlePointerMove = (ev: PointerEvent) => {
    if (this.disposed || this.stageWon || this.stageLost || ev.pointerType === 'touch') return;
    const res = this.raycastPointer(ev.clientX, ev.clientY);
    if (res.cellIndex >= 0) {
      const c = this.cells[res.cellIndex];
      const col = res.cellIndex % this.gridSize;
      const row = Math.floor(res.cellIndex / this.gridSize);
      const wx = -PIT_HALF + (col + 0.5) * this.cellSpan;
      const wz = -PIT_HALF + (row + 0.5) * this.cellSpan;
      const maxStrata = this.stage.rockLayers + this.stage.sandLayers;
      const topY = c.rock + c.sand > 0 ? -1.5 + ((c.rock + c.sand) / maxStrata) * 1.48 + 0.04 : -1.48;
      this.hoverRing.position.set(wx, topY, wz);
      this.hoverRing.visible = true;
    } else {
      this.hoverRing.visible = false;
    }
  };

  private handlePointerUp = (ev: PointerEvent) => {
    if (this.disposed || this.stageWon || this.stageLost) return;
    const dist = Math.hypot(ev.clientX - this.downPos.x, ev.clientY - this.downPos.y);
    // Ignore drag-to-orbit gestures (>12px)
    if (dist > 12) return;

    const res = this.raycastPointer(ev.clientX, ev.clientY);
    if (res.cellIndex >= 0) {
      this.applyToolAtCell(res.cellIndex);
      return;
    }
    if (res.hitArtifact) {
      // Find first unpolished artifact cell that is uncovered and polish it!
      const targetIdx = this.cells.findIndex(
        (c) => c.hasArtifact && c.rock === 0 && c.sand === 0 && c.polish < 1
      );
      if (targetIdx >= 0) {
        this.applyToolAtCell(targetIdx);
      } else if (this.activeTool === 'scanner') {
        this.triggerScannerPulse();
      }
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 260);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleVisibilityChange = () => {
    if (!document.hidden && !this.disposed) {
      this.lastTime = performance.now();
    }
  };

  private handleContextLost = (ev: Event) => {
    ev.preventDefault();
  };

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      this.frameId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      // Smoothly lift & spin showcase artifact
      this.artifactGroup.position.y += (this.artifactTargetY - this.artifactGroup.position.y) * Math.min(1, dt * 6);
      if (this.stageWon || this.artifactExposed) {
        this.artifactGroup.rotation.y += dt * (this.stageWon ? 1.35 : 0.42);
      }

      // Scanner wave expansion
      if (this.scannerWaveTimer > 0) {
        this.scannerWaveTimer = Math.max(0, this.scannerWaveTimer - dt);
        const progress = 1 - this.scannerWaveTimer / 0.9;
        this.scannerWaveRing.scale.setScalar(0.5 + progress * 8.5);
        (this.scannerWaveRing.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.9;
        if (this.scannerWaveTimer <= 0) {
          this.scannerWaveRing.visible = false;
        }
      }

      // Auto-expire scan highlights cleanly after 5.5s
      if (this.scannerActiveTimer > 0) {
        this.scannerActiveTimer = Math.max(0, this.scannerActiveTimer - dt);
        if (this.scannerActiveTimer <= 0) {
          for (let i = 0; i < this.cells.length; i++) {
            if (this.cells[i].scanned) {
              this.cells[i].scanned = false;
              this.syncCellVisual(i);
            }
          }
        }
      }

      // Pooled particle physics
      for (const slot of this.particlePool) {
        if (!slot.active) continue;
        slot.life += dt;
        if (slot.life >= slot.maxLife) {
          slot.active = false;
          slot.mesh.visible = false;
          continue;
        }
        slot.vel.y -= 7.5 * dt;
        slot.mesh.position.addScaledVector(slot.vel, dt);
        slot.mesh.rotation.x += dt * 5;
        slot.mesh.rotation.y += dt * 6;
        const remain = 1 - slot.life / slot.maxLife;
        slot.mesh.scale.setScalar(Math.max(0.05, remain * 0.95));
      }

      // Gentle camera micro-shake on fragile strike
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        this.baseCameraPos.copy(this.camera.position);
        this.baseTargetPos.copy(this.controls.target);
        const amp = (this.shakeTimer / 0.28) * 0.08;
        this.camera.position.x += (Math.random() - 0.5) * amp;
        this.camera.position.y += (Math.random() - 0.5) * amp;
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.camera.position.copy(this.baseCameraPos);
        this.controls.target.copy(this.baseTargetPos);
      } else {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
      }

      // Gold rim light warm pulse on hit/win
      if (this.hitFlashTimer > 0) {
        this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
        this.goldRimLight.color.setHex(this.hitFlashTimer > 0.05 ? 0xef4444 : 0xffcf56);
      }
    };

    this.lastTime = performance.now();
    this.frameId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.controls.dispose();

    // Dispose all tracked textures, geometries & materials cleanly
    for (const d of this.disposables) {
      d.dispose();
    }
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m) {
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            m.dispose();
          }
        }
      }
    });

    this.pmremTex?.dispose();
    this.skyTex?.dispose();
    this.renderer.dispose();
    if (canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  }
}
