export type TrollGameId = 'troll_bridge' | 'laser_defender' | 'reverse_maze';

export interface TrollStats {
  bridgeFails: number;
  bridgeWins: number;
  buttonFails: number;
  buttonWins: number;
  mazeFails: number;
  mazeWins: number;
  totalFails: number;
  muted: boolean;
  bridgeEndlessBest: number;
  buttonEndlessBest: number;
  mazeEndlessBest: number;
}

export const TROLL_STORAGE_KEY = 'juzoor_troll_v1';

export const DEFAULT_TROLL_STATS: TrollStats = {
  bridgeFails: 0,
  bridgeWins: 0,
  buttonFails: 0,
  buttonWins: 0,
  mazeFails: 0,
  mazeWins: 0,
  totalFails: 0,
  muted: false,
  bridgeEndlessBest: 0,
  buttonEndlessBest: 0,
  mazeEndlessBest: 0,
};

export function loadTrollStats(): TrollStats {
  try {
    const raw = window.localStorage.getItem(TROLL_STORAGE_KEY);
    if (!raw) return DEFAULT_TROLL_STATS;
    const parsed = JSON.parse(raw) as Partial<TrollStats>;
    const num = (v: unknown) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
    return {
      bridgeFails: num(parsed.bridgeFails),
      bridgeWins: num(parsed.bridgeWins),
      buttonFails: num(parsed.buttonFails),
      buttonWins: num(parsed.buttonWins),
      mazeFails: num(parsed.mazeFails),
      mazeWins: num(parsed.mazeWins),
      totalFails: num(parsed.totalFails),
      muted: Boolean(parsed.muted),
      bridgeEndlessBest: num(parsed.bridgeEndlessBest),
      buttonEndlessBest: num(parsed.buttonEndlessBest),
      mazeEndlessBest: num(parsed.mazeEndlessBest),
    };
  } catch {
    return DEFAULT_TROLL_STATS;
  }
}

export const FUNNY_TAUNTS = {
  ar: [
    'قربت تفوز... بس لا! 😂',
    'أعصابك بدأت تغلي ولا لسه؟ 🔥😜',
    'ثقتك بنفسك كانت عالية بزيادة! 💀',
    'فخ كلاسيكي ووقعت فيه برضو! 🤡',
    'اللعبة بريئة... الجاذبية هي الغدّارة! 🙃',
    'حاول تاني... أكيد المرة الجاية (ربما)! 😅',
  ],
  en: [
    'So close... yet NO! 😂',
    'Nerves still intact, or already tilted? 🔥😜',
    'Confidence was 100%, survival was 0%! 💀',
    'Classic troll trap — walked right into it! 🤡',
    'Blame gravity, definitely not your reflexes! 🙃',
    'One more try... you totally got this (maybe)! 😅',
  ],
} as const;

export function pickRandomTaunt(lang: 'en' | 'ar'): string {
  const list = FUNNY_TAUNTS[lang];
  return list[Math.floor(Math.random() * list.length)];
}
