export type DreamCategoryId =
  | 'home_life'
  | 'digital_creativity'
  | 'study_skills'
  | 'career_time'
  | 'wellness_habits';

export type DreamThemeId = 'gold' | 'sky' | 'emerald' | 'rose' | 'violet';

export type DreamIconId =
  | 'sparkles'
  | 'home'
  | 'laptop'
  | 'book'
  | 'briefcase'
  | 'heart'
  | 'compass'
  | 'target';

export interface DreamStep {
  id: string;
  text: string;
  done: boolean;
}

export interface DreamPhase {
  phaseIndex: 0 | 1 | 2 | 3;
  titleAr: string;
  titleEn: string;
  customTitle?: string;
  steps: DreamStep[];
}

export interface DreamJournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: number;
}

export interface DreamBoardItem {
  id: string;
  title: string;
  targetDate: string;
  theme: DreamThemeId;
  icon: DreamIconId;
  whyStarted: string;
  category: DreamCategoryId;
  phases: [DreamPhase, DreamPhase, DreamPhase, DreamPhase];
  checkInStreak: number;
  lastCheckInDate: string | null; // YYYY-MM-DD
  checkInHistory?: string[]; // array of unique YYYY-MM-DD dates
  journalEntries?: DreamJournalEntry[];
  achievedAt?: string | null; // ISO date when 100% achieved
  createdAt: number;
  isAiGenerated?: boolean;
}

export interface DreamStudioStore {
  dreams: DreamBoardItem[];
  activeDreamId: string | null;
}

export interface DreamReminderSettings {
  enabled: boolean;
  time: string; // "HH:MM" 24-hour format e.g. "18:00"
  lastNotifiedDate: string | null; // YYYY-MM-DD
}

export const DREAM_STUDIO_STORAGE_KEY = 'juzoor_dream_studio_v1';
export const DREAM_REMINDER_STORAGE_KEY = 'juzoor_dream_reminder_v1';
export const DREAM_UPDATED_EVENT = 'juzoor-dreams-updated';

export const DREAM_THEME_STYLES: Record<
  DreamThemeId,
  {
    gradient: string;
    border: string;
    accentHex: string;
    badgeBg: string;
  }
> = {
  gold: {
    gradient: 'from-[#2B1F0E] via-[#131A34] to-[#0B142C]',
    border: 'border-[#E6B35A]/50',
    accentHex: '#E6B35A',
    badgeBg: 'bg-[#E6B35A]/15 text-[#F2CA7D]',
  },
  sky: {
    gradient: 'from-[#0D2746] via-[#101C3B] to-[#0B142C]',
    border: 'border-[#38BDF8]/50',
    accentHex: '#38BDF8',
    badgeBg: 'bg-[#38BDF8]/15 text-[#7DD3FC]',
  },
  emerald: {
    gradient: 'from-[#092C27] via-[#0F1F36] to-[#0B142C]',
    border: 'border-emerald-400/50',
    accentHex: '#34D399',
    badgeBg: 'bg-emerald-500/15 text-emerald-300',
  },
  rose: {
    gradient: 'from-[#321223] via-[#191432] to-[#0B142C]',
    border: 'border-rose-400/50',
    accentHex: '#FB7185',
    badgeBg: 'bg-rose-500/15 text-rose-300',
  },
  violet: {
    gradient: 'from-[#251442] via-[#141939] to-[#0B142C]',
    border: 'border-violet-400/50',
    accentHex: '#A78BFA',
    badgeBg: 'bg-violet-500/15 text-violet-300',
  },
};

export const PHASE_DEFAULTS: Array<{titleAr: string; titleEn: string}> = [
  {titleAr: 'المرحلة 1: الأساس والخطة', titleEn: 'Phase 1: Foundation & Plan'},
  {titleAr: 'المرحلة 2: الخطوة الأولى', titleEn: 'Phase 2: First Action'},
  {titleAr: 'المرحلة 3: الاستمرار والنمو', titleEn: 'Phase 3: Momentum & Growth'},
  {titleAr: 'المرحلة 4: الإنجاز والاحتفال!', titleEn: 'Phase 4: Achievement!'},
];

export function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoDate(): string {
  return formatLocalIsoDate(new Date());
}

export function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatLocalIsoDate(d);
}

export function getLast7Days(): Array<{
  iso: string;
  labelAr: string;
  labelEn: string;
  isToday: boolean;
}> {
  const daysAr = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  const daysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: Array<{iso: string; labelAr: string; labelEn: string; isToday: boolean}> = [];
  const todayIso = getTodayIsoDate();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const iso = formatLocalIsoDate(d);
    result.push({
      iso,
      labelAr: daysAr[d.getDay()],
      labelEn: daysEn[d.getDay()],
      isToday: iso === todayIso,
    });
  }
  return result;
}

export function normalizeCheckInHistory(dream: DreamBoardItem): string[] {
  const set = new Set<string>(Array.isArray(dream.checkInHistory) ? dream.checkInHistory : []);
  if (dream.lastCheckInDate) {
    set.add(dream.lastCheckInDate);
    // Backfill continuous streak dates if legacy dream has checkInStreak > 1 without history
    if (!Array.isArray(dream.checkInHistory) && dream.checkInStreak > 1) {
      const [y, m, d] = dream.lastCheckInDate.split('-').map(Number);
      if (y && m && d) {
        const base = new Date(y, m - 1, d, 12, 0, 0, 0);
        for (let i = 1; i < Math.min(dream.checkInStreak, 30); i += 1) {
          const prev = new Date(base);
          prev.setDate(base.getDate() - i);
          set.add(formatLocalIsoDate(prev));
        }
      }
    }
  }
  return Array.from(set).sort();
}

