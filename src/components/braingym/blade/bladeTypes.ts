export type BladeMode = 'stages' | 'quickdraw' | 'endless' | 'multiplayer';

export type BladeSkinId = 'royal_gold' | 'lightning_cyan' | 'phoenix_fire';

export interface BladeSkinDef {
  id: BladeSkinId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  coreColor: string;
  glowColor: string;
  outerColor: string;
  sparkColor: string;
  badgeGradient: string;
}

export const BLADE_SKINS: Record<BladeSkinId, BladeSkinDef> = {
  royal_gold: {
    id: 'royal_gold',
    nameAr: 'كتانا الذهب الملكي',
    nameEn: 'Royal Gold Katana',
    descAr: 'نصل القصر الإمبراطوري الذهبي مع هالة ضوئية سماوية ملكية.',
    descEn: 'Imperial golden katana edge with a luminous cyan-gold aura.',
    cost: 0,
    coreColor: '#FFFBEB',
    glowColor: '#FBBF24',
    outerColor: '#38BDF8',
    sparkColor: '#FDE68A',
    badgeGradient: 'from-amber-400 via-yellow-300 to-cyan-300',
  },
  lightning_cyan: {
    id: 'lightning_cyan',
    nameAr: 'نصل البرق الأزرق',
    nameEn: 'Lightning Cyan Blade',
    descAr: 'شعاع سايبر-برق أبيض مزرق يترك شرارات كهربائية خاطفة.',
    descEn: 'High-voltage electric cyan laser katana with crisp plasma arcs.',
    cost: 120,
    coreColor: '#F0F9FF',
    glowColor: '#22D3EE',
    outerColor: '#6366F1',
    sparkColor: '#7DD3FC',
    badgeGradient: 'from-cyan-400 via-sky-300 to-indigo-400',
  },
  phoenix_fire: {
    id: 'phoenix_fire',
    nameAr: 'سيف لهب العنقاء',
    nameEn: 'Phoenix Fire Blade',
    descAr: 'نصل متوهج بنار العنقاء الذهبية والياقوتية الحارقة.',
    descEn: 'Blazing solar-crimson katana trail radiating fiery embers.',
    cost: 200,
    coreColor: '#FFF7ED',
    glowColor: '#F97316',
    outerColor: '#EF4444',
    sparkColor: '#FB923C',
    badgeGradient: 'from-orange-400 via-rose-500 to-amber-300',
  },
};

export interface BladePlayerColor {
  nameAr: string;
  nameEn: string;
  core: string;
  glow: string;
  outer: string;
  text: string;
  border: string;
}

export const MULTIPLAYER_BLADE_COLORS: BladePlayerColor[] = [
  {
    nameAr: 'الذهبي',
    nameEn: 'Gold',
    core: '#FFFBEB',
    glow: '#FBBF24',
    outer: '#F59E0B',
    text: '#FDE68A',
    border: 'rgba(251,191,36,0.55)',
  },
  {
    nameAr: 'السماوي',
    nameEn: 'Cyan',
    core: '#F0F9FF',
    glow: '#38BDF8',
    outer: '#0284C7',
    text: '#BAE6FD',
    border: 'rgba(56,189,248,0.55)',
  },
  {
    nameAr: 'الياقوتي',
    nameEn: 'Crimson',
    core: '#FFF1F2',
    glow: '#FB7185',
    outer: '#E11D48',
    text: '#FECDD3',
    border: 'rgba(251,113,133,0.55)',
  },
  {
    nameAr: 'الزمردي',
    nameEn: 'Emerald',
    core: '#ECFDF5',
    glow: '#34D399',
    outer: '#059669',
    text: '#A7F3D0',
    border: 'rgba(52,211,153,0.55)',
  },
];

export type TargetKind = 'crown' | 'diamond' | 'orb' | 'bomb';

export interface FlyingTarget {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rot: number;
  vRot: number;
  scale3d: number;
  tiltPhase: number;
  points: number;
  /** Optional seat color hint for multi-player scoring */
  spawnedAt: number;
  gemColor: '#EF4444' | '#10B981' | '#38BDF8';
}

export interface SlicedHalf {
  kind: 'crown' | 'diamond' | 'orb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rot: number;
  vRot: number;
  sliceAngle: number;
  side: -1 | 1;
  alpha: number;
  gemColor: '#EF4444' | '#10B981' | '#38BDF8';
}

export interface BladeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'shard' | 'spark' | 'ring';
  rot: number;
  vRot: number;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  time: number;
  speed: number;
}

export interface PetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
  phase: number;
}

export interface BladeStageConfig {
  stage: number;
  targetScore: number;
  durationSec: number;
  spawnIntervalMs: number;
  burstMin: number;
  burstMax: number;
  bombChance: number;
  gravityScale: number;
  star2Score: number;
  star3Score: number;
  titleAr: string;
  titleEn: string;
}

