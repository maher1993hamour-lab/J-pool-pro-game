import {CARD_GAMES_CATALOG} from '../components/cardgames/catalog.ts';
import type {Language, WorkspaceView} from '../types.ts';

export type QuickGameCategory = 'action' | 'brain' | 'troll';

export type QuickGameIconKey =
  | 'car'
  | 'orbit'
  | 'flame'
  | 'zap'
  | 'layout_grid'
  | 'rocket'
  | 'bomb'
  | 'sparkles'
  | 'layers'
  | 'calculator'
  | 'swords'
  | 'palette'
  | 'skull'
  | 'shuffle'
  | 'wind'
  | 'globe';

export interface QuickGameCatalogEntry {
  id: string;
  zone: Extract<WorkspaceView, 'arcade' | 'adrenaline' | 'brain_gym' | 'troll_zone'>;
  category: QuickGameCategory;
  iconKey: QuickGameIconKey;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  iconBg: string;
  iconColor: string;
  iconGlow: string;
  borderHover: string;
  btnBg: string;
  isHot?: boolean;
}

export interface StrategyGameCatalogEntry {
  id: 'pool' | 'chess' | 'ludo' | 'archery' | 'helix';
  zone: 'strategy_zone';
  titleAr: string;
  titleEn: string;
}

export interface StandaloneGameCatalogEntry {
  id: string;
  zone: WorkspaceView;
  titleAr: string;
  titleEn: string;
}

export interface RegisteredGameEntry {
  id: string;
  zone: WorkspaceView;
  group: 'quick' | 'strategy' | 'cards' | 'standalone';
  titleAr: string;
  titleEn: string;
}

