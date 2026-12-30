// Unified 150-Level Progressive Campaign System for JuzoorPlay Mini-Games
// 100% Client-Side Procedural Scaling (Zero Gemini API calls)

export type GameMode = 'campaign' | 'endless';

export type AnyGameId =
  // Troll & Space Zone
  | 'troll_bridge'
  | 'laser_defender'
  | 'reverse_maze'
  // Arcade Action Games
  | 'sky_dash'
  | 'brick_breaker'
  | 'cosmic_dodge'
  | 'magnetic_sling'
  | 'traffic_master'
  // Adrenaline Smash Zone
  | 'royal_drift'
  | 'smash_blast'
  | 'floor_lava'
  | 'lightning_reflex'
  | 'freefall_panic'
  // Brain & Memory Gym
  | 'sequence'
  | 'math'
  | 'reaction'
  | 'stroop'
  | 'arabic_dialects';

export interface CampaignProgress {
  unlockedLevel: number; // 1 to 150
  selectedLevel: number; // current level being played
  completedLevels: number[]; // array of completed level numbers
}

export const CAMPAIGN_STORAGE_KEY = 'juzoor_campaign_levels_v2';
export const TOTAL_CAMPAIGN_LEVELS = 150;

export interface CampaignTier {
  minLevel: number;
  maxLevel: number;
  rankAr: string;
  rankEn: string;
  badge: string;
  color: string;
  border: string;
}

export const CAMPAIGN_TIERS: CampaignTier[] = [
  {
    minLevel: 1,
    maxLevel: 30,
    rankAr: 'مستكشف برونزي',
    rankEn: 'Bronze Explorer',
    badge: '🥉',
    color: 'from-amber-700/30 to-amber-900/30 text-amber-300',
    border: 'border-amber-600/40',
  },
  {
    minLevel: 31,
    maxLevel: 70,
    rankAr: 'متحدٍّ فضي',
    rankEn: 'Silver Challenger',
    badge: '🥈',
    color: 'from-slate-400/30 to-slate-600/30 text-slate-200',
    border: 'border-slate-400/40',
  },
  {
    minLevel: 71,
    maxLevel: 110,
    rankAr: 'محترف ذهبي',
    rankEn: 'Gold Master',
    badge: '🥇',
    color: 'from-yellow-500/30 to-amber-600/30 text-yellow-300',
    border: 'border-yellow-500/50',
  },
  {
    minLevel: 111,
    maxLevel: 140,
    rankAr: 'نخبة ألماسية',
    rankEn: 'Diamond Elite',
    badge: '💎',
    color: 'from-cyan-500/30 to-blue-600/30 text-cyan-300',
    border: 'border-cyan-500/50',
  },
  {
    minLevel: 141,
    maxLevel: 150,
    rankAr: 'بطل أسطوري لا يُقهر',
    rankEn: 'Legendary Grandmaster',
    badge: '👑',
    color: 'from-purple-500/30 to-fuchsia-600/30 text-fuchsia-300',
    border: 'border-fuchsia-500/60',
  },
];

export function getTierForLevel(level: number): CampaignTier {
  const safeLevel = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return (
    CAMPAIGN_TIERS.find((t) => safeLevel >= t.minLevel && safeLevel <= t.maxLevel) ||
    CAMPAIGN_TIERS[0]
  );
}

// Load campaign state for a specific game
export function loadGameCampaign(gameId: string): CampaignProgress {
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (raw) {
      const all = JSON.parse(raw);
      if (all && typeof all === 'object' && all[gameId]) {
        const item = all[gameId];
        const unlocked = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Number(item.unlockedLevel) || 1));
        const selected = Math.max(1, Math.min(unlocked, Number(item.selectedLevel) || unlocked));
        const completed = Array.isArray(item.completedLevels) ? item.completedLevels : [];
        return {
          unlockedLevel: unlocked,
          selectedLevel: selected,
          completedLevels: completed,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    unlockedLevel: 1,
    selectedLevel: 1,
    completedLevels: [],
  };
}

// Save campaign state for a game
export function saveGameCampaign(gameId: string, progress: CampaignProgress): void {
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[gameId] = progress;
    window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota
  }
}

// Record completion of a level and unlock the next
export function completeCampaignLevel(
  gameId: string,
  level: number
): { unlockedNext: boolean; nextLevel: number } {
  const current = loadGameCampaign(gameId);
  const completed = Array.from(new Set([...current.completedLevels, level]));
  const unlocked = Math.min(TOTAL_CAMPAIGN_LEVELS, Math.max(current.unlockedLevel, level + 1));
  const unlockedNext = unlocked > current.unlockedLevel;
  const nextLevel = Math.min(TOTAL_CAMPAIGN_LEVELS, level + 1);

  saveGameCampaign(gameId, {
    unlockedLevel: unlocked,
    selectedLevel: nextLevel,
    completedLevels: completed,
  });

  return { unlockedNext, nextLevel };
}

