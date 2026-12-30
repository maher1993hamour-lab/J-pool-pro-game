// Royal Neon Drift 3D — Types, Cars, 8 World City Street Tracks, Career & Persistence (0 API Credits)

export type DriftTrackId =
  | 'dubai'
  | 'tokyo'
  | 'paris'
  | 'newyork'
  | 'berlin'
  | 'miami'
  | 'cairo'
  | 'tunnel';

export type DriftMode = 'career' | 'endless' | 'multi_ai' | 'split2' | 'online';
export type DriftCarId = 'aurum_gt' | 'cyan_tempest' | 'crimson_viper' | 'obsidian_phantom' | 'sovereign_x';
export type DriftCameraMode = 'chase' | 'low' | 'cockpit';
export type DriftTuningKey = 'topSpeed' | 'handling' | 'nitro';

export type DriftLandmarkStyle =
  | 'dubai'
  | 'tokyo'
  | 'paris'
  | 'newyork'
  | 'berlin'
  | 'miami'
  | 'cairo'
  | 'tunnel';

export type DriftTreeStyle = 'palm' | 'blossom' | 'avenue' | 'none';

export interface DriftTrackMeta {
  id: DriftTrackId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  accent: string;
  secondaryAccent: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  asphaltDark: string;
  asphaltLight: string;
  shoulderDark: string;
  shoulderLight: string;
  stripeColor: string;
  centerLineColor: string;
  lampColor: string;
  groundDark: string;
  groundLight: string;
  rain: number; // 0..1 intensity
  wetness: number; // 0..1 road sheen
  landmark: DriftLandmarkStyle;
  treeStyle: DriftTreeStyle;
  tunnel: boolean;
  sunset: boolean;
}

