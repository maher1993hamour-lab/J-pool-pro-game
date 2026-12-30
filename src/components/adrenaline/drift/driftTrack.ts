// Royal Neon Drift 3D — Deterministic Spline Track Generator & Props

import type {DriftTrackId} from './driftTypes';

export interface TrackRamp {
  z: number;
  laneX: number; // -0.7 .. 0.7
  width: number; // fraction of road half-width
  length: number;
}

export interface TrackRing {
  id: number;
  z: number;
  laneX: number;
  collectedBy: Set<string>;
}

export interface RoadSample {
  curve: number; // -1..1 lateral bend
  elevation: number; // vertical hill height
  slope: number;
}

export interface DriftTrackData {
  trackId: DriftTrackId;
  seed: number;
  lapLength: number;
  ramps: TrackRamp[];
  rings: TrackRing[];
  curveHarmonics: Array<{freq: number; phase: number; amp: number}>;
  hillHarmonics: Array<{freq: number; phase: number; amp: number}>;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LANE_CENTERS = [-0.72, -0.25, 0.25, 0.72] as const;

export function generateDriftTrack(
  trackId: DriftTrackId,
  seed: number,
  lapLength = 4200
): DriftTrackData {
  const rand = mulberry32(seed * 2654435761 + trackId.length * 997);

  const curveHarmonics = [
    {freq: (Math.PI * 2) / lapLength, phase: rand() * Math.PI * 2, amp: 0.55 + rand() * 0.35},
    {freq: (Math.PI * 6) / lapLength, phase: rand() * Math.PI * 2, amp: 0.35 + rand() * 0.25},
    {freq: (Math.PI * 10) / lapLength, phase: rand() * Math.PI * 2, amp: 0.18 + rand() * 0.18},
  ];

  const hillMult = trackId === 'miami' ? 0.55 : trackId === 'tunnel' ? 0.35 : trackId === 'cairo' ? 0.65 : 0.85;
  const hillHarmonics = [
    {freq: (Math.PI * 4) / lapLength, phase: rand() * Math.PI * 2, amp: 14 * hillMult},
    {freq: (Math.PI * 8) / lapLength, phase: rand() * Math.PI * 2, amp: 6.5 * hillMult},
  ];

  const ramps: TrackRamp[] = [];
  const rampCount = Math.max(4, Math.floor(lapLength / 450));
  for (let i = 0; i < rampCount; i++) {
    const z = 320 + i * (lapLength / rampCount) + (rand() - 0.5) * 80;
    const laneX = LANE_CENTERS[Math.floor(rand() * LANE_CENTERS.length)];
    ramps.push({
      z: ((z % lapLength) + lapLength) % lapLength,
      laneX,
      width: 0.11, // Fits neatly inside 1 of the 4 lanes
      length: 16,
    });
  }

  const rings: TrackRing[] = [];
  let ringId = 1;
  const ringClusters = Math.max(8, Math.floor(lapLength / 260));
  for (let i = 0; i < ringClusters; i++) {
    const z = 180 + i * (lapLength / ringClusters) + (rand() - 0.5) * 55;
    const idx = Math.floor(rand() * LANE_CENTERS.length);
    const laneX = LANE_CENTERS[idx];
    rings.push({
      id: ringId++,
      z: ((z % lapLength) + lapLength) % lapLength,
      laneX,
      collectedBy: new Set<string>(),
    });
    if (rand() < 0.4) {
      const otherIdx = (idx + 2) % LANE_CENTERS.length;
      rings.push({
        id: ringId++,
        z: ((z + 18) % lapLength + lapLength) % lapLength,
        laneX: LANE_CENTERS[otherIdx],
        collectedBy: new Set<string>(),
      });
    }
  }

  return {
    trackId,
    seed,
    lapLength,
    ramps,
    rings,
    curveHarmonics,
    hillHarmonics,
  };
}

export function sampleRoad(track: DriftTrackData, zWorld: number): RoadSample {
  let curve = 0;
  for (const h of track.curveHarmonics) {
    curve += Math.sin(zWorld * h.freq + h.phase) * h.amp;
  }
  curve = Math.max(-1.65, Math.min(1.65, curve));

  let elevation = 0;
  let slope = 0;
  for (const h of track.hillHarmonics) {
    elevation += Math.sin(zWorld * h.freq + h.phase) * h.amp;
    slope += Math.cos(zWorld * h.freq + h.phase) * h.amp * h.freq;
  }

  return {curve, elevation, slope};
}
