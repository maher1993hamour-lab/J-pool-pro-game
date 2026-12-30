// Royal Neon Drift 3D — AAA Night-City WebGL 3D Engine (Three.js, ACESFilmic, RoomEnvironment, Zero External Assets)

import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {DriftTrackData} from './driftTrack';
import {getCarSpec, getTrackMeta} from './driftTypes';
import type {
  DriftCameraMode,
  DriftCarId,
  DriftCarSpec,
  DriftTrackId,
  DriftTrackMeta,
} from './driftTypes';

export interface RacerRenderState {
  id: string;
  name: string;
  carId: DriftCarId;
  z: number;
  x: number; // -1..1 normalized across 4 lanes (-0.72, -0.25, 0.25, 0.72)
  y: number;
  speed: number; // km/h
  steerYaw: number;
  driftAmount: number;
  nitroActive: boolean;
  braking: boolean;
  wreckedTimer: number;
  isPlayer: boolean;
  isBoss?: boolean;
  shieldFlash?: number;
}

export interface DriftParticle {
  active: boolean;
  wx: number;
  wy: number;
  wz: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'smoke' | 'shard' | 'cyan_trail';
}

export const ROAD_HALF_WIDTH = 8.0; // Total highway width = 16m -> 4 clear lanes x 4m

// Pre-allocated scratch math helpers (ZERO per-frame GC allocations)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _colorTmp = new THREE.Color();

// ============================================================
// Software WebGL Detector (Three.js Skill Standard)
// ============================================================
function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

