export type LudoColor = 'red' | 'green' | 'yellow' | 'blue';
export type LudoGameMode = 'solo' | 'local' | 'online';
export type LudoDifficulty = 'easy' | 'medium' | 'hard';
export type LudoBoardThemeId = 'mahogany' | 'emerald' | 'obsidian';
export type LudoDiceSkinId = 'ivory_gold' | 'diamond_crystal' | 'obsidian_gold';
export type LudoPawnSkinId = 'classic_gloss' | 'royal_crown' | 'crystal_gem';

export interface LudoColorMeta {
  id: LudoColor;
  nameAr: string;
  nameEn: string;
  primary: string;
  light: string;
  dark: string;
  velvetInner: string;
  velvetOuter: string;
  glow: string;
  accent: string;
  startIndex: number; // outer track index 0..51
}

export const LUDO_COLOR_META: Record<LudoColor, LudoColorMeta> = {
  red: {
    id: 'red',
    nameAr: 'الأحمر الملكي',
    nameEn: 'Royal Crimson',
    primary: '#E11D48',
    light: '#FB7185',
    dark: '#7F1D1D',
    velvetInner: '#B91C1C',
    velvetOuter: '#450A0A',
    glow: 'rgba(244,63,94,0.72)',
    accent: '#FECDD3',
    startIndex: 0,
  },
  green: {
    id: 'green',
    nameAr: 'الزمرد الأخضر',
    nameEn: 'Emerald Green',
    primary: '#10B981',
    light: '#6EE7B7',
    dark: '#064E3B',
    velvetInner: '#059669',
    velvetOuter: '#022C22',
    glow: 'rgba(16,185,129,0.72)',
    accent: '#A7F3D0',
    startIndex: 13,
  },
  yellow: {
    id: 'yellow',
    nameAr: 'الذهب الإمبراطوري',
    nameEn: 'Imperial Gold',
    primary: '#F59E0B',
    light: '#FDE68A',
    dark: '#78350F',
    velvetInner: '#D97706',
    velvetOuter: '#451A03',
    glow: 'rgba(245,158,11,0.75)',
    accent: '#FEF3C7',
    startIndex: 26,
  },
  blue: {
    id: 'blue',
    nameAr: 'الياقوت الأزرق',
    nameEn: 'Sapphire Blue',
    primary: '#2563EB',
    light: '#93C5FD',
    dark: '#1E3A8A',
    velvetInner: '#1D4ED8',
    velvetOuter: '#0B1B46',
    glow: 'rgba(59,130,246,0.75)',
    accent: '#DBEAFE',
    startIndex: 39,
  },
};

export interface LudoBoardTheme {
  id: LudoBoardThemeId;
  nameAr: string;
  nameEn: string;
  cost: number;
  frameDark: string;
  frameMid: string;
  frameLight: string;
  goldTrim: string;
  goldBright: string;
  tileBase: string;
  tileAlt: string;
  tileBorder: string;
  bgInner: string;
  bgOuter: string;
  descAr: string;
  descEn: string;
}

