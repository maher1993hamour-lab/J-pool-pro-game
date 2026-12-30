import type {
  ArcheryDifficulty,
  ArcheryMode,
  ArenaThemeId,
  OlympicDistance,
} from './archeryTypes';

// Standard 20-wedge clock order starting at 12 o'clock (top = 20)
export const DARTBOARD_NUMBERS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
] as const;

// Normalized dartboard radii (relative to outer double radius = 1.0)
export const DART_RADII = {
  innerBull: 0.075, // 50 pts (Double Bull)
  outerBull: 0.165, // 25 pts (Single Bull)
  trebleInner: 0.56,
  trebleOuter: 0.64,
  doubleInner: 0.91,
  doubleOuter: 1.0,
  numberRing: 1.15,
  outerBoard: 1.32,
} as const;

// Olympic FITA 10-ring target radius in world meters (1.22m official face)
export const OLYMPIC_TARGET_RADIUS_M = 0.61;
export const DARTS_BOARD_OUTER_RADIUS_M = 0.17; // official double-ring radius

export interface ArcheryStageConfig {
  stage: number;
  titleAr: string;
  titleEn: string;
  theme: ArenaThemeId;
  distanceM: OlympicDistance;
  arrowsAllowed: number;
  parScore: number;
  windX: number; // m/s (+ right, - left)
  windY: number; // vertical updraft/downdraft
  gusty: boolean;
  motionType: 'static' | 'horizontal' | 'vertical' | 'pendulum' | 'figure8';
  motionSpeed: number; // rad/s
  motionAmpX: number; // meters
  motionAmpY: number; // meters
  isDartsStage: boolean;
}

export interface TargetHitResult {
  score: number;
  label: string;
  ringColor: string;
  isBullseye: boolean;
  isXRing: boolean;
  isDouble: boolean;
  isTreble: boolean;
  isMiss: boolean;
}

export interface WindState {
  vx: number; // m/s
  vy: number;
  gustPhase: number;
}

export function getStageOffsetAtTime(stage: ArcheryStageConfig | null, elapsedSec: number): {x: number; y: number} {
  if (!stage || stage.motionType === 'static') return {x: 0, y: 0};
  const t = elapsedSec * stage.motionSpeed;
  switch (stage.motionType) {
    case 'horizontal':
      return {x: Math.sin(t) * stage.motionAmpX, y: 0};
    case 'vertical':
      return {x: 0, y: Math.sin(t) * stage.motionAmpY};
    case 'pendulum':
      return {
        x: Math.sin(t) * stage.motionAmpX,
        y: (1 - Math.cos(t)) * -stage.motionAmpY * 0.55,
      };
    case 'figure8':
      return {
        x: Math.sin(t) * stage.motionAmpX,
        y: Math.sin(t * 2) * stage.motionAmpY * 0.65,
      };
  }
}

