import {useEffect, useState} from 'react';
import {Compass, Flame, X} from 'lucide-react';
import type {Language} from '../../types';
import {playSuccessChime} from '../../utils/academyAudio';
import {
  DREAM_UPDATED_EVENT,
  getUnloggedDreamsToday,
  loadDreamStudioStore,
  markDreamCheckedInToday,
  saveDreamStudioStore,
} from './dreamTypes';
import type {DreamBoardItem} from './dreamTypes';

interface DreamDailyNudgeBannerProps {
  lang: Language;
  onOpenDreamStudio: () => void;
}

const DISMISS_SESSION_KEY = 'juzoor_dream_nudge_dismissed_session';

export function DreamDailyNudgeBanner({
  lang,
  onOpenDreamStudio,
}: DreamDailyNudgeBannerProps) {
  const isAr = lang === 'ar';
  const [unlogged, setUnlogged] = useState<DreamBoardItem[]>([]);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [justLogged, setJustLogged] = useState(false);

  const refresh = () => {
    const store = loadDreamStudioStore();
    setUnlogged(getUnloggedDreamsToday(store.dreams));
  };

  useEffect(() => {
    refresh();
    window.addEventListener(DREAM_UPDATED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(DREAM_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  if (dismissed || (unlogged.length === 0 && !justLogged)) {
    return null;
  }

  const primary = unlogged[0];

  const handleQuickLog = () => {
    if (!primary) return;
    const store = loadDreamStudioStore();
    const updatedDreams = store.dreams.map((d) =>
      d.id === primary.id ? markDreamCheckedInToday(d) : d
    );
    saveDreamStudioStore({...store, dreams: updatedDreams});
    playSuccessChime(false);
    setJustLogged(true);
    window.setTimeout(() => setJustLogged(false), 2600);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  return (
    <div className="shrink-0 border-b border-[#E6B35A]/30 bg-gradient-to-r from-[#231A0A] via-[#101C3A] to-[#0B232E] px-3 py-2 sm:px-5">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#E6B35A]/20 text-orange-300">
            <Flame className="h-3.5 w-3.5" />
          </span>
          {justLogged && unlogged.length === 0 ? (
            <span className="font-bold text-emerald-300">
              {isAr
                ? 'أحسنت! تم تسجيل إنجاز اليوم وحفظ سلسلة الالتزام 🔥'
                : "Awesome! Today's dream progress is logged 🔥"}
            </span>
          ) : (
            <p className="truncate text-[#E2E8F0]">
              <strong className="text-[#FDE68A]">
                {isAr ? 'تذكير حلمك اليوم:' : 'Daily Dream Nudge:'}
              </strong>{' '}
              <span>
                {isAr
                  ? `لم تسجّل إنجاز "${primary?.title}" اليوم بعد`
                  : `You haven't logged "${primary?.title}" today yet`}
              </span>
              {unlogged.length > 1 && (
                <span className="text-[#9FB0C9]">
                  {isAr ? ` (+${unlogged.length - 1})` : ` (+${unlogged.length - 1} more)`}
                </span>
              )}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!justLogged && primary && (
            <button
              type="button"
              onClick={handleQuickLog}
              className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg bg-gradient-to-r from-[#E6B35A] to-amber-300 px-2.5 text-[11px] font-extrabold text-[#070D1F] transition hover:brightness-110 active:scale-95"
            >
              <Flame className="h-3 w-3" />
              <span>{isAr ? 'سجّل إنجاز اليوم' : 'Log Today'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDreamStudio}
            className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-[#7DD3FC] transition hover:bg-white/10"
          >
            <Compass className="h-3 w-3" />
            <span>{isAr ? 'أحلامي' : 'Dreams'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isAr ? 'إخفاء التذكير' : 'Dismiss reminder'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#9FB0C9] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