// ============================================================
// Procedural CanvasTextures (100% Zero External Asset Dependencies)
// ============================================================
function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    const gr = g.createRadialGradient(64, 64, 12, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.88)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadAsphaltTexture(track: DriftTrackMeta, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  if (g) {
    // Rich dark wet asphalt gradient base
    const base = g.createLinearGradient(0, 0, 512, 0);
    base.addColorStop(0, track.asphaltDark);
    base.addColorStop(0.22, track.asphaltLight);
    base.addColorStop(0.5, track.asphaltDark);
    base.addColorStop(0.78, track.asphaltLight);
    base.addColorStop(1, track.asphaltDark);
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);

    // Fine wet aggregate micro-texture
    for (let i = 0; i < 1800; i++) {
      const px = (i * 73) % 512;
      const py = (i * 139) % 512;
      g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.12)';
      g.fillRect(px, py, 2, 4);
    }

    // Photorealistic city neon reflection bands on wet asphalt
    if (track.wetness > 0.35) {
      const goldReflect = g.createLinearGradient(34, 0, 118, 0);
      goldReflect.addColorStop(0, 'rgba(245,185,66,0)');
      goldReflect.addColorStop(0.5, `rgba(245,185,66,${0.12 * track.wetness})`);
      goldReflect.addColorStop(1, 'rgba(245,185,66,0)');
      g.fillStyle = goldReflect;
      g.fillRect(34, 0, 84, 512);

      const cyanReflect = g.createLinearGradient(392, 0, 476, 0);
      cyanReflect.addColorStop(0, 'rgba(34,211,238,0)');
      cyanReflect.addColorStop(0.5, `rgba(34,211,238,${0.13 * track.wetness})`);
      cyanReflect.addColorStop(1, 'rgba(34,211,238,0)');
      g.fillStyle = cyanReflect;
      g.fillRect(392, 0, 84, 512);

      // Subtle glossy center puddle sheen streaks
      g.fillStyle = `rgba(186,230,253,${0.055 * track.wetness})`;
      g.fillRect(156, 20, 42, 220);
      g.fillRect(310, 260, 48, 225);
    }

    // Glowing Gold & Cyan edge lane strips
    g.fillStyle = track.shoulderLight;
    g.fillRect(6, 0, 7, 512);
    g.fillStyle = track.shoulderDark;
    g.fillRect(499, 0, 7, 512);

    // 4-lane dashed white lane dividers at X = 25% (128px) and X = 75% (384px)
    g.fillStyle = track.stripeColor;
    g.fillRect(125, 24, 6, 178);
    g.fillRect(125, 282, 6, 178);
    g.fillRect(381, 24, 6, 178);
    g.fillRect(381, 282, 6, 178);

    // Center double golden highway divider
    g.fillStyle = track.centerLineColor;
    g.fillRect(249, 0, 5, 512);
    g.fillRect(258, 0, 5, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createRoadRoughnessTexture(wetness: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    // Base damp asphalt roughness
    const baseVal = Math.round(Math.max(46, 175 - wetness * 115));
    g.fillStyle = `rgb(${baseVal},${baseVal},${baseVal})`;
    g.fillRect(0, 0, 256, 256);

    // Glossy puddle reflection lanes (dark = low roughness -> crisp mirror glints!)
    const puddleVal = Math.round(Math.max(18, 82 - wetness * 60));
    g.fillStyle = `rgb(${puddleVal},${puddleVal},${puddleVal})`;
    g.fillRect(22, 0, 38, 256);
    g.fillRect(88, 18, 28, 180);
    g.fillRect(142, 60, 32, 170);
    g.fillRect(196, 0, 38, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createChevronBarrierTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#0D1322';
    g.fillRect(0, 0, 256, 64);

    // Top gold edge & bottom cyan edge
    g.fillStyle = '#F5B942';
    g.fillRect(0, 0, 256, 5);
    g.fillStyle = '#22D3EE';
    g.fillRect(0, 59, 256, 5);

    // Glowing directional chevrons (>>)
    g.strokeStyle = '#FDE047';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let x = 22; x < 245; x += 48) {
      g.beginPath();
      g.moveTo(x - 10, 16);
      g.lineTo(x + 6, 32);
      g.lineTo(x - 10, 48);
      g.stroke();

      g.strokeStyle = '#38BDF8';
      g.beginPath();
      g.moveTo(x + 6, 16);
      g.lineTo(x + 22, 32);
      g.lineTo(x + 6, 48);
      g.stroke();
      g.strokeStyle = '#FDE047';
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSkyscraperFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  if (g) {
    // Deep reflective skyscraper glass curtain wall
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#091124');
    bg.addColorStop(0.5, '#0F1A36');
    bg.addColorStop(1, '#070D1D');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 512);

    // Hundreds of crisp glowing warm-gold & neon-cyan skyscraper windows!
    const cols = 14;
    const rows = 36;
    const cw = 256 / cols;
    const rh = 512 / rows;
    for (let r = 1; r < rows - 1; r++) {
      // Occasional dark mechanical floor
      if (r % 11 === 0) continue;
      for (let col = 1; col < cols - 1; col++) {
        const hash = (r * 37 + col * 73 + r * col * 11) % 100;
        if (hash < 28) continue;
        if (hash < 70) {
          g.fillStyle = hash % 2 === 0 ? '#FDE047' : '#F5B942';
        } else if (hash < 92) {
          g.fillStyle = hash % 2 === 0 ? '#38BDF8' : '#22D3EE';
        } else {
          g.fillStyle = '#E0F2FE';
        }
        g.fillRect(col * cw + 2, r * rh + 2.5, cw - 4, rh - 5);
      }
    }

    // Subtle glass vertical reflections
    g.fillStyle = 'rgba(255,255,255,0.04)';
    g.fillRect(18, 0, 24, 512);
    g.fillRect(160, 0, 18, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHighwaySignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#071324';
    g.fillRect(0, 0, 512, 96);

    g.strokeStyle = '#F5B942';
    g.lineWidth = 6;
    g.strokeRect(4, 4, 504, 88);

    g.fillStyle = '#22D3EE';
    g.fillRect(16, 16, 8, 64);
    g.fillRect(488, 16, 8, 64);

    g.fillStyle = '#FDE047';
    g.font = 'bold 28px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ROYAL EXPRESSWAY  >>  دبي · طوكيو', 256, 38);

    g.fillStyle = '#67E8F9';
    g.font = 'bold 17px monospace';
    g.fillText('DRIFT ZONE  //  MAX BOOST  >>', 256, 68);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightBeamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    const gr = g.createLinearGradient(0, 256, 0, 0);
    gr.addColorStop(0, 'rgba(34,211,238,0.42)');
    gr.addColorStop(0.45, 'rgba(245,185,66,0.18)');
    gr.addColorStop(1, 'rgba(139,92,246,0)');
    g.fillStyle = gr;

    const sideMask = g.createLinearGradient(0, 0, 64, 0);
    sideMask.addColorStop(0, 'rgba(0,0,0,0)');
    sideMask.addColorStop(0.5, 'rgba(255,255,255,1)');
    sideMask.addColorStop(1, 'rgba(0,0,0,0)');

    g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = sideMask;
    g.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRampTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#0F172A';
    g.fillRect(0, 0, 256, 512);

    g.fillStyle = '#F59E0B';
    g.fillRect(0, 0, 18, 512);
    g.fillRect(238, 0, 18, 512);

    // Glowing cyan speed chevrons
    g.strokeStyle = '#38BDF8';
    g.lineWidth = 18;
    g.lineCap = 'round';
    for (let y = 80; y < 480; y += 110) {
      g.beginPath();
      g.moveTo(46, y + 48);
      g.lineTo(128, y);
      g.lineTo(210, y + 48);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyPanoramaTexture(track: DriftTrackMeta): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Rich deep twilight purple-blue sky gradient
    const gr = ctx.createLinearGradient(0, 0, 0, 324);
    gr.addColorStop(0, track.skyTop);
    gr.addColorStop(0.55, track.skyMid);
    gr.addColorStop(1, track.skyHorizon);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 1024, 324);

    // Subtle twilight purple aurora ribbon
    if (!track.tunnel && !track.sunset) {
      const aur = ctx.createLinearGradient(0, 120, 1024, 290);
      aur.addColorStop(0, 'rgba(91, 33, 182, 0.08)');
      aur.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
      aur.addColorStop(1, 'rgba(245, 185, 66, 0.1)');
      ctx.fillStyle = aur;
      ctx.fillRect(0, 120, 1024, 200);
    }

    ctx.fillStyle = track.groundDark;
    ctx.fillRect(0, 324, 1024, 188);

    if (track.sunset) {
      const sunX = 512;
      const sunY = 260;
      const sg = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 210);
      sg.addColorStop(0, 'rgba(255,244,196,0.95)');
      sg.addColorStop(0.35, 'rgba(244,114,182,0.55)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 1024, 340);
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
      ctx.fill();
    } else if (!track.tunnel) {
      const mx = 740;
      const my = 104;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 85);
      mg.addColorStop(0, 'rgba(248,250,252,0.92)');
      mg.addColorStop(0.3, 'rgba(139,92,246,0.26)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(mx, my, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(248,250,252,0.72)';
      for (let i = 0; i < 95; i++) {
        const sx = ((i * 113.7) % 1000) + 12;
        const sy = ((i * 47.3) % 210) + 14;
        ctx.fillRect(sx, sy, i % 5 === 0 ? 2.5 : 1.5, i % 5 === 0 ? 2.5 : 1.5);
      }
    }

    // Iconic city horizon silhouette band + glowing distant windows
    if (!track.tunnel) {
      if (track.landmark === 'dubai') {
        ctx.fillStyle = '#121B3A';
        ctx.beginPath();
        ctx.moveTo(468, 324);
        ctx.lineTo(486, 168);
        ctx.lineTo(496, 54);
        ctx.lineTo(506, 168);
        ctx.lineTo(524, 324);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#F5B942';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else if (track.landmark === 'paris') {
        ctx.fillStyle = '#261D3D';
        ctx.beginPath();
        ctx.moveTo(460, 324);
        ctx.quadraticCurveTo(488, 200, 494, 88);
        ctx.lineTo(504, 88);
        ctx.quadraticCurveTo(510, 200, 538, 324);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else if (track.landmark === 'cairo') {
        ctx.fillStyle = '#291E1C';
        ctx.beginPath();
        ctx.moveTo(350, 324);
        ctx.lineTo(425, 200);
        ctx.lineTo(500, 324);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (track.landmark === 'berlin') {
        ctx.fillStyle = '#16284A';
        ctx.fillRect(508, 106, 8, 218);
        ctx.fillStyle = '#93C5FD';
        ctx.beginPath();
        ctx.arc(512, 165, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let x = 0; x < 1024; ) {
        const bw = 24 + ((x * 41 + 11) % 34);
        const bh = 44 + ((x * 29 + 7) % 108);
        ctx.fillStyle = track.sunset ? '#271333' : '#0B1228';
        ctx.fillRect(x, 324 - bh, bw - 3, bh);
        // Distant lit skyscraper windows
        ctx.fillStyle = x % 2 === 0 ? '#FDE047' : '#22D3EE';
        for (let wy = 324 - bh + 8; wy < 316; wy += 9) {
          for (let wx = x + 4; wx < x + bw - 8; wx += 7) {
            if (((wx * 13 + wy * 7) % 5) > 1) {
              ctx.globalAlpha = 0.65;
              ctx.fillRect(wx, wy, 3, 4);
            }
          }
        }
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = x % 2 === 0 ? track.accent : track.secondaryAccent;
        ctx.fillRect(x + 2, 324 - bh, bw - 7, 3);
        ctx.globalAlpha = 1;
        x += bw;
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================
// Closed-Form Smooth Spline Evaluator (Camera-Relative 3D Frame)
// ============================================================
function evalWorldXY(track: DriftTrackData, zWorld: number): {x: number; dx: number; y: number; dy: number} {
  let x = 0;
  let dx = 0;
  for (const h of track.curveHarmonics) {
    const scale = h.amp * 210;
    const arg = zWorld * h.freq + h.phase;
    x += Math.sin(arg) * scale;
    dx += Math.cos(arg) * scale * h.freq;
  }

  let y = 0;
  let dy = 0;
  for (const h of track.hillHarmonics) {
    const arg = zWorld * h.freq + h.phase;
    y += Math.sin(arg) * h.amp;
    dy += Math.cos(arg) * h.amp * h.freq;
  }
  return {x, dx, y, dy};
}

function getRelativeRoadTransform(
  track: DriftTrackData,
  camZ: number,
  camRef: {x: number; dx: number; y: number},
  dz: number
): {rx: number; ry: number; rz: number; yaw: number; pitch: number} {
  const sample = evalWorldXY(track, camZ + dz);
  const rx = sample.x - camRef.x - camRef.dx * dz;
  const ry = sample.y - camRef.y;
  const rz = -dz;
  const yaw = -(sample.dx - camRef.dx);
  const pitch = sample.dy;
  return {rx, ry, rz, yaw, pitch};
}

// ============================================================
// Sculpted Layered Aerodynamic Supercar Builder (Shared Geometries!)
// ============================================================
export interface CarMeshHandle {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  frontWheels: THREE.Group[]; // Pivots for steering
  wheelSpinMeshes: THREE.Group[]; // Spin around X
  flameLeft: THREE.Group;
  flameRight: THREE.Group;
  tailMat: THREE.MeshStandardMaterial;
  bossRing?: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  disposeMaterials: () => void;
}

let sharedCarGeos: {
  chassis: THREE.BoxGeometry;
  sideSkirt: THREE.BoxGeometry;
  sculptedBody: THREE.ExtrudeGeometry;
  canopy: THREE.ExtrudeGeometry;
  hoodLouvre: THREE.BoxGeometry;
  diffuserBase: THREE.BoxGeometry;
  diffuserFin: THREE.BoxGeometry;
  mirror: THREE.BoxGeometry;
  spoilerWing: THREE.BoxGeometry;
  spoilerEndplate: THREE.BoxGeometry;
  spoilerStrut: THREE.BoxGeometry;
  haloArch: THREE.TorusGeometry;
  wheelTire: THREE.CylinderGeometry;
  wheelDisc: THREE.CylinderGeometry;
  wheelSpoke: THREE.BoxGeometry;
  wheelHub: THREE.CylinderGeometry;
  wheelCaliper: THREE.BoxGeometry;
  headlight: THREE.BoxGeometry;
  taillightStrip: THREE.BoxGeometry;
  exhaust: THREE.CylinderGeometry;
  flameOuterCone: THREE.ConeGeometry;
  flameCoreCone: THREE.ConeGeometry;
  shadowPlane: THREE.PlaneGeometry;
  shadowTex: THREE.CanvasTexture;
  bossRing: THREE.TorusGeometry;
  shieldSphere: THREE.SphereGeometry;
} | null = null;

function ensureCarSharedGeos() {
  if (sharedCarGeos) return sharedCarGeos;

  // Low-slung sculpted wedge & haunch aerodynamic supercar silhouette (side profile X=forward/rear, Y=up)
  const sideProfile = new THREE.Shape();
  sideProfile.moveTo(-2.22, 0.22); // Rear bottom
  sideProfile.lineTo(2.16, 0.18); // Sharp front splitter nose bottom
  sideProfile.quadraticCurveTo(2.36, 0.34, 2.26, 0.46); // Sculpted front bumper curve
  sideProfile.quadraticCurveTo(1.75, 0.66, 0.92, 0.74); // Swept low front hood
  sideProfile.quadraticCurveTo(0.45, 0.88, 0.15, 0.94); // Beltline rise
  sideProfile.lineTo(-1.05, 0.92); // Muscular rear fender beltline
  sideProfile.quadraticCurveTo(-1.72, 0.86, -2.24, 0.74); // Fastback rear haunch
  sideProfile.lineTo(-2.28, 0.44); // Kamm-tail rear deck face
  sideProfile.closePath();

  const sculptedBody = new THREE.ExtrudeGeometry(sideProfile, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.11,
    bevelSegments: 4,
    curveSegments: 10,
  });
  sculptedBody.center();
  sculptedBody.rotateY(Math.PI / 2);

  // Sculpted teardrop panoramic glass cockpit canopy
  const canopyProfile = new THREE.Shape();
  canopyProfile.moveTo(-1.18, 0);
  canopyProfile.lineTo(0.88, 0);
  canopyProfile.quadraticCurveTo(0.48, 0.36, -0.05, 0.40);
  canopyProfile.quadraticCurveTo(-0.68, 0.38, -1.18, 0.04);
  canopyProfile.closePath();

  const canopy = new THREE.ExtrudeGeometry(canopyProfile, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 10,
  });
  canopy.center();
  canopy.rotateY(Math.PI / 2);

  const wheelTire = new THREE.CylinderGeometry(0.37, 0.37, 0.3, 18);
  wheelTire.rotateZ(Math.PI / 2);

  const wheelDisc = new THREE.CylinderGeometry(0.24, 0.24, 0.31, 14);
  wheelDisc.rotateZ(Math.PI / 2);

  const wheelHub = new THREE.CylinderGeometry(0.08, 0.08, 0.33, 10);
  wheelHub.rotateZ(Math.PI / 2);

  const exhaust = new THREE.CylinderGeometry(0.09, 0.105, 0.24, 12);
  exhaust.rotateX(Math.PI / 2);

  const flameOuterCone = new THREE.ConeGeometry(0.19, 1.35, 12);
  flameOuterCone.rotateX(Math.PI / 2);
  flameOuterCone.translate(0, 0, 0.68);

  const flameCoreCone = new THREE.ConeGeometry(0.095, 0.85, 10);
  flameCoreCone.rotateX(Math.PI / 2);
  flameCoreCone.translate(0, 0, 0.42);

  const shadowPlane = new THREE.PlaneGeometry(3.4, 5.6);
  shadowPlane.rotateX(-Math.PI / 2);

  const bossRing = new THREE.TorusGeometry(1.9, 0.06, 8, 28);
  bossRing.rotateX(Math.PI / 2);

  const haloArch = new THREE.TorusGeometry(0.92, 0.065, 8, 18, Math.PI);

  sharedCarGeos = {
    chassis: new THREE.BoxGeometry(2.12, 0.14, 4.62),
    sideSkirt: new THREE.BoxGeometry(0.18, 0.12, 2.8),
    sculptedBody,
    canopy,
    hoodLouvre: new THREE.BoxGeometry(0.96, 0.06, 1.1),
    diffuserBase: new THREE.BoxGeometry(1.86, 0.2, 0.34),
    diffuserFin: new THREE.BoxGeometry(0.05, 0.24, 0.36),
    mirror: new THREE.BoxGeometry(0.24, 0.1, 0.18),
    spoilerWing: new THREE.BoxGeometry(2.14, 0.06, 0.38),
    spoilerEndplate: new THREE.BoxGeometry(0.05, 0.22, 0.44),
    spoilerStrut: new THREE.BoxGeometry(0.06, 0.34, 0.22),
    haloArch,
    wheelTire,
    wheelDisc,
    wheelSpoke: new THREE.BoxGeometry(0.04, 0.44, 0.06),
    wheelHub,
    wheelCaliper: new THREE.BoxGeometry(0.08, 0.14, 0.14),
    headlight: new THREE.BoxGeometry(0.42, 0.08, 0.12),
    taillightStrip: new THREE.BoxGeometry(1.94, 0.09, 0.08),
    exhaust,
    flameOuterCone,
    flameCoreCone,
    shadowPlane,
    shadowTex: createContactShadowTexture(),
    bossRing,
    shieldSphere: new THREE.SphereGeometry(2.55, 16, 12),
  };
  return sharedCarGeos;
}

export function buildCarMesh3D(car: DriftCarSpec, isBoss = false): CarMeshHandle {
  const g = ensureCarSharedGeos();
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // High-gloss metallic supercar paint shader (metalness: 0.9, roughness: 0.15, clearcoat: 1.0)
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: car.bodyMain,
    metalness: 0.9,
    roughness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: car.bodyLight,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 1.0,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0e1118,
    metalness: 0.45,
    roughness: 0.42,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x061022,
    metalness: 0.25,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0a0d14,
    metalness: 0.08,
    roughness: 0.88,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.95,
    roughness: 0.16,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: car.id === 'aurum_gt' ? 0xf59e0b : 0xef4444,
    metalness: 0.6,
    roughness: 0.25,
  });
  const headlightMat = new THREE.MeshBasicMaterial({color: 0xe0f7ff});
  const tailMat = new THREE.MeshStandardMaterial({
    color: car.tailGlow,
    emissive: car.tailGlow,
    emissiveIntensity: 2.6,
    roughness: 0.15,
  });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: car.flameMain,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: car.flameCore,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: g.shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    wireframe: true,
    transparent: true,
    opacity: 0,
  });

  // 1. Grounded radial contact shadow
  const shadow = new THREE.Mesh(g.shadowPlane, shadowMat);
  shadow.position.y = 0.035;
  group.add(shadow);

  // 2. Carbon-fiber lower splitter chassis & side aero skirts
  const chassis = new THREE.Mesh(g.chassis, carbonMat);
  chassis.position.y = 0.22;
  bodyRoot.add(chassis);

  for (const sx of [-1.03, 1.03]) {
    const skirt = new THREE.Mesh(g.sideSkirt, carbonMat);
    skirt.position.set(sx, 0.23, 0.04);
    bodyRoot.add(skirt);
  }

  // 3. Sculpted layered curved metallic fuselage
  const body = new THREE.Mesh(g.sculptedBody, paintMat);
  body.position.y = 0.56;
  bodyRoot.add(body);

  // 4. Sculpted hood intake & aero stripe
  const hood = new THREE.Mesh(g.hoodLouvre, accentMat);
  hood.position.set(0, 0.71, -1.05);
  hood.rotation.x = 0.14;
  bodyRoot.add(hood);

  // 5. Tinted panoramic glass cabin + aero wing mirrors
  const canopy = new THREE.Mesh(g.canopy, glassMat);
  canopy.position.set(0, 0.95, 0.05);
  bodyRoot.add(canopy);

  for (const sx of [-0.92, 0.92]) {
    const mirror = new THREE.Mesh(g.mirror, carbonMat);
    mirror.position.set(sx, 0.78, -0.42);
    bodyRoot.add(mirror);
  }

  // 6. Wide Rear Carbon-Fiber Diffuser with 4 aero fins
  const diffuser = new THREE.Mesh(g.diffuserBase, carbonMat);
  diffuser.position.set(0, 0.28, 2.26);
  bodyRoot.add(diffuser);
  for (const fx of [-0.66, -0.22, 0.22, 0.66]) {
    const fin = new THREE.Mesh(g.diffuserFin, carbonMat);
    fin.position.set(fx, 0.28, 2.29);
    bodyRoot.add(fin);
  }

  // 7. Carbon-Fiber GT Rear Wing / Halo Arch with Endplates
  if (car.spoiler === 'halo') {
    const halo = new THREE.Mesh(g.haloArch, accentMat);
    halo.position.set(0, 0.84, 2.08);
    bodyRoot.add(halo);
    const wing = new THREE.Mesh(g.spoilerWing, carbonMat);
    wing.position.set(0, 1.24, 2.15);
    wing.rotation.x = 0.09;
    bodyRoot.add(wing);
  } else {
    for (const sx of [-0.62, 0.62]) {
      const strut = new THREE.Mesh(g.spoilerStrut, carbonMat);
      strut.position.set(sx, 0.98, 2.06);
      bodyRoot.add(strut);
    }
    const wing = new THREE.Mesh(g.spoilerWing, carbonMat);
    wing.position.set(0, 1.18, 2.12);
    wing.rotation.x = 0.09;
    bodyRoot.add(wing);
    for (const ex of [-1.07, 1.07]) {
      const ep = new THREE.Mesh(g.spoilerEndplate, paintMat);
      ep.position.set(ex, 1.16, 2.12);
      bodyRoot.add(ep);
    }
    if (car.spoiler === 'twin') {
      const wing2 = new THREE.Mesh(g.spoilerWing, accentMat);
      wing2.position.set(0, 1.04, 2.06);
      wing2.scale.set(0.92, 1, 0.8);
      bodyRoot.add(wing2);
    }
  }

  // 8. Angular LED Headlights & Full-Width Glowing Red LED Tail-Light Strip
  for (const sx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(g.headlight, headlightMat);
    hl.position.set(sx, 0.46, -2.28);
    hl.rotation.z = sx < 0 ? 0.14 : -0.14;
    bodyRoot.add(hl);
  }
  const tl = new THREE.Mesh(g.taillightStrip, tailMat);
  tl.position.set(0, 0.68, 2.28);
  bodyRoot.add(tl);

  // 9. Twin Exhaust Pipes + Dual Blue-Cyan Nitro Jet Flames
  const exLeft = new THREE.Mesh(g.exhaust, rimMat);
  exLeft.position.set(-0.44, 0.34, 2.3);
  const exRight = new THREE.Mesh(g.exhaust, rimMat);
  exRight.position.set(0.44, 0.34, 2.3);
  bodyRoot.add(exLeft, exRight);

  const makeFlameGroup = (x: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0.34, 2.38);
    const outer = new THREE.Mesh(g.flameOuterCone, flameOuterMat);
    const core = new THREE.Mesh(g.flameCoreCone, flameCoreMat);
    fg.add(outer, core);
    fg.visible = false;
    return fg;
  };
  const flameLeft = makeFlameGroup(-0.44);
  const flameRight = makeFlameGroup(0.44);
  bodyRoot.add(flameLeft, flameRight);

  // 10. Multi-Spoke Alloy Wheels + Brake Discs & Calipers
  const frontWheels: THREE.Group[] = [];
  const wheelSpinMeshes: THREE.Group[] = [];
  const wheelPositions: Array<[number, number, boolean]> = [
    [-1.02, -1.38, true],
    [1.02, -1.38, true],
    [-1.04, 1.4, false],
    [1.04, 1.4, false],
  ];
  for (const [wx, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.37, wz);

    // Fixed brake caliper behind spinning rim
    const caliper = new THREE.Mesh(g.wheelCaliper, caliperMat);
    caliper.position.set(wx < 0 ? -0.04 : 0.04, 0.08, 0.14);
    pivot.add(caliper);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(g.wheelTire, tireMat);
    const disc = new THREE.Mesh(g.wheelDisc, rimMat);
    const hub = new THREE.Mesh(g.wheelHub, caliperMat);
    spinGroup.add(tire, disc, hub);

    // 5-spoke star alloy pattern
    const sideOffset = wx < 0 ? -0.155 : 0.155;
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(g.wheelSpoke, rimMat);
      spoke.position.x = sideOffset;
      spoke.rotation.x = (s * Math.PI) / 5;
      spinGroup.add(spoke);
    }

    pivot.add(spinGroup);
    bodyRoot.add(pivot);
    if (isFront) frontWheels.push(pivot);
    wheelSpinMeshes.push(spinGroup);
  }

  let bossRing: THREE.Mesh | undefined;
  if (isBoss) {
    const bMat = new THREE.MeshBasicMaterial({color: 0xf43f5e, transparent: true, opacity: 0.78});
    bossRing = new THREE.Mesh(g.bossRing, bMat);
    bossRing.position.y = 0.08;
    group.add(bossRing);
  }

  const shieldMesh = new THREE.Mesh(g.shieldSphere, shieldMat);
  shieldMesh.position.y = 0.72;
  shieldMesh.visible = false;
  group.add(shieldMesh);

  return {
    group,
    bodyRoot,
    frontWheels,
    wheelSpinMeshes,
    flameLeft,
    flameRight,
    tailMat,
    bossRing,
    shieldMesh,
    disposeMaterials: () => {
      paintMat.dispose();
      accentMat.dispose();
      carbonMat.dispose();
      glassMat.dispose();
      tireMat.dispose();
      rimMat.dispose();
      caliperMat.dispose();
      headlightMat.dispose();
      tailMat.dispose();
      flameOuterMat.dispose();
      flameCoreMat.dispose();
      shadowMat.dispose();
      shieldMat.dispose();
      if (bossRing) (bossRing.material as THREE.Material).dispose();
    },
  };
}

