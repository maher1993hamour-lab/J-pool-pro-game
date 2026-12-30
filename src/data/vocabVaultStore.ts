import type {
  AcademyCefrLevel,
  AcademyLangId,
  AcademyVocabItem,
  SavedVocabEntry,
  VocabMasteryStatus,
} from './academyTypes';
import {detectGermanGender} from './academyGrammar';

const VAULT_STORAGE_KEY = 'juzoor_vocab_vault_v1';
const VAULT_EVENT = 'juzoor-vault-updated';

function emitVaultChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VAULT_EVENT));
  }
}

export function loadVocabVault(): SavedVocabEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedVocabEntry[];
  } catch {
    return [];
  }
}

function saveVocabVault(entries: SavedVocabEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(entries));
    emitVaultChange();
  } catch {
    // Ignore storage quota errors
  }
}

export function saveWordToVault(
  item: AcademyVocabItem,
  meta: {
    langId: AcademyLangId;
    cefr: AcademyCefrLevel;
    unitNumber: number;
    unitTitleAr: string;
    unitTitleEn: string;
    status?: VocabMasteryStatus;
  }
): SavedVocabEntry[] {
  const existing = loadVocabVault();
  const idx = existing.findIndex(
    (e) => e.langId === meta.langId && e.target.toLowerCase() === item.target.toLowerCase()
  );

  const gender = item.gender ?? (meta.langId === 'de' ? detectGermanGender(item.target) : undefined);

  if (idx !== -1) {
    if (meta.status) {
      const updated = [...existing];
      updated[idx] = {
        ...updated[idx],
        status: meta.status,
        reviewCount: updated[idx].reviewCount + 1,
      };
      saveVocabVault(updated);
      return updated;
    }
    return existing;
  }

  const nextEntry: SavedVocabEntry = {
    id: `${meta.langId}-${item.id}-${Date.now().toString(36)}`,
    langId: meta.langId,
    cefr: meta.cefr,
    unitNumber: meta.unitNumber,
    unitTitleAr: meta.unitTitleAr,
    unitTitleEn: meta.unitTitleEn,
    target: item.target,
    ar: item.ar,
    en: item.en,
    phonetic: item.phonetic,
    exampleTarget: item.exampleTarget,
    exampleAr: item.exampleAr,
    exampleEn: item.exampleEn,
    gender,
    status: meta.status ?? 'new',
    reviewCount: 0,
    savedAt: Date.now(),
  };

  const next = [nextEntry, ...existing];
  saveVocabVault(next);
  return next;
}

export function saveManyWordsToVault(
  items: AcademyVocabItem[],
  meta: {
    langId: AcademyLangId;
    cefr: AcademyCefrLevel;
    unitNumber: number;
    unitTitleAr: string;
    unitTitleEn: string;
  }
): number {
  const existing = loadVocabVault();
  const seen = new Set(existing.map((e) => `${e.langId}:${e.target.toLowerCase()}`));
  const toAdd: SavedVocabEntry[] = [];

  for (const item of items) {
    const key = `${meta.langId}:${item.target.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    toAdd.push({
      id: `${meta.langId}-${item.id}-${Date.now().toString(36)}-${toAdd.length}`,
      langId: meta.langId,
      cefr: meta.cefr,
      unitNumber: meta.unitNumber,
      unitTitleAr: meta.unitTitleAr,
      unitTitleEn: meta.unitTitleEn,
      target: item.target,
      ar: item.ar,
      en: item.en,
      phonetic: item.phonetic,
      exampleTarget: item.exampleTarget,
      exampleAr: item.exampleAr,
      exampleEn: item.exampleEn,
      gender: item.gender ?? (meta.langId === 'de' ? detectGermanGender(item.target) : undefined),
      status: 'new',
      reviewCount: 0,
      savedAt: Date.now(),
    });
  }

  if (toAdd.length > 0) {
    saveVocabVault([...toAdd, ...existing]);
  }
  return toAdd.length;
}

export function updateVaultWordStatus(id: string, status: VocabMasteryStatus): SavedVocabEntry[] {
  const existing = loadVocabVault();
  const next = existing.map((e) =>
    e.id === id
      ? {
          ...e,
          status,
          reviewCount: e.reviewCount + 1,
        }
      : e
  );
  saveVocabVault(next);
  return next;
}

export function removeVaultWord(id: string): SavedVocabEntry[] {
  const next = loadVocabVault().filter((e) => e.id !== id);
  saveVocabVault(next);
  return next;
}

export function subscribeVaultChanges(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(VAULT_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(VAULT_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}