export const QUICK_GAMES_LIST: QuickGameCatalogEntry[] = [
  // Action & Adrenaline
  {
    id: 'freefall_panic',
    zone: 'adrenaline',
    category: 'action',
    iconKey: 'wind',
    titleAr: 'السقوط المرعب (Freefall Panic)',
    titleEn: 'Freefall Panic',
    descAr: 'لعبة عمودية سريعة مناسبة للـ Shorts: سقوط جنوني، مخابئ جانبية، وتعبيرات خوف مضحكة!',
    descEn: 'Vertical 9:16 arcade fall: dodge spikes & angry birds, duck into side hideouts & watch hilarious panic faces!',
    iconBg: 'bg-gradient-to-br from-cyan-500/35 to-fuchsia-600/30 border-cyan-400/60',
    iconColor: 'text-cyan-200',
    iconGlow: 'shadow-[0_0_24px_rgba(34,211,238,0.5)]',
    borderHover: 'hover:border-cyan-400/80',
    btnBg: 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-rose-500 text-white hover:brightness-110',
    isHot: true,
  },
  {
    id: 'traffic_master',
    zone: 'arcade',
    category: 'action',
    iconKey: 'car',
    titleAr: 'سيد المرور 3D',
    titleEn: 'Traffic Master 3D',
    descAr: 'تحكّم بتقاطعات المدينة ثلاثية الأبعاد، أوقف السيارات في الوقت المناسب وامنع التصادم!',
    descEn: 'Command bustling 3D city junctions, stop cars on cue, and prevent collisions!',
    iconBg: 'bg-gradient-to-br from-emerald-500/35 to-amber-500/30 border-emerald-400/60',
    iconColor: 'text-emerald-200',
    iconGlow: 'shadow-[0_0_24px_rgba(16,185,129,0.5)]',
    borderHover: 'hover:border-emerald-400/80',
    btnBg: 'bg-gradient-to-r from-emerald-400 to-amber-300 text-slate-950 hover:brightness-110',
    isHot: true,
  },
  {
    id: 'magnetic_sling',
    zone: 'arcade',
    category: 'action',
    iconKey: 'orbit',
    titleAr: 'المغناطيس المداري 3D',
    titleEn: 'Neon Magnetic Sling 3D',
    descAr: 'تحكّم بجاذبية الكواكب، انطلق بالزخم المماسي، وفعّل القفزة الذهبية x5.',
    descEn: 'Orbit neon magnetic planets & release tangential slingshots in deep 3D space.',
    iconBg: 'bg-gradient-to-br from-cyan-500/35 to-violet-600/30 border-cyan-400/60',
    iconColor: 'text-cyan-200',
    iconGlow: 'shadow-[0_0_24px_rgba(34,211,238,0.5)]',
    borderHover: 'hover:border-cyan-400/80',
    btnBg: 'bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 hover:brightness-110',
    isHot: true,
  },
  {
    id: 'royal_drift',
    zone: 'adrenaline',
    category: 'action',
    iconKey: 'car',
    titleAr: 'سباق الدريفت الملكي 3D',
    titleEn: 'Royal Neon Drift 3D',
    descAr: 'قفزات 3D، تدمير المنافسين، مطر ليلي، تطوير 5 سيارات وأونلاين.',
    descEn: 'Asphalt-style 3D drifts, jump ramps, takedowns, 5 hypercars & online.',
    iconBg: 'bg-gradient-to-br from-amber-500/35 to-cyan-600/30 border-amber-400/60',
    iconColor: 'text-amber-200',
    iconGlow: 'shadow-[0_0_24px_rgba(245,185,66,0.5)]',
    borderHover: 'hover:border-amber-400/80',
    btnBg: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 hover:brightness-110',
    isHot: true,
  },
  {
    id: 'floor_lava',
    zone: 'adrenaline',
    category: 'action',
    iconKey: 'flame',
    titleAr: 'الهروب من الحمم',
    titleEn: 'Floor is Lava',
    descAr: 'نينجا سايبر، صاروخ، درع ومغناطيس فوق حمم بركانية.',
    descEn: 'Cyber-Ninja, Jetpacks & Shields above molten magma.',
    iconBg: 'bg-gradient-to-br from-orange-500/30 to-rose-600/30 border-orange-400/50',
    iconColor: 'text-orange-200',
    iconGlow: 'shadow-[0_0_20px_rgba(249,115,22,0.45)]',
    borderHover: 'hover:border-orange-400/70',
    btnBg: 'bg-gradient-to-r from-rose-500 to-orange-500 text-white hover:brightness-110',
    isHot: true,
  },
  {
    id: 'sky_dash',
    zone: 'arcade',
    category: 'action',
    iconKey: 'zap',
    titleAr: 'عدّاء السماء',
    titleEn: 'Sky Dash',
    descAr: 'اقفز بقفزتين متتاليتين وتفادَ العقبات السريعة.',
    descEn: 'Double-jump across seeded waves at high speed.',
    iconBg: 'bg-gradient-to-br from-sky-500/25 to-indigo-600/25 border-sky-400/45',
    iconColor: 'text-sky-200',
    iconGlow: 'shadow-[0_0_18px_rgba(56,189,248,0.35)]',
    borderHover: 'hover:border-sky-400/65',
    btnBg: 'bg-sky-500/20 text-sky-100 border border-sky-400/45 hover:bg-sky-500 hover:text-slate-950',
  },
  {
    id: 'brick_breaker',
    zone: 'arcade',
    category: 'action',
    iconKey: 'layout_grid',
    titleAr: 'تحطيم المكعبات',
    titleEn: 'Brick Breaker',
    descAr: 'حطّم جدران النيون المتوهجة بكرة فائقة السرعة.',
    descEn: 'Smash glowing neon brick walls with precision.',
    iconBg: 'bg-gradient-to-br from-violet-500/25 to-fuchsia-600/25 border-violet-400/45',
    iconColor: 'text-violet-200',
    iconGlow: 'shadow-[0_0_18px_rgba(167,139,250,0.35)]',
    borderHover: 'hover:border-violet-400/65',
    btnBg: 'bg-violet-500/20 text-violet-100 border border-violet-400/45 hover:bg-violet-500 hover:text-white',
  },
  {
    id: 'cosmic_dodge',
    zone: 'arcade',
    category: 'action',
    iconKey: 'rocket',
    titleAr: 'حارس الفضاء',
    titleEn: 'Cosmic Dodge',
    descAr: 'راوغ النيازك والكويكبات المندفعة في المجرة.',
    descEn: 'Weave past incoming asteroids in deep space.',
    iconBg: 'bg-gradient-to-br from-cyan-500/25 to-blue-600/25 border-cyan-400/45',
    iconColor: 'text-cyan-200',
    iconGlow: 'shadow-[0_0_18px_rgba(34,211,238,0.35)]',
    borderHover: 'hover:border-cyan-400/65',
    btnBg: 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/45 hover:bg-cyan-400 hover:text-slate-950',
  },
  {
    id: 'smash_blast',
    zone: 'adrenaline',
    category: 'action',
    iconKey: 'bomb',
    titleAr: 'تفجير الصناديق',
    titleEn: 'Smash & Blast',
    descAr: 'فجّر الصناديق المتتالية وحقّق سلاسل كومبو نارية.',
    descEn: 'Chain explosive crate smashes for Fever combos.',
    iconBg: 'bg-gradient-to-br from-rose-500/25 to-amber-600/25 border-rose-400/45',
    iconColor: 'text-rose-200',
    iconGlow: 'shadow-[0_0_18px_rgba(244,63,94,0.35)]',
    borderHover: 'hover:border-rose-400/65',
    btnBg: 'bg-rose-500/20 text-rose-100 border border-rose-400/45 hover:bg-rose-500 hover:text-white',
  },
  {
    id: 'lightning_reflex',
    zone: 'adrenaline',
    category: 'action',
    iconKey: 'sparkles',
    titleAr: 'ضربة البرق',
    titleEn: 'Lightning Reflex',
    descAr: 'اضرب أهداف البرق قبل اختفائها في لمح البصر.',
    descEn: 'Blitz glowing targets before the timer drains.',
    iconBg: 'bg-gradient-to-br from-amber-500/25 to-yellow-600/25 border-amber-400/45',
    iconColor: 'text-amber-200',
    iconGlow: 'shadow-[0_0_18px_rgba(251,191,36,0.35)]',
    borderHover: 'hover:border-amber-400/65',
    btnBg: 'bg-amber-500/20 text-amber-100 border border-amber-400/45 hover:bg-amber-400 hover:text-slate-950',
  },

  // Brain & Focus
  {
    id: 'sequence',
    zone: 'brain_gym',
    category: 'brain',
    iconKey: 'layers',
    titleAr: 'تسلسل الذاكرة',
    titleEn: 'Sequence Memory',
    descAr: 'تذكّر الأنماط والأرقام المتزايدة بدقة وتركيز.',
    descEn: 'Memorize escalating light and number sequences.',
    iconBg: 'bg-gradient-to-br from-blue-500/25 to-sky-600/25 border-blue-400/45',
    iconColor: 'text-blue-200',
    iconGlow: 'shadow-[0_0_18px_rgba(96,165,250,0.35)]',
    borderHover: 'hover:border-blue-400/65',
    btnBg: 'bg-blue-500/20 text-blue-100 border border-blue-400/45 hover:bg-blue-500 hover:text-white',
  },
  {
    id: 'math',
    zone: 'brain_gym',
    category: 'brain',
    iconKey: 'calculator',
    titleAr: 'الحساب الذهني السريع',
    titleEn: 'Speed Math Blitz',
    descAr: 'حلّ المعادلات الرياضية السريعة تحت ضغط الوقت.',
    descEn: 'Solve rapid arithmetic puzzles against the clock.',
    iconBg: 'bg-gradient-to-br from-emerald-500/25 to-teal-600/25 border-emerald-400/45',
    iconColor: 'text-emerald-200',
    iconGlow: 'shadow-[0_0_18px_rgba(52,211,153,0.35)]',
    borderHover: 'hover:border-emerald-400/65',
    btnBg: 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/45 hover:bg-emerald-400 hover:text-slate-950',
  },
  {
    id: 'reaction',
    zone: 'brain_gym',
    category: 'brain',
    iconKey: 'swords',
    titleAr: 'تحدي السيوف والجواهر 3D',
    titleEn: 'Royal Blade & Reflex 3D',
    descAr: 'قطّع التيجان والألماس تحت ضوء القمر + اختبار البرق 100 مرحلة.',
    descEn: 'Slice 3D crowns & gems in a moonlit palace + ms quick-draw duels.',
    iconBg: 'bg-gradient-to-br from-amber-500/30 to-cyan-600/30 border-amber-400/50',
    iconColor: 'text-amber-200',
    iconGlow: 'shadow-[0_0_20px_rgba(245,158,11,0.4)]',
    borderHover: 'hover:border-amber-400/70',
    btnBg: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 hover:brightness-110',
    isHot: true,
  },
  {
    id: 'stroop',
    zone: 'brain_gym',
    category: 'brain',
    iconKey: 'palette',
    titleAr: 'تحدي التركيز والألوان',
    titleEn: 'Stroop Color Focus',
    descAr: 'اختر لون الخط الصحيح وتغلّب على خداع الكلمات.',
    descEn: 'Match ink colors and beat the brain-teaser trap.',
    iconBg: 'bg-gradient-to-br from-indigo-500/25 to-cyan-600/25 border-indigo-400/45',
    iconColor: 'text-indigo-200',
    iconGlow: 'shadow-[0_0_18px_rgba(129,140,248,0.35)]',
    borderHover: 'hover:border-indigo-400/65',
    btnBg: 'bg-indigo-500/20 text-indigo-100 border border-indigo-400/45 hover:bg-indigo-500 hover:text-white',
  },
  {
    id: 'arabic_dialects',
    zone: 'brain_gym',
    category: 'brain',
    iconKey: 'globe',
    titleAr: 'تحدي اللهجات العربية',
    titleEn: 'Arabic Dialects Challenge',
    descAr: '1040 مصطلحاً ومثلاً شعبياً من 19 دولة عربية مع شخصية المسافر العربي، ونطق كرتوني ومؤثرات كوميدية!',
    descEn: '1040 hilarious colloquial phrases across 19 Arab countries with cartoon Traveler reactions, cartoon voice & SFX!',
    iconBg: 'bg-gradient-to-br from-amber-500/35 to-rose-600/30 border-amber-400/60',
    iconColor: 'text-amber-200',
    iconGlow: 'shadow-[0_0_24px_rgba(251,191,36,0.45)]',
    borderHover: 'hover:border-amber-400/80',
    btnBg: 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-slate-950 hover:brightness-110',
    isHot: true,
  },

  // Troll & Rage
  {
    id: 'troll_bridge',
    zone: 'troll_zone',
    category: 'troll',
    iconKey: 'skull',
    titleAr: 'الجسر الغدّار',
    titleEn: 'Troll Bridge',
    descAr: 'اعبر الجسر المليء بالفخاخ المخفية والمنهارة.',
    descEn: 'Cross collapsing tiles, spikes & surprise traps.',
    iconBg: 'bg-gradient-to-br from-fuchsia-500/25 to-purple-600/25 border-fuchsia-400/45',
    iconColor: 'text-fuchsia-200',
    iconGlow: 'shadow-[0_0_18px_rgba(232,121,249,0.35)]',
    borderHover: 'hover:border-fuchsia-400/65',
    btnBg: 'bg-fuchsia-500/20 text-fuchsia-100 border border-fuchsia-400/45 hover:bg-fuchsia-500 hover:text-white',
  },
  {
    id: 'laser_defender',
    zone: 'troll_zone',
    category: 'troll',
    iconKey: 'rocket',
    titleAr: 'حامي المجرة بالليزر 3D',
    titleEn: 'Galactic Laser Defender 3D',
    descAr: 'مركبة ذهبية، أشعة ليزر وميغا بيم، زعماء 100 مرحلة وسرب أونلاين.',
    descEn: 'Gold-obsidian starfighter, twin lasers, MEGA BEAM, 100 boss stages & squad.',
    iconBg: 'bg-gradient-to-br from-amber-500/35 to-cyan-600/30 border-amber-400/60',
    iconColor: 'text-amber-200',
    iconGlow: 'shadow-[0_0_24px_rgba(245,185,66,0.5)]',
    borderHover: 'hover:border-amber-400/80',
    btnBg: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 hover:brightness-110',
    isHot: true,
  },
  {
    id: 'reverse_maze',
    zone: 'troll_zone',
    category: 'troll',
    iconKey: 'shuffle',
    titleAr: 'المتاهة المقلوبة',
    titleEn: 'Reverse Maze',
    descAr: 'شق طريقك في متاهة ذات تحكم معكوس يختبر صبرك.',
    descEn: 'Navigate a tricky maze with reversed controls.',
    iconBg: 'bg-gradient-to-br from-purple-500/25 to-indigo-600/25 border-purple-400/45',
    iconColor: 'text-purple-200',
    iconGlow: 'shadow-[0_0_18px_rgba(192,132,252,0.35)]',
    borderHover: 'hover:border-purple-400/65',
    btnBg: 'bg-purple-500/20 text-purple-100 border border-purple-400/45 hover:bg-purple-500 hover:text-white',
  },
];