export const DRIFT_TRACKS: DriftTrackMeta[] = [
  {
    id: 'dubai',
    nameAr: 'دبي — شارع الشيخ زايد الليلي',
    nameEn: 'Dubai Sheikh Zayed Night Boulevard',
    subtitleAr: 'برج خليفة · أبراج زجاجية ذهبية · إسفلت مبلل',
    subtitleEn: 'Burj spire · Golden glass towers · Wet night asphalt',
    accent: '#F5B942',
    secondaryAccent: '#22D3EE',
    skyTop: '#060416',
    skyMid: '#18103D',
    skyHorizon: '#2D2159',
    fogColor: '#191438',
    asphaltDark: '#0A0D16',
    asphaltLight: '#101524',
    shoulderDark: '#22D3EE',
    shoulderLight: '#F5B942',
    stripeColor: 'rgba(248, 250, 252, 0.92)',
    centerLineColor: '#F5B942',
    lampColor: '#FFD166',
    groundDark: '#070914',
    groundLight: '#101428',
    rain: 0.12,
    wetness: 0.9,
    landmark: 'dubai',
    treeStyle: 'palm',
    tunnel: false,
    sunset: false,
  },
  {
    id: 'tokyo',
    nameAr: 'طوكيو — شوارع شيبويا الممطرة',
    nameEn: 'Tokyo Shibuya Rainy Neon Streets',
    subtitleAr: 'مطر نيون · انعكاسات ليلية · أزهار الكرز',
    subtitleEn: 'Neon rain · Wet reflections · Cherry blossoms',
    accent: '#22D3EE',
    secondaryAccent: '#F5B942',
    skyTop: '#050418',
    skyMid: '#1C0D42',
    skyHorizon: '#3B1866',
    fogColor: '#1E1144',
    asphaltDark: '#080D1B',
    asphaltLight: '#0F172C',
    shoulderDark: '#22D3EE',
    shoulderLight: '#F5B942',
    stripeColor: 'rgba(224, 242, 254, 0.92)',
    centerLineColor: '#F5B942',
    lampColor: '#38BDF8',
    groundDark: '#060818',
    groundLight: '#10122A',
    rain: 0.95,
    wetness: 0.96,
    landmark: 'tokyo',
    treeStyle: 'blossom',
    tunnel: false,
    sunset: false,
  },
  {
    id: 'paris',
    nameAr: 'باريس — جادة الشانزليزيه الذهبية',
    nameEn: 'Paris Champs-Élysées Golden Avenue',
    subtitleAr: 'برج إيفل · قوس النصر · أضواء ملكية',
    subtitleEn: 'Eiffel Tower · Arc de Triomphe · Golden lamps',
    accent: '#FBBF24',
    secondaryAccent: '#FEF08A',
    skyTop: '#0C0A1C',
    skyMid: '#261D42',
    skyHorizon: '#633B3A',
    fogColor: '#30222E',
    asphaltDark: '#211E28',
    asphaltLight: '#2A2633',
    shoulderDark: '#B91C1C',
    shoulderLight: '#FEF3C7',
    stripeColor: 'rgba(254, 249, 195, 0.88)',
    centerLineColor: '#FBBF24',
    lampColor: '#FDE047',
    groundDark: '#14111C',
    groundLight: '#1E1A2A',
    rain: 0,
    wetness: 0.45,
    landmark: 'paris',
    treeStyle: 'avenue',
    tunnel: false,
    sunset: false,
  },
  {
    id: 'newyork',
    nameAr: 'نيويورك — تايمز سكوير السريعة',
    nameEn: 'New York Times Square Rush',
    subtitleAr: 'لوحات نيون ضخمة · إشارات صفراء · سرعة',
    subtitleEn: 'Times Square billboards · Yellow lights · Pure rush',
    accent: '#FACC15',
    secondaryAccent: '#38BDF8',
    skyTop: '#050814',
    skyMid: '#121D3D',
    skyHorizon: '#283B6E',
    fogColor: '#162040',
    asphaltDark: '#191D26',
    asphaltLight: '#222834',
    shoulderDark: '#DC2626',
    shoulderLight: '#F8FAFC',
    stripeColor: 'rgba(248, 250, 252, 0.9)',
    centerLineColor: '#FACC15',
    lampColor: '#FDE047',
    groundDark: '#0C101C',
    groundLight: '#151C2E',
    rain: 0.25,
    wetness: 0.72,
    landmark: 'newyork',
    treeStyle: 'avenue',
    tunnel: false,
    sunset: false,
  },
  {
    id: 'berlin',
    nameAr: 'برلين — شارع المستقبل الحديث',
    nameEn: 'Berlin Modern City Lights',
    subtitleAr: 'برج التلفاز · أبراج زجاجية · أضواء فضية زرقاء',
    subtitleEn: 'TV Tower · Glass towers · Silver-blue lights',
    accent: '#93C5FD',
    secondaryAccent: '#60A5FA',
    skyTop: '#030B18',
    skyMid: '#0D2547',
    skyHorizon: '#1E4C7A',
    fogColor: '#11294A',
    asphaltDark: '#141D29',
    asphaltLight: '#1B2738',
    shoulderDark: '#DC2626',
    shoulderLight: '#E2E8F0',
    stripeColor: 'rgba(226, 232, 240, 0.9)',
    centerLineColor: '#60A5FA',
    lampColor: '#BAE6FD',
    groundDark: '#0A1320',
    groundLight: '#111E33',
    rain: 0.15,
    wetness: 0.62,
    landmark: 'berlin',
    treeStyle: 'avenue',
    tunnel: false,
    sunset: false,
  },
  {
    id: 'miami',
    nameAr: 'ميامي — شاطئ أوشن درايف',
    nameEn: 'Miami Ocean Drive Sunset',
    subtitleAr: 'غروب وردي برتقالي · نيون تركوازي · نخيل الساحل',
    subtitleEn: 'Pink-orange sunset · Turquoise neon · Coastal palms',
    accent: '#2DD4BF',
    secondaryAccent: '#F472B6',
    skyTop: '#240938',
    skyMid: '#9D174D',
    skyHorizon: '#FB923C',
    fogColor: '#88294A',
    asphaltDark: '#261B2E',
    asphaltLight: '#33243D',
    shoulderDark: '#EC4899',
    shoulderLight: '#2DD4BF',
    stripeColor: 'rgba(255, 241, 242, 0.88)',
    centerLineColor: '#2DD4BF',
    lampColor: '#F472B6',
    groundDark: '#2B152B',
    groundLight: '#3D1D3B',
    rain: 0,
    wetness: 0.42,
    landmark: 'miami',
    treeStyle: 'palm',
    tunnel: false,
    sunset: true,
  },
  {
    id: 'cairo',
    nameAr: 'القاهرة — كورنيش النيل الليلي',
    nameEn: 'Cairo Nile Corniche Night',
    subtitleAr: 'جسر مضاء بالذهب · انعكاس النيل · أفق القاهرة',
    subtitleEn: 'Golden bridge lights · River reflection · Skyline',
    accent: '#F59E0B',
    secondaryAccent: '#38BDF8',
    skyTop: '#060A18',
    skyMid: '#182447',
    skyHorizon: '#593F22',
    fogColor: '#292224',
    asphaltDark: '#1E1B20',
    asphaltLight: '#29252D',
    shoulderDark: '#DC2626',
    shoulderLight: '#F8FAFC',
    stripeColor: 'rgba(254, 243, 199, 0.88)',
    centerLineColor: '#F59E0B',
    lampColor: '#FCD34D',
    groundDark: '#0C1728',
    groundLight: '#13243D',
    rain: 0,
    wetness: 0.58,
    landmark: 'cairo',
    treeStyle: 'palm',
    tunnel: false,
    sunset: false,
  },
  {
    id: 'tunnel',
    nameAr: 'نفق الفضاء السيبراني',
    nameEn: 'Cyber-Gold Hyper Tunnel',
    subtitleAr: 'أقواس نيون سماوية وذهبية · سرعة قصوى',
    subtitleEn: 'Cyan-gold overhead arches · Hyper speed',
    accent: '#22D3EE',
    secondaryAccent: '#F5B942',
    skyTop: '#02040B',
    skyMid: '#050C1C',
    skyHorizon: '#091B36',
    fogColor: '#061126',
    asphaltDark: '#0B1221',
    asphaltLight: '#121D33',
    shoulderDark: '#0E7490',
    shoulderLight: '#F5B942',
    stripeColor: 'rgba(103, 232, 249, 0.9)',
    centerLineColor: '#F5B942',
    lampColor: '#22D3EE',
    groundDark: '#040812',
    groundLight: '#081022',
    rain: 0,
    wetness: 0.85,
    landmark: 'tunnel',
    treeStyle: 'none',
    tunnel: true,
    sunset: false,
  },
];

