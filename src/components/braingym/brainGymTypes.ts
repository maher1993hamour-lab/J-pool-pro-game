export type BrainGameId = 'sequence' | 'math' | 'reaction' | 'stroop' | 'arabic_dialects';

export interface BrainGymStats {
  sequenceBestLevel: number;
  mathBestScore: number;
  reactionBestMs: number | null;
  stroopBestScore: number;
  dialectsBestScore: number;
  sessionsCompleted: number;
  muted: boolean;
}

export const BRAIN_GYM_STORAGE_KEY = 'juzoor_brain_gym_v1';

export function defaultBrainGymStats(): BrainGymStats {
  return {
    sequenceBestLevel: 0,
    mathBestScore: 0,
    reactionBestMs: null,
    stroopBestScore: 0,
    dialectsBestScore: 0,
    sessionsCompleted: 0,
    muted: false,
  };
}

export function loadBrainGymStats(): BrainGymStats {
  try {
    const raw = window.localStorage.getItem(BRAIN_GYM_STORAGE_KEY);
    if (!raw) return defaultBrainGymStats();
    const parsed = JSON.parse(raw) as Partial<BrainGymStats>;
    return {
      sequenceBestLevel:
        typeof parsed.sequenceBestLevel === 'number' && Number.isFinite(parsed.sequenceBestLevel)
          ? Math.max(0, Math.min(15, Math.floor(parsed.sequenceBestLevel)))
          : 0,
      mathBestScore:
        typeof parsed.mathBestScore === 'number' && Number.isFinite(parsed.mathBestScore)
          ? Math.max(0, Math.floor(parsed.mathBestScore))
          : 0,
      reactionBestMs:
        typeof parsed.reactionBestMs === 'number' &&
        Number.isFinite(parsed.reactionBestMs) &&
        parsed.reactionBestMs > 0
          ? Math.round(parsed.reactionBestMs)
          : null,
      stroopBestScore:
        typeof parsed.stroopBestScore === 'number' && Number.isFinite(parsed.stroopBestScore)
          ? Math.max(0, Math.floor(parsed.stroopBestScore))
          : 0,
      dialectsBestScore:
        typeof parsed.dialectsBestScore === 'number' && Number.isFinite(parsed.dialectsBestScore)
          ? Math.max(0, Math.floor(parsed.dialectsBestScore))
          : 0,
      sessionsCompleted:
        typeof parsed.sessionsCompleted === 'number' && Number.isFinite(parsed.sessionsCompleted)
          ? Math.max(0, Math.floor(parsed.sessionsCompleted))
          : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return defaultBrainGymStats();
  }
}

export interface BrainGameResultSummary {
  gameId: BrainGameId;
  headlineAr: string;
  headlineEn: string;
  percentile: number;
  metricValue: string;
  metricLabelAr: string;
  metricLabelEn: string;
  isNewBest: boolean;
}
