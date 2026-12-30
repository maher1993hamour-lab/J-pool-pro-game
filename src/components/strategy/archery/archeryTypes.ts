export type ArcheryMode = 'olympic' | 'darts' | 'stages';
export type ArenaThemeId = 'stadium' | 'castle' | 'club';
export type ArcheryPlayMode = 'ai' | 'local' | 'online';
export type ArcheryDifficulty = 'easy' | 'medium' | 'hard';
export type OlympicDistance = 30 | 50 | 70 | 90;
export type DartsStartScore = 301 | 501;

export type BowSkinId = 'maple' | 'royal_gold' | 'carbon_sniper';
export type ArrowSkinId = 'classic' | 'phoenix_fire' | 'cyber_neon';
export type DartSkinId = 'brass' | 'tungsten_gold' | 'neon_plasma';

export interface BowSkin {
  id: BowSkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  riserPrimary: string;
  riserAccent: string;
  limbPrimary: string;
  limbAccent: string;
  gripColor: string;
  stringColor: string;
  sightColor: string;
  descAr: string;
  descEn: string;
}

export interface ArrowSkin {
  id: ArrowSkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  shaftColor: string;
  fletchColorA: string;
  fletchColorB: string;
  tipColor: string;
  trailType: 'air' | 'fire' | 'neon';
  trailColor: string;
  descAr: string;
  descEn: string;
}

export interface DartSkin {
  id: DartSkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  barrelColor: string;
  accentColor: string;
  flightColor: string;
  trailType: 'air' | 'fire' | 'neon';
  trailColor: string;
  descAr: string;
  descEn: string;
}

export interface ArenaThemeMeta {
  id: ArenaThemeId;
  nameAr: string;
  nameEn: string;
  accent: string;
  bgHex: string;
  descAr: string;
  descEn: string;
}

export interface ArcheryProfile {
  coins: number;
  xp: number;
  wins: number;
  bullseyes: number;
  ownedBows: BowSkinId[];
  ownedArrows: ArrowSkinId[];
  ownedDarts: DartSkinId[];
  equippedBow: BowSkinId;
  equippedArrow: ArrowSkinId;
  equippedDart: DartSkinId;
}

export interface StageProgressEntry {
  stars: 1 | 2 | 3;
  bestScore: number;
}

export interface ArcheryStagesProgress {
  highestUnlocked: number;
  completed: Record<number, StageProgressEntry>;
}

export interface ArcheryPlayerState {
  id: string;
  seat: number; // 0..3
  name: string;
  isAi: boolean;
  totalScore: number; // cumulative points in olympic/stages, remaining score in darts
  roundScores: number[];
  lastShotLabel: string;
  bullseyes: number;
  dartsLeftInTurn: number;
  arrowsFired: number;
  turnStartScore: number; // used for Bust reset in 301/501
  accentColor: string;
}

export interface StuckProjectile {
  id: string;
  mode: ArcheryMode;
  targetX: number; // offset relative to target center in meters
  targetY: number;
  angleZ: number;
  hitRingColor: string;
  arrowSkin: ArrowSkinId;
  dartSkin: DartSkinId;
  wobblePhase: number;
  wobbleAmp: number;
  embeddedAt: number;
  playerColor: string;
  movingRef?: boolean;
}

export interface ActiveProjectile {
  mode: ArcheryMode;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  prevPositions: Array<{x: number; y: number; z: number; t: number}>;
  age: number;
  expectedDuration: number;
  plannedTargetX: number;
  plannedTargetY: number;
  plannedScore: number;
  plannedLabel: string;
  plannedIsBullseye: boolean;
  plannedIsDouble: boolean;
  plannedIsTreble: boolean;
  bulletTimeActive: boolean;
  arrowSkin: ArrowSkinId;
  dartSkin: DartSkinId;
  playerColor: string;
  distanceM: number;
  targetOffsetX: number; // captured target position at impact time
  targetOffsetY: number;
}

export interface FloatingCallout {
  id: number;
  text: string;
  subtext?: string;
  color: string;
  createdAt: number;
}

export const PLAYER_ACCENTS = ['#FBBF24', '#38BDF8', '#34D399', '#F472B6'] as const;

export const MAX_ARCHERY_STAGES = 100;
export const TURN_TIMER_SEC = 20;

