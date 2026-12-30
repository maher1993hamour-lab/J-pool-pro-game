export const MAX_HELIX_STAGE = 150;

export type HelixSegmentKind = 'safe' | 'danger' | 'gap';

export type HelixSafeColorKey = 'emerald' | 'cyan' | 'violet' | 'blue';

export interface HelixRingSpec {
  index: number;
  y: number;
  segmentCount: 8 | 10 | 12;
  segments: HelixSegmentKind[];
  safeColors: HelixSafeColorKey[];
  initialAngle: number;
  autoRotateSpeed: number; // rad/s (0 = static)
}

export interface HelixStageConfig {
  stage: number;
  ringCount: number;
  ringSpacing: number;
  segmentCount: 8 | 10 | 12;
  rings: HelixRingSpec[];
  finishY: number;
  themeAccent: string;
}

export interface HelixStageRecord {
  stars: 1 | 2 | 3;
  bestScore: number;
}

export interface HelixLeaderboardEntry {
  score: number;
  stage: number;
  maxCombo: number;
  date: string;
}

export interface HelixProgressData {
  highestUnlocked: number;
  bestScore: number;
  completed: Record<number, HelixStageRecord>;
  leaderboard: HelixLeaderboardEntry[];
}

const HELIX_PROGRESS_KEY = 'juzoor_helix_smash_v1';

const SAFE_COLOR_CYCLE: HelixSafeColorKey[] = ['emerald', 'cyan', 'violet', 'blue'];

const TIER_ACCENTS = ['#22D3EE', '#10B981', '#A855F7', '#38BDF8', '#F59E0B'];

// Deterministic PRNG for reproducible 150 progressive stages
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateHelixStage(stageRaw: number): HelixStageConfig {
  const stage = Math.max(1, Math.min(MAX_HELIX_STAGE, Math.floor(stageRaw)));
  const rng = mulberry32(stage * 97813 + 1337);

  // Scale tower depth smoothly across 150 stages
  const ringCount = Math.min(44, 14 + Math.floor((stage - 1) * 0.21));
  const ringSpacing = 3.1;
  const segmentCount: 8 | 10 | 12 = stage <= 25 ? 8 : stage <= 85 ? 10 : 12;

  const rings: HelixRingSpec[] = [];

  // Track previous gap position to ensure smooth playability while twisting
  let prevGapCenter = 0;

  for (let i = 0; i < ringCount; i++) {
    const y = -i * ringSpacing;
    const segments: HelixSegmentKind[] = new Array(segmentCount).fill('safe');
    const safeColors: HelixSafeColorKey[] = new Array(segmentCount).fill('emerald');

    // Ring 0 is ALWAYS a friendly launch pad with no danger zones
    if (i === 0) {
      const gapSlots = segmentCount === 8 ? 2 : 3;
      const startGap = Math.floor(segmentCount * 0.5);
      for (let g = 0; g < gapSlots; g++) {
        segments[(startGap + g) % segmentCount] = 'gap';
      }
      prevGapCenter = startGap;
    } else {
      // Gap count narrows in advanced stages, occasionally 2 opposite gaps in mid-stages
      let gapWidth = 2;
      if (stage >= 45 && rng() < 0.45) gapWidth = 1;
      if (stage >= 100 && rng() < 0.72) gapWidth = 1;
      if (stage <= 6 && i < 4) gapWidth = 3;

      const shift = 2 + Math.floor(rng() * (segmentCount - 3));
      const gapStart = (prevGapCenter + shift) % segmentCount;
      prevGapCenter = gapStart;

      for (let g = 0; g < gapWidth; g++) {
        segments[(gapStart + g) % segmentCount] = 'gap';
      }

      // Secondary opposite bonus gap in early/mid levels for rhythmic combos
      if (stage <= 35 && rng() < 0.35) {
        const opp = (gapStart + Math.floor(segmentCount / 2)) % segmentCount;
        segments[opp] = 'gap';
      }

      // Danger zone count scales with stage difficulty while preserving >=2 safe wedges
      const maxDangers = Math.max(
        1,
        Math.min(
          segmentCount - gapWidth - 2,
          1 + Math.floor(stage / 24) + (i > ringCount * 0.65 && rng() < 0.45 ? 1 : 0)
        )
      );

      let placedDangers = 0;
      let attempts = 0;
      while (placedDangers < maxDangers && attempts < 24) {
        attempts++;
        const idx = Math.floor(rng() * segmentCount);
        if (segments[idx] !== 'safe') continue;
        // On stage 1-4, keep danger zones away from immediate spawn angle if possible
        if (stage <= 3 && i <= 1 && idx === 0) continue;
        segments[idx] = 'danger';
        placedDangers++;
      }
    }

    // Assign vibrant neon colors cleanly in blocks/pairs matching reference aesthetic
    const basePaletteIdx = (i + stage) % SAFE_COLOR_CYCLE.length;
    const altPaletteIdx = (basePaletteIdx + 1) % SAFE_COLOR_CYCLE.length;
    const thirdPaletteIdx = (basePaletteIdx + 2) % SAFE_COLOR_CYCLE.length;

    for (let s = 0; s < segmentCount; s++) {
      if (s < Math.floor(segmentCount / 3)) {
        safeColors[s] = SAFE_COLOR_CYCLE[basePaletteIdx];
      } else if (s < Math.floor((segmentCount * 2) / 3)) {
        safeColors[s] = SAFE_COLOR_CYCLE[altPaletteIdx];
      } else {
        safeColors[s] = SAFE_COLOR_CYCLE[thirdPaletteIdx];
      }
    }

    // Auto-rotating rings appear gradually from stage 15 onward on select rings
    let autoRotateSpeed = 0;
    if (i > 1 && stage >= 15) {
      const chance = Math.min(0.55, 0.14 + (stage - 15) * 0.0035);
      if (rng() < chance) {
        const dir = rng() < 0.5 ? -1 : 1;
        const speedMag = 0.35 + Math.min(1.05, stage * 0.0065) * (0.7 + rng() * 0.5);
        autoRotateSpeed = dir * speedMag;
      }
    }

    rings.push({
      index: i,
      y,
      segmentCount,
      segments,
      safeColors,
      initialAngle: i === 0 ? 0 : rng() * Math.PI * 2,
      autoRotateSpeed,
    });
  }

  return {
    stage,
    ringCount,
    ringSpacing,
    segmentCount,
    rings,
    finishY: -(ringCount * ringSpacing + 0.6),
    themeAccent: TIER_ACCENTS[Math.floor((stage - 1) / 30) % TIER_ACCENTS.length],
  };
}