export function generateArcheryStage(stageNum: number): ArcheryStageConfig {
  const s = Math.max(1, Math.min(100, Math.floor(stageNum)));
  const isDartsStage = s % 5 === 0;
  const distances: OlympicDistance[] = [30, 50, 70, 90];
  const distIdx = Math.min(3, Math.floor((s - 1) / 25));
  const distanceM: OlympicDistance = s <= 3 ? 30 : isDartsStage ? 30 : distances[distIdx];

  const theme: ArenaThemeId = isDartsStage
    ? 'club'
    : s % 3 === 0
      ? 'castle'
      : 'stadium';

  let motionType: ArcheryStageConfig['motionType'];
  let windX: number;
  let windY: number;
  let gusty: boolean;
  let arrowsAllowed: number;
  let parScore: number;
  let motionSpeed: number;
  let motionAmpX: number;
  let motionAmpY: number;

  const difficulty01 = (s - 1) / 99;

  if (s === 1) {
    motionType = 'static';
    windX = 0;
    windY = 0;
    gusty = false;
    arrowsAllowed = 3;
    parScore = 20;
    motionSpeed = 0;
    motionAmpX = 0;
    motionAmpY = 0;
  } else if (s === 2) {
    motionType = 'static';
    windX = 1.2;
    windY = 0;
    gusty = false;
    arrowsAllowed = 3;
    parScore = 24;
    motionSpeed = 0;
    motionAmpX = 0;
    motionAmpY = 0;
  } else if (s === 3) {
    motionType = 'horizontal';
    windX = 1.5;
    windY = 0;
    gusty = false;
    arrowsAllowed = 3;
    parScore = 27;
    motionSpeed = 0.7;
    motionAmpX = 0.28;
    motionAmpY = 0;
  } else {
    const motionPool: ArcheryStageConfig['motionType'][] =
      s <= 8
        ? ['static', 'horizontal']
        : s <= 22
          ? ['static', 'horizontal']
          : s <= 45
            ? ['horizontal', 'vertical', 'pendulum']
            : ['horizontal', 'pendulum', 'figure8'];

    motionType = isDartsStage
      ? s >= 40
        ? 'horizontal'
        : 'static'
      : motionPool[(s * 7) % motionPool.length];

    const windMag = isDartsStage
      ? 0
      : Math.round((0.8 + difficulty01 * 4.8 + ((s * 13) % 7) * 0.35) * 10) / 10;
    const windSign = s % 2 === 0 ? 1 : -1;
    windX = windSign * windMag;
    windY = s > 35 ? Math.round(Math.sin(s * 1.9) * difficulty01 * 1.6 * 10) / 10 : 0;
    gusty = !isDartsStage && s >= 28 && s % 3 === 0;

    arrowsAllowed = isDartsStage ? 3 : s < 25 ? 3 : s < 65 ? 4 : 5;
    const maxPossible = isDartsStage ? arrowsAllowed * 50 : arrowsAllowed * 10;
    const parRatio = Math.min(0.84, 0.70 + difficulty01 * 0.14);
    parScore = isDartsStage
      ? Math.round(Math.min(132, 48 + s * 0.85))
      : Math.round(maxPossible * parRatio);

    motionSpeed = 0.75 + difficulty01 * 1.45;
    motionAmpX = isDartsStage ? 0.08 + difficulty01 * 0.08 : 0.32 + difficulty01 * 0.68;
    motionAmpY = isDartsStage ? 0.04 : 0.24 + difficulty01 * 0.42;
  }

  const labelTypeAr = isDartsStage
    ? 'تحدي السهام الملكي'
    : s === 1
      ? 'إحماء هادئ 30م'
      : s === 2
        ? 'نسيم خفيف 30م'
        : s === 3
          ? 'هدف متحرك خفيف'
          : motionType === 'pendulum'
            ? 'بندول متأرجح'
            : motionType === 'figure8'
              ? 'مسار رقم 8'
              : motionType === 'horizontal'
                ? 'هدف متحرك'
                : motionType === 'vertical'
                  ? 'هدف صاعد'
                  : gusty
                    ? 'عاصفة رياح'
                    : `رماية ${distanceM}م`;

  const labelTypeEn = isDartsStage
    ? 'Royal Darts Trial'
    : s === 1
      ? 'Calm Warm-up 30m'
      : s === 2
        ? 'Light Breeze 30m'
        : s === 3
          ? 'Gentle Sway 30m'
          : motionType === 'pendulum'
            ? 'Swinging Pendulum'
            : motionType === 'figure8'
              ? 'Figure-8 Drift'
              : motionType === 'horizontal'
                ? 'Moving Target'
                : motionType === 'vertical'
                  ? 'Rising Target'
                  : gusty
                    ? 'Windstorm Trial'
                    : `${distanceM}m Range`;

  return {
    stage: s,
    titleAr: `المرحلة ${s} · ${labelTypeAr}`,
    titleEn: `Stage ${s} · ${labelTypeEn}`,
    theme,
    distanceM,
    arrowsAllowed,
    parScore,
    windX,
    windY,
    gusty,
    motionType,
    motionSpeed,
    motionAmpX,
    motionAmpY,
    isDartsStage,
  };
}