export const ARENA_THEMES: Record<ArenaThemeId, ArenaThemeMeta> = {
  stadium: {
    id: 'stadium',
    nameAr: 'ملعب الأضواء الليلي',
    nameEn: 'Stadium Night Arena',
    accent: '#38BDF8',
    bgHex: '#040914',
    descAr: 'أضواء كاشفة عملاقة وحلقات مضيئة ومسافات 30–90م',
    descEn: 'Overhead floodlights, glowing rings & 30–90m turf',
  },
  castle: {
    id: 'castle',
    nameAr: 'ساحة القصر الملكي',
    nameEn: 'Royal Castle Courtyard',
    accent: '#F59E0B',
    bgHex: '#18100A',
    descAr: 'أشعة شمس ذهبية وحجارة أثرية وأعلام ملكية',
    descEn: 'Golden sunbeams, carved oak targets & swaying banners',
  },
  club: {
    id: 'club',
    nameAr: 'نادي الماهوغاني للسهام',
    nameEn: 'Grand Mahogany Club',
    accent: '#E6B35A',
    bgHex: '#140B07',
    descAr: 'إضاءة دافئة ولوح سيزال منسوج وأسلاك فولاذية مصقولة',
    descEn: 'Warm spotlights, woven sisal grain & brushed steel wires',
  },
};

export const BOW_SKINS: Record<BowSkinId, BowSkin> = {
  maple: {
    id: 'maple',
    nameAr: 'قوس القيقب الكلاسيكي',
    nameEn: 'Classic Maple Bow',
    cost: 0,
    riserPrimary: '#7C4A26',
    riserAccent: '#C9985A',
    limbPrimary: '#27272A',
    limbAccent: '#A16207',
    gripColor: '#3B2314',
    stringColor: '#E2E8F0',
    sightColor: '#38BDF8',
    descAr: 'متوازن وخفيف للمبتدئين والبطولات',
    descEn: 'Balanced laminated maple riser for smooth draws',
  },
  royal_gold: {
    id: 'royal_gold',
    nameAr: 'القوس الذهبي الملكي',
    nameEn: 'Royal Gold Bow',
    cost: 280,
    riserPrimary: '#B45309',
    riserAccent: '#FDE047',
    limbPrimary: '#1E293B',
    limbAccent: '#FBBF24',
    gripColor: '#451A03',
    stringColor: '#FEF08A',
    sightColor: '#FDE047',
    descAr: 'تطعيم ذهب عيار 24 وثبات ملكي فائق',
    descEn: '24K gold inlay riser with serene Olympic poise',
  },
  carbon_sniper: {
    id: 'carbon_sniper',
    nameAr: 'قوس الكربون القنّاص',
    nameEn: 'Carbon Sniper Bow',
    cost: 480,
    riserPrimary: '#0F172A',
    riserAccent: '#22D3EE',
    limbPrimary: '#111827',
    limbAccent: '#06B6D4',
    gripColor: '#020617',
    stringColor: '#67E8F9',
    sightColor: '#22D3EE',
    descAr: 'ألياف كربون سوداء ومنظار ليزري دقيق',
    descEn: 'Woven matte carbon limbs with cyan micro-sight',
  },
};

export const ARROW_SKINS: Record<ArrowSkinId, ArrowSkin> = {
  classic: {
    id: 'classic',
    nameAr: 'سهم الريش الكلاسيكي',
    nameEn: 'Classic Feather Arrow',
    cost: 0,
    shaftColor: '#D4A373',
    fletchColorA: '#EF4444',
    fletchColorB: '#F8FAFC',
    tipColor: '#CBD5E1',
    trailType: 'air',
    trailColor: 'rgba(226, 232, 240, 0.55)',
    descAr: 'ريش طبيعي وموازن هوائي دقيق',
    descEn: 'Traditional fletching with crisp air wake',
  },
  phoenix_fire: {
    id: 'phoenix_fire',
    nameAr: 'سهم نار العنقاء',
    nameEn: 'Phoenix Fire Arrow',
    cost: 220,
    shaftColor: '#7C2D12',
    fletchColorA: '#F97316',
    fletchColorB: '#FDE047',
    tipColor: '#FDBA74',
    trailType: 'fire',
    trailColor: '#F97316',
    descAr: 'ذيل لهب مشتعل وشرر ذهبي عند الإصابة',
    descEn: 'Blazing flame ribbon and molten spark bursts',
  },
  cyber_neon: {
    id: 'cyber_neon',
    nameAr: 'سهم النيون السيبراني',
    nameEn: 'Cyber Neon Arrow',
    cost: 360,
    shaftColor: '#0F172A',
    fletchColorA: '#22D3EE',
    fletchColorB: '#E879F9',
    tipColor: '#67E8F9',
    trailType: 'neon',
    trailColor: '#22D3EE',
    descAr: 'مسار طاقة سماوي وبنفسجي فائق اللمعان',
    descEn: 'Electric cyan-violet aerodynamic energy trail',
  },
};