export const STRATEGY_GAMES_LIST: StrategyGameCatalogEntry[] = [
  {id: 'pool', zone: 'strategy_zone', titleAr: 'J Pool Pro', titleEn: 'J Pool Pro'},
  {id: 'chess', zone: 'strategy_zone', titleAr: 'الشطرنج الملكي 3D', titleEn: 'Royal Staunton 3D Chess'},
  {id: 'ludo', zone: 'strategy_zone', titleAr: 'لودو الملكي العالمي 3D', titleEn: 'Royal Ludo 4-Player Pro'},
  {id: 'archery', zone: 'strategy_zone', titleAr: 'بطولة الرماية والسهام الملكية 3D', titleEn: 'Royal Archery & Darts Pro'},
  {id: 'helix', zone: 'strategy_zone', titleAr: 'تدمير البرج الحلزوني 3D', titleEn: 'Neon Helix Smash 3D'},
];

export const STANDALONE_GAMES_LIST: StandaloneGameCatalogEntry[] = [
  {
    id: 'ancient_worlds',
    zone: 'ancient_worlds',
    titleAr: 'أسرار الحضارات 3D',
    titleEn: 'Ancient Worlds 3D',
  },
];

/**
 * Single authoritative list of all registered playable games across the platform.
 * Adding an entry to QUICK_GAMES_LIST, STRATEGY_GAMES_LIST, CARD_GAMES_CATALOG,
 * or STANDALONE_GAMES_LIST automatically updates games.length everywhere.
 */