export function scoreOlympicHit(dxMeters: number, dyMeters: number): TargetHitResult {
  const rNorm = Math.hypot(dxMeters, dyMeters) / OLYMPIC_TARGET_RADIUS_M;
  if (rNorm > 1.02) {
    return {
      score: 0,
      label: 'MISS',
      ringColor: '#64748B',
      isBullseye: false,
      isXRing: false,
      isDouble: false,
      isTreble: false,
      isMiss: true,
    };
  }
  const ringIdx = Math.min(9, Math.floor(rNorm * 10));
  const score = 10 - ringIdx;
  const isXRing = rNorm <= 0.055;
  const isBullseye = score >= 10;

  let ringColor = '#F8FAFC';
  if (score >= 9) ringColor = '#FACC15';
  else if (score >= 7) ringColor = '#EF4444';
  else if (score >= 5) ringColor = '#0EA5E9';
  else if (score >= 3) ringColor = '#1E293B';

  return {
    score,
    label: isXRing ? 'X (10)' : `${score}`,
    ringColor,
    isBullseye,
    isXRing,
    isDouble: false,
    isTreble: false,
    isMiss: false,
  };
}

export function scoreDartHit(dxMeters: number, dyMeters: number): TargetHitResult {
  const rNorm = Math.hypot(dxMeters, dyMeters) / DARTS_BOARD_OUTER_RADIUS_M;
  if (rNorm <= DART_RADII.innerBull) {
    return {
      score: 50,
      label: 'BULL 50',
      ringColor: '#DC2626',
      isBullseye: true,
      isXRing: true,
      isDouble: true,
      isTreble: false,
      isMiss: false,
    };
  }
  if (rNorm <= DART_RADII.outerBull) {
    return {
      score: 25,
      label: '25',
      ringColor: '#16A34A',
      isBullseye: false,
      isXRing: false,
      isDouble: false,
      isTreble: false,
      isMiss: false,
    };
  }
  if (rNorm > DART_RADII.doubleOuter + 0.02) {
    return {
      score: 0,
      label: 'MISS',
      ringColor: '#475569',
      isBullseye: false,
      isXRing: false,
      isDouble: false,
      isTreble: false,
      isMiss: true,
    };
  }

  // Compute angle clockwise from top (12 o'clock = +Y)
  let angleFromTop = Math.atan2(dxMeters, dyMeters); // dx right, dy up
  if (angleFromTop < 0) angleFromTop += Math.PI * 2;
  const wedgeSize = (Math.PI * 2) / 20;
  const wedgeIdx = Math.floor(((angleFromTop + wedgeSize / 2) % (Math.PI * 2)) / wedgeSize);
  const baseVal = DARTBOARD_NUMBERS[wedgeIdx];

  if (rNorm >= DART_RADII.doubleInner && rNorm <= DART_RADII.doubleOuter + 0.02) {
    return {
      score: baseVal * 2,
      label: `D${baseVal}`,
      ringColor: wedgeIdx % 2 === 0 ? '#DC2626' : '#16A34A',
      isBullseye: baseVal === 20,
      isXRing: false,
      isDouble: true,
      isTreble: false,
      isMiss: false,
    };
  }
  if (rNorm >= DART_RADII.trebleInner && rNorm <= DART_RADII.trebleOuter) {
    return {
      score: baseVal * 3,
      label: `T${baseVal}`,
      ringColor: wedgeIdx % 2 === 0 ? '#DC2626' : '#16A34A',
      isBullseye: baseVal === 20,
      isXRing: false,
      isDouble: false,
      isTreble: true,
      isMiss: false,
    };
  }

  return {
    score: baseVal,
    label: `${baseVal}`,
    ringColor: wedgeIdx % 2 === 0 ? '#0F172A' : '#E7E0CC',
    isBullseye: false,
    isXRing: false,
    isDouble: false,
    isTreble: false,
    isMiss: false,
  };
}

