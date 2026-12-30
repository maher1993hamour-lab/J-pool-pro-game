export type TrafficMode = 'campaign' | 'endless';

export type TrafficTopology = 'crossroads' | 'twin_avenue' | 'dual_lane';

export type TrafficTheme = 'morning' | 'sunset' | 'night_neon';

export type CameraPreset = 'isometric' | 'elevated' | 'tactical';

export type VehicleKind =
  | 'sedan'
  | 'taxi'
  | 'sports'
  | 'bus'
  | 'truck'
  | 'ambulance'
  | 'police';

export interface VehicleArchetype {
  kind: VehicleKind;
  labelAr: string;
  labelEn: string;
  length: number;
  width: number;
  height: number;
  maxSpeed: number;
  accel: number;
  brakeDecel: number;
  points: number;
  isEmergency?: boolean;
}

export const VEHICLE_ARCHETYPES: Record<VehicleKind, VehicleArchetype> = {
  sedan: {
    kind: 'sedan',
    labelAr: 'سيدان',
    labelEn: 'Sedan',
    length: 3.1,
    width: 1.6,
    height: 1.15,
    maxSpeed: 8.6,
    accel: 10.5,
    brakeDecel: 22.0,
    points: 40,
  },
  taxi: {
    kind: 'taxi',
    labelAr: 'تاكسي المدينة',
    labelEn: 'City Taxi',
    length: 3.15,
    width: 1.62,
    height: 1.2,
    maxSpeed: 9.4,
    accel: 12.0,
    brakeDecel: 24.0,
    points: 50,
  },
  sports: {
    kind: 'sports',
    labelAr: 'سيارة رياضية',
    labelEn: 'Sports Coupe',
    length: 3.25,
    width: 1.68,
    height: 0.96,
    maxSpeed: 12.6,
    accel: 15.5,
    brakeDecel: 26.0,
    points: 75,
  },
  bus: {
    kind: 'bus',
    labelAr: 'حافلة ركاب',
    labelEn: 'City Bus',
    length: 5.5,
    width: 1.9,
    height: 2.15,
    maxSpeed: 7.0,
    accel: 6.5,
    brakeDecel: 14.5,
    points: 90,
  },
  truck: {
    kind: 'truck',
    labelAr: 'شاحنة بضائع',
    labelEn: 'Cargo Truck',
    length: 4.8,
    width: 1.85,
    height: 2.0,
    maxSpeed: 7.4,
    accel: 7.2,
    brakeDecel: 15.5,
    points: 85,
  },
  ambulance: {
    kind: 'ambulance',
    labelAr: 'إسعاف طوارئ',
    labelEn: 'Ambulance',
    length: 3.9,
    width: 1.76,
    height: 1.75,
    maxSpeed: 11.4,
    accel: 13.5,
    brakeDecel: 24.0,
    points: 140,
    isEmergency: true,
  },
  police: {
    kind: 'police',
    labelAr: 'دورية شرطة',
    labelEn: 'Police Cruiser',
    length: 3.3,
    width: 1.66,
    height: 1.22,
    maxSpeed: 12.0,
    accel: 14.5,
    brakeDecel: 25.5,
    points: 130,
    isEmergency: true,
  },
};

export interface LaneDef {
  id: string;
  axis: 'x' | 'z';
  dir: 1 | -1; // +1 or -1 along axis
  fixedCoord: number; // z coord for axis='x', x coord for axis='z'
  spawnCoord: number;
  exitCoord: number;
}

export interface CrosswalkDef {
  id: string;
  axis: 'x' | 'z'; // road axis the pedestrians cross across
  coordAlongRoad: number; // x if road axis='x', z if road axis='z'
  spanHalf: number; // sidewalk distance from centerline
}

export interface BarrierDef {
  x: number;
  z: number;
  radius: number;
  rotation: number;
}