export function generateBladeStage(stageNumber: number): BladeStageConfig {
  const s = Math.max(1, Math.min(100, Math.floor(stageNumber)));
  const progress = (s - 1) / 99;
  const durationSec = Math.round(28 + progress * 24); // 28s -> 52s
  const targetScore = Math.round(450 + s * 65 + Math.pow(s, 1.32) * 14);
  const spawnIntervalMs = Math.round(1350 - progress * 680); // 1350ms -> 670ms
  const burstMin = s >= 45 ? 2 : 1;
  const burstMax = Math.min(6, 2 + Math.floor(s / 20));
  const bombChance = Math.min(0.27, 0.08 + progress * 0.19);
  const gravityScale = 0.88 + progress * 0.34;
  const star2Score = Math.round(targetScore * 1.3);
  const star3Score = Math.round(targetScore * 1.65);

  const tierTitle =
    s <= 20
      ? {ar: 'بوابة القمر', en: 'Moonlit Gate'}
      : s <= 40
        ? {ar: 'حديقة الساكورا', en: 'Sakura Courtyard'}
        : s <= 60
          ? {ar: 'معبد الفوانيس', en: 'Lantern Sanctuary'}
          : s <= 80
            ? {ar: 'قاعة التيجان', en: 'Hall of Crowns'}
            : {ar: 'عرش الأسطورة', en: 'Imperial Throne'};

  return {
    stage: s,
    targetScore,
    durationSec,
    spawnIntervalMs,
    burstMin,
    burstMax,
    bombChance,
    gravityScale,
    star2Score,
    star3Score,
    titleAr: `${tierTitle.ar} · ${s}`,
    titleEn: `${tierTitle.en} · ${s}`,
  };
}

export interface BladeProfile {
  coins: number;
  ownedSkins: BladeSkinId[];
  equippedSkin: BladeSkinId;
  bestEndlessScore: number;
  bestQuickDrawMs: number | null;
  bestQuickDrawAvgMs: number | null;
  totalSliced: number;
  muted: boolean;
}

export interface BladeStageProgress {
  unlockedStage: number; // 1..100
  selectedStage: number; // 1..100
  starsByStage: Record<number, number>; // 1..3
}

export const BLADE_PROFILE_KEY = 'juzoor_blade_profile_v1';
export const BLADE_STAGES_KEY = 'juzoor_blade_stages_v1';

export function defaultBladeProfile(): BladeProfile {
  return {
    coins: 60,
    ownedSkins: ['royal_gold'],
    equippedSkin: 'royal_gold',
    bestEndlessScore: 0,
    bestQuickDrawMs: null,
    bestQuickDrawAvgMs: null,
    totalSliced: 0,
    muted: false,
  };
}

export function loadBladeProfile(): BladeProfile {
  try {
    const raw = window.localStorage.getItem(BLADE_PROFILE_KEY);
    if (!raw) return defaultBladeProfile();
    const p = JSON.parse(raw) as Partial<BladeProfile>;
    const owned: BladeSkinId[] = Array.isArray(p.ownedSkins)
      ? p.ownedSkins.filter((id): id is BladeSkinId => id in BLADE_SKINS)
      : ['royal_gold'];
    if (!owned.includes('royal_gold')) owned.unshift('royal_gold');
    const equipped: BladeSkinId =
      p.equippedSkin && owned.includes(p.equippedSkin) ? p.equippedSkin : 'royal_gold';
    return {
      coins: typeof p.coins === 'number' && Number.isFinite(p.coins) ? Math.max(0, Math.floor(p.coins)) : 60,
      ownedSkins: owned,
      equippedSkin: equipped,
      bestEndlessScore:
        typeof p.bestEndlessScore === 'number' && Number.isFinite(p.bestEndlessScore)
          ? Math.max(0, Math.floor(p.bestEndlessScore))
          : 0,
      bestQuickDrawMs:
        typeof p.bestQuickDrawMs === 'number' && p.bestQuickDrawMs > 0
          ? Math.round(p.bestQuickDrawMs)
          : null,
      bestQuickDrawAvgMs:
        typeof p.bestQuickDrawAvgMs === 'number' && p.bestQuickDrawAvgMs > 0
          ? Math.round(p.bestQuickDrawAvgMs)
          : null,
      totalSliced:
        typeof p.totalSliced === 'number' && Number.isFinite(p.totalSliced)
          ? Math.max(0, Math.floor(p.totalSliced))
          : 0,
      muted: Boolean(p.muted),
    };
  } catch {
    return defaultBladeProfile();
  }
}

export function saveBladeProfile(profile: BladeProfile): void {
  try {
    window.localStorage.setItem(BLADE_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota
  }
}

export function loadBladeStages(): BladeStageProgress {
  try {
    const raw = window.localStorage.getItem(BLADE_STAGES_KEY);
    if (!raw) {
      return {unlockedStage: 1, selectedStage: 1, starsByStage: {}};
    }
    const parsed = JSON.parse(raw) as Partial<BladeStageProgress>;
    const unlocked = Math.max(1, Math.min(100, Number(parsed.unlockedStage) || 1));
    const selected = Math.max(1, Math.min(unlocked, Number(parsed.selectedStage) || unlocked));
    const starsByStage =
      parsed.starsByStage && typeof parsed.starsByStage === 'object' ? parsed.starsByStage : {};
    return {
      unlockedStage: unlocked,
      selectedStage: selected,
      starsByStage,
    };
  } catch {
    return {unlockedStage: 1, selectedStage: 1, starsByStage: {}};
  }
}

export function saveBladeStages(stages: BladeStageProgress): void {
  try {
    window.localStorage.setItem(BLADE_STAGES_KEY, JSON.stringify(stages));
  } catch {
    // ignore quota
  }
}