// Compute exact world target coordinate for a given dart label (used by AI & Checkout guide)
export function getDartTargetCoords(segment: string): {x: number; y: number} {
  if (segment === 'Bull' || segment === 'DBull' || segment === 'BULL') return {x: 0, y: 0};
  if (segment === '25') return {x: 0, y: DART_RADII.outerBull * 0.72 * DARTS_BOARD_OUTER_RADIUS_M};

  const prefix = segment[0];
  const isDouble = prefix === 'D';
  const isTreble = prefix === 'T';
  const num = parseInt(isDouble || isTreble ? segment.slice(1) : segment, 10);
  const wedgeIdx = DARTBOARD_NUMBERS.indexOf(num as (typeof DARTBOARD_NUMBERS)[number]);
  if (wedgeIdx < 0) return {x: 0, y: 0};

  const angleFromTop = wedgeIdx * ((Math.PI * 2) / 20);
  const rNorm = isDouble
    ? (DART_RADII.doubleInner + DART_RADII.doubleOuter) / 2
    : isTreble
      ? (DART_RADII.trebleInner + DART_RADII.trebleOuter) / 2
      : 0.77;
  const r = rNorm * DARTS_BOARD_OUTER_RADIUS_M;
  return {x: Math.sin(angleFromTop) * r, y: Math.cos(angleFromTop) * r};
}

// Smart Double-Out Checkout table for authentic 301 / 501 Darts guidance
const CHECKOUT_TABLE: Record<number, string[]> = {
  170: ['T20', 'T20', 'Bull'],
  167: ['T20', 'T19', 'Bull'],
  164: ['T20', 'T18', 'Bull'],
  161: ['T20', 'T17', 'Bull'],
  160: ['T20', 'T20', 'D20'],
  158: ['T20', 'T20', 'D19'],
  157: ['T20', 'T19', 'D20'],
  156: ['T20', 'T20', 'D18'],
  155: ['T20', 'T19', 'D19'],
  154: ['T20', 'T18', 'D20'],
  153: ['T20', 'T19', 'D18'],
  152: ['T20', 'T20', 'D16'],
  151: ['T20', 'T17', 'D20'],
  150: ['T20', 'T18', 'D18'],
  149: ['T20', 'T19', 'D16'],
  148: ['T20', 'T16', 'D20'],
  147: ['T20', 'T17', 'D18'],
  146: ['T20', 'T18', 'D16'],
  145: ['T20', 'T15', 'D20'],
  144: ['T20', 'T20', 'D12'],
  143: ['T20', 'T17', 'D16'],
  142: ['T20', 'T14', 'D20'],
  141: ['T20', 'T19', 'D12'],
  140: ['T20', 'T16', 'D16'],
  138: ['T20', 'T18', 'D12'],
  136: ['T20', 'T20', 'D8'],
  132: ['T20', 'T16', 'D12'],
  130: ['T20', 'T20', 'D5'],
  129: ['T19', 'T20', 'D6'],
  128: ['T18', 'T18', 'D10'],
  127: ['T20', 'T17', 'D8'],
  126: ['T19', 'T19', 'D6'],
  125: ['25', 'T20', 'D20'],
  124: ['T20', 'T16', 'D8'],
  123: ['T19', 'T16', 'D9'],
  122: ['T18', 'T20', 'D4'],
  121: ['T20', 'T11', 'D14'],
  120: ['T20', '20', 'D20'],
  116: ['T20', '16', 'D20'],
  110: ['T20', '18', 'D16'],
  107: ['T19', '18', 'D16'],
  104: ['T18', '18', 'D16'],
  101: ['T20', '9', 'D16'],
  100: ['T20', 'D20'],
  98: ['T20', 'D19'],
  96: ['T20', 'D18'],
  95: ['T19', 'D19'],
  94: ['T18', 'D20'],
  92: ['T20', 'D16'],
  90: ['T18', 'D18'],
  88: ['T20', 'D14'],
  86: ['T18', 'D16'],
  84: ['T20', 'D12'],
  82: ['T14', 'D20'],
  80: ['T20', 'D10'],
  78: ['T18', 'D12'],
  76: ['T20', 'D8'],
  74: ['T14', 'D16'],
  72: ['T16', 'D12'],
  70: ['T18', 'D8'],
  68: ['T20', 'D4'],
  64: ['T16', 'D8'],
  60: ['20', 'D20'],
  56: ['16', 'D20'],
  54: ['14', 'D20'],
  52: ['20', 'D16'],
  50: ['Bull'],
  48: ['16', 'D16'],
  46: ['6', 'D20'],
  44: ['12', 'D16'],
  42: ['10', 'D16'],
  40: ['D20'],
  38: ['D19'],
  36: ['D18'],
  34: ['D17'],
  32: ['D16'],
  30: ['D15'],
  28: ['D14'],
  26: ['D13'],
  24: ['D12'],
  22: ['D11'],
  20: ['D10'],
  18: ['D9'],
  16: ['D8'],
  14: ['D7'],
  12: ['D6'],
  10: ['D5'],
  8: ['D4'],
  6: ['D3'],
  4: ['D2'],
  2: ['D1'],
};

