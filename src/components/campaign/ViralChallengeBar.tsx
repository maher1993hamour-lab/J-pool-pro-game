import {useCallback, useEffect, useState} from 'react';
import {Check, Flame, Link2, RotateCcw} from 'lucide-react';
import type {Language, WorkspaceView} from '../../types';
import {copyGameDeepLink} from '../../utils/clipboardToast';
import {syncUrlToGameOrPortal} from '../../utils/deepLinks';

const ATTEMPTS_STORAGE_KEY = 'juzoor_game_attempts_v1';
const ATTEMPT_EVENT = 'juzoor-attempt-updated';

function readAllAttempts(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(ATTEMPTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, number>;
  } catch {
    // Ignore storage errors
  }
  return {};
}

function writeAllAttempts(data: Record<string, number>) {
  try {
    window.localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function getGameAttemptCount(gameId: string): number {
  const all = readAllAttempts();
  const current = all[gameId];
  if (typeof current === 'number' && Number.isFinite(current) && current >= 1) {
    return Math.floor(current);
  }
  all[gameId] = 1;
  writeAllAttempts(all);
  return 1;
}

export function incrementGameAttempt(gameId: string): number {
  const all = readAllAttempts();
  const current = typeof all[gameId] === 'number' && all[gameId] >= 1 ? Math.floor(all[gameId]) : 1;
  const next = current + 1;
  all[gameId] = next;
  writeAllAttempts(all);
  try {
    window.dispatchEvent(new CustomEvent(ATTEMPT_EVENT, {detail: {gameId, count: next}}));
  } catch {
    // Ignore event dispatch errors
  }
  return next;
}

interface ViralChallengeBarProps {
  lang: Language;
  view: WorkspaceView;
  gameId: string;
  roomCode?: string | null;
}

export function ViralChallengeBar({
  lang,
  view,
  gameId,
  roomCode = null,
}: ViralChallengeBarProps) {
  const isAr = lang === 'ar';
  const [attempt, setAttempt] = useState<number>(() => getGameAttemptCount(gameId));
  const [copied, setCopied] = useState(false);

  // Ensure URL always reflects ?portal=games&game=<game_id> when any game is active
  useEffect(() => {
    syncUrlToGameOrPortal(view, gameId, roomCode);
  }, [view, gameId, roomCode]);

  // Sync attempt count when game changes or an attempt increments
  useEffect(() => {
    setAttempt(getGameAttemptCount(gameId));

    const handleAttemptUpdate = (e: Event) => {
      const custom = e as CustomEvent<{gameId?: string; count?: number}>;
      if (custom.detail?.gameId === gameId && typeof custom.detail.count === 'number') {
        setAttempt(custom.detail.count);
      }
    };
    window.addEventListener(ATTEMPT_EVENT, handleAttemptUpdate);
    return () => window.removeEventListener(ATTEMPT_EVENT, handleAttemptUpdate);
  }, [gameId]);

  const handleCopyChallenge = useCallback(() => {
    void copyGameDeepLink(gameId, lang, roomCode).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    });
  }, [gameId, lang, roomCode]);

  const handleBumpAttempt = useCallback(() => {
    setAttempt(incrementGameAttempt(gameId));
  }, [gameId]);

  const isFirstTry = attempt === 1;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32]/95 px-3 py-2 shadow-md backdrop-blur-md">
        {/* Live Attempt Counter Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold tabular-nums ${
              isFirstTry
                ? 'border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#F59E0B] shadow-sm'
                : 'border-[#1E293B] bg-[#0B1120] text-slate-200'
            }`}
          >
            <Flame className={`h-3.5 w-3.5 ${isFirstTry ? 'text-orange-400' : 'text-slate-400'}`} />
            <span>
              {isAr ? `المحاولة #${attempt}` : `Attempt #${attempt}`}
            </span>
          </span>

          <span className="hidden text-[11px] font-semibold text-slate-300/90 sm:inline">
            {isFirstTry
              ? isAr
                ? 'فُز الآن وأثبت أنك بطل من أول مرة!'
                : 'Win now to prove your First-Try mastery!'
              : isAr
                ? 'واصل التحدي وحطّم الرقم القياسي!'
                : 'Keep pushing to beat your best!'}
          </span>
        </div>

        {/* Actions: Next Attempt + Copy Challenge Link */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleBumpAttempt}
            title={isAr ? 'تسجيل محاولة جديدة' : 'Log next attempt'}
            aria-label={isAr ? 'تسجيل محاولة جديدة' : 'Log next attempt'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/60 bg-slate-900/80 text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopyChallenge}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              copied
                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                : 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:border-amber-300/80 hover:bg-amber-500/25'
            }`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            ) : (
              <Link2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {copied
                ? isAr
                  ? 'تم النسخ ✅'
                  : 'Copied ✅'
                : isAr
                  ? 'نسخ رابط التحدي'
                  : 'Copy Challenge Link'}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