// Deterministic Seeded PRNG (Mulberry32) — seed = level * 1337
// Guarantees every level 1..150 is unique, distinct, and reproducible
export function createSeededRandom(level: number, salt = 0): () => number {
  let state = (Math.max(1, Math.floor(level)) * 1337 + salt * 7919) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Unified Procedural Level Scaling Formulas (f(level))
export function getSurvivalSeconds(level: number): number {
  const lvl = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return Math.min(55, 20 + Math.floor(lvl * 0.25)); // 20s at L1 → 55s at L150
}

export function getTargetCount(level: number): number {
  const lvl = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return Math.min(45, 10 + Math.floor(((lvl - 1) / 149) * 35)); // 10 at L1 → 45 at L150
}

export function getButtonClicks(level: number): number {
  const lvl = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return Math.min(20, 5 + Math.floor(lvl / 10)); // 5 at L1 → 20 at L150
}

export function getBrainGoal(level: number): number {
  const lvl = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return Math.min(14, 4 + Math.floor(lvl / 15)); // 4 at L1 → 14 at L150
}

export function getBridgeTiles(level: number): number {
  const lvl = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return Math.min(40, Math.round(8 + ((lvl - 1) / 149) * 32)); // 8 tiles at L1 → 40 tiles at L150
}

export function getBridgeWorldWidth(level: number): number {
  const tiles = getBridgeTiles(level);
  // 8 tiles ≈ 900px, 40 tiles ≈ 4500px
  return Math.round(900 + ((tiles - 8) / 32) * 3600);
}

export function getMazeCols(level: number): number {
  const lvl = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, level));
  return Math.min(14, 5 + Math.floor(((lvl - 1) / 149) * 9)); // 5 dividers at L1 → 14 dividers at L150
}

// Procedural Level Descriptions & Target Goals (f(level))
export interface LevelGoal {
  targetValue: number;
  labelAr: string;
  labelEn: string;
  subAr: string;
  subEn: string;
}