export function normalizeTrackId(raw: string | undefined): DriftTrackId {
  if (raw === 'metropolis') return 'dubai';
  if (raw === 'desert') return 'miami';
  if (raw === 'cyber') return 'tunnel';
  if (DRIFT_TRACKS.some((t) => t.id === raw)) return raw as DriftTrackId;
  return 'dubai';
}

export function getTrackMeta(id: DriftTrackId | string): DriftTrackMeta {
  const normalized = normalizeTrackId(id);
  return DRIFT_TRACKS.find((t) => t.id === normalized) ?? DRIFT_TRACKS[0];
}

export interface DriftCarSpec {
  id: DriftCarId;
  nameAr: string;
  nameEn: string;
  cost: number;
  bodyMain: string;
  bodyLight: string;
  bodyDark: string;
  trim: string;
  tailGlow: string;
  flameMain: string;
  flameCore: string;
  spoiler: 'gt' | 'twin' | 'halo';
  baseSpeedKmh: number;
  baseHandling: number; // 1..100
  baseNitro: number; // 1..100
}

export const DRIFT_CARS: DriftCarSpec[] = [
  {
    id: 'aurum_gt',
    nameAr: 'الذهبية الملكية',
    nameEn: 'Royal Gold GT',
    cost: 0,
    bodyMain: '#D4A024',
    bodyLight: '#FFE985',
    bodyDark: '#5E3D07',
    trim: '#111520',
    tailGlow: '#FF1744',
    flameMain: '#22D3EE',
    flameCore: '#E0F7FF',
    spoiler: 'gt',
    baseSpeedKmh: 348,
    baseHandling: 78,
    baseNitro: 76,
  },
  {
    id: 'cyan_tempest',
    nameAr: 'البرق السماوي',
    nameEn: 'Cyan Lightning RS',
    cost: 1800,
    bodyMain: '#06B6D4',
    bodyLight: '#7CEEFF',
    bodyDark: '#063C52',
    trim: '#0E1726',
    tailGlow: '#FF2D55',
    flameMain: '#38BDF8',
    flameCore: '#FFFFFF',
    spoiler: 'gt',
    baseSpeedKmh: 364,
    baseHandling: 85,
    baseNitro: 84,
  },
  {
    id: 'crimson_viper',
    nameAr: 'التنين القرمزي',
    nameEn: 'Crimson Dragon X',
    cost: 3400,
    bodyMain: '#C81E32',
    bodyLight: '#FF7588',
    bodyDark: '#4D0A14',
    trim: '#161820',
    tailGlow: '#FF1744',
    flameMain: '#38BDF8',
    flameCore: '#E0F7FF',
    spoiler: 'twin',
    baseSpeedKmh: 382,
    baseHandling: 89,
    baseNitro: 88,
  },
  {
    id: 'obsidian_phantom',
    nameAr: 'الشبح الأسود',
    nameEn: 'Black Phantom',
    cost: 5800,
    bodyMain: '#1E2538',
    bodyLight: '#7A8CB8',
    bodyDark: '#080B13',
    trim: '#F5B942',
    tailGlow: '#FF1744',
    flameMain: '#22D3EE',
    flameCore: '#E0F7FF',
    spoiler: 'halo',
    baseSpeedKmh: 402,
    baseHandling: 94,
    baseNitro: 95,
  },
];

