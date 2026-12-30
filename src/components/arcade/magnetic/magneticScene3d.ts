import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {PLANET_THEME_MAP} from './magneticTypes';
import type {MagneticPlanet, PlanetTheme, ShipState} from './magneticTypes';

const PLANET_POOL_SIZE = 10;
const TRAIL_COUNT = 34;
const PARTICLE_POOL_SIZE = 140;
const AIM_DOT_COUNT = 12;
const STAR_COUNT_FAR = 750;
const STAR_COUNT_NEAR = 280;
const DEBRIS_COUNT = 26;

interface ParticleSlot {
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
  baseScale: number;
  color: THREE.Color;
}

interface TrailSlot {
  x: number;
  y: number;
  z: number;
  alpha: number;
  golden: boolean;
}

interface PlanetVisualSlot {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  poleSpire: THREE.Mesh;
  poleMat: THREE.MeshBasicMaterial;
  equatorRing: THREE.Mesh;
  equatorMat: THREE.MeshStandardMaterial;
  orbitRing: THREE.Mesh;
  orbitMat: THREE.MeshBasicMaterial;
  captureHalo: THREE.Mesh;
  captureMat: THREE.MeshBasicMaterial;
  beaconRing: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  currentTheme: PlanetTheme | null;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null) ||
      (probe.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(renderer);
  } catch {
    return false;
  }
}