export function getLevelGoal(gameId: AnyGameId, level: number): LevelGoal {
  const lvl = Math.max(1, Math.min(150, level));

  switch (gameId) {
    case 'troll_bridge': {
      const tiles = getBridgeTiles(lvl);
      const bridgeLen = getBridgeWorldWidth(lvl);
      return {
        targetValue: bridgeLen,
        labelAr: `المرحلة ${lvl}: اعبر الجسر الكامل (${tiles} بلاطة · ${bridgeLen}px) وتفادَ الفخاخ`,
        labelEn: `Level ${lvl}: Cross the full bridge (${tiles} tiles · ${bridgeLen}px) past all traps`,
        subAr: `خريطة فريدة للمرحلة ${lvl} مع فجوات ومنصات متحركة وأشواك ومناطق عكس`,
        subEn: `Unique seeded Level ${lvl} layout with moving platforms, crumbling tiles & spikes`,
      };
    }
    case 'laser_defender': {
      return {
        targetValue: lvl,
        labelAr: `المرحلة ${lvl}: دمر النيازك وسفن الغزو الفضائية بالليزر المزدوج`,
        labelEn: `Stage ${lvl}: Blast invading drones & asteroids with twin plasma lasers`,
        subAr: `حامي المجرة بالليزر 3D مع شعاع MEGA BEAM ومتجر السفن الفضائية`,
        subEn: `Galactic Laser Defender 3D with MEGA BEAM & free Starfighter Hangar`,
      };
    }
    case 'reverse_maze': {
      const cols = getMazeCols(lvl);
      return {
        targetValue: cols,
        labelAr: `المرحلة ${lvl}: اعبر متاهة بـ ${cols} ممرات وتحكم معكوس حتى المخرج`,
        labelEn: `Level ${lvl}: Navigate a ${cols}-corridor inverted maze to EXIT`,
        subAr: `تخطيط فريد للمرحلة ${lvl} مع بوابات متحركة ومناطق عكس الاتجاه`,
        subEn: `Unique seeded Level ${lvl} maze with shifting gates & inversion zones`,
      };
    }
    case 'sky_dash': {
      const duration = getSurvivalSeconds(lvl);
      return {
        targetValue: duration,
        labelAr: `المرحلة ${lvl}: اصمد واجرِ في السماء لمدة ${duration} ثانية متواصلة`,
        labelEn: `Level ${lvl}: Survive & dash in the sky for ${duration} seconds`,
        subAr: `موجات حواجز فريدة تتسارع وتتسع مع تقدم المرحلة`,
        subEn: `Seeded obstacle waves with double-jump survival countdown`,
      };
    }
    case 'brick_breaker': {
      const targetBricks = getTargetCount(lvl);
      return {
        targetValue: targetBricks,
        labelAr: `المرحلة ${lvl}: حطّم جميع المكعبات (${targetBricks} مكعب) لتفوز`,
        labelEn: `Level ${lvl}: Smash 100% of all ${targetBricks} bricks on the board`,
        subAr: `توزيع هندسي فريد للمرحلة ${lvl} مع مكعبات متعددة الضربات`,
        subEn: `Unique seeded Level ${lvl} layout with multi-hit armored bricks`,
      };
    }
    case 'cosmic_dodge': {
      const duration = getSurvivalSeconds(lvl);
      return {
        targetValue: duration,
        labelAr: `المرحلة ${lvl}: اصمد في حقل النيازك لمدة ${duration} ثانية متواصلة`,
        labelEn: `Level ${lvl}: Survive the asteroid storm for ${duration} seconds`,
        subAr: `تفادَ النيازك وفجّرها بليزر السفينة حتى ينتهي العداد`,
        subEn: `Dodge & blast asteroids until the survival timer completes`,
      };
    }
    case 'smash_blast': {
      const targetCrates = getTargetCount(lvl);
      return {
        targetValue: targetCrates,
        labelAr: `المرحلة ${lvl}: فجّر ${targetCrates} صندوق نيون متطاير بالكامل`,
        labelEn: `Level ${lvl}: Shatter ${targetCrates} flying neon crates`,
        subAr: `احذر القنابل وحقق كومبو عالياً لإكمال الهدف`,
        subEn: `Dodge bombs & chain combos to clear all stage targets`,
      };
    }
    case 'floor_lava': {
      const duration = getSurvivalSeconds(lvl);
      return {
        targetValue: duration,
        labelAr: `المرحلة ${lvl}: اصمد فوق الحمم البركانية لمدة ${duration} ثانية`,
        labelEn: `Level ${lvl}: Survive above the rising lava for ${duration} seconds`,
        subAr: `اقفز بين المنصات المتصاعدة دون السقوط في الحمم`,
        subEn: `Keep climbing seeded platforms before lava catches you`,
      };
    }
    case 'lightning_reflex': {
      const targetHits = getTargetCount(lvl);
      return {
        targetValue: targetHits,
        labelAr: `المرحلة ${lvl}: اضرب ${targetHits} أهداف برق قبل نفاد الوقت`,
        labelEn: `Level ${lvl}: Smash ${targetHits} lightning targets before time runs out`,
        subAr: `أهداف تتصغر وتتسارع تدريجياً حسب رقم المرحلة`,
        subEn: `Shrinking high-speed targets seeded for this stage`,
      };
    }
    case 'freefall_panic': {
      const duration = getSurvivalSeconds(lvl);
      return {
        targetValue: duration,
        labelAr: `المرحلة ${lvl}: انجُ من السقوط المرعب لمدة ${duration} ثانية`,
        labelEn: `Stage ${lvl}: Survive Freefall Panic for ${duration} seconds`,
        subAr: `تفادَ المسامير والشفرات والطيور واختبئ داخل المخابئ الجانبية 🛡️`,
        subEn: `Dodge spikes, saws & birds and duck into side hideouts 🛡️`,
      };
    }
    case 'sequence': {
      const steps = getBrainGoal(lvl);
      return {
        targetValue: steps,
        labelAr: `المرحلة ${lvl}: أكمل ${steps} خطوات تسلسل صحيحة متتالية`,
        labelEn: `Level ${lvl}: Complete ${steps} consecutive sequence steps`,
        subAr: `لوحة تتوسع من 3×3 إلى 4×4 ثم 5×5 في المراحل المتقدمة`,
        subEn: `Grid expands from 3×3 up to 5×5 as you progress`,
      };
    }
    case 'math': {
      const targetEq = getBrainGoal(lvl);
      return {
        targetValue: targetEq,
        labelAr: `المرحلة ${lvl}: حلّ ${targetEq} معادلات صحيحة متتالية بدون خطأ`,
        labelEn: `Level ${lvl}: Solve ${targetEq} math equations consecutively`,
        subAr: `صعوبة المعادلات تتصاعد تدريجياً من الجمع حتى الضرب والعمليات المركبة`,
        subEn: `Difficulty scales smoothly from addition to multi-step ops`,
      };
    }
    case 'reaction': {
      const rounds = getBrainGoal(lvl);
      const targetMs = Math.max(210, Math.round(460 - lvl * 1.65));
      return {
        targetValue: rounds,
        labelAr: `المرحلة ${lvl}: قطّع الجواهر والتيجان أو أنجز ${rounds} ضربات برق أسرع من ${targetMs}ms`,
        labelEn: `Stage ${lvl}: Slice royal crowns or hit ${rounds} quick-draws faster than ${targetMs}ms`,
        subAr: `تحدي السيوف والجواهر 3D مع شريط OVERDRIVE ومتجر الكتانا`,
        subEn: `Royal Blade & Reflex 3D with Overdrive frenzy and katana armory`,
      };
    }
    case 'stroop': {
      const targetStroop = getBrainGoal(lvl);
      return {
        targetValue: targetStroop,
        labelAr: `المرحلة ${lvl}: اختر ${targetStroop} ألوان حبر صحيحة متتالية`,
        labelEn: `Level ${lvl}: Identify ${targetStroop} correct ink colors in a row`,
        subAr: `تجاهل معنى الكلمة وركّز على لون الحبر الفعلي بسرعة`,
        subEn: `Ignore word text and tap the actual ink color rapidly`,
      };
    }
    default:
      return {
        targetValue: lvl,
        labelAr: `المرحلة ${lvl}`,
        labelEn: `Level ${lvl}`,
        subAr: `أكمل التحدي المطلوب`,
        subEn: `Complete required challenge`,
      };
  }
}