export function loadHelixProgress(): HelixProgressData {
  try {
    const raw = window.localStorage.getItem(HELIX_PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HelixProgressData>;
      return {
        highestUnlocked: Math.max(1, Math.min(MAX_HELIX_STAGE, Number(parsed.highestUnlocked) || 1)),
        bestScore: Math.max(0, Number(parsed.bestScore) || 0),
        completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 8) : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    highestUnlocked: 1,
    bestScore: 0,
    completed: {},
    leaderboard: [],
  };
}

export function saveHelixProgress(data: HelixProgressData): void {
  try {
    window.localStorage.setItem(HELIX_PROGRESS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function recordHelixRun(
  prev: HelixProgressData,
  stage: number,
  score: number,
  maxCombo: number,
  won: boolean
): HelixProgressData {
  const safeScore = Math.max(0, Math.round(score));
  const bestScore = Math.max(prev.bestScore, safeScore);
  const completed = {...prev.completed};
  let highestUnlocked = prev.highestUnlocked;

  if (won) {
    const stars: 1 | 2 | 3 = maxCombo >= 6 ? 3 : maxCombo >= 3 ? 2 : 1;
    const oldRec = completed[stage];
    completed[stage] = {
      stars: oldRec ? (Math.max(oldRec.stars, stars) as 1 | 2 | 3) : stars,
      bestScore: oldRec ? Math.max(oldRec.bestScore, safeScore) : safeScore,
    };
    if (stage >= highestUnlocked && stage < MAX_HELIX_STAGE) {
      highestUnlocked = stage + 1;
    }
  }

  let leaderboard = [...prev.leaderboard];
  if (safeScore > 0) {
    leaderboard.push({
      score: safeScore,
      stage,
      maxCombo,
      date: new Date().toLocaleDateString(),
    });
    leaderboard = leaderboard
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  const next: HelixProgressData = {
    highestUnlocked,
    bestScore,
    completed,
    leaderboard,
  };
  saveHelixProgress(next);
  return next;
}
