import {EXCAVATION_STAGES} from './worldData';
import type {AncientWorldsSave, StageProgressRecord} from './types';

const STORAGE_KEY = 'juzoor_ancient_worlds_save_v2';

export function createInitialSave(): AncientWorldsSave {
  const stages: Record<number, StageProgressRecord> = {};
  for (const s of EXCAVATION_STAGES) {
    stages[s.stageNumber] = {
      completed: false,
      bestCleanPercent: 0,
      bestTimeLeftSec: 0,
      bestIntegrity: 100,
      stars: 1,
    };
  }
  return {
    version: 2,
    xp: 0,
    soundMuted: false,
    unlockedStage: 1,
    lastPlayedStage: 1,
    stages,
  };
}

export function loadAncientWorldsSave(): AncientWorldsSave {
  const base = createInitialSave();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AncientWorldsSave>;
    if (!parsed || typeof parsed !== 'object') return base;

    const stages = {...base.stages};
    if (parsed.stages && typeof parsed.stages === 'object') {
      for (const s of EXCAVATION_STAGES) {
        const rec = parsed.stages[s.stageNumber];
        if (rec && typeof rec === 'object') {
          stages[s.stageNumber] = {
            completed: Boolean(rec.completed),
            bestCleanPercent:
              typeof rec.bestCleanPercent === 'number'
                ? Math.max(0, Math.min(100, Math.round(rec.bestCleanPercent)))
                : 0,
            bestTimeLeftSec:
              typeof rec.bestTimeLeftSec === 'number' ? Math.max(0, Math.round(rec.bestTimeLeftSec)) : 0,
            bestIntegrity:
              typeof rec.bestIntegrity === 'number'
                ? Math.max(0, Math.min(100, Math.round(rec.bestIntegrity)))
                : 100,
            stars: rec.stars === 3 || rec.stars === 2 ? rec.stars : 1,
            discoveredAt: typeof rec.discoveredAt === 'number' ? rec.discoveredAt : undefined,
          };
        }
      }
    }

    return {
      version: 2,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.floor(parsed.xp)) : 0,
      soundMuted: Boolean(parsed.soundMuted),
      unlockedStage:
        typeof parsed.unlockedStage === 'number'
          ? Math.max(1, Math.min(EXCAVATION_STAGES.length, Math.floor(parsed.unlockedStage)))
          : 1,
      lastPlayedStage:
        typeof parsed.lastPlayedStage === 'number'
          ? Math.max(1, Math.min(EXCAVATION_STAGES.length, Math.floor(parsed.lastPlayedStage)))
          : 1,
      stages,
    };
  } catch {
    return base;
  }
}

export function saveAncientWorldsSave(save: AncientWorldsSave): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