export const LUDO_BOARD_THEMES: Record<LudoBoardThemeId, LudoBoardTheme> = {
  mahogany: {
    id: 'mahogany',
    nameAr: 'الماهوجني والذهب الملكي',
    nameEn: 'Mahogany & Gold',
    cost: 0,
    frameDark: '#260E05',
    frameMid: '#59230E',
    frameLight: '#8E3E1C',
    goldTrim: '#D4A23E',
    goldBright: '#FDE68A',
    tileBase: '#FBF7EE',
    tileAlt: '#EFE6D5',
    tileBorder: '#BFA77A',
    bgInner: '#1E1109',
    bgOuter: '#090604',
    descAr: 'خشب ماهوجني منحوت مع إطارات ذهبية مصقولة وبلاط رخامي دافئ.',
    descEn: 'Sculpted mahogany frame, brushed gold trim & warm marble tiles.',
  },
  emerald: {
    id: 'emerald',
    nameAr: 'قصر الزمرد الإمبراطوري',
    nameEn: 'Emerald Palace',
    cost: 160,
    frameDark: '#032018',
    frameMid: '#064E3B',
    frameLight: '#047857',
    goldTrim: '#E2B44F',
    goldBright: '#FEF08A',
    tileBase: '#F1FBF7',
    tileAlt: '#D7EFE5',
    tileBorder: '#6BA38F',
    bgInner: '#05261D',
    bgOuter: '#020B08',
    descAr: 'رقعة قصر زمردي فاخرة مع ترصيعات ذهب عيار 24 وبلاط عاجي مخضر.',
    descEn: 'Imperial emerald frame inlaid with 24K gold & jade-ivory tiles.',
  },
  obsidian: {
    id: 'obsidian',
    nameAr: 'الأوبسيديان والذهب الأسود',
    nameEn: 'Obsidian Royal',
    cost: 280,
    frameDark: '#090B10',
    frameMid: '#1C2230',
    frameLight: '#334155',
    goldTrim: '#F5C451',
    goldBright: '#FEF9C3',
    tileBase: '#1B2232',
    tileAlt: '#141926',
    tileBorder: '#475569',
    bgInner: '#101522',
    bgOuter: '#04060A',
    descAr: 'حجر أوبسيديان ليلي ملكي مع إضاءة ذهبية درامية وتباين سينمائي.',
    descEn: 'Midnight obsidian stone framed in glowing 24K brushed gold.',
  },
};

export interface LudoDiceSkin {
  id: LudoDiceSkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  faceBg: string;
  faceBorder: string;
  pipColor: string;
  pipSixColor: string;
  glow: string;
  descAr: string;
  descEn: string;
}

export const LUDO_DICE_SKINS: Record<LudoDiceSkinId, LudoDiceSkin> = {
  ivory_gold: {
    id: 'ivory_gold',
    nameAr: 'نرد العاج والذهب',
    nameEn: 'Ivory & Gold Die',
    cost: 0,
    faceBg: 'linear-gradient(145deg, #FFFFFF 0%, #F5EEDB 65%, #E3D2AA 100%)',
    faceBorder: '#D4A23E',
    pipColor: '#2B180A',
    pipSixColor: '#DC2626',
    glow: 'rgba(245,196,81,0.45)',
    descAr: 'نرد عاجي مصقول بحواف ذهبية ونقاط ياقوتية للرقم 6.',
    descEn: 'Polished ivory cube with gold bevels and ruby 6-pips.',
  },
  diamond_crystal: {
    id: 'diamond_crystal',
    nameAr: 'نرد الألماس الكريستالي',
    nameEn: 'Diamond Crystal Die',
    cost: 140,
    faceBg: 'linear-gradient(145deg, #E0F2FE 0%, #BAE6FD 48%, #7DD3FC 100%)',
    faceBorder: '#FFFFFF',
    pipColor: '#0C4A6E',
    pipSixColor: '#0284C7',
    glow: 'rgba(56,189,248,0.68)',
    descAr: 'نرد كريستالي متلألئ بانعكاسات ألماسية وبريق سماوي.',
    descEn: 'Faceted diamond-crystal die with luminous icy shimmer.',
  },
  obsidian_gold: {
    id: 'obsidian_gold',
    nameAr: 'نرد الأوبسيديان الذهبي',
    nameEn: 'Obsidian Gold Die',
    cost: 240,
    faceBg: 'linear-gradient(145deg, #334155 0%, #0F172A 68%, #020617 100%)',
    faceBorder: '#F5C451',
    pipColor: '#FDE047',
    pipSixColor: '#FBBF24',
    glow: 'rgba(251,191,36,0.72)',
    descAr: 'نرد أسود فخم محفور بنقاط ذهبية لامعة عيار 24.',
    descEn: 'Midnight obsidian cube inlaid with radiant 24K gold pips.',
  },
};

export interface LudoPawnSkin {
  id: LudoPawnSkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  descAr: string;
  descEn: string;
}

