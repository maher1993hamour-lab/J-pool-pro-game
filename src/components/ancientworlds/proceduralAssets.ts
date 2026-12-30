import * as THREE from 'three';
import type {AncientRegionId, ArtifactModelKind, ExcavationStage} from './types';

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Lightweight 128x128 soil texture (no expensive multi-thousand path fills or heavy bump maps)
 */
export function createSoilTexture(
  baseHex: string,
  grainSeed: number,
  maxAnisotropy: number,
  repeat = 2
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const r = Math.round(base.r * 255);
  const g = Math.round(base.g * 255);
  const b = Math.round(base.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const px = hash2d(i, 1.3, grainSeed) * size;
    const py = hash2d(i, 7.9, grainSeed) * size;
    const s = 1.5 + hash2d(i, 3.1, grainSeed) * 2.5;
    const delta = (hash2d(i, 5.7, grainSeed) - 0.5) * 34;
    const cr = Math.max(0, Math.min(255, Math.round(r + delta)));
    const cg = Math.max(0, Math.min(255, Math.round(g + delta * 0.92)));
    const cb = Math.max(0, Math.min(255, Math.round(b + delta * 0.8)));
    ctx.fillStyle = `rgba(${cr},${cg},${cb},0.45)`;
    ctx.fillRect(px, py, s, s);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = Math.min(2, maxAnisotropy);
  return map;
}

export function createAshlarTexture(
  baseHex: string,
  mortarHex: string,
  maxAnisotropy: number,
  rows = 5,
  cols = 4
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);

  const base = new THREE.Color(baseHex);
  const rh = size / rows;
  const cw = size / cols;

  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 0.9 + hash2d(col + 3, row + 7, 19) * 0.2;
      const cr = Math.min(255, Math.round(base.r * 255 * shade));
      const cg = Math.min(255, Math.round(base.g * 255 * shade));
      const cb = Math.min(255, Math.round(base.b * 255 * shade));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(col * cw + offset + 1.5, row * rh + 1.5, cw - 3, rh - 3);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(2, maxAnisotropy);
  return map;
}