export function getDartsCheckoutHint(score: number, dartsLeft: number): string[] | null {
  if (score < 2 || score > 170) return null;
  const preset = CHECKOUT_TABLE[score];
  if (preset && preset.length <= dartsLeft) return preset;
  // Simple fallback for even numbers <= 40
  if (score <= 40 && score % 2 === 0 && dartsLeft >= 1) return [`D${score / 2}`];
  // Odd numbers < 40 -> setup D16 or D20
  if (score <= 39 && dartsLeft >= 2) {
    if (score > 32) return [`${score - 32}`, 'D16'];
    return ['1', `D${(score - 1) / 2}`];
  }
  if (score <= 60 && dartsLeft >= 2) {
    const setup = score - 40;
    return setup > 0 ? [`${setup}`, 'D20'] : ['D20'];
  }
  return null;
}

// Compute realistic wind drift offset (meters) for Olympic Archery based on distance
export function computeWindDrift(wind: WindState, distanceM: number, drawPower01: number): {dx: number; dy: number} {
  const flightScale = Math.pow(distanceM / 50, 1.35) * (1.25 - drawPower01 * 0.35);
  return {
    dx: wind.vx * 0.052 * flightScale,
    dy: wind.vy * 0.032 * flightScale,
  };
}

// Compute realistic gravity drop (meters) relative to sight line
export function computeGravityDrop(distanceM: number, drawPower01: number): number {
  const distFactor = Math.pow(distanceM / 50, 1.5);
  const underPower = Math.max(0, 1.02 - drawPower01);
  return (0.04 + underPower * 0.62) * distFactor;
}

// Generate fresh random wind for Olympic rounds
export function rollOlympicWind(distanceM: OlympicDistance): WindState {
  const maxW = distanceM === 30 ? 2.6 : distanceM === 50 ? 4.0 : distanceM === 70 ? 5.5 : 6.8;
  const vx = Math.round(((Math.random() * 2 - 1) * maxW) * 10) / 10;
  const vy = Math.round(((Math.random() * 2 - 1) * (maxW * 0.25)) * 10) / 10;
  return {vx, vy, gustPhase: Math.random() * Math.PI * 2};
}

// Smart AI shot generator
export function computeAiShot(
  mode: ArcheryMode,
  difficulty: ArcheryDifficulty,
  remainingDartsScore: number,
  dartsLeft: number,
  wind: WindState,
  distanceM: OlympicDistance
): {aimX: number; aimY: number; power: number} {
  if (mode === 'darts') {
    const spread = difficulty === 'easy' ? 0.055 : difficulty === 'medium' ? 0.03 : 0.015;
    const hint = getDartsCheckoutHint(remainingDartsScore, dartsLeft);
    const desiredLabel = hint ? hint[0] : remainingDartsScore > 60 ? 'T20' : '20';
    const base = getDartTargetCoords(desiredLabel);
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * spread;
    return {
      aimX: base.x + Math.cos(angle) * r,
      aimY: base.y + Math.sin(angle) * r,
      power: 0.92,
    };
  }

  // Olympic AI compensates partially for wind based on difficulty
  const windComp = difficulty === 'easy' ? 0.45 : difficulty === 'medium' ? 0.78 : 0.96;
  const spread =
    (difficulty === 'easy' ? 0.28 : difficulty === 'medium' ? 0.14 : 0.055) *
    (distanceM / 50);
  const drift = computeWindDrift(wind, distanceM, 0.95);
  const angle = Math.random() * Math.PI * 2;
  const r = Math.random() * spread;
  return {
    aimX: -drift.dx * windComp + Math.cos(angle) * r,
    aimY: -drift.dy * windComp + Math.sin(angle) * r,
    power: 0.92 + Math.random() * 0.08,
  };
}