export const LUDO_PAWN_SKINS: Record<LudoPawnSkinId, LudoPawnSkin> = {
  classic_gloss: {
    id: 'classic_gloss',
    nameAr: 'بيادق الياقوت المصقولة',
    nameEn: 'Glossy Jewel Pawns',
    cost: 0,
    descAr: 'بيادق شطرنج ثلاثية الأبعاد مصقولة بلمعان زجاجي وحلقة ذهبية.',
    descEn: '3D glossy sculpted chess-like pawns with gold collar trim.',
  },
  royal_crown: {
    id: 'royal_crown',
    nameAr: 'بيادق التاج الذهبي',
    nameEn: 'Golden Crown Pawns',
    cost: 180,
    descAr: 'بيادق ملكية متوّجة بتاج ذهبي بارز عيار 24 فوق كل قطعة.',
    descEn: 'Regal pawns topped with gleaming 24K golden miniature crowns.',
  },
  crystal_gem: {
    id: 'crystal_gem',
    nameAr: 'بيادق الكريستال المضيء',
    nameEn: 'Crystal Gem Pawns',
    cost: 260,
    descAr: 'بيادق جوهرية ذات هالة مضيئة ورأس ألماسي متلألئ.',
    descEn: 'Faceted gem-crowned pawns with luminous aura highlights.',
  },
};

export interface LudoEmote {
  id: string;
  ar: string;
  en: string;
}

export const LUDO_PRESET_EMOTES: LudoEmote[] = [
  {id: 'capture', ar: '🔥 أكلتك!', en: '🔥 Captured!'},
  {id: 'six', ar: '🎲 ستة ملكية!', en: '🎲 Royal Six!'},
  {id: 'nice', ar: '👏 لعبتها صح!', en: '👏 Nice Move!'},
  {id: 'crown', ar: '👑 أنا الملك!', en: '👑 Crown Me!'},
];

export interface LudoTournamentStage {
  stage: number;
  titleAr: string;
  titleEn: string;
  playerCount: 2 | 3 | 4;
  aiDifficulty: LudoDifficulty;
  theme: LudoBoardThemeId;
  rewardCoins: number;
  rewardXp: number;
  parTurns: number; // finishing at or below gives 3 stars
}

export const LUDO_TOURNAMENT_STAGES: LudoTournamentStage[] = [
  {stage: 1, titleAr: 'المبارزة الافتتاحية', titleEn: 'Opening Duel', playerCount: 2, aiDifficulty: 'easy', theme: 'mahogany', rewardCoins: 45, rewardXp: 50, parTurns: 34},
  {stage: 2, titleAr: 'كأس القصر الثلاثي', titleEn: 'Triad Palace Cup', playerCount: 3, aiDifficulty: 'easy', theme: 'mahogany', rewardCoins: 60, rewardXp: 65, parTurns: 38},
  {stage: 3, titleAr: 'مهرجان الملوك الأربعة', titleEn: 'Four Kings Gala', playerCount: 4, aiDifficulty: 'easy', theme: 'mahogany', rewardCoins: 75, rewardXp: 80, parTurns: 44},
  {stage: 4, titleAr: 'تحدي الماهوجني الذهبي', titleEn: 'Golden Mahogany Trial', playerCount: 2, aiDifficulty: 'medium', theme: 'mahogany', rewardCoins: 85, rewardXp: 90, parTurns: 32},
  {stage: 5, titleAr: 'نصف نهائي الزمرد', titleEn: 'Emerald Semifinal', playerCount: 3, aiDifficulty: 'medium', theme: 'emerald', rewardCoins: 100, rewardXp: 110, parTurns: 36},
  {stage: 6, titleAr: 'بطولة البلاط الأخضر', titleEn: 'Jade Court Open', playerCount: 4, aiDifficulty: 'medium', theme: 'emerald', rewardCoins: 120, rewardXp: 130, parTurns: 42},
  {stage: 7, titleAr: 'مبارزة السادة', titleEn: 'Masters Duel', playerCount: 2, aiDifficulty: 'hard', theme: 'emerald', rewardCoins: 140, rewardXp: 150, parTurns: 30},
  {stage: 8, titleAr: 'ليلة الأوبسيديان', titleEn: 'Obsidian Night', playerCount: 3, aiDifficulty: 'hard', theme: 'obsidian', rewardCoins: 165, rewardXp: 180, parTurns: 36},
  {stage: 9, titleAr: 'نهائي العرش الملكي', titleEn: 'Royal Throne Final', playerCount: 4, aiDifficulty: 'hard', theme: 'obsidian', rewardCoins: 220, rewardXp: 250, parTurns: 40},
];