export const DART_SKINS: Record<DartSkinId, DartSkin> = {
  brass: {
    id: 'brass',
    nameAr: 'سهم النحاس الأصيل',
    nameEn: 'Classic Brass Dart',
    cost: 0,
    barrelColor: '#D97706',
    accentColor: '#FEF08A',
    flightColor: '#DC2626',
    trailType: 'air',
    trailColor: 'rgba(248, 250, 252, 0.45)',
    descAr: 'جسم نحاسي متوازن برؤوس فولاذية',
    descEn: 'Balanced knurled brass with crimson flights',
  },
  tungsten_gold: {
    id: 'tungsten_gold',
    nameAr: 'سهم التنغستن الذهبي',
    nameEn: 'Tungsten Gold Dart',
    cost: 240,
    barrelColor: '#FBBF24',
    accentColor: '#1E293B',
    flightColor: '#F59E0B',
    trailType: 'fire',
    trailColor: '#FBBF24',
    descAr: 'وزن احترافي ومظهر ذهبي متوهج',
    descEn: 'Pro-grade gold tungsten with ember streak',
  },
  neon_plasma: {
    id: 'neon_plasma',
    nameAr: 'سهم البلازما النيون',
    nameEn: 'Neon Plasma Dart',
    cost: 380,
    barrelColor: '#38BDF8',
    accentColor: '#E879F9',
    flightColor: '#22D3EE',
    trailType: 'neon',
    trailColor: '#22D3EE',
    descAr: 'توهج بلازما سماوي وأثر نيون كهربائي',
    descEn: 'High-contrast cyan plasma barrel & neon flight',
  },
};

const PROFILE_KEY = 'juzoor_archery_profile_v1';
const STAGES_KEY = 'juzoor_archery_stages_v1';

export function getDefaultProfile(): ArcheryProfile {
  return {
    coins: 120,
    xp: 0,
    wins: 0,
    bullseyes: 0,
    ownedBows: ['maple'],
    ownedArrows: ['classic'],
    ownedDarts: ['brass'],
    equippedBow: 'maple',
    equippedArrow: 'classic',
    equippedDart: 'brass',
  };
}

export function loadArcheryProfile(): ArcheryProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return getDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<ArcheryProfile>;
    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : 120,
      xp: typeof parsed.xp === 'number' ? Math.max(0, parsed.xp) : 0,
      wins: typeof parsed.wins === 'number' ? Math.max(0, parsed.wins) : 0,
      bullseyes: typeof parsed.bullseyes === 'number' ? Math.max(0, parsed.bullseyes) : 0,
      ownedBows: Array.isArray(parsed.ownedBows) && parsed.ownedBows.length ? parsed.ownedBows : ['maple'],
      ownedArrows: Array.isArray(parsed.ownedArrows) && parsed.ownedArrows.length ? parsed.ownedArrows : ['classic'],
      ownedDarts: Array.isArray(parsed.ownedDarts) && parsed.ownedDarts.length ? parsed.ownedDarts : ['brass'],
      equippedBow: parsed.equippedBow && BOW_SKINS[parsed.equippedBow] ? parsed.equippedBow : 'maple',
      equippedArrow: parsed.equippedArrow && ARROW_SKINS[parsed.equippedArrow] ? parsed.equippedArrow : 'classic',
      equippedDart: parsed.equippedDart && DART_SKINS[parsed.equippedDart] ? parsed.equippedDart : 'brass',
    };
  } catch {
    return getDefaultProfile();
  }
}

export function saveArcheryProfile(profile: ArcheryProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function getArcheryRank(xp: number): {labelAr: string; labelEn: string; color: string} {
  if (xp >= 2400) return {labelAr: 'أسطورة الرماية', labelEn: 'Grandmaster', color: '#FDE047'};
  if (xp >= 1200) return {labelAr: 'سيّد القوس', labelEn: 'Master', color: '#F59E0B'};
  if (xp >= 500) return {labelAr: 'رامي محترف', labelEn: 'Pro Archer', color: '#38BDF8'};
  return {labelAr: 'مبتدئ', labelEn: 'Rookie', color: '#94A3B8'};
}

export function loadArcheryStages(): ArcheryStagesProgress {
  try {
    const raw = window.localStorage.getItem(STAGES_KEY);
    if (!raw) return {highestUnlocked: 1, completed: {}};
    const parsed = JSON.parse(raw) as Partial<ArcheryStagesProgress>;
    return {
      highestUnlocked:
        typeof parsed.highestUnlocked === 'number'
          ? Math.max(1, Math.min(MAX_ARCHERY_STAGES, parsed.highestUnlocked))
          : 1,
      completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
    };
  } catch {
    return {highestUnlocked: 1, completed: {}};
  }
}

export function saveArcheryStages(progress: ArcheryStagesProgress): void {
  try {
    window.localStorage.setItem(STAGES_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}