export function createCuneiformTexture(baseHex: string, maxAnisotropy: number, isRosetta = false): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isRosetta ? 'rgba(235, 210, 150, 0.55)' : 'rgba(54, 34, 18, 0.55)';
  ctx.lineWidth = 1.5;
  const rows = 5;
  for (let r = 1; r < rows; r++) {
    const y = (size / rows) * r;
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(size - 10, y);
    ctx.stroke();
  }

  ctx.fillStyle = isRosetta ? 'rgba(246, 224, 165, 0.85)' : 'rgba(42, 25, 13, 0.85)';
  for (let r = 0; r < rows; r++) {
    const cy = (size / rows) * r + size / (rows * 2);
    for (let c = 0; c < 6; c++) {
      const cx = 16 + c * 19;
      ctx.fillRect(cx - 5, cy - 2, 10, 3);
      if ((c + r) % 2 === 0) ctx.fillRect(cx - 2, cy - 5, 3, 9);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(2, maxAnisotropy);
  return tex;
}

export function createSkyGradientTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.58, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 12, 6, 0.45)');
  grad.addColorStop(0.6, 'rgba(18, 12, 6, 0.16)');
  grad.addColorStop(1, 'rgba(18, 12, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Low-poly high-shine composite 3D models for all 15 rare archaeological artifacts.
 * Segment counts are capped strictly (<=16) for smooth 60 FPS on phones & iPads.
 */
export function createArtifactModel(kind: ArtifactModelKind, maxAnisotropy = 2): THREE.Group {
  const group = new THREE.Group();
  group.name = `artifact_${kind}`;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x3a2404,
    emissiveIntensity: 0.25,
  });
  const lapisMat = new THREE.MeshStandardMaterial({
    color: 0x1d56a8,
    roughness: 0.28,
    metalness: 0.18,
  });
  const turquoiseMat = new THREE.MeshStandardMaterial({
    color: 0x26b5a8,
    roughness: 0.3,
    metalness: 0.12,
  });
  const alabasterMat = new THREE.MeshStandardMaterial({
    color: 0xf6ead2,
    roughness: 0.3,
    metalness: 0.04,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb97c44,
    roughness: 0.32,
    metalness: 0.82,
  });
  const roseStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd98772,
    roughness: 0.72,
    metalness: 0.04,
  });
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xe8d9ba,
    roughness: 0.75,
    metalness: 0.04,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x2c323b,
    roughness: 0.45,
    metalness: 0.18,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xc5744a,
    roughness: 0.78,
    metalness: 0.03,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf5ebd7,
    roughness: 0.36,
    metalness: 0.05,
  });

  if (kind === 'tut_mask') {
    // Iconic Pharaoh Nemes headdress + golden face + lapis stripes + cobra & beard
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 14), goldMat);
    collar.position.y = 0.07;
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 8, 16), turquoiseMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 0.14;

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.46, 12), goldMat);
    head.position.y = 0.4;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), goldMat);
    crown.position.y = 0.62;

    // Nemes side wings
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.22), goldMat);
    wingL.position.set(-0.27, 0.36, -0.02);
    wingL.rotation.z = 0.18;
    const wingR = wingL.clone();
    wingR.position.x = 0.27;
    wingR.rotation.z = -0.18;

    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.07, 0.23), lapisMat);
    stripeL.position.set(-0.27, 0.42, -0.02);
    stripeL.rotation.z = 0.18;
    const stripeR = stripeL.clone();
    stripeR.position.x = 0.27;
    stripeR.rotation.z = -0.18;

    // Royal beard & cobra uraeus
    const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.028, 0.24, 8), lapisMat);
    beard.position.set(0, 0.14, 0.22);
    beard.rotation.x = -0.25;
    const cobra = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.14, 8), goldMat);
    cobra.position.set(0, 0.72, 0.2);

    // Eyes
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.04), lapisMat);
    eyeL.position.set(-0.08, 0.46, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;

    group.add(collar, collarRing, head, crown, wingL, wingR, stripeL, stripeR, beard, cobra, eyeL, eyeR);
  } else if (kind === 'ugarit_tablet') {
    const tex = createCuneiformTexture('#c59f6e', maxAnisotropy);
    const faceMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.78});
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.56), faceMat);
    slab.position.y = 0.16;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.6), goldMat);
    frame.position.y = 0.08;
    const stand = new THREE.Group();
    stand.add(slab, frame);
    stand.rotation.x = 0.32;
    stand.position.y = 0.06;
    group.add(stand);
  } else if (kind === 'winged_bull') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.92), basaltMat);
    plinth.position.y = 0.05;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.66), limestoneMat);
    torso.position.set(0, 0.4, 0);
    for (const [lx, lz] of [
      [-0.13, 0.24],
      [0.13, 0.24],
      [-0.13, -0.24],
      [0.13, -0.24],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.26, 8), limestoneMat);
      leg.position.set(lx, 0.18, lz);
      group.add(leg);
    }
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.54), goldMat);
    wingL.position.set(-0.23, 0.5, -0.05);
    wingL.rotation.x = 0.25;
    wingL.rotation.z = 0.2;
    const wingR = wingL.clone();
    wingR.position.x = 0.23;
    wingR.rotation.z = -0.2;

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10), goldMat);
    head.position.set(0, 0.64, 0.26);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.14, 10), lapisMat);
    crown.position.set(0, 0.8, 0.26);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.12), basaltMat);
    beard.position.set(0, 0.48, 0.36);

    group.add(plinth, torso, wingL, wingR, head, crown, beard);
  } else if (kind === 'palmyra_vessel') {
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.14, 0.08),
      new THREE.Vector2(0.32, 0.42),
      new THREE.Vector2(0.28, 0.68),
      new THREE.Vector2(0.14, 0.82),
      new THREE.Vector2(0.22, 0.94),
      new THREE.Vector2(0.17, 0.95),
      new THREE.Vector2(0.1, 0.82),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), limestoneMat);
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 16), goldMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.45;
    const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 8, 12, Math.PI), bronzeMat);
    handleL.rotation.z = Math.PI / 2;
    handleL.position.set(-0.27, 0.62, 0);
    const handleR = handleL.clone();
    handleR.rotation.z = -Math.PI / 2;
    handleR.position.x = 0.27;
    group.add(body, goldBand, handleL, handleR);
  } else if (kind === 'hammurabi_stele') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 14), bronzeMat);
    base.position.y = 0.05;
    const tex = createCuneiformTexture('#2d333d', maxAnisotropy, true);
    const shaftMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.42, metalness: 0.18});
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.72, 12), shaftMat);
    shaft.scale.set(1.1, 1, 0.68);
    shaft.position.y = 0.44;
    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), basaltMat);
    topCap.scale.set(1.1, 0.85, 0.68);
    topCap.position.y = 0.8;
    const reliefBand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.28), goldMat);
    reliefBand.position.y = 0.74;
    group.add(base, shaft, topCap, reliefBand);
  } else if (kind === 'rosetta_stone') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.38), bronzeMat);
    base.position.y = 0.045;
    const tex = createCuneiformTexture('#383e48', maxAnisotropy, true);
    const stoneFace = new THREE.MeshStandardMaterial({map: tex, roughness: 0.5, metalness: 0.1});
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.16), stoneFace);
    slab.position.y = 0.44;
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 12), basaltMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.y = 0.78;
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.18), goldMat);
    goldTrim.position.y = 0.1;
    group.add(base, slab, crest, goldTrim);
  } else if (kind === 'scarab_seal') {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 14), goldMat);
    plinth.scale.set(0.85, 1, 1.15);
    plinth.position.y = 0.05;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), lapisMat);
    body.scale.set(0.78, 0.58, 1.08);
    body.position.y = 0.18;
    const wingLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.42), goldMat);
    wingLine.position.set(0, 0.32, -0.04);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.04), goldMat);
    collar.position.set(0, 0.28, 0.14);
    const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), goldMat);
    sunDisk.position.set(0, 0.22, 0.32);
    group.add(plinth, body, wingLine, collar, sunDisk);
  } else if (kind === 'alabaster_jar') {
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.2, 0.1),
      new THREE.Vector2(0.34, 0.48),
      new THREE.Vector2(0.2, 0.72),
      new THREE.Vector2(0.28, 0.88),
      new THREE.Vector2(0.18, 0.88),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), alabasterMat);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.024, 8, 16), lapisMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.48;
    const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.02, 8, 16), goldMat);
    goldCollar.rotation.x = Math.PI / 2;
    goldCollar.position.y = 0.72;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.08, 12), goldMat);
    lid.position.y = 0.92;
    group.add(body, band, goldCollar, lid);
  } else if (kind === 'ishtar_lion') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.16), lapisMat);
    frame.position.y = 0.35;
    const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.07, 0.2), goldMat);
    goldBorder.position.y = 0.04;
    const topBorder = goldBorder.clone();
    topBorder.position.y = 0.66;
    const lionBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.1), goldMat);
    lionBody.position.set(-0.04, 0.32, 0.08);
    const mane = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), goldMat);
    mane.scale.set(1.1, 1.1, 0.65);
    mane.position.set(0.18, 0.38, 0.09);
    for (const lx of [-0.2, -0.1, 0.08, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), goldMat);
      leg.position.set(lx, 0.16, 0.08);
      group.add(leg);
    }
    group.add(frame, goldBorder, topBorder, lionBody, mane);
  } else if (kind === 'petra_relief') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.42), roseStoneMat);
    plinth.position.y = 0.05;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.42, 12), roseStoneMat);
    col.position.y = 0.31;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.44), roseStoneMat);
    cap.position.y = 0.61;
    const urn = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), goldMat);
    urn.position.set(0, 0.82, 0);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 12), goldMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0.34, 0.24);
    group.add(plinth, col, cap, urn, disc);
  } else if (kind === 'ur_ram') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.42), lapisMat);
    base.position.y = 0.04;
    const thicket = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 8), goldMat);
    thicket.position.set(0, 0.44, 0.14);
    const fleece = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.34), alabasterMat);
    fleece.position.set(0, 0.38, -0.05);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lapisMat);
    shoulder.position.set(0, 0.56, 0.04);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), goldMat);
    head.position.set(0, 0.74, 0.12);
    const hornL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 10, Math.PI * 1.2), goldMat);
    hornL.position.set(-0.1, 0.78, 0.1);
    const hornR = hornL.clone();
    hornR.position.x = 0.1;
    group.add(base, thicket, fleece, shoulder, head, hornL, hornR);
  } else if (kind === 'byblos_dagger') {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.32), basaltMat);
    stand.position.y = 0.04;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.54, 4), goldMat);
    blade.rotation.z = Math.PI / 2;
    blade.position.set(0.14, 0.24, 0);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), lapisMat);
    guard.position.set(-0.12, 0.24, 0);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), ivoryMat);
    hilt.rotation.z = Math.PI / 2;
    hilt.position.set(-0.26, 0.24, 0);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), goldMat);
    pommel.position.set(-0.4, 0.24, 0);
    group.add(stand, blade, guard, hilt, pommel);
  } else if (kind === 'baalbek_eagle') {
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.44, 0.24), limestoneMat);
    lintel.position.y = 0.26;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.34, 10), goldMat);
    body.position.set(0, 0.3, 0.13);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.07), goldMat);
    wingL.position.set(-0.24, 0.36, 0.13);
    wingL.rotation.z = 0.24;
    const wingR = wingL.clone();
    wingR.position.x = 0.24;
    wingR.rotation.z = -0.24;
    const sunDisk = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 12), turquoiseMat);
    sunDisk.position.set(0, 0.52, 0.14);
    group.add(lintel, body, wingL, wingR, sunDisk);
  } else if (kind === 'hatshepsut_obelisk') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), roseStoneMat);
    plinth.position.y = 0.06;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.72, 4), roseStoneMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = 0.48;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.2, 4), goldMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 0.94;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), goldMat);
    band.position.y = 0.45;
    group.add(plinth, shaft, tip, band);
  } else {
    // 'ur_lyre'
    const soundbox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.2), goldMat);
    soundbox.position.set(-0.04, 0.18, 0);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.62, 8), goldMat);
    armL.position.set(-0.24, 0.58, 0);
    const armR = armL.clone();
    armR.position.x = 0.18;
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.56, 8), bronzeMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(-0.03, 0.88, 0);
    const bullHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldMat);
    bullHead.position.set(0.28, 0.24, 0);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), lapisMat);
    beard.position.set(0.34, 0.14, 0);
    for (let s = 0; s < 4; s++) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.58, 6), terracottaMat);
      str.position.set(-0.15 + s * 0.08, 0.58, 0);
      group.add(str);
    }
    group.add(soundbox, armL, armR, crossbar, bullHead, beard);
  }

  return group;
}