// ============================================================
// Pooled Road, City Architecture, Ramps, Rings, Skidmarks & 3D Sparks
// ============================================================
const ROAD_SLICES = 56;
const SLICE_STEP_Z = 5.0;
const ROAD_LOOKBACK = 15.0;
const SPARK_POOL_SIZE = 45;
const SKID_POOL_SIZE = 96;

interface RoadSliceObj {
  group: THREE.Group;
  curbGoldGroup: THREE.Group;
  curbCyanGroup: THREE.Group;
  treeLeft: THREE.Group;
  treeRight: THREE.Group;
  lampLeft: THREE.Group;
  lampRight: THREE.Group;
  bldgLeft: THREE.Group;
  bldgRight: THREE.Group;
  archGroup: THREE.Group;
  gantryGroup: THREE.Group;
  nileWaterRight: THREE.Mesh;
}

interface SkidMarkSlot {
  active: boolean;
  wx: number;
  wz: number;
  yaw: number;
  life: number;
  maxLife: number;
  color: number;
  mesh: THREE.Mesh;
}

export class DriftScene3DEngine {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly cameraP2: THREE.PerspectiveCamera;

  private container: HTMLElement;
  private envRT: THREE.WebGLRenderTarget;
  private skyMesh: THREE.Mesh;
  private skyMat: THREE.MeshBasicMaterial;
  private beamGroup: THREE.Group;
  private beamMeshes: THREE.Mesh[] = [];
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private headLight: THREE.PointLight;