function createPlanetTexture(theme: PlanetTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const palette = PLANET_THEME_MAP[theme];

  if (ctx) {
    const baseCol = new THREE.Color(palette.primaryHex);
    const secCol = new THREE.Color(palette.secondaryHex);

    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, `#${secCol.clone().multiplyScalar(0.58).getHexString()}`);
    grad.addColorStop(0.5, `#${baseCol.clone().multiplyScalar(0.72).getHexString()}`);
    grad.addColorStop(1, `#${secCol.clone().multiplyScalar(0.5).getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Subtle glowing magnetic latitude bands & craters
    for (let i = 0; i < 8; i++) {
      const y = 12 + i * 15;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255,255,255,0.15)`
          : `rgba(${Math.round(baseCol.r * 255)},${Math.round(baseCol.g * 255)},${Math.round(baseCol.b * 255)},0.28)`;
      ctx.fillRect(0, y, 256, 4 + (i % 3));
    }

    // Circuit-like magnetic energy veins
    ctx.strokeStyle = `rgba(255,255,255,0.38)`;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const x = (i * 23) % 256;
      const y = 18 + ((i * 37) % 92);
      ctx.beginPath();
      ctx.arc(x, y, 5 + (i % 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createNebulaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    const drawGlow = (cx: number, cy: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    };

    drawGlow(180, 210, 200, 'rgba(56, 189, 248, 0.44)');
    drawGlow(330, 280, 220, 'rgba(168, 85, 247, 0.40)');
    drawGlow(250, 340, 150, 'rgba(250, 204, 21, 0.26)');
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MagneticSlingEngine {
  public readonly isSoftwareGl: boolean;
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private resizeObserver: ResizeObserver | null = null;
  private disposables: Array<{dispose: () => void}> = [];

  // Lighting
  private shipLight: THREE.PointLight;

  // Ship visual group
  private shipGroup: THREE.Group;
  private shipAuraMesh: THREE.Mesh;
  private shipAuraMat: THREE.MeshBasicMaterial;
  private shipNoseTipMat: THREE.MeshBasicMaterial;
  private thrusterCoreMat: THREE.MeshBasicMaterial;

  // Background parallax
  private farStars: THREE.Points;
  private farStarPos: Float32Array;
  private nearStars: THREE.Points;
  private nearStarPos: Float32Array;
  private nebulaMeshA: THREE.Mesh;
  private nebulaMeshB: THREE.Mesh;
  private debrisMesh: THREE.InstancedMesh;
  private debrisData: Array<{x: number; y: number; z: number; rx: number; ry: number; s: number}> = [];

  // Pooled entities
  private planetSlots: PlanetVisualSlot[] = [];
  private planetTextures: Record<PlanetTheme, THREE.CanvasTexture>;

  private trailMesh: THREE.InstancedMesh;
  private trailSlots: TrailSlot[] = [];
  private trailHead = 0;
  private trailAccum = 0;

  private particleMesh: THREE.InstancedMesh;
  private particleSlots: ParticleSlot[] = [];

  private aimMesh: THREE.InstancedMesh;

  // Scratch objects (zero GC)
  private dummy = new THREE.Object3D();
  private tmpColor = new THREE.Color();
  private camX = 4;
  private camY = 0;
  private camFov = 52;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private contextLost = false;
  private onContextLostCb?: () => void;

  constructor(container: HTMLElement, onContextLost?: () => void) {
    this.container = container;
    this.onContextLostCb = onContextLost;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(300, container.clientWidth || 640);
    const height = Math.max(240, container.clientHeight || 480);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.34;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1538);
    this.scene.fog = new THREE.FogExp2(0x0b1538, 0.0052);

    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.5, 220);
    this.camera.position.set(4, 1.8, 25);
    this.camera.lookAt(4, 0, 0);

    // Environment reflections
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback without PMREM if unsupported
    }

    // Lighting
    const hemi = new THREE.HemisphereLight(0xa5dcff, 0x16224b, 1.05);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5de, 1.65);
    keyLight.position.set(14, 18, 22);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rimLight.position.set(-14, -10, -8);
    this.scene.add(rimLight);

    this.shipLight = new THREE.PointLight(0x22d3ee, 2.8, 18, 1.5);
    this.scene.add(this.shipLight);

    // Post-processing (skip cleanly on software WebGL)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.78,
        0.38,
        0.65
      );
      this.composer.addPass(this.bloomPass);
    }

    // Planet textures
    this.planetTextures = {
      cyan: createPlanetTexture('cyan'),
      violet: createPlanetTexture('violet'),
      blue: createPlanetTexture('blue'),
      gold: createPlanetTexture('gold'),
      magenta: createPlanetTexture('magenta'),
    };
    Object.values(this.planetTextures).forEach((t) => this.disposables.push(t));

    // Build Starfield + Nebulae + Debris
    const farBuilt = this.createStarfield(STAR_COUNT_FAR, -48, -20, 0.19);
    this.farStars = farBuilt.points;
    this.farStarPos = farBuilt.positions;
    this.scene.add(this.farStars);

    const nearBuilt = this.createStarfield(STAR_COUNT_NEAR, -20, -6, 0.28);
    this.nearStars = nearBuilt.points;
    this.nearStarPos = nearBuilt.positions;
    this.scene.add(this.nearStars);

    const nebTex = createNebulaTexture();
    this.disposables.push(nebTex);
    const nebGeo = new THREE.PlaneGeometry(54, 54);
    const nebMat = new THREE.MeshBasicMaterial({
      map: nebTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.disposables.push(nebGeo, nebMat);
    this.nebulaMeshA = new THREE.Mesh(nebGeo, nebMat);
    this.nebulaMeshA.position.set(10, 4, -34);
    this.nebulaMeshB = new THREE.Mesh(nebGeo, nebMat);
    this.nebulaMeshB.position.set(58, -5, -38);
    this.nebulaMeshB.rotation.z = 1.4;
    this.scene.add(this.nebulaMeshA, this.nebulaMeshB);

    const debGeo = new THREE.OctahedronGeometry(0.45, 0);
    const debMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.6,
      roughness: 0.45,
    });
    this.disposables.push(debGeo, debMat);
    this.debrisMesh = new THREE.InstancedMesh(debGeo, debMat, DEBRIS_COUNT);
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      this.debrisData.push({
        x: -20 + Math.random() * 90,
        y: (Math.random() - 0.5) * 28,
        z: -15 - Math.random() * 10,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        s: 0.4 + Math.random() * 0.9,
      });
    }
    this.scene.add(this.debrisMesh);

    // Build Composite Spacecraft (8 parts)
    const shipBuilt = this.createSpacecraftGroup();
    this.shipGroup = shipBuilt.group;
    this.shipAuraMesh = shipBuilt.auraMesh;
    this.shipAuraMat = shipBuilt.auraMat;
    this.shipNoseTipMat = shipBuilt.noseTipMat;
    this.thrusterCoreMat = shipBuilt.thrusterMat;
    this.scene.add(this.shipGroup);

    // Build Planet Pool
    this.initPlanetPool();

    // Build Speed Trail Pool
    const trailGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.disposables.push(trailGeo, trailMat);
    this.trailMesh = new THREE.InstancedMesh(trailGeo, trailMat, TRAIL_COUNT);
    this.trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      this.trailSlots.push({x: 0, y: 0, z: 0, alpha: 0, golden: false});
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.trailMesh.setMatrixAt(i, this.dummy.matrix);
      this.trailMesh.setColorAt(i, new THREE.Color(0x22d3ee));
    }
    this.scene.add(this.trailMesh);

    // Build Particle Pool
    const partGeo = new THREE.TetrahedronGeometry(0.22, 0);
    const partMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.disposables.push(partGeo, partMat);
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particleSlots.push({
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
        maxLife: 1,
        baseScale: 1,
        color: new THREE.Color(0x22d3ee),
      });
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, new THREE.Color(0x22d3ee));
    }
    this.scene.add(this.particleMesh);

    // Build Tangential Launch Aim Guide Pool (12 glowing forward chevrons)
    const aimGeo = new THREE.ConeGeometry(0.16, 0.48, 6);
    aimGeo.rotateZ(-Math.PI / 2);
    const aimMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.disposables.push(aimGeo, aimMat);
    this.aimMesh = new THREE.InstancedMesh(aimGeo, aimMat, AIM_DOT_COUNT);
    this.aimMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < AIM_DOT_COUNT; i++) {
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.aimMesh.setMatrixAt(i, this.dummy.matrix);
      this.aimMesh.setColorAt(i, new THREE.Color(0x22d3ee));
    }
    this.scene.add(this.aimMesh);

    // Resize Observer
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    // WebGL Context Loss
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCb?.();
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.handleResize();
  };

  public handleResize(): void {
    if (!this.container || this.contextLost) return;
    const width = Math.max(300, this.container.clientWidth || 640);
    const height = Math.max(240, this.container.clientHeight || 480);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(width, height);
    }
  }

  private createStarfield(
    count: number,
    zMin: number,
    zMax: number,
    size: number
  ): {points: THREE.Points; positions: Float32Array} {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0xe0f2fe),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xc084fc),
      new THREE.Color(0xfef08a),
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = -40 + Math.random() * 140;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 64;
      positions[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });
    this.disposables.push(geo, mat);
    return {points: new THREE.Points(geo, mat), positions};
  }

  private createSpacecraftGroup() {
    const group = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.22,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 1.4,
      metalness: 0.4,
      roughness: 0.25,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      metalness: 0.2,
      roughness: 0.08,
    });
    const thrusterMat = new THREE.MeshBasicMaterial({color: 0x38bdf8});

    // 1. Central fuselage (rotated along +X nose)
    const bodyGeo = new THREE.ConeGeometry(0.32, 1.55, 8);
    bodyGeo.rotateZ(-Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, hullMat);
    group.add(bodyMesh);

    // 2. Dorsal ridge
    const spineGeo = new THREE.BoxGeometry(0.85, 0.14, 0.18);
    const spineMesh = new THREE.Mesh(spineGeo, trimMat);
    spineMesh.position.set(-0.1, 0.16, 0);
    group.add(spineMesh);

    // 3. Cockpit canopy
    const canopyGeo = new THREE.SphereGeometry(0.19, 12, 10);
    canopyGeo.scale(1.65, 0.72, 0.82);
    const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
    canopyMesh.position.set(0.16, 0.15, 0);
    group.add(canopyMesh);

    // 4 & 5. Swept delta wings (extruded wing shape)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.28, 0);
    wingShape.lineTo(-0.55, 0.92);
    wingShape.lineTo(-0.72, 0.82);
    wingShape.lineTo(-0.48, 0.08);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    wingGeo.rotateX(Math.PI / 2);

    const wingLeft = new THREE.Mesh(wingGeo, hullMat);
    wingLeft.position.set(0, 0.02, 0);
    const wingRight = new THREE.Mesh(wingGeo, hullMat);
    wingRight.scale.z = -1;
    wingRight.position.set(0, 0.02, 0);
    group.add(wingLeft, wingRight);

    // 6. Wingtip neon rails
    const railGeo = new THREE.BoxGeometry(0.45, 0.04, 0.06);
    const railL = new THREE.Mesh(railGeo, trimMat);
    railL.position.set(-0.56, 0, 0.84);
    const railR = new THREE.Mesh(railGeo, trimMat);
    railR.position.set(-0.56, 0, -0.84);
    group.add(railL, railR);

    // 7. Twin aft thrusters
    const nozzleGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.28, 10);
    nozzleGeo.rotateZ(Math.PI / 2);
    const nozL = new THREE.Mesh(nozzleGeo, hullMat);
    nozL.position.set(-0.76, -0.02, 0.22);
    const nozR = new THREE.Mesh(nozzleGeo, hullMat);
    nozR.position.set(-0.76, -0.02, -0.22);

    const coreGeo = new THREE.SphereGeometry(0.1, 8, 8);
    const coreL = new THREE.Mesh(coreGeo, thrusterMat);
    coreL.position.set(-0.89, -0.02, 0.22);
    const coreR = new THREE.Mesh(coreGeo, thrusterMat);
    coreR.position.set(-0.89, -0.02, -0.22);
    group.add(nozL, nozR, coreL, coreR);

    // 8. Subtle nose heading indicator tip + Golden Super Slingshot Aura
    const tipGeo = new THREE.ConeGeometry(0.08, 0.34, 6);
    tipGeo.rotateZ(-Math.PI / 2);
    const noseTipMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.75,
    });
    const tipMesh = new THREE.Mesh(tipGeo, noseTipMat);
    tipMesh.position.set(1.06, 0, 0);
    group.add(tipMesh);

    const auraGeo = new THREE.IcosahedronGeometry(1.12, 1);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      wireframe: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    group.add(auraMesh);

    this.disposables.push(
      hullMat,
      trimMat,
      canopyMat,
      thrusterMat,
      bodyGeo,
      spineGeo,
      canopyGeo,
      wingGeo,
      railGeo,
      nozzleGeo,
      coreGeo,
      tipGeo,
      noseTipMat,
      auraGeo,
      auraMat
    );

    return {group, auraMesh, auraMat, noseTipMat, thrusterMat};
  }

  private initPlanetPool(): void {
    const sphereGeo = new THREE.SphereGeometry(1, 24, 20);
    const spireGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.9, 8);
    const eqGeo = new THREE.TorusGeometry(1.48, 0.055, 8, 36);
    const orbGeo = new THREE.TorusGeometry(1, 0.038, 8, 48);
    const capGeo = new THREE.RingGeometry(0.96, 1.0, 48);
    const beaconGeo = new THREE.RingGeometry(1.04, 1.12, 36);

    this.disposables.push(sphereGeo, spireGeo, eqGeo, orbGeo, capGeo, beaconGeo);

    for (let i = 0; i < PLANET_POOL_SIZE; i++) {
      const group = new THREE.Group();

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.planetTextures.cyan,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.64,
        metalness: 0.3,
        roughness: 0.38,
      });
      const coreMesh = new THREE.Mesh(sphereGeo, coreMat);
      group.add(coreMesh);

      const poleMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.78,
      });
      const poleSpire = new THREE.Mesh(spireGeo, poleMat);
      group.add(poleSpire);

      const equatorMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.8,
        metalness: 0.8,
        roughness: 0.25,
      });
      const equatorRing = new THREE.Mesh(eqGeo, equatorMat);
      equatorRing.rotation.x = Math.PI / 2.2;
      group.add(equatorRing);

      const orbitMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.55,
      });
      const orbitRing = new THREE.Mesh(orbGeo, orbitMat);
      group.add(orbitRing);

      const captureMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      });
      const captureHalo = new THREE.Mesh(capGeo, captureMat);
      group.add(captureHalo);

      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const beaconRing = new THREE.Mesh(beaconGeo, beaconMat);
      group.add(beaconRing);

      this.disposables.push(
        coreMat,
        poleMat,
        equatorMat,
        orbitMat,
        captureMat,
        beaconMat
      );

      group.visible = false;
      this.scene.add(group);
      this.planetSlots.push({
        group,
        coreMesh,
        coreMat,
        poleSpire,
        poleMat,
        equatorRing,
        equatorMat,
        orbitRing,
        orbitMat,
        captureHalo,
        captureMat,
        beaconRing,
        beaconMat,
        currentTheme: null,
      });
    }
  }

  public triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed: number,
    scale = 1
  ): void {
    let spawned = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE && spawned < count; i++) {
      const p = this.particleSlots[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI;
        const v = speed * (0.45 + Math.random() * 0.85);
        p.vx = Math.cos(theta) * Math.cos(phi) * v;
        p.vy = Math.sin(theta) * Math.cos(phi) * v;
        p.vz = Math.sin(phi) * v;
        p.rx = Math.random() * 6;
        p.ry = Math.random() * 6;
        p.maxLife = 0.35 + Math.random() * 0.45;
        p.life = p.maxLife;
        p.baseScale = scale * (0.65 + Math.random() * 0.75);
        p.color.setHex(colorHex);
        spawned++;
      }
    }
  }

  public resetTrails(): void {
    for (let i = 0; i < TRAIL_COUNT; i++) {
      this.trailSlots[i].alpha = 0;
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.trailMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.trailMesh.instanceMatrix.needsUpdate = true;
  }

  public snapCamera(shipX: number, shipY: number): void {
    this.camX = shipX + 4.8;
    this.camY = shipY * 0.45;
    this.camFov = 52;
  }

  public updateAndRender(
    dt: number,
    elapsed: number,
    ship: ShipState,
    planets: MagneticPlanet[],
    nextTargetId: number | null,
    isMenuPreview: boolean
  ): void {
    if (this.contextLost) return;

    // 1. Update parallax stars relative to camera
    const wrapStars = (positions: Float32Array, count: number, minSpan: number) => {
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        if (positions[ix] < this.camX - 70) {
          positions[ix] += 140;
        } else if (positions[ix] > this.camX + 70) {
          positions[ix] -= 140;
        }
        if (positions[ix + 1] < this.camY - minSpan) {
          positions[ix + 1] += minSpan * 2;
        } else if (positions[ix + 1] > this.camY + minSpan) {
          positions[ix + 1] -= minSpan * 2;
        }
      }
    };
    wrapStars(this.farStarPos, STAR_COUNT_FAR, 32);
    wrapStars(this.nearStarPos, STAR_COUNT_NEAR, 32);
    this.farStars.geometry.attributes.position.needsUpdate = true;
    this.nearStars.geometry.attributes.position.needsUpdate = true;

    // Nebulae wrap gently behind camera
    if (this.nebulaMeshA.position.x < this.camX - 48) {
      this.nebulaMeshA.position.x += 96;
    }
    if (this.nebulaMeshB.position.x < this.camX - 48) {
      this.nebulaMeshB.position.x += 96;
    }
    this.nebulaMeshA.rotation.z += dt * 0.03;
    this.nebulaMeshB.rotation.z -= dt * 0.025;

    // Background 3D Debris
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      const d = this.debrisData[i];
      if (d.x < this.camX - 45) d.x += 90;
      if (d.x > this.camX + 45) d.x -= 90;
      d.rx += dt * 0.7;
      d.ry += dt * 0.5;
      this.dummy.position.set(d.x, d.y, d.z);
      this.dummy.rotation.set(d.rx, d.ry, 0);
      this.dummy.scale.setScalar(d.s);
      this.dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.debrisMesh.instanceMatrix.needsUpdate = true;

    // 2. Sync Spacecraft visual
    this.shipGroup.visible = ship.alive;
    if (ship.alive) {
      this.shipGroup.position.set(ship.x, ship.y, ship.z);
      this.shipGroup.rotation.set(ship.bankAngle, 0, ship.heading);

      const hasGold = ship.goldenAuraTimer > 0;
      this.shipAuraMat.opacity = hasGold
        ? Math.min(0.65, ship.goldenAuraTimer * 0.6 + 0.25)
        : 0;
      this.shipAuraMesh.rotation.y += dt * 4.5;
      this.shipAuraMesh.rotation.x += dt * 2.8;

      this.thrusterCoreMat.color.setHex(hasGold ? 0xfacc15 : ship.capturedPlanetId !== null ? 0xe879f9 : 0x38bdf8);
      this.shipNoseTipMat.color.setHex(hasGold ? 0xfacc15 : 0x67e8f9);
      this.shipLight.position.set(ship.x, ship.y, ship.z + 1.5);
      this.shipLight.color.setHex(hasGold ? 0xfacc15 : 0x22d3ee);
      this.shipLight.intensity = hasGold ? 4.0 : 2.3;

      // Push speed trail segment
      this.trailAccum += dt;
      if (this.trailAccum >= 0.018) {
        this.trailAccum = 0;
        const slot = this.trailSlots[this.trailHead];
        slot.x = ship.x - Math.cos(ship.heading) * 0.72;
        slot.y = ship.y - Math.sin(ship.heading) * 0.72;
        slot.z = ship.z;
        slot.alpha = 1.0;
        slot.golden = hasGold || ship.orbitCharge > 0.75;
        this.trailHead = (this.trailHead + 1) % TRAIL_COUNT;
      }
    } else {
      this.shipLight.intensity = Math.max(0, this.shipLight.intensity - dt * 8);
    }

    // Update trail instances
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const s = this.trailSlots[i];
      if (s.alpha > 0.01) {
        s.alpha = Math.max(0, s.alpha - dt * 2.3);
        const rad = 0.25 + s.alpha * (s.golden ? 1.15 : 0.72);
        this.dummy.position.set(s.x, s.y, s.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(rad * s.alpha);
        this.dummy.updateMatrix();
        this.trailMesh.setMatrixAt(i, this.dummy.matrix);
        this.tmpColor.setHex(s.golden ? 0xfacc15 : s.alpha > 0.55 ? 0x22d3ee : 0xa855f7);
        this.trailMesh.setColorAt(i, this.tmpColor);
      } else {
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.trailMesh.setMatrixAt(i, this.dummy.matrix);
      }
    }
    this.trailMesh.instanceMatrix.needsUpdate = true;
    if (this.trailMesh.instanceColor) {
      this.trailMesh.instanceColor.needsUpdate = true;
    }

    // 2b. Sync Visual Tangential Launch Aim Guide while Orbiting
    const showAim = !isMenuPreview && ship.alive && ship.capturedPlanetId !== null;
    if (showAim) {
      const tx = Math.cos(ship.heading);
      const ty = Math.sin(ship.heading);
      let isAligned = false;
      if (nextTargetId !== null) {
        for (let i = 0; i < planets.length; i++) {
          if (planets[i].id === nextTargetId) {
            const dx = planets[i].x - ship.x;
            const dy = planets[i].y - ship.y;
            const dist = Math.hypot(dx, dy) || 1;
            if ((tx * dx + ty * dy) / dist >= 0.88) {
              isAligned = true;
            }
            break;
          }
        }
      }

      const flowOffset = (elapsed * 4.5) % 1;
      for (let i = 0; i < AIM_DOT_COUNT; i++) {
        const t = i + flowOffset;
        const distAhead = 1.45 + t * 0.72;
        const fade = Math.max(0.2, 1 - i / AIM_DOT_COUNT);
        const s = (isAligned ? 1.15 : 0.85) * fade;
        this.dummy.position.set(ship.x + tx * distAhead, ship.y + ty * distAhead, ship.z);
        this.dummy.rotation.set(0, 0, ship.heading);
        this.dummy.scale.set(s, s, s);
        this.dummy.updateMatrix();
        this.aimMesh.setMatrixAt(i, this.dummy.matrix);
        this.tmpColor.setHex(isAligned ? 0xfacc15 : 0x22d3ee);
        this.aimMesh.setColorAt(i, this.tmpColor);
      }
    } else {
      for (let i = 0; i < AIM_DOT_COUNT; i++) {
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.aimMesh.setMatrixAt(i, this.dummy.matrix);
      }
    }
    this.aimMesh.instanceMatrix.needsUpdate = true;
    if (this.aimMesh.instanceColor) {
      this.aimMesh.instanceColor.needsUpdate = true;
    }

    // 3. Sync Pooled Magnetic Planets
    let slotIdx = 0;
    for (let i = 0; i < planets.length && slotIdx < PLANET_POOL_SIZE; i++) {
      const p = planets[i];
      if (p.x < this.camX - 24 || p.x > this.camX + 44) continue;

      const slot = this.planetSlots[slotIdx++];
      slot.group.visible = true;
      slot.group.position.set(p.x, p.y, p.z);

      const themeCols = PLANET_THEME_MAP[p.theme];
      if (slot.currentTheme !== p.theme) {
        slot.currentTheme = p.theme;
        slot.coreMat.map = this.planetTextures[p.theme];
        slot.coreMat.emissive.setHex(themeCols.secondaryHex);
        slot.coreMat.needsUpdate = true;
        slot.poleMat.color.setHex(themeCols.primaryHex);
        slot.equatorMat.emissive.setHex(themeCols.primaryHex);
        slot.orbitMat.color.setHex(themeCols.primaryHex);
        slot.captureMat.color.setHex(themeCols.secondaryHex);
      }

      slot.coreMesh.scale.setScalar(p.coreRadius);
      slot.coreMesh.rotation.y = elapsed * p.spinSpeed;
      slot.coreMesh.rotation.x = p.tiltX;

      slot.poleSpire.scale.setScalar(p.coreRadius);
      slot.poleSpire.rotation.z = p.tiltZ;

      slot.equatorRing.scale.setScalar(p.coreRadius);
      slot.equatorRing.rotation.z = elapsed * 0.55;

      const isCaptured = ship.capturedPlanetId === p.id;
      const isNextTarget = nextTargetId === p.id;

      slot.orbitRing.scale.setScalar(p.orbitRadius);
      slot.orbitRing.rotation.x = isCaptured ? Math.sin(elapsed * 3) * 0.14 : 0;
      slot.orbitMat.opacity = isCaptured
        ? 0.92
        : p.scored
          ? 0.25
          : 0.52;
      if (isCaptured && ship.orbitCharge > 0.65) {
        slot.orbitMat.color.setHex(0xfacc15);
      } else {
        slot.orbitMat.color.setHex(themeCols.primaryHex);
      }

      const pulse = 1 + Math.sin(elapsed * 3.8 + p.id) * 0.035;
      slot.captureHalo.scale.setScalar(p.captureRadius * pulse);
      slot.captureMat.opacity = isCaptured
        ? 0.36
        : isNextTarget
          ? 0.26 + Math.sin(elapsed * 5) * 0.08
          : 0.12;

      if (isNextTarget && !isCaptured) {
        slot.beaconRing.visible = true;
        const bPulse = p.captureRadius * (0.98 + ((elapsed * 0.9) % 0.22));
        slot.beaconRing.scale.setScalar(bPulse);
        slot.beaconMat.opacity = Math.max(0, 0.55 - ((elapsed * 0.9) % 0.22) * 2.4);
      } else {
        slot.beaconRing.visible = false;
      }
    }

    for (let i = slotIdx; i < PLANET_POOL_SIZE; i++) {
      this.planetSlots[i].group.visible = false;
    }

    // 4. Update Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particleSlots[i];
      if (!p.active) {
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += dt * 7;
      p.ry += dt * 5;
      const t = p.life / p.maxLife;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.rx, p.ry, 0);
      this.dummy.scale.setScalar(p.baseScale * t);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }

    // 5. Smooth Damped Cinematic Camera
    const targetCamX = isMenuPreview ? ship.x + 2.5 : ship.x + 5.2;
    const targetCamY = isMenuPreview ? Math.sin(elapsed * 0.4) * 1.4 : ship.y * 0.52;
    this.camX = THREE.MathUtils.damp(this.camX, targetCamX, 5.2, dt);
    this.camY = THREE.MathUtils.damp(this.camY, targetCamY, 4.4, dt);

    const speedRatio = Math.max(0, Math.min(1, (ship.speed - 11) / 14));
    const targetFov = isMenuPreview
      ? 50
      : 51 + speedRatio * 7.5 + (ship.goldenAuraTimer > 0 ? 3.5 : 0);
    this.camFov = THREE.MathUtils.damp(this.camFov, targetFov, 4.5, dt);
    if (Math.abs(this.camera.fov - this.camFov) > 0.05) {
      this.camera.fov = this.camFov;
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = Math.min(1, this.shakeTimer * 4);
      shakeX = (Math.random() - 0.5) * this.shakeIntensity * decay;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * decay;
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(
      this.camX + shakeX,
      this.camY + 1.8 + shakeY,
      isMenuPreview ? 21 : 25.5 + speedRatio * 2.2
    );
    this.camera.lookAt(this.camX + 1.2, this.camY, 0);

    // 6. Render frame
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext | WebGLRenderingContext;
    if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync((gl as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.contextLost) return;
        const status = sync
          ? (gl as WebGL2RenderingContext).clientWaitSync(sync, 0, 0)
          : (gl as WebGL2RenderingContext).ALREADY_SIGNALED;
        if (status === (gl as WebGL2RenderingContext).TIMEOUT_EXPIRED) {
          requestAnimationFrame(poll);
        } else {
          if (sync) (gl as WebGL2RenderingContext).deleteSync(sync);
          setTimeout(cb, 80);
        }
      };
      requestAnimationFrame(poll);
    } else {
      gl.finish();
      setTimeout(cb, 80);
    }
  }

  public dispose(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed resources
      }
    });
    this.disposables = [];

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
