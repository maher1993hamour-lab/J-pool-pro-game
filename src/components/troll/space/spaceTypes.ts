// Galactic Laser Defender 3D — Ships, 150 Progressive Stages & Persistence (0 API Credits)

export const MAX_SPACE_STAGE = 150;

export type SpaceShipId = 'royal_gold_falcon' | 'cyber_viper' | 'phoenix_cruiser';
export type SpaceMode = 'career' | 'endless' | 'squad_ai' | 'split2' | 'online';

export interface SpaceShipSpec {
  id: SpaceShipId;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  cost: number;
  hullMain: string;
  hullLight: string;
  hullDark: string;
  trimColor: string;
  engineCore: string;
  engineGlow: string;
  laserCore: string;
  laserOuter: string;
  fireRateMs: number;
  speedMult: number;
  maxShields: number;
  beamPower: number;
}

export const SPACE_SHIPS: SpaceShipSpec[] = [
  {
    id: 'royal_gold_falcon',
    nameAr: 'الصقر الذهبي الملكي',
    nameEn: 'Royal Gold Falcon',
    roleAr: 'مقاتلة متوازنة بمدافع ليزر مزدوجة',
    roleEn: 'Balanced gold-obsidian interceptor with twin plasma cannons',
    cost: 0,
    hullMain: '#C8922E',
    hullLight: '#FFE08A',
    hullDark: '#593A0A',
    trimColor: '#121722',
    engineCore: '#FFFFFF',
    engineGlow: '#38BDF8',
    laserCore: '#E0F7FF',
    laserOuter: '#F5B942',
    fireRateMs: 140,
    speedMult: 1.0,
    maxShields: 3,
    beamPower: 1.0,
  },
  {
    id: 'cyber_viper',
    nameAr: 'الأفعى السايبر',
    nameEn: 'Cyber Viper',
    roleAr: 'إطلاق فائق السرعة ومناورة رشيقة',
    roleEn: 'Rapid-fire cyan plasma twin-fang with agile thrusters',
    cost: 2200,
    hullMain: '#0EA5C6',
    hullLight: '#80F3FF',
    hullDark: '#083344',
    trimColor: '#0F172A',
    engineCore: '#FFFFFF',
    engineGlow: '#22D3EE',
    laserCore: '#FFFFFF',
    laserOuter: '#06B6D4',
    fireRateMs: 105,
    speedMult: 1.15,
    maxShields: 3,
    beamPower: 1.18,
  },
  {
    id: 'phoenix_cruiser',
    nameAr: 'طراد العنقاء',
    nameEn: 'Phoenix Cruiser',
    roleAr: 'دروع ثقيلة ومدفع شعاع فائق التدمير',
    roleEn: 'Heavy solar warship with triple-cannon & super Mega Beam',
    cost: 4800,
    hullMain: '#DC2626',
    hullLight: '#FDE047',
    hullDark: '#450A0A',
    trimColor: '#1C1917',
    engineCore: '#FEF9C3',
    engineGlow: '#F97316',
    laserCore: '#FEF08A',
    laserOuter: '#FB923C',
    fireRateMs: 125,
    speedMult: 1.06,
    maxShields: 4,
    beamPower: 1.45,
  },
];

export function getSpaceShipSpec(id: SpaceShipId): SpaceShipSpec {
  return SPACE_SHIPS.find((s) => s.id === id) ?? SPACE_SHIPS[0];
}

export interface SpaceStageConfig {
  stage: number; // 1..150
  isBoss: boolean; // Giant Dreadnought Boss every 5th stage
  bossTier: 'commander' | 'dreadnought';
  waveCount: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  bossHp: number;
  targetKills: number;
  rewardCoins: number;
  machLabel: string;
}

export function getSpaceStageConfig(stageRaw: number): SpaceStageConfig {
  const stage = Math.max(1, Math.min(MAX_SPACE_STAGE, Math.floor(stageRaw)));
  const isBoss = stage % 5 === 0;
  const bossTier: 'commander' | 'dreadnought' = isBoss ? 'dreadnought' : 'commander';
  const enemyHpMult = 1 + (stage - 1) * 0.065;
  const enemySpeedMult = 1 + Math.min(0.95, (stage - 1) * 0.007);
  const targetKills = 35 + stage * 5;
  const bossHp = isBoss ? 920 + stage * 78 : 440 + stage * 42;
  const rewardCoins = (isBoss ? 1250 : 380) + stage * 25;
  const mach = (6.4 + Math.min(8.6, stage * 0.06)).toFixed(1);
  return {
    stage,
    isBoss,
    bossTier,
    waveCount: isBoss ? 5 : 4,
    enemyHpMult,
    enemySpeedMult,
    bossHp,
    targetKills,
    rewardCoins,
    machLabel: `Mach ${mach}`,
  };
}

export interface SpaceSaveState {
  coins: number;
  unlockedShips: SpaceShipId[];
  selectedShip: SpaceShipId;
  unlockedStage: number; // 1..150
  selectedStage: number; // 1..150
  starsByStage: Record<number, number>;
  bestScore: number;
  endlessBest: number;
  totalKills: number;
  muted: boolean;
}

const STORAGE_KEY = 'juzoor_galactic_laser_v1';

export const DEFAULT_SPACE_SAVE: SpaceSaveState = {
  coins: 2400,
  unlockedShips: ['royal_gold_falcon'],
  selectedShip: 'royal_gold_falcon',
  unlockedStage: 1,
  selectedStage: 1,
  starsByStage: {},
  bestScore: 0,
  endlessBest: 0,
  totalKills: 0,
  muted: false,
};

export function loadSpaceSave(): SpaceSaveState {
  if (typeof window === 'undefined') return {...DEFAULT_SPACE_SAVE};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {...DEFAULT_SPACE_SAVE};
    const parsed = JSON.parse(raw) as Partial<SpaceSaveState>;
    const unlockedSet = new Set<SpaceShipId>(['royal_gold_falcon']);
    if (Array.isArray(parsed.unlockedShips)) {
      for (const id of parsed.unlockedShips) {
        if (SPACE_SHIPS.some((s) => s.id === id)) unlockedSet.add(id);
      }
    }
    const unlockedShips = Array.from(unlockedSet);
    const selectedShip: SpaceShipId =
      parsed.selectedShip && unlockedSet.has(parsed.selectedShip)
        ? parsed.selectedShip
        : 'royal_gold_falcon';
    const unlockedStage = Math.max(1, Math.min(MAX_SPACE_STAGE, Number(parsed.unlockedStage) || 1));
    const selectedStage = Math.max(
      1,
      Math.min(unlockedStage, Number(parsed.selectedStage) || unlockedStage)
    );
    return {
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
          ? Math.floor(parsed.coins)
          : DEFAULT_SPACE_SAVE.coins,
      unlockedShips,
      selectedShip,
      unlockedStage,
      selectedStage,
      starsByStage:
        parsed.starsByStage && typeof parsed.starsByStage === 'object'
          ? parsed.starsByStage
          : {},
      bestScore: Math.max(0, Math.floor(Number(parsed.bestScore) || 0)),
      endlessBest: Math.max(0, Math.floor(Number(parsed.endlessBest) || 0)),
      totalKills: Math.max(0, Math.floor(Number(parsed.totalKills) || 0)),
      muted: Boolean(parsed.muted),
    };
  } catch {
    return {...DEFAULT_SPACE_SAVE};
  }
}

export function saveSpaceSave(state: SpaceSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}