export interface TrafficStageConfig {
  id: number;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  topology: TrafficTopology;
  theme: TrafficTheme;
  targetVehicles: number;
  timeLimitSec: number;
  spawnIntervalMin: number;
  spawnIntervalMax: number;
  maxActiveVehicles: number;
  pedestrianIntervalSec: number | null; // null = no pedestrians
  emergencyChance: number;
  heavyChance: number;
  sportsChance: number;
  rain: boolean;
  patienceSec: number;
  barrierCount: number;
}

export const TRAFFIC_STAGES: TrafficStageConfig[] = [
  {
    id: 1,
    nameAr: 'تقاطع الصباح الهادئ',
    nameEn: 'Morning Crossroads',
    subtitleAr: 'اضغط على أي سيارة لإيقافها، واضغط مجدداً لتنطلق بأمان',
    subtitleEn: 'Tap any vehicle to brake, tap again to roll cleanly through',
    topology: 'crossroads',
    theme: 'morning',
    targetVehicles: 12,
    timeLimitSec: 70,
    spawnIntervalMin: 1.55,
    spawnIntervalMax: 2.35,
    maxActiveVehicles: 7,
    pedestrianIntervalSec: null,
    emergencyChance: 0,
    heavyChance: 0.12,
    sportsChance: 0.1,
    rain: false,
    patienceSec: 18,
    barrierCount: 0,
  },
  {
    id: 2,
    nameAr: 'ممر المشاة وسط المدينة',
    nameEn: 'Downtown Zebra Crossing',
    subtitleAr: 'انتبه للمشاة على ممرات العبور ولا تصطدم بهم',
    subtitleEn: 'Watch active crosswalks and yield for pedestrians',
    topology: 'crossroads',
    theme: 'morning',
    targetVehicles: 16,
    timeLimitSec: 78,
    spawnIntervalMin: 1.35,
    spawnIntervalMax: 2.1,
    maxActiveVehicles: 8,
    pedestrianIntervalSec: 6.2,
    emergencyChance: 0.06,
    heavyChance: 0.18,
    sportsChance: 0.16,
    rain: false,
    patienceSec: 16,
    barrierCount: 0,
  },
  {
    id: 3,
    nameAr: 'شارع التقاطعين المتجاورين',
    nameEn: 'Twin Avenue Corridor',
    subtitleAr: 'تقاطعان متتاليان على الجادة — نظّم الانسياب بينهما بحذر',
    subtitleEn: 'Coordinate green waves across two parallel junctions',
    topology: 'twin_avenue',
    theme: 'morning',
    targetVehicles: 20,
    timeLimitSec: 88,
    spawnIntervalMin: 1.25,
    spawnIntervalMax: 1.95,
    maxActiveVehicles: 10,
    pedestrianIntervalSec: 7.5,
    emergencyChance: 0.08,
    heavyChance: 0.24,
    sportsChance: 0.18,
    rain: false,
    patienceSec: 15.5,
    barrierCount: 0,
  },
  {
    id: 4,
    nameAr: 'حي الأشغال والحواجز',
    nameEn: 'Roadworks Bottleneck',
    subtitleAr: 'حواجز صيانة عند الأطراف مع حافلات وشاحنات ثقيلة',
    subtitleEn: 'Roadside work zones with heavy buses & long braking distances',
    topology: 'crossroads',
    theme: 'sunset',
    targetVehicles: 22,
    timeLimitSec: 90,
    spawnIntervalMin: 1.15,
    spawnIntervalMax: 1.85,
    maxActiveVehicles: 10,
    pedestrianIntervalSec: 5.8,
    emergencyChance: 0.1,
    heavyChance: 0.34,
    sportsChance: 0.18,
    rain: false,
    patienceSec: 14.5,
    barrierCount: 2,
  },
  {
    id: 5,
    nameAr: 'طوارئ وقت الغروب',
    nameEn: 'Emergency Rush Hour',
    subtitleAr: 'افسح الطريق فوراً لسيارات الإسعاف والشرطة لكسب نقاط مضاعفة',
    subtitleEn: 'Clear lanes fast for flashing Ambulances & Police units',
    topology: 'twin_avenue',
    theme: 'sunset',
    targetVehicles: 26,
    timeLimitSec: 95,
    spawnIntervalMin: 1.05,
    spawnIntervalMax: 1.72,
    maxActiveVehicles: 11,
    pedestrianIntervalSec: 6.2,
    emergencyChance: 0.24,
    heavyChance: 0.22,
    sportsChance: 0.24,
    rain: false,
    patienceSec: 13.5,
    barrierCount: 1,
  },
  {
    id: 6,
    nameAr: 'الساحة المركزية رباعية المسارات',
    nameEn: 'Central 4-Lane Plaza',
    subtitleAr: 'أربعة مسارات مزدحمة في كل محور — توقيتك هو الفارق!',
    subtitleEn: 'Dual lanes in every direction across a wide central hub',
    topology: 'dual_lane',
    theme: 'sunset',
    targetVehicles: 30,
    timeLimitSec: 102,
    spawnIntervalMin: 0.95,
    spawnIntervalMax: 1.55,
    maxActiveVehicles: 13,
    pedestrianIntervalSec: 6.5,
    emergencyChance: 0.14,
    heavyChance: 0.26,
    sportsChance: 0.26,
    rain: false,
    patienceSec: 13,
    barrierCount: 0,
  },
  {
    id: 7,
    nameAr: 'بوليفارد النيون الممطر',
    nameEn: 'Neon Rainy Boulevard',
    subtitleAr: 'أمطار ليلية وأضواء ساطعة — راقب السيارات الرياضية السريعة!',
    subtitleEn: 'Rain-slick night asphalt with glowing headlights & fast coupes',
    topology: 'crossroads',
    theme: 'night_neon',
    targetVehicles: 34,
    timeLimitSec: 105,
    spawnIntervalMin: 0.9,
    spawnIntervalMax: 1.48,
    maxActiveVehicles: 12,
    pedestrianIntervalSec: 5.4,
    emergencyChance: 0.16,
    heavyChance: 0.22,
    sportsChance: 0.36,
    rain: true,
    patienceSec: 12.5,
    barrierCount: 2,
  },
  {
    id: 8,
    nameAr: 'محطة الجامعات المزدحمة',
    nameEn: 'University Crosswalk Hub',
    subtitleAr: 'حركة مشاة كثيفة بين تقاطعين رئيسيين وسط الأبراج',
    subtitleEn: 'Busy campus crosswalks intersecting two parallel avenues',
    topology: 'twin_avenue',
    theme: 'night_neon',
    targetVehicles: 38,
    timeLimitSec: 112,
    spawnIntervalMin: 0.84,
    spawnIntervalMax: 1.4,
    maxActiveVehicles: 13,
    pedestrianIntervalSec: 4.3,
    emergencyChance: 0.18,
    heavyChance: 0.25,
    sportsChance: 0.3,
    rain: false,
    patienceSec: 12,
    barrierCount: 2,
  },
  {
    id: 9,
    nameAr: 'عقدة المطار السريعة',
    nameEn: 'Airport Express Interchange',
    subtitleAr: 'حافلات المطار وشاحنات الشحن مع سيارات رياضية بأربع حارات',
    subtitleEn: 'Express multi-lane flow packed with coaches, freight & supercars',
    topology: 'dual_lane',
    theme: 'night_neon',
    targetVehicles: 42,
    timeLimitSec: 118,
    spawnIntervalMin: 0.78,
    spawnIntervalMax: 1.32,
    maxActiveVehicles: 15,
    pedestrianIntervalSec: 5.2,
    emergencyChance: 0.2,
    heavyChance: 0.32,
    sportsChance: 0.34,
    rain: true,
    patienceSec: 11.5,
    barrierCount: 2,
  },
  {
    id: 10,
    nameAr: 'ذروة العاصمة الكبرى',
    nameEn: 'Grand Metro Gridlock',
    subtitleAr: 'التحدي النهائي: مدينة متكاملة بأقصى كثافة مرورية وطوارئ متلاحقة',
    subtitleEn: 'Peak rush hour chaos across all lanes, crosswalks & emergencies',
    topology: 'dual_lane',
    theme: 'night_neon',
    targetVehicles: 50,
    timeLimitSec: 128,
    spawnIntervalMin: 0.72,
    spawnIntervalMax: 1.22,
    maxActiveVehicles: 16,
    pedestrianIntervalSec: 4.5,
    emergencyChance: 0.24,
    heavyChance: 0.28,
    sportsChance: 0.38,
    rain: true,
    patienceSec: 11,
    barrierCount: 2,
  },
];