  private currentTrackId: DriftTrackId | null = null;
  private roadTex: THREE.CanvasTexture | null = null;
  private roadRoughTex: THREE.CanvasTexture | null = null;
  private barrierTex: THREE.CanvasTexture;
  private skyscraperTex: THREE.CanvasTexture;
  private highwaySignTex: THREE.CanvasTexture;
  private beamTex: THREE.CanvasTexture;

  private roadMat: THREE.MeshStandardMaterial;
  private groundMat: THREE.MeshStandardMaterial;
  private curbCyanMat: THREE.MeshBasicMaterial;
  private curbGoldMat: THREE.MeshBasicMaterial;
  private railMat: THREE.MeshBasicMaterial;
  private bldgMainMat: THREE.MeshStandardMaterial;
  private bldgAccentMat: THREE.MeshBasicMaterial;
  private bldgSecondaryMat: THREE.MeshBasicMaterial;
  private lampGlowMat: THREE.MeshBasicMaterial;
  private treeCanopyMat: THREE.MeshStandardMaterial;
  private archPrimaryMat: THREE.MeshBasicMaterial;
  private archGoldMat: THREE.MeshBasicMaterial;
  private waterMat: THREE.MeshStandardMaterial;

  private slices: RoadSliceObj[] = [];
  private racerMeshes = new Map<string, {handle: CarMeshHandle; carId: DriftCarId; isBoss: boolean}>();

  // Reusable ramps & boost rings pools
  private rampPool: THREE.Group[] = [];
  private ringPool: THREE.Group[] = [];
  private rampTex: THREE.CanvasTexture;

  // Sparks & persistent tire skidmark pools (zero runtime heap allocations!)
  private sparkMeshes: THREE.Mesh[] = [];
  private skidPool: SkidMarkSlot[] = [];
  private skidCursor = 0;
  private lastSkidStampZ = new Map<string, number>();

  private rainLines: THREE.LineSegments;
  private rainGeo: THREE.BufferGeometry;