export function getCarSpec(id: DriftCarId): DriftCarSpec {
  const normalized = id === 'sovereign_x' ? 'aurum_gt' : id;
  return DRIFT_CARS.find((c) => c.id === normalized) ?? DRIFT_CARS[0];
}

export interface CarTuningLevels {
  topSpeed: number; // 0..5
  handling: number; // 0..5
  nitro: number; // 0..5
}

export const MAX_TUNING_LEVEL = 5;
export const MAX_DRIFT_STAGE = 150;

export function getTuningCost(currentLevel: number): number {
  return 450 + currentLevel * 380;
}

export function getEffectiveCarStats(car: DriftCarSpec, tuning?: CarTuningLevels) {
  const tSpeed = tuning?.topSpeed ?? 0;
  const tHand = tuning?.handling ?? 0;
  const tNitro = tuning?.nitro ?? 0;
  return {
    topSpeedKmh: car.baseSpeedKmh + tSpeed * 12,
    handling: Math.min(100, car.baseHandling + tHand * 4),
    nitroCap: Math.min(140, car.baseNitro + tNitro * 12),
    accelMult: 1 + tSpeed * 0.06,
    steerMult: 1 + tHand * 0.08,
    nitroBurnMult: Math.max(0.6, 1 - tNitro * 0.07),
    nitroBoostMult: 1.24 + tNitro * 0.025,
  };
}

export interface CareerStageConfig {
  stage: number; // 1..150
  trackId: DriftTrackId;
  laps: number;
  lapLength: number; // world units
  rivalCount: number;
  isBoss: boolean;
  aiBaseSkill: number; // 0.65..1.18
  targetDriftBonus: number;
  rewardCoins: number;
  titleAr: string;
  titleEn: string;
}

const CAREER_TRACK_ROTATION: DriftTrackId[] = [
  'dubai',
  'tokyo',
  'paris',
  'newyork',
  'berlin',
  'miami',
  'cairo',
  'tunnel',
];

export function getCareerStageConfig(stageRaw: number): CareerStageConfig {
  const stage = Math.max(1, Math.min(MAX_DRIFT_STAGE, Math.floor(stageRaw)));
  const trackId = CAREER_TRACK_ROTATION[(stage - 1) % CAREER_TRACK_ROTATION.length];
  const isBoss = stage % 10 === 0;
  const laps = isBoss ? 3 : stage <= 12 ? 2 : 3;
  // Total race distance scales cleanly from Stage 1 (~52s) up to Stage 150
  const lapLength = 2250 + Math.min(2100, Math.floor(stage * 14));
  const aiBaseSkill = 0.72 + Math.min(0.45, (stage - 1) * 0.003);
  const trackMeta = getTrackMeta(trackId);
  return {
    stage,
    trackId,
    laps,
    lapLength,
    rivalCount: 7,
    isBoss,
    aiBaseSkill: aiBaseSkill + (isBoss ? 0.05 : 0),
    targetDriftBonus: 500 + stage * 40,
    rewardCoins: (isBoss ? 980 : 340) + stage * 22,
    titleAr: isBoss ? `مواجهة الزعيم — ${trackMeta.nameAr}` : trackMeta.nameAr,
    titleEn: isBoss ? `Boss Duel — ${trackMeta.nameEn}` : trackMeta.nameEn,
  };
}

export interface DriftSaveState {
  coins: number;
  unlockedCars: DriftCarId[];
  selectedCar: DriftCarId;
  carTuning: Record<DriftCarId, CarTuningLevels>;
  unlockedStage: number; // 1..150
  selectedStage: number; // 1..150
  starsByStage: Record<number, number>;
  endlessBest: number;
  bestSpeedKmh: number;
  totalTakedowns: number;
  totalWins: number;
  muted: boolean;
  cameraMode: DriftCameraMode;
  autoAccel: boolean;
}

const STORAGE_KEY = 'juzoor_royal_drift_v1';