export const games: RegisteredGameEntry[] = [
  ...QUICK_GAMES_LIST.map((g) => ({
    id: g.id,
    zone: g.zone,
    group: 'quick' as const,
    titleAr: g.titleAr,
    titleEn: g.titleEn,
  })),
  ...STRATEGY_GAMES_LIST.map((g) => ({
    id: g.id,
    zone: g.zone,
    group: 'strategy' as const,
    titleAr: g.titleAr,
    titleEn: g.titleEn,
  })),
  ...CARD_GAMES_CATALOG.map((g) => ({
    id: g.id,
    zone: 'card_games' as const,
    group: 'cards' as const,
    titleAr: g.titleAr,
    titleEn: g.titleEn,
  })),
  ...STANDALONE_GAMES_LIST.map((g) => ({
    id: g.id,
    zone: g.zone,
    group: 'standalone' as const,
    titleAr: g.titleAr,
    titleEn: g.titleEn,
  })),
];

export const TOTAL_GAMES_COUNT = games.length;
export const QUICK_GAMES_COUNT = QUICK_GAMES_LIST.length;
export const STRATEGY_GAMES_COUNT = STRATEGY_GAMES_LIST.length;
export const CARD_GAMES_COUNT = CARD_GAMES_CATALOG.length;

/**
 * Games verified complete with full rules, progression/end states, and clean lifecycle.
 * These cards stay visually clean without any extra status badge.
 */