export interface TrafficSaveState {
  unlockedStage: number; // 1..10
  stageStars: Record<number, number>; // stageId -> 1..3
  stageBestScores: Record<number, number>;
  endlessBest: number;
  totalCleared: number;
  gamesPlayed: number;
  cameraPreset: CameraPreset;
  muted: boolean;
}

export const TRAFFIC_STORAGE_KEY = 'juzoor_traffic_master_v1';

export const DEFAULT_TRAFFIC_SAVE: TrafficSaveState = {
  unlockedStage: 1,
  stageStars: {},
  stageBestScores: {},
  endlessBest: 0,
  totalCleared: 0,
  gamesPlayed: 0,
  cameraPreset: 'isometric',
  muted: false,
};

export function loadTrafficSave(): TrafficSaveState {
  try {
    const raw = window.localStorage.getItem(TRAFFIC_STORAGE_KEY);
    if (!raw) return DEFAULT_TRAFFIC_SAVE;
    const parsed = JSON.parse(raw) as Partial<TrafficSaveState>;
    return {
      unlockedStage: Math.max(1, Math.min(TRAFFIC_STAGES.length, Number(parsed.unlockedStage) || 1)),
      stageStars: parsed.stageStars && typeof parsed.stageStars === 'object' ? parsed.stageStars : {},
      stageBestScores:
        parsed.stageBestScores && typeof parsed.stageBestScores === 'object'
          ? parsed.stageBestScores
          : {},
      endlessBest: Math.max(0, Math.floor(Number(parsed.endlessBest) || 0)),
      totalCleared: Math.max(0, Math.floor(Number(parsed.totalCleared) || 0)),
      gamesPlayed: Math.max(0, Math.floor(Number(parsed.gamesPlayed) || 0)),
      cameraPreset:
        parsed.cameraPreset === 'elevated' || parsed.cameraPreset === 'tactical'
          ? parsed.cameraPreset
          : 'isometric',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_TRAFFIC_SAVE;
  }
}

export function saveTrafficSave(state: TrafficSaveState): void {
  try {
    window.localStorage.setItem(TRAFFIC_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getBestTrafficScore(save: TrafficSaveState): number {
  const stageMax = Object.values(save.stageBestScores).reduce((acc, v) => Math.max(acc, v || 0), 0);
  return Math.max(stageMax, save.endlessBest);
}

export function buildLanesForTopology(topology: TrafficTopology): {
  lanes: LaneDef[];
  crosswalks: CrosswalkDef[];
  roadHalfWidth: number;
  junctionCenters: Array<{x: number; z: number}>;
} {
  if (topology === 'twin_avenue') {
    const roadHalfWidth = 3.6;
    const span = 24;
    const lanes: LaneDef[] = [
      // East-West main avenue
      {id: 'ew_pos', axis: 'x', dir: 1, fixedCoord: 1.75, spawnCoord: -span, exitCoord: span},
      {id: 'ew_neg', axis: 'x', dir: -1, fixedCoord: -1.75, spawnCoord: span, exitCoord: -span},
      // West vertical street (x = -8.5)
      {id: 'ns1_pos', axis: 'z', dir: 1, fixedCoord: -8.5 - 1.75, spawnCoord: -span, exitCoord: span},
      {id: 'ns1_neg', axis: 'z', dir: -1, fixedCoord: -8.5 + 1.75, spawnCoord: span, exitCoord: -span},
      // East vertical street (x = +8.5)
      {id: 'ns2_pos', axis: 'z', dir: 1, fixedCoord: 8.5 - 1.75, spawnCoord: -span, exitCoord: span},
      {id: 'ns2_neg', axis: 'z', dir: -1, fixedCoord: 8.5 + 1.75, spawnCoord: span, exitCoord: -span},
    ];
    const crosswalks: CrosswalkDef[] = [
      {id: 'cw_center', axis: 'x', coordAlongRoad: 0, spanHalf: roadHalfWidth + 1.4},
      {id: 'cw_ns1_s', axis: 'z', coordAlongRoad: 5.5, spanHalf: roadHalfWidth + 1.4},
    ];
    return {
      lanes,
      crosswalks,
      roadHalfWidth,
      junctionCenters: [
        {x: -8.5, z: 0},
        {x: 8.5, z: 0},
      ],
    };
  }

  if (topology === 'dual_lane') {
    const roadHalfWidth = 5.9;
    const span = 22;
    const lanes: LaneDef[] = [
      // Eastbound inner & outer
      {id: 'e_inner', axis: 'x', dir: 1, fixedCoord: 1.55, spawnCoord: -span, exitCoord: span},
      {id: 'e_outer', axis: 'x', dir: 1, fixedCoord: 4.35, spawnCoord: -span, exitCoord: span},
      // Westbound inner & outer
      {id: 'w_inner', axis: 'x', dir: -1, fixedCoord: -1.55, spawnCoord: span, exitCoord: -span},
      {id: 'w_outer', axis: 'x', dir: -1, fixedCoord: -4.35, spawnCoord: span, exitCoord: -span},
      // Southbound inner & outer
      {id: 's_inner', axis: 'z', dir: 1, fixedCoord: -1.55, spawnCoord: -span, exitCoord: span},
      {id: 's_outer', axis: 'z', dir: 1, fixedCoord: -4.35, spawnCoord: -span, exitCoord: span},
      // Northbound inner & outer
      {id: 'n_inner', axis: 'z', dir: -1, fixedCoord: 1.55, spawnCoord: span, exitCoord: -span},
      {id: 'n_outer', axis: 'z', dir: -1, fixedCoord: 4.35, spawnCoord: span, exitCoord: -span},
    ];
    const crosswalks: CrosswalkDef[] = [
      {id: 'cw_e', axis: 'x', coordAlongRoad: 7.8, spanHalf: roadHalfWidth + 1.4},
      {id: 'cw_n', axis: 'z', coordAlongRoad: -7.8, spanHalf: roadHalfWidth + 1.4},
    ];
    return {
      lanes,
      crosswalks,
      roadHalfWidth,
      junctionCenters: [{x: 0, z: 0}],
    };
  }

  // Default: 'crossroads'
  const roadHalfWidth = 3.8;
  const span = 21;
  const lanes: LaneDef[] = [
    {id: 'e', axis: 'x', dir: 1, fixedCoord: 1.85, spawnCoord: -span, exitCoord: span},
    {id: 'w', axis: 'x', dir: -1, fixedCoord: -1.85, spawnCoord: span, exitCoord: -span},
    {id: 's', axis: 'z', dir: 1, fixedCoord: -1.85, spawnCoord: -span, exitCoord: span},
    {id: 'n', axis: 'z', dir: -1, fixedCoord: 1.85, spawnCoord: span, exitCoord: -span},
  ];
  const crosswalks: CrosswalkDef[] = [
    {id: 'cw_e', axis: 'x', coordAlongRoad: 5.5, spanHalf: roadHalfWidth + 1.4},
    {id: 'cw_w', axis: 'x', coordAlongRoad: -5.5, spanHalf: roadHalfWidth + 1.4},
  ];
  return {
    lanes,
    crosswalks,
    roadHalfWidth,
    junctionCenters: [{x: 0, z: 0}],
  };
}