function createDefaultTuning(): Record<DriftCarId, CarTuningLevels> {
  return {
    aurum_gt: {topSpeed: 1, handling: 1, nitro: 1},
    cyan_tempest: {topSpeed: 0, handling: 0, nitro: 0},
    crimson_viper: {topSpeed: 0, handling: 0, nitro: 0},
    obsidian_phantom: {topSpeed: 0, handling: 0, nitro: 0},
    sovereign_x: {topSpeed: 0, handling: 0, nitro: 0},
  };
}

export const DEFAULT_DRIFT_SAVE: DriftSaveState = {
  coins: 4850,
  unlockedCars: ['aurum_gt'],
  selectedCar: 'aurum_gt',
  carTuning: createDefaultTuning(),
  unlockedStage: 1,
  selectedStage: 1,
  starsByStage: {},
  endlessBest: 0,
  bestSpeedKmh: 0,
  totalTakedowns: 0,
  totalWins: 0,
  muted: false,
  cameraMode: 'chase',
  autoAccel: true,
};

export function loadDriftSave(): DriftSaveState {
  if (typeof window === 'undefined') return {...DEFAULT_DRIFT_SAVE};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {...DEFAULT_DRIFT_SAVE};
    const parsed = JSON.parse(raw) as Partial<DriftSaveState>;
    const unlockedSet = new Set<DriftCarId>(['aurum_gt']);
    if (Array.isArray(parsed.unlockedCars)) {
      for (const c of parsed.unlockedCars) {
        const mapped = c === 'sovereign_x' ? 'obsidian_phantom' : c;
        if (DRIFT_CARS.some((s) => s.id === mapped)) unlockedSet.add(mapped);
      }
    }
    const unlockedCars = Array.from(unlockedSet);
    const rawSel = parsed.selectedCar === 'sovereign_x' ? 'obsidian_phantom' : parsed.selectedCar;
    const selectedCar: DriftCarId =
      rawSel && unlockedSet.has(rawSel) ? rawSel : 'aurum_gt';
    const baseTuning = createDefaultTuning();
    if (parsed.carTuning && typeof parsed.carTuning === 'object') {
      for (const c of DRIFT_CARS) {
        const entry = parsed.carTuning[c.id];
        if (entry) {
          baseTuning[c.id] = {
            topSpeed: Math.max(0, Math.min(MAX_TUNING_LEVEL, Number(entry.topSpeed) || 0)),
            handling: Math.max(0, Math.min(MAX_TUNING_LEVEL, Number(entry.handling) || 0)),
            nitro: Math.max(0, Math.min(MAX_TUNING_LEVEL, Number(entry.nitro) || 0)),
          };
        }
      }
    }
    const unlockedStage = Math.max(1, Math.min(MAX_DRIFT_STAGE, Number(parsed.unlockedStage) || 1));
    const selectedStage = Math.max(1, Math.min(unlockedStage, Number(parsed.selectedStage) || unlockedStage));
    return {
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
          ? Math.floor(parsed.coins)
          : DEFAULT_DRIFT_SAVE.coins,
      unlockedCars,
      selectedCar,
      carTuning: baseTuning,
      unlockedStage,
      selectedStage,
      starsByStage:
        parsed.starsByStage && typeof parsed.starsByStage === 'object'
          ? parsed.starsByStage
          : {},
      endlessBest: Math.max(0, Math.floor(Number(parsed.endlessBest) || 0)),
      bestSpeedKmh: Math.max(0, Math.floor(Number(parsed.bestSpeedKmh) || 0)),
      totalTakedowns: Math.max(0, Math.floor(Number(parsed.totalTakedowns) || 0)),
      totalWins: Math.max(0, Math.floor(Number(parsed.totalWins) || 0)),
      muted: Boolean(parsed.muted),
      cameraMode:
        parsed.cameraMode === 'low' || parsed.cameraMode === 'cockpit'
          ? parsed.cameraMode
          : 'chase',
      autoAccel: parsed.autoAccel !== false,
    };
  } catch {
    return {...DEFAULT_DRIFT_SAVE};
  }
}

export function saveDriftSave(state: DriftSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function formatRankOrdinal(rank: number): {main: string; suffix: string} {
  if (rank === 1) return {main: '1', suffix: 'st'};
  if (rank === 2) return {main: '2', suffix: 'nd'};
  if (rank === 3) return {main: '3', suffix: 'rd'};
  return {main: String(rank), suffix: 'th'};
}