function buildPalmTree(height = 4.2): THREE.Group {
  const palm = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({color: 0x8d6946, roughness: 0.9});
  const frondMat = new THREE.MeshStandardMaterial({color: 0x56823e, roughness: 0.78, side: THREE.DoubleSide});

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, height, 6), trunkMat);
  trunk.position.y = height / 2;
  palm.add(trunk);

  for (let f = 0; f < 5; f++) {
    const angle = (f / 5) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.2, 4), frondMat);
    frond.scale.set(1, 1, 0.18);
    frond.position.set(Math.cos(angle) * 0.9, height + 0.05, Math.sin(angle) * 0.9);
    frond.rotation.z = Math.PI / 2 - 0.36;
    frond.rotation.y = -angle;
    palm.add(frond);
  }
  return palm;
}

/**
 * Lightweight 60 FPS bright golden environment for Egypt, Levant, or Mesopotamia.
 * Zero dynamic shadow flags for maximal frame rate on mobile & iPad.
 */
export function buildStageEnvironment(
  stage: ExcavationStage,
  maxAnisotropy: number
): {group: THREE.Group; disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture>} {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];

  const groundTex = createSoilTexture(stage.palette.groundColor, stage.stageNumber * 17, maxAnisotropy, 10);
  const stoneTex = createAshlarTexture(stage.palette.stonePrimary, '#735e44', maxAnisotropy, 5, 4);
  const darkStoneTex = createAshlarTexture(stage.palette.stoneSecondary, '#544330', maxAnisotropy, 4, 3);
  disposables.push(groundTex, stoneTex, darkStoneTex);

  const groundMat = new THREE.MeshStandardMaterial({map: groundTex, roughness: 0.9});
  const stoneMat = new THREE.MeshStandardMaterial({map: stoneTex, roughness: 0.85});
  const stoneDarkMat = new THREE.MeshStandardMaterial({map: darkStoneTex, roughness: 0.88});
  const woodMat = new THREE.MeshStandardMaterial({color: 0x9b7248, roughness: 0.85});
  const ropeMat = new THREE.MeshStandardMaterial({color: 0xefe0b6, roughness: 0.88});
  disposables.push(groundMat, stoneMat, stoneDarkMat, woodMat, ropeMat);

  // Trench spans [-3.2, 3.2] around origin
  const pitHalf = 3.2;
  const outer = 52;
  const makeSlab = (w: number, d: number, x: number, z: number) => {
    const geo = new THREE.BoxGeometry(w, 1.2, d);
    const mesh = new THREE.Mesh(geo, groundMat);
    mesh.position.set(x, -0.6, z);
    disposables.push(geo);
    group.add(mesh);
  };
  makeSlab(outer * 2, outer - pitHalf, 0, -(pitHalf + (outer - pitHalf) / 2));
  makeSlab(outer * 2, outer - pitHalf, 0, pitHalf + (outer - pitHalf) / 2);
  makeSlab(outer - pitHalf, pitHalf * 2, -(pitHalf + (outer - pitHalf) / 2), 0);
  makeSlab(outer - pitHalf, pitHalf * 2, pitHalf + (outer - pitHalf) / 2, 0);

  // Pit bottom floor at y = -1.65
  const floorGeo = new THREE.BoxGeometry(pitHalf * 2 + 0.4, 0.25, pitHalf * 2 + 0.4);
  const floor = new THREE.Mesh(floorGeo, stoneDarkMat);
  floor.position.y = -1.78;
  disposables.push(floorGeo);
  group.add(floor);

  // Corner wooden posts & perimeter string rails
  const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.85, 6);
  disposables.push(postGeo);
  for (const [px, pz] of [
    [-pitHalf - 0.14, -pitHalf - 0.14],
    [pitHalf + 0.14, -pitHalf - 0.14],
    [pitHalf + 0.14, pitHalf + 0.14],
    [-pitHalf - 0.14, pitHalf + 0.14],
  ]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 0.42, pz);
    group.add(post);
  }

  for (const [w, d, rx, rz] of [
    [pitHalf * 2 + 0.28, 0.05, 0, -pitHalf - 0.14],
    [pitHalf * 2 + 0.28, 0.05, 0, pitHalf + 0.14],
    [0.05, pitHalf * 2 + 0.28, -pitHalf - 0.14, 0],
    [0.05, pitHalf * 2 + 0.28, pitHalf + 0.14, 0],
  ]) {
    const rg = new THREE.BoxGeometry(w, 0.045, d);
    disposables.push(rg);
    const r = new THREE.Mesh(rg, ropeMat);
    r.position.set(rx, 0.65, rz);
    group.add(r);
  }

  // Pit retaining walls
  for (const [w, d, x, z] of [
    [pitHalf * 2 + 0.36, 0.2, 0, -pitHalf - 0.1],
    [pitHalf * 2 + 0.36, 0.2, 0, pitHalf + 0.1],
    [0.2, pitHalf * 2 + 0.36, -pitHalf - 0.1, 0],
    [0.2, pitHalf * 2 + 0.36, pitHalf + 0.1, 0],
  ]) {
    const wg = new THREE.BoxGeometry(w, 1.85, d);
    disposables.push(wg);
    const wall = new THREE.Mesh(wg, stoneDarkMat);
    wall.position.set(x, -0.92, z);
    group.add(wall);
  }

  // Regional Monuments (ultra low-poly silhouettes)
  const region: AncientRegionId = stage.regionId;
  if (region === 'egypt') {
    const pyr1 = new THREE.Mesh(new THREE.ConeGeometry(14, 12, 4), stoneMat);
    pyr1.rotation.y = Math.PI / 4;
    pyr1.position.set(-12, 6, -32);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 2.4, 4),
      new THREE.MeshStandardMaterial({color: 0xf6cf65, roughness: 0.35, metalness: 0.65})
    );
    cap.rotation.y = Math.PI / 4;
    cap.position.set(-12, 10.8, -32);

    const pyr2 = new THREE.Mesh(new THREE.ConeGeometry(9.5, 8.2, 4), stoneDarkMat);
    pyr2.rotation.y = Math.PI / 4;
    pyr2.position.set(14, 4.1, -36);

    const templeWall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.2, 1.8), stoneMat);
    templeWall.position.set(0, 1.1, -6.5);

    const palm1 = buildPalmTree(4.6);
    palm1.position.set(8.5, 0, -9.5);
    const palm2 = buildPalmTree(4.0);
    palm2.position.set(-9.2, 0, -8.5);
    group.add(pyr1, cap, pyr2, templeWall, palm1, palm2);
  } else if (region === 'levant') {
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 22),
      new THREE.MeshStandardMaterial({color: 0x2682b5, roughness: 0.3, metalness: 0.15})
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.04, -38);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.4, 1.3), stoneMat);
    backWall.position.set(0, 1.2, -6.3);
    for (const cx of [-4.2, -1.8, 1.8, 4.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 2.5, 8), stoneMat);
      col.position.set(cx, 1.25, -5.0);
      group.add(col);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 1.1), stoneDarkMat);
    lintel.position.set(0, 2.7, -5.0);
    group.add(sea, backWall, lintel);
  } else {
    // Mesopotamia Ziggurat
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(22, 4.2, 15), stoneDarkMat);
    t1.position.set(0, 2.1, -24);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 11), stoneMat);
    t2.position.set(0, 5.8, -24);
    const shrine = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 2.1, 4.8),
      new THREE.MeshStandardMaterial({color: 0x2b6cb0, roughness: 0.4, metalness: 0.2})
    );
    shrine.position.set(0, 8.4, -24);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.3, 1.6), stoneDarkMat);
    gate.position.set(0, 1.15, -6.4);
    const palm = buildPalmTree(4.6);
    palm.position.set(-8.6, 0, -9.8);
    group.add(t1, t2, shrine, gate, palm);
  }

  return {group, disposables};
}