export function computeDreamProgress(dream: DreamBoardItem): {
  completed: number;
  total: number;
  percent: number;
  completedPhases: number;
} {
  let completed = 0;
  let total = 0;
  let completedPhases = 0;

  for (const phase of dream.phases) {
    const pTotal = phase.steps.length;
    const pDone = phase.steps.filter((s) => s.done).length;
    total += pTotal;
    completed += pDone;
    if (pTotal > 0 && pDone === pTotal) {
      completedPhases += 1;
    }
  }

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {completed, total, percent, completedPhases};
}

export function markDreamCheckedInToday(dream: DreamBoardItem): DreamBoardItem {
  const today = getTodayIsoDate();
  const yesterday = getYesterdayIsoDate();
  const existingHistory = normalizeCheckInHistory(dream);
  if (dream.lastCheckInDate === today && existingHistory.includes(today)) {
    return dream;
  }
  const nextHistory = Array.from(new Set([...existingHistory, today])).sort().slice(-180);
  const nextStreak =
    dream.lastCheckInDate === today
      ? Math.max(1, dream.checkInStreak)
      : dream.lastCheckInDate === yesterday
        ? dream.checkInStreak + 1
        : 1;

  return {
    ...dream,
    checkInStreak: nextStreak,
    lastCheckInDate: today,
    checkInHistory: nextHistory,
  };
}

export function loadDreamStudioStore(): DreamStudioStore {
  try {
    const raw = window.localStorage.getItem(DREAM_STUDIO_STORAGE_KEY);
    if (!raw) return {dreams: [], activeDreamId: null};
    const parsed = JSON.parse(raw) as Partial<DreamStudioStore>;
    const dreams = Array.isArray(parsed.dreams)
      ? parsed.dreams.map((d) => ({
          ...d,
          checkInHistory: normalizeCheckInHistory(d),
          journalEntries: Array.isArray(d.journalEntries) ? d.journalEntries : [],
        }))
      : [];
    const activeDreamId =
      typeof parsed.activeDreamId === 'string' &&
      dreams.some((d) => d.id === parsed.activeDreamId)
        ? parsed.activeDreamId
        : dreams[0]?.id ?? null;
    return {dreams, activeDreamId};
  } catch {
    return {dreams: [], activeDreamId: null};
  }
}

export function saveDreamStudioStore(store: DreamStudioStore): void {
  try {
    window.localStorage.setItem(DREAM_STUDIO_STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent(DREAM_UPDATED_EVENT));
  } catch {
    // Ignore quota errors
  }
}

export function loadDreamReminderSettings(): DreamReminderSettings {
  try {
    const raw = window.localStorage.getItem(DREAM_REMINDER_STORAGE_KEY);
    if (!raw) return {enabled: false, time: '18:00', lastNotifiedDate: null};
    const parsed = JSON.parse(raw) as Partial<DreamReminderSettings>;
    const time =
      typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time)
        ? parsed.time
        : '18:00';
    return {
      enabled: Boolean(parsed.enabled),
      time,
      lastNotifiedDate:
        typeof parsed.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : null,
    };
  } catch {
    return {enabled: false, time: '18:00', lastNotifiedDate: null};
  }
}

export function saveDreamReminderSettings(settings: DreamReminderSettings): void {
  try {
    window.localStorage.setItem(DREAM_REMINDER_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function getUnloggedDreamsToday(dreams: DreamBoardItem[]): DreamBoardItem[] {
  const today = getTodayIsoDate();
  return dreams.filter((d) => {
    const prog = computeDreamProgress(d);
    if (prog.total > 0 && prog.percent === 100) return false;
    return d.lastCheckInDate !== today;
  });
}

export function createBlankDream(
  title: string,
  options: {
    lang: 'ar' | 'en';
    targetDate?: string;
    whyStarted?: string;
    theme?: DreamThemeId;
    icon?: DreamIconId;
  }
): DreamBoardItem {
  const now = Date.now();
  const makeStep = (idx: number, text: string) => ({
    id: `step_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    done: false,
  });

  const isAr = options.lang === 'ar';
  return {
    id: `dream_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim() || (isAr ? 'حلمي الجديد' : 'My New Dream'),
    targetDate: options.targetDate || '',
    theme: options.theme || 'gold',
    icon: options.icon || 'target',
    whyStarted:
      options.whyStarted?.trim() ||
      (isAr
        ? 'خطوة صغيرة كل يوم تصنع فرقاً كبيراً مع الوقت.'
        : 'A small step every day builds extraordinary results over time.'),
    category: 'wellness_habits',
    phases: [
      {
        phaseIndex: 0,
        ...PHASE_DEFAULTS[0],
        steps: [
          makeStep(0, isAr ? 'تحديد النتيجة النهائية بوضوح' : 'Define the clear end goal'),
        ],
      },
      {
        phaseIndex: 1,
        ...PHASE_DEFAULTS[1],
        steps: [
          makeStep(1, isAr ? 'البدء بأول خطوة عملية اليوم' : 'Take the first practical step today'),
        ],
      },
      {
        phaseIndex: 2,
        ...PHASE_DEFAULTS[2],
        steps: [
          makeStep(2, isAr ? 'الالتزام اليومي والمراجعة الأسبوعية' : 'Stay consistent & review weekly'),
        ],
      },
      {
        phaseIndex: 3,
        ...PHASE_DEFAULTS[3],
        steps: [
          makeStep(3, isAr ? 'الاحتفال بالإنجاز ومشاركة قصتي' : 'Celebrate achieving my dream'),
        ],
      },
    ],
    checkInStreak: 0,
    lastCheckInDate: null,
    checkInHistory: [],
    journalEntries: [],
    achievedAt: null,
    createdAt: now,
  };
}