  private wheelSpin = 0;
  private camRoll = 0;
  private contextLost = false;
  private disposed = false;
  private disposables: Array<{dispose: () => void}> = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    this.renderer.shadowMap.enabled = false;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090720);
    this.scene.fog = new THREE.Fog(0x161236, 75, 255);

    const w = Math.max(320, container.clientWidth || 800);
    const h = Math.max(240, container.clientHeight || 500);
    this.renderer.setSize(w, h, false);

    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.3, 460);
    this.camera.position.set(0, 3.3, 8.2);
    this.cameraP2 = new THREE.PerspectiveCamera(64, w / Math.max(1, h / 2), 0.3, 460);

    // Studio RoomEnvironment for liquid-gloss wet asphalt & metallic clearcoat car paint
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Bright three-point + hemisphere lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xa78bfa, 0x161b2c, 1.4);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.45);
    this.keyLight.position.set(22, 40, 28);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.55);
    this.rimLight.position.set(-24, 22, -44);
    this.scene.add(this.rimLight);

    this.headLight = new THREE.PointLight(0xfffbeb, 2.9, 58, 1.4);
    this.headLight.position.set(0, 2.2, -12);
    this.scene.add(this.headLight);

    // Sky Dome + Drifting Night-Sky Light Beams
    const skyGeo = new THREE.SphereGeometry(340, 24, 14);
    this.skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyMesh);
    this.disposables.push(skyGeo, this.skyMat);

    this.beamTex = createLightBeamTexture();
    this.beamGroup = new THREE.Group();
    const beamGeo = new THREE.PlaneGeometry(18, 180);
    beamGeo.translate(0, 90, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      map: this.beamTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.disposables.push(this.beamTex, beamGeo, beamMat);

    for (let i = 0; i < 6; i++) {
      const bm = new THREE.Mesh(beamGeo, beamMat);
      bm.position.set(-130 + i * 52, -10, -210 - (i % 2) * 35);
      bm.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.28 + i * 0.04);
      this.beamGroup.add(bm);
      this.beamMeshes.push(bm);
    }
    this.scene.add(this.beamGroup);

    // Procedural architectural & road textures
    this.barrierTex = createChevronBarrierTexture();
    this.skyscraperTex = createSkyscraperFacadeTexture();
    this.highwaySignTex = createHighwaySignTexture();
    this.disposables.push(this.barrierTex, this.skyscraperTex, this.highwaySignTex);

    // Shared Environment Materials
    this.roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.35,
    });
    this.groundMat = new THREE.MeshStandardMaterial({
      color: 0x070a16,
      roughness: 0.92,
      metalness: 0.05,
    });
    this.curbCyanMat = new THREE.MeshBasicMaterial({color: 0x22d3ee});
    this.curbGoldMat = new THREE.MeshBasicMaterial({color: 0xf5b942});
    this.railMat = new THREE.MeshBasicMaterial({map: this.barrierTex});
    this.bldgMainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.skyscraperTex,
      emissive: 0xffffff,
      emissiveMap: this.skyscraperTex,
      emissiveIntensity: 0.85,
      metalness: 0.65,
      roughness: 0.22,
    });
    this.bldgAccentMat = new THREE.MeshBasicMaterial({color: 0xf5b942});
    this.bldgSecondaryMat = new THREE.MeshBasicMaterial({color: 0x22d3ee});
    this.lampGlowMat = new THREE.MeshBasicMaterial({color: 0xffe082});
    this.treeCanopyMat = new THREE.MeshStandardMaterial({color: 0x0f5132, roughness: 0.75});
    this.archPrimaryMat = new THREE.MeshBasicMaterial({color: 0x22d3ee});
    this.archGoldMat = new THREE.MeshBasicMaterial({color: 0xf5b942});
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x0e2a4d,
      metalness: 0.88,
      roughness: 0.14,
      emissive: 0x081a33,
      emissiveIntensity: 0.45,
    });

    this.disposables.push(
      this.roadMat,
      this.groundMat,
      this.curbCyanMat,
      this.curbGoldMat,
      this.railMat,
      this.bldgMainMat,
      this.bldgAccentMat,
      this.bldgSecondaryMat,
      this.lampGlowMat,
      this.treeCanopyMat,
      this.archPrimaryMat,
      this.archGoldMat,
      this.waterMat
    );

    // Build 56 reusable 3D Road Slice groups + Skyscrapers + Arched Lamps + Highway Signs
    this.buildRoadPool();

    // Build reusable Single-Lane 3D Jump Ramps & Golden Boost Rings
    this.rampTex = createRampTexture();
    this.disposables.push(this.rampTex);
    this.buildRampAndRingPools();

    // Build 45 spark particles + 96 persistent tire skidmark decals
    this.buildSparkPool();
    this.buildSkidPool();

    // Build 3D rain streaks
    const rainCount = 120;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 18;
      const rz = -Math.random() * 65 + 4;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx - 0.35;
      rainPos[i * 6 + 4] = ry - 1.4;
      rainPos[i * 6 + 5] = rz + 0.5;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, rainMat);
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
    this.disposables.push(this.rainGeo, rainMat);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildRoadPool(): void {
    const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, SLICE_STEP_Z + 0.35);
    roadGeo.rotateX(-Math.PI / 2);

    const groundWingGeo = new THREE.PlaneGeometry(140, SLICE_STEP_Z + 0.4);
    groundWingGeo.rotateX(-Math.PI / 2);

    const curbGeo = new THREE.BoxGeometry(0.55, 0.16, SLICE_STEP_Z + 0.32);

    // Barrier oriented cleanly along Z so texture maps horizontally along length!
    const railGeo = new THREE.BoxGeometry(0.24, 0.72, SLICE_STEP_Z + 0.32);
    // Rotate UVs? Simpler: repeat UVs cleanly along Z faces via BoxGeometry rotation -> wait: BoxGeometry side faces (+X/-X) use Z as U!
    // Yes! On left/right faces of a BoxGeometry(0.24, 0.72, 5.32), Z maps to U and Y maps to V cleanly!

    // Graceful Arched Golden Streetlamp using TubeGeometry!
    const archLampCurveLeft = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.2, 6.2, 0),
      new THREE.Vector3(2.8, 6.4, 0)
    );
    const archLampGeoLeft = new THREE.TubeGeometry(archLampCurveLeft, 12, 0.09, 6, false);

    const archLampCurveRight = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.2, 6.2, 0),
      new THREE.Vector3(-2.8, 6.4, 0)
    );
    const archLampGeoRight = new THREE.TubeGeometry(archLampCurveRight, 12, 0.09, 6, false);

    const lampHeadGeo = new THREE.BoxGeometry(1.15, 0.14, 0.36);

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 4.4, 6);
    const canopyGeo = new THREE.DodecahedronGeometry(1.75, 0);

    // Towering Glass Skyscrapers + Glowing Vertical Neon Fin + Crown
    const bldgBoxGeo = new THREE.BoxGeometry(9.5, 34, 10.5);
    const bldgCrownGeo = new THREE.BoxGeometry(9.8, 0.9, 10.8);
    const bldgFinGeo = new THREE.BoxGeometry(0.45, 34.4, 0.45);

    // Overhead Highway Bridges & Glowing Signs
    const archLegGeo = new THREE.BoxGeometry(0.55, 8.2, 0.65);
    const archTopGeo = new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2.35, 0.55, 0.75);
    const highwaySignGeo = new THREE.PlaneGeometry(11.8, 2.2);

    const trunkMat = new THREE.MeshStandardMaterial({color: 0x3b2316, roughness: 0.9});
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xb48224,
      metalness: 0.85,
      roughness: 0.25,
    });
    const signMat = new THREE.MeshBasicMaterial({map: this.highwaySignTex});

    this.disposables.push(
      roadGeo,
      groundWingGeo,
      curbGeo,
      railGeo,
      archLampGeoLeft,
      archLampGeoRight,
      lampHeadGeo,
      trunkGeo,
      canopyGeo,
      bldgBoxGeo,
      bldgCrownGeo,
      bldgFinGeo,
      archLegGeo,
      archTopGeo,
      highwaySignGeo,
      trunkMat,
      poleMat,
      signMat
    );

    for (let i = 0; i < ROAD_SLICES; i++) {
      const group = new THREE.Group();

      // Textured 4-lane wet asphalt deck
      const roadMesh = new THREE.Mesh(roadGeo, this.roadMat);
      roadMesh.position.y = 0;
      group.add(roadMesh);

      // Ground terrain aprons
      const gLeft = new THREE.Mesh(groundWingGeo, this.groundMat);
      gLeft.position.set(-78.5, -0.06, 0);
      const gRight = new THREE.Mesh(groundWingGeo, this.groundMat);
      gRight.position.set(78.5, -0.06, 0);
      group.add(gLeft, gRight);

      // River strip (Cairo)
      const nileWaterRight = new THREE.Mesh(groundWingGeo, this.waterMat);
      nileWaterRight.position.set(79.5, -0.02, 0);
      nileWaterRight.visible = false;
      group.add(nileWaterRight);

      // Glowing Gold & Cyan Neon Curbs (alternating per slice)
      const curbGoldL = new THREE.Mesh(curbGeo, this.curbGoldMat);
      curbGoldL.position.set(-8.28, 0.08, 0);
      const curbGoldR = new THREE.Mesh(curbGeo, this.curbGoldMat);
      curbGoldR.position.set(8.28, 0.08, 0);
      const curbGoldGroup = new THREE.Group();
      curbGoldGroup.add(curbGoldL, curbGoldR);

      const curbCyanL = new THREE.Mesh(curbGeo, this.curbCyanMat);
      curbCyanL.position.set(-8.28, 0.08, 0);
      const curbCyanR = new THREE.Mesh(curbGeo, this.curbCyanMat);
      curbCyanR.position.set(8.28, 0.08, 0);
      const curbCyanGroup = new THREE.Group();
      curbCyanGroup.add(curbCyanL, curbCyanR);
      group.add(curbGoldGroup, curbCyanGroup);

      // Animated Directional Chevron (>>) Highway Barriers
      const railLeft = new THREE.Mesh(railGeo, this.railMat);
      railLeft.position.set(-8.78, 0.36, 0);
      const railRight = new THREE.Mesh(railGeo, this.railMat);
      railRight.position.set(8.78, 0.36, 0);
      group.add(railLeft, railRight);

      // Roadside Trees
      const makeTree = (x: number) => {
        const tg = new THREE.Group();
        tg.position.set(x, 0, 0);
        const tr = new THREE.Mesh(trunkGeo, trunkMat);
        tr.position.y = 2.2;
        const cp = new THREE.Mesh(canopyGeo, this.treeCanopyMat);
        cp.position.y = 4.6;
        tg.add(tr, cp);
        return tg;
      };
      const treeLeft = makeTree(-13.4);
      const treeRight = makeTree(13.4);
      group.add(treeLeft, treeRight);

      // Arched Golden Streetlamps arching gracefully over highway lanes
      const makeArchedLamp = (isLeft: boolean) => {
        const lg = new THREE.Group();
        lg.position.set(isLeft ? -9.5 : 9.5, 0, 0);
        const pole = new THREE.Mesh(isLeft ? archLampGeoLeft : archLampGeoRight, poleMat);
        const head = new THREE.Mesh(lampHeadGeo, this.lampGlowMat);
        head.position.set(isLeft ? 2.6 : -2.6, 6.32, 0);
        lg.add(pole, head);
        return lg;
      };
      const lampLeft = makeArchedLamp(true);
      const lampRight = makeArchedLamp(false);
      group.add(lampLeft, lampRight);

      // Towering Glass Skyscrapers filled with hundreds of warm-gold & neon-cyan windows
      const makeSkyscraper = (x: number) => {
        const bg = new THREE.Group();
        bg.position.set(x, 0, 0);
        const tower = new THREE.Mesh(bldgBoxGeo, this.bldgMainMat);
        tower.position.y = 17;
        const crown = new THREE.Mesh(bldgCrownGeo, this.bldgAccentMat);
        crown.position.y = 34.2;
        const finFaceX = x < 0 ? 4.8 : -4.8;
        const neonFinFront = new THREE.Mesh(bldgFinGeo, this.bldgSecondaryMat);
        neonFinFront.position.set(finFaceX, 17, 5.1);
        const neonFinBack = new THREE.Mesh(bldgFinGeo, this.bldgAccentMat);
        neonFinBack.position.set(finFaceX, 17, -5.1);
        bg.add(tower, crown, neonFinFront, neonFinBack);
        return bg;
      };
      const bldgLeft = makeSkyscraper(-20.5);
      const bldgRight = makeSkyscraper(20.5);
      group.add(bldgLeft, bldgRight);

      // Overhead Highway Bridge with Glowing Sign
      const archGroup = new THREE.Group();
      const aL = new THREE.Mesh(archLegGeo, poleMat);
      aL.position.set(-9.2, 4.1, 0);
      const aR = new THREE.Mesh(archLegGeo, poleMat);
      aR.position.set(9.2, 4.1, 0);
      const aTop = new THREE.Mesh(archTopGeo, this.archPrimaryMat);
      aTop.position.set(0, 8.2, 0);
      const sign = new THREE.Mesh(highwaySignGeo, signMat);
      sign.position.set(0, 7.1, 0.36);
      archGroup.add(aL, aR, aTop, sign);
      archGroup.visible = false;
      group.add(archGroup);

      // Lap Start / Finish Gantry
      const gantryGroup = new THREE.Group();
      const gL = new THREE.Mesh(archLegGeo, this.archGoldMat);
      gL.position.set(-9.2, 4.1, 0);
      const gR = new THREE.Mesh(archLegGeo, this.archGoldMat);
      gR.position.set(9.2, 4.1, 0);
      const gTop = new THREE.Mesh(archTopGeo, this.archGoldMat);
      gTop.position.set(0, 8.2, 0);
      const gBanner = new THREE.Mesh(highwaySignGeo, signMat);
      gBanner.position.set(0, 7.1, 0.36);
      gantryGroup.add(gL, gR, gTop, gBanner);
      gantryGroup.visible = false;
      group.add(gantryGroup);

      this.scene.add(group);
      this.slices.push({
        group,
        curbGoldGroup,
        curbCyanGroup,
        treeLeft,
        treeRight,
        lampLeft,
        lampRight,
        bldgLeft,
        bldgRight,
        archGroup,
        gantryGroup,
        nileWaterRight,
      });
    }
  }

  private buildRampAndRingPools(): void {
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(14, 0);
    rampShape.lineTo(14, 1.35);
    rampShape.closePath();

    const rampGeo = new THREE.ExtrudeGeometry(rampShape, {depth: 2.1, bevelEnabled: false});
    rampGeo.center();
    rampGeo.rotateY(Math.PI / 2);

    const rampDeckMat = new THREE.MeshStandardMaterial({
      map: this.rampTex,
      roughness: 0.32,
      metalness: 0.55,
      emissive: 0x1e293b,
      emissiveIntensity: 0.45,
    });
    const rampRailGeo = new THREE.BoxGeometry(0.14, 0.2, 14.1);
    const rampRailMat = new THREE.MeshBasicMaterial({color: 0xf59e0b});

    this.disposables.push(rampGeo, rampDeckMat, rampRailGeo, rampRailMat);

    for (let i = 0; i < 6; i++) {
      const rg = new THREE.Group();
      const body = new THREE.Mesh(rampGeo, rampDeckMat);
      body.position.y = 0.68;
      rg.add(body);
      for (const sx of [-1.05, 1.05]) {
        const rl = new THREE.Mesh(rampRailGeo, rampRailMat);
        rl.position.set(sx, 0.72, 0);
        rl.rotation.x = 0.095;
        rg.add(rl);
      }
      rg.visible = false;
      this.scene.add(rg);
      this.rampPool.push(rg);
    }

    const torusOuterGeo = new THREE.TorusGeometry(1.05, 0.13, 10, 24);
    const torusInnerGeo = new THREE.TorusGeometry(0.95, 0.05, 8, 24);
    const goldRingMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      metalness: 0.9,
      roughness: 0.15,
    });
    const whiteRingMat = new THREE.MeshBasicMaterial({color: 0xffffff});
    this.disposables.push(torusOuterGeo, torusInnerGeo, goldRingMat, whiteRingMat);

    for (let i = 0; i < 12; i++) {
      const bg = new THREE.Group();
      const outer = new THREE.Mesh(torusOuterGeo, goldRingMat);
      const inner = new THREE.Mesh(torusInnerGeo, whiteRingMat);
      bg.add(outer, inner);
      bg.visible = false;
      this.scene.add(bg);
      this.ringPool.push(bg);
    }
  }

  private buildSparkPool(): void {
    const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.45);
    this.disposables.push(sparkGeo);
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({color: 0xfbbf24, transparent: true, opacity: 1});
      const m = new THREE.Mesh(sparkGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.sparkMeshes.push(m);
      this.disposables.push(mat);
    }
  }

  private buildSkidPool(): void {
    const skidGeo = new THREE.PlaneGeometry(0.32, 2.35);
    skidGeo.rotateX(-Math.PI / 2);
    this.disposables.push(skidGeo);

    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(skidGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.disposables.push(mat);
      this.skidPool.push({
        active: false,
        wx: 0,
        wz: 0,
        yaw: 0,
        life: 0,
        maxLife: 2.2,
        color: 0x22d3ee,
        mesh,
      });
    }
  }

  private stampSkidPair(r: RacerRenderState, carWx: number): void {
    const lastZ = this.lastSkidStampZ.get(r.id) ?? -9999;
    if (r.z - lastZ < 1.6) return;
    this.lastSkidStampZ.set(r.id, r.z);

    const glowColor = r.nitroActive ? 0x22d3ee : 0xf59e0b;
    const tireOffsets = [-0.96, 0.96];
    for (const offX of tireOffsets) {
      const slot = this.skidPool[this.skidCursor];
      this.skidCursor = (this.skidCursor + 1) % SKID_POOL_SIZE;
      slot.active = true;
      slot.wx = carWx + offX;
      slot.wz = r.z + 1.35;
      slot.yaw = -r.steerYaw * 0.24;
      slot.life = 2.1;
      slot.maxLife = 2.1;
      slot.color = glowColor;
    }
  }

  public applyTrackTheme(trackId: DriftTrackId): void {
    if (this.currentTrackId === trackId) return;
    this.currentTrackId = trackId;
    const meta = getTrackMeta(trackId);

    this.scene.background = new THREE.Color(meta.skyHorizon);
    this.scene.fog = new THREE.Fog(meta.fogColor, 76, 250);
    this.hemiLight.color.set(meta.skyHorizon);
    this.hemiLight.groundColor.set(meta.groundDark);

    // Update sky dome texture
    const prevSky = this.skyMat.map;
    const newSky = createSkyPanoramaTexture(meta);
    this.skyMat.map = newSky;
    this.skyMat.needsUpdate = true;
    prevSky?.dispose();

    // Update glossy wet asphalt texture + puddle roughness map
    const prevRoad = this.roadTex;
    const prevRough = this.roadRoughTex;
    this.roadTex = createRoadAsphaltTexture(meta, this.renderer.capabilities.getMaxAnisotropy());
    this.roadRoughTex = createRoadRoughnessTexture(meta.wetness);
    this.roadMat.map = this.roadTex;
    this.roadMat.roughnessMap = this.roadRoughTex;
    this.roadMat.roughness = 0.95; // Driven smoothly by roughnessMap puddles!
    this.roadMat.metalness = 0.28 + meta.wetness * 0.22;
    this.roadMat.needsUpdate = true;
    prevRoad?.dispose();
    prevRough?.dispose();

    this.groundMat.color.set(meta.groundDark);
    this.curbCyanMat.color.set(meta.shoulderDark);
    this.curbGoldMat.color.set(meta.shoulderLight);
    this.bldgAccentMat.color.set(meta.accent);
    this.bldgSecondaryMat.color.set(meta.secondaryAccent);
    this.lampGlowMat.color.set(meta.lampColor);
    this.archPrimaryMat.color.set(meta.accent);
    this.archGoldMat.color.set(meta.secondaryAccent);

    if (meta.id === 'tokyo') {
      this.treeCanopyMat.color.set(0xec4899);
    } else if (meta.id === 'paris') {
      this.treeCanopyMat.color.set(0xd97706);
    } else if (meta.id === 'miami') {
      this.treeCanopyMat.color.set(0x0f766e);
    } else {
      this.treeCanopyMat.color.set(0x115e3b);
    }

    this.beamGroup.visible = !meta.tunnel;
    this.rainLines.visible = meta.rain > 0.05;
  }

  private getOrCreateCarHandle(r: RacerRenderState): CarMeshHandle {
    const existing = this.racerMeshes.get(r.id);
    if (existing && existing.carId === r.carId && existing.isBoss === Boolean(r.isBoss)) {
      return existing.handle;
    }
    if (existing) {
      this.scene.remove(existing.handle.group);
      existing.handle.disposeMaterials();
    }
    const handle = buildCarMesh3D(getCarSpec(r.carId), Boolean(r.isBoss));
    this.scene.add(handle.group);
    this.racerMeshes.set(r.id, {handle, carId: r.carId, isBoss: Boolean(r.isBoss)});
    return handle;
  }

  public resize(width: number, height: number): void {
    if (this.disposed) return;
    const w = Math.max(320, Math.round(width));
    const h = Math.max(240, Math.round(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  public renderFrame(opts: {
    dt: number;
    time: number;
    track: DriftTrackData;
    cameraRacer: RacerRenderState;
    cameraRacerP2?: RacerRenderState;
    allRacers: RacerRenderState[];
    cameraMode: DriftCameraMode;
    splitScreen: boolean;
    shakeX: number;
    shakeY: number;
    nearMissBoost?: number;
    particles: DriftParticle[];
  }): void {
    if (this.disposed || this.contextLost) return;
    this.applyTrackTheme(opts.track.trackId);

    // Animate scrolling chevron barriers & drifting twilight light beams
    this.barrierTex.offset.x = -(opts.time * 1.65) % 1;
    if (this.beamGroup.visible) {
      for (let i = 0; i < this.beamMeshes.length; i++) {
        const bm = this.beamMeshes[i];
        bm.rotation.z =
          (i % 2 === 0 ? 0.34 : -0.34) + Math.sin(opts.time * 0.45 + i * 1.3) * 0.16;
      }
    }

    const w = this.renderer.domElement.clientWidth || 800;
    const h = this.renderer.domElement.clientHeight || 500;

    if (opts.splitScreen && opts.cameraRacerP2) {
      this.renderer.setScissorTest(true);
      const halfH = Math.floor(h / 2);

      this.updateSceneForViewport(opts, opts.cameraRacer, w / Math.max(1, halfH), this.camera);
      this.renderer.setViewport(0, halfH, w, h - halfH);
      this.renderer.setScissor(0, halfH, w, h - halfH);
      this.renderer.render(this.scene, this.camera);

      this.updateSceneForViewport(opts, opts.cameraRacerP2, w / Math.max(1, halfH), this.cameraP2);
      this.renderer.setViewport(0, 0, w, halfH);
      this.renderer.setScissor(0, 0, w, halfH);
      this.renderer.render(this.scene, this.cameraP2);
    } else {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      this.updateSceneForViewport(opts, opts.cameraRacer, w / Math.max(1, h), this.camera);
      this.renderer.render(this.scene, this.camera);
    }
  }

  private updateSceneForViewport(
    opts: {
      dt: number;
      time: number;
      track: DriftTrackData;
      allRacers: RacerRenderState[];
      cameraMode: DriftCameraMode;
      shakeX: number;
      shakeY: number;
      nearMissBoost?: number;
      particles: DriftParticle[];
    },
    camRacer: RacerRenderState,
    aspect: number,
    activeCam: THREE.PerspectiveCamera
  ): void {
    const {dt, time, track, allRacers, cameraMode, shakeX, shakeY, nearMissBoost = 0, particles} =
      opts;
    const trackMeta = getTrackMeta(track.trackId);
    const camZ = camRacer.z;
    const camRef = evalWorldXY(track, camZ);
    const lapLen = track.lapLength;

    this.wheelSpin += (camRacer.speed / 3.6) * dt * 2.8;
    this.skyMesh.rotation.y = camRef.dx * 1.4;

    // 1. Update 56 3D Road Slices & Vibrant Cyber-Luxury City Props
    const baseSeg = Math.floor((camZ - ROAD_LOOKBACK) / SLICE_STEP_Z);
    for (let i = 0; i < ROAD_SLICES; i++) {
      const segIdx = baseSeg + i;
      const segZ = segIdx * SLICE_STEP_Z;
      const dz = segZ - camZ;
      const tr = getRelativeRoadTransform(track, camZ, camRef, dz);
      const sl = this.slices[i];

      sl.group.position.set(tr.rx, tr.ry, tr.rz);
      sl.group.rotation.set(tr.pitch, tr.yaw, 0);

      const alt = (segIdx & 1) === 0;
      sl.curbGoldGroup.visible = alt;
      sl.curbCyanGroup.visible = !alt;
      sl.nileWaterRight.visible = trackMeta.id === 'cairo';

      if (trackMeta.tunnel) {
        sl.treeLeft.visible = false;
        sl.treeRight.visible = false;
        sl.lampLeft.visible = false;
        sl.lampRight.visible = false;
        sl.bldgLeft.visible = false;
        sl.bldgRight.visible = false;
        sl.gantryGroup.visible = false;
        sl.archGroup.visible = segIdx % 3 === 0;
      } else {
        sl.archGroup.visible = segIdx % 26 === 0;
        const modZ = ((segZ % lapLen) + lapLen) % lapLen;
        sl.gantryGroup.visible = modZ < SLICE_STEP_Z;

        const showLamps = segIdx % 4 === 0;
        sl.lampLeft.visible = showLamps;
        sl.lampRight.visible = showLamps;

        const showTrees = trackMeta.treeStyle !== 'none' && segIdx % 4 === 2;
        sl.treeLeft.visible = showTrees;
        sl.treeRight.visible = showTrees;

        const showBldg = segIdx % 4 === 1;
        sl.bldgLeft.visible = showBldg;
        sl.bldgRight.visible = showBldg && trackMeta.id !== 'cairo';
        if (showBldg) {
          const hScaleL = 0.72 + ((Math.abs(segIdx) * 17) % 10) * 0.095;
          const hScaleR = 0.72 + ((Math.abs(segIdx) * 23) % 10) * 0.095;
          sl.bldgLeft.scale.set(1, hScaleL, 1);
          sl.bldgRight.scale.set(1, hScaleR, 1);
        }
      }
    }

    // 2. Position Single-Lane 3D Jump Ramps
    let rampUsed = 0;
    const baseLap = Math.floor(camZ / lapLen);
    for (const ramp of track.ramps) {
      for (const lapOff of [0, 1]) {
        if (rampUsed >= this.rampPool.length) break;
        const zWorld = (baseLap + lapOff) * lapLen + ramp.z;
        const dz = zWorld - camZ;
        if (dz < -18 || dz > 245) continue;
        const tr = getRelativeRoadTransform(track, camZ, camRef, dz);
        const mesh = this.rampPool[rampUsed++];
        mesh.visible = true;
        mesh.position.set(tr.rx + ramp.laneX * ROAD_HALF_WIDTH, tr.ry, tr.rz);
        mesh.rotation.set(tr.pitch, tr.yaw, 0);
      }
    }
    for (let i = rampUsed; i < this.rampPool.length; i++) {
      this.rampPool[i].visible = false;
    }

    // 3. Position Single-Lane 3D Golden Boost Rings
    let ringUsed = 0;
    for (const ring of track.rings) {
      for (const lapOff of [0, 1]) {
        if (ringUsed >= this.ringPool.length) break;
        const zWorld = (baseLap + lapOff) * lapLen + ring.z;
        const dz = zWorld - camZ;
        if (dz < -10 || dz > 245) continue;
        const key = `${camRacer.id}_${baseLap + lapOff}_${ring.id}`;
        if (ring.collectedBy.has(key)) continue;
        const tr = getRelativeRoadTransform(track, camZ, camRef, dz);
        const mesh = this.ringPool[ringUsed++];
        mesh.visible = true;
        mesh.position.set(tr.rx + ring.laneX * ROAD_HALF_WIDTH, tr.ry + 1.15, tr.rz);
        mesh.rotation.set(tr.pitch, tr.yaw + time * 2.4 + ring.id, 0);
      }
    }
    for (let i = ringUsed; i < this.ringPool.length; i++) {
      this.ringPool[i].visible = false;
    }

    // 4. Position ALL 3D Cars + Animate Wheels, Drift Yaw, Skidmarks & Dual Nitro Flames
    const activeIds = new Set<string>();
    for (const r of allRacers) {
      const dz = r.z - camZ;
      const handle = this.getOrCreateCarHandle(r);
      activeIds.add(r.id);

      if (dz < -22 || dz > 280) {
        handle.group.visible = false;
        continue;
      }
      handle.group.visible = !(cameraMode === 'cockpit' && r.id === camRacer.id);

      const tr = getRelativeRoadTransform(track, camZ, camRef, dz);
      const laneOffset = r.x * ROAD_HALF_WIDTH * 0.92;
      const wx = tr.rx + laneOffset;
      handle.group.position.set(wx, tr.ry + r.y, tr.rz);
      handle.group.rotation.set(tr.pitch, tr.yaw, 0);

      // Stamp glowing drift skidmarks behind rear tires!
      if (r.driftAmount > 0.24 && r.y <= 0.14 && r.speed > 130 && dz >= -8 && dz < 140) {
        this.stampSkidPair(r, laneOffset);
      }

      const wreckSpin = r.wreckedTimer > 0 ? time * 14 : 0;
      handle.bodyRoot.rotation.y = -r.steerYaw * 0.26 + wreckSpin;
      handle.bodyRoot.rotation.z = -r.steerYaw * 0.065;

      for (const fw of handle.frontWheels) {
        fw.rotation.y = -r.steerYaw * 0.44;
      }
      for (const wMesh of handle.wheelSpinMeshes) {
        wMesh.rotation.x = -this.wheelSpin;
      }

      handle.tailMat.emissiveIntensity = r.braking ? 5.6 : r.nitroActive ? 3.8 : 2.3;

      const flamesOn = r.nitroActive && r.wreckedTimer <= 0;
      handle.flameLeft.visible = flamesOn;
      handle.flameRight.visible = flamesOn;
      if (flamesOn) {
        const flicker = 0.85 + Math.sin(time * 58) * 0.26;
        handle.flameLeft.scale.set(flicker, flicker, 0.95 + flicker * 0.72);
        handle.flameRight.scale.set(flicker, flicker, 0.95 + flicker * 0.72);
      }

      const sf = r.shieldFlash ?? 0;
      handle.shieldMesh.visible = sf > 0.04;
      if (sf > 0.04) {
        (handle.shieldMesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.6, sf * 0.6);
      }
    }

    for (const [id, entry] of this.racerMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.handle.group);
        entry.handle.disposeMaterials();
        this.racerMeshes.delete(id);
      }
    }

    // 5. Render Persistent Glowing Tire Skidmarks on Wet Asphalt
    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      const slot = this.skidPool[i];
      if (!slot.active) {
        slot.mesh.visible = false;
        continue;
      }
      slot.life -= dt;
      const dzSkid = slot.wz - camZ;
      if (slot.life <= 0 || dzSkid < -16 || dzSkid > 150) {
        slot.active = false;
        slot.mesh.visible = false;
        continue;
      }
      const trS = getRelativeRoadTransform(track, camZ, camRef, dzSkid);
      slot.mesh.visible = true;
      slot.mesh.position.set(trS.rx + slot.wx, trS.ry + 0.025, trS.rz);
      slot.mesh.rotation.set(trS.pitch, trS.yaw + slot.yaw, 0);
      const smat = slot.mesh.material as THREE.MeshBasicMaterial;
      smat.color.setHex(slot.color);
      smat.opacity = Math.max(0, (slot.life / slot.maxLife) * 0.58);
    }

    // 6. Dynamic Chase Camera Banking & FOV Zoom-Out (Nitro + Near-Miss!)
    const camTr = getRelativeRoadTransform(track, camZ, camRef, 0);
    const camWorldX = camRacer.x * ROAD_HALF_WIDTH * 0.92;
    const camWorldY = camTr.ry + camRacer.y;

    const boostKick = (camRacer.nitroActive ? 1 : 0) + Math.min(1, nearMissBoost) * 0.65;
    const targetFov =
      cameraMode === 'cockpit'
        ? 72 + boostKick * 12
        : 64 + Math.min(16, boostKick * 13);

    const nextFov = THREE.MathUtils.damp(activeCam.fov, targetFov, 7.5, dt);
    if (Math.abs(activeCam.fov - nextFov) > 0.03 || Math.abs(activeCam.aspect - aspect) > 0.002) {
      activeCam.fov = nextFov;
      activeCam.aspect = aspect;
      activeCam.updateProjectionMatrix();
    }

    if (cameraMode === 'cockpit') {
      activeCam.position.set(
        camWorldX + shakeX * 0.022,
        camWorldY + 1.15 + shakeY * 0.022,
        -0.6
      );
      _v1.set(camWorldX + camRacer.steerYaw * 2.5, camWorldY + 1.05, -26);
      activeCam.lookAt(_v1);
    } else {
      const distBack = cameraMode === 'low' ? 6.2 : camRacer.nitroActive ? 8.5 : 7.1;
      const heightUp = cameraMode === 'low' ? 2.1 : 3.05;
      const targetX = camWorldX * 0.88 - camRacer.steerYaw * 0.6 + shakeX * 0.035;
      const targetY = camWorldY + heightUp + shakeY * 0.035;
      activeCam.position.x = THREE.MathUtils.damp(activeCam.position.x, targetX, 11, dt);
      activeCam.position.y = THREE.MathUtils.damp(activeCam.position.y, targetY, 9.5, dt);
      activeCam.position.z = THREE.MathUtils.damp(activeCam.position.z, distBack, 8, dt);

      _v2.set(camWorldX * 0.72 + camRacer.steerYaw * 1.45, camWorldY + 1.25, -22);
      activeCam.lookAt(_v2);

      const targetRoll = -camRacer.steerYaw * 0.075 - Math.max(-0.04, Math.min(0.04, camRef.dx * 0.35));
      this.camRoll = THREE.MathUtils.damp(this.camRoll, targetRoll, 8, dt);
      activeCam.rotation.z += this.camRoll;
    }

    this.headLight.position.set(camWorldX, camWorldY + 1.85, -8.5);
    this.headLight.color.set(camRacer.nitroActive ? 0x67e8f9 : 0xfffbeb);

    // 7. Animate 3D Rain Streaks
    if (this.rainLines.visible) {
      this.rainLines.position.x = camWorldX;
      this.rainLines.position.y = Math.sin(time * 2) * 0.1 - ((time * 28) % 6);
    }

    // 8. Update 45 Pooled 3D Spark & Explosion Meshes
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      const m = this.sparkMeshes[i];
      const p = particles[i];
      if (!p || !p.active) {
        m.visible = false;
        continue;
      }
      const dzSpark = p.wz - camZ;
      if (dzSpark < -12 || dzSpark > 180) {
        m.visible = false;
        continue;
      }
      const sTr = getRelativeRoadTransform(track, camZ, camRef, dzSpark);
      m.visible = true;
      m.position.set(sTr.rx + p.wx, sTr.ry + p.wy, sTr.rz);
      const scale = Math.max(0.2, p.size * 0.25);
      m.scale.set(scale, scale, p.kind === 'spark' ? scale * 2.2 : scale);
      const mat = m.material as THREE.MeshBasicMaterial;
      _colorTmp.set(p.color);
      mat.color.copy(_colorTmp);
      mat.opacity = Math.max(0, Math.min(1, p.life / p.maxLife));
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const entry of this.racerMeshes.values()) {
      this.scene.remove(entry.handle.group);
      entry.handle.disposeMaterials();
    }
    this.racerMeshes.clear();
    this.roadTex?.dispose();
    this.roadRoughTex?.dispose();
    this.skyMat.map?.dispose();
    this.envRT.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}