export interface LudoProfile {
  coins: number;
  xp: number;
  wins: number;
  captures: number;
  ownedBoards: LudoBoardThemeId[];
  ownedDice: LudoDiceSkinId[];
  ownedPawns: LudoPawnSkinId[];
  equippedBoard: LudoBoardThemeId;
  equippedDice: LudoDiceSkinId;
  equippedPawn: LudoPawnSkinId;
}

export interface LudoTournamentProgress {
  highestUnlocked: number;
  starsByStage: Record<number, 1 | 2 | 3>;
}

const PROFILE_KEY = 'juzoor_ludo_profile_v1';
const TOURNAMENT_KEY = 'juzoor_ludo_tournament_v1';

export const DEFAULT_LUDO_PROFILE: LudoProfile = {
  coins: 120,
  xp: 0,
  wins: 0,
  captures: 0,
  ownedBoards: ['mahogany'],
  ownedDice: ['ivory_gold'],
  ownedPawns: ['classic_gloss'],
  equippedBoard: 'mahogany',
  equippedDice: 'ivory_gold',
  equippedPawn: 'classic_gloss',
};

export function loadLudoProfile(): LudoProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return {...DEFAULT_LUDO_PROFILE};
    const parsed = JSON.parse(raw) as Partial<LudoProfile>;
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_LUDO_PROFILE.coins,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      captures: typeof parsed.captures === 'number' ? parsed.captures : 0,
      ownedBoards: Array.isArray(parsed.ownedBoards) && parsed.ownedBoards.length ? parsed.ownedBoards : ['mahogany'],
      ownedDice: Array.isArray(parsed.ownedDice) && parsed.ownedDice.length ? parsed.ownedDice : ['ivory_gold'],
      ownedPawns: Array.isArray(parsed.ownedPawns) && parsed.ownedPawns.length ? parsed.ownedPawns : ['classic_gloss'],
      equippedBoard: parsed.equippedBoard || 'mahogany',
      equippedDice: parsed.equippedDice || 'ivory_gold',
      equippedPawn: parsed.equippedPawn || 'classic_gloss',
    };
  } catch {
    return {...DEFAULT_LUDO_PROFILE};
  }
}

export function saveLudoProfile(profile: LudoProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadLudoTournamentProgress(): LudoTournamentProgress {
  try {
    const raw = window.localStorage.getItem(TOURNAMENT_KEY);
    if (!raw) return {highestUnlocked: 1, starsByStage: {}};
    const parsed = JSON.parse(raw) as Partial<LudoTournamentProgress>;
    return {
      highestUnlocked: Math.max(1, Math.min(LUDO_TOURNAMENT_STAGES.length, parsed.highestUnlocked || 1)),
      starsByStage: parsed.starsByStage && typeof parsed.starsByStage === 'object' ? parsed.starsByStage : {},
    };
  } catch {
    return {highestUnlocked: 1, starsByStage: {}};
  }
}

export function saveLudoTournamentProgress(progress: LudoTournamentProgress): void {
  try {
    window.localStorage.setItem(TOURNAMENT_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export interface LudoPawn {
  id: string; // `${color}_${index}`
  color: LudoColor;
  index: number; // 0..3
  step: number; // -1 = yard, 0..50 = outer track, 51..55 = home stretch, 56 = finished
}

export interface LudoPlayer {
  seat: number;
  color: LudoColor;
  name: string;
  isAi: boolean;
  difficulty: LudoDifficulty;
  pawns: LudoPawn[];
  finishedRank: number | null; // 1 = 1st, 2 = 2nd...
  captures: number;
  sixesRolled: number;
}