export const COMPLETE_GAME_IDS = new Set<string>([
  'freefall_panic',
  'arabic_dialects',
  'pool',
  'chess',
  'brick_breaker',
  'ancient_worlds',
  'archery',
  'ludo',
  'royal_drift',
  'laser_defender',
  'reaction',
  'helix',
]);

/**
 * Playable games kept open for everyone while under continuous polish/expansion.
 * Cards display the subtle "نسخة تجريبية 🛠️" badge.
 */
export const BETA_GAME_IDS = new Set<string>([
  // 8 Card Games
  'solitaire',
  'tarneeb',
  'syrian_trex',
  'blackjack',
  'poker',
  'hearts',
  'crazy_eights',
  'hand',
  // Simpler / ongoing-polish arcade, brain & troll titles
  'traffic_master',
  'magnetic_sling',
  'floor_lava',
  'sky_dash',
  'cosmic_dodge',
  'smash_blast',
  'lightning_reflex',
  'sequence',
  'math',
  'stroop',
  'troll_bridge',
  'reverse_maze',
]);

export function isBetaGame(gameId: string): boolean {
  return BETA_GAME_IDS.has(gameId);
}

export function formatGamesCount(count: number, lang: Language): string {
  if (lang !== 'ar') {
    return `${count} ${count === 1 ? 'Game' : 'Games'}`;
  }
  if (count === 1) return 'لعبة واحدة';
  if (count === 2) return 'لعبتان';
  const mod100 = count % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${count} ألعاب`;
  return `${count} لعبة`;
}

export function formatFreeGamesBadge(count: number, lang: Language): string {
  if (lang !== 'ar') {
    return `${count} Free ${count === 1 ? 'Game' : 'Games'}`;
  }
  if (count === 1) return 'لعبة مجانية واحدة';
  if (count === 2) return 'لعبتان مجانيتان';
  const mod100 = count % 100;
  if (mod100 >= 3 && mod100 <= 10) return `${count} ألعاب مجانية`;
  return `${count} لعبة مجانية`;
}