// ============================================================
// Dedicated Three.js 3D Garage Showroom Engine (Turntable!)
// ============================================================
export class DriftGarage3DShowroom {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget;
  private carHandle: CarMeshHandle | null = null;
  private currentCarId: DriftCarId | null = null;
  private floorDisc: THREE.Mesh;
  private goldRing: THREE.Mesh;
  private disposables: Array<{dispose: () => void}> = [];

  constructor(container: HTMLElement) {
    const isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.35;
    this.renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090b1a);

    const w = Math.max(240, container.clientWidth || 420);
    const h = Math.max(160, container.clientHeight || 220);
    this.renderer.setSize(w, h, false);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 60);
    this.camera.position.set(4.1, 1.9, 4.8);
    this.camera.lookAt(0, 0.55, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xa78bfa, 0x161b2c, 1.4));
    const key = new THREE.DirectionalLight(0xfff4de, 2.8);
    key.position.set(6, 10, 6);
    const rim = new THREE.DirectionalLight(0x22d3ee, 1.6);
    rim.position.set(-6, 4, -5);
    this.scene.add(key, rim);

    const discGeo = new THREE.CylinderGeometry(3.2, 3.3, 0.14, 36);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x0e1424,
      metalness: 0.85,
      roughness: 0.16,
    });
    this.floorDisc = new THREE.Mesh(discGeo, discMat);
    this.floorDisc.position.y = -0.07;

    const ringGeo = new THREE.TorusGeometry(3.22, 0.05, 8, 48);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({color: 0xf5b942});
    this.goldRing = new THREE.Mesh(ringGeo, ringMat);
    this.goldRing.position.y = 0.02;

    this.scene.add(this.floorDisc, this.goldRing);
    this.disposables.push(discGeo, discMat, ringGeo, ringMat);
  }

  public render(carSpec: DriftCarSpec, time: number, width: number, height: number): void {
    const w = Math.max(240, Math.round(width));
    const h = Math.max(160, Math.round(height));
    const curW = this.renderer.domElement.clientWidth;
    const curH = this.renderer.domElement.clientHeight;
    if (Math.abs(curW - w) > 2 || Math.abs(curH - h) > 2) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }

    if (this.currentCarId !== carSpec.id || !this.carHandle) {
      if (this.carHandle) {
        this.scene.remove(this.carHandle.group);
        this.carHandle.disposeMaterials();
      }
      this.carHandle = buildCarMesh3D(carSpec, false);
      this.scene.add(this.carHandle.group);
      this.currentCarId = carSpec.id;
    }

    this.carHandle.group.rotation.y = time * 0.55;
    this.carHandle.flameLeft.visible = Math.sin(time * 2.2) > 0.3;
    this.carHandle.flameRight.visible = Math.sin(time * 2.2) > 0.3;
    for (const wMesh of this.carHandle.wheelSpinMeshes) {
      wMesh.rotation.x = -time * 4;
    }
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.carHandle) {
      this.scene.remove(this.carHandle.group);
      this.carHandle.disposeMaterials();
      this.carHandle = null;
    }
    this.envRT.dispose();
    for (const d of this.disposables) d.dispose();
    this.renderer.dispose();
  }
}
