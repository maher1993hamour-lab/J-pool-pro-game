import {useEffect, useState} from 'react';
import {CheckCircle2, Copy, X} from 'lucide-react';
import {GAME_SHARE_TOAST_EVENT, type GameShareToastDetail} from '../../utils/gameShare';

interface ToastState {
  id: number;
  message: string;
  gameId: string;
}

export function GameShareToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    let timeoutId: number | undefined;

    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent<GameShareToastDetail>;
      if (!customEvent.detail) return;

      const detail = customEvent.detail;
      setToast({
        id: Date.now(),
        message: detail.message,
        gameId: detail.gameId,
      });

      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
      timeoutId = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    };

    window.addEventListener(GAME_SHARE_TOAST_EVENT, handleToastEvent);
    return () => {
      window.removeEventListener(GAME_SHARE_TOAST_EVENT, handleToastEvent);
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-4 z-[9999] flex pointer-events-none justify-center px-4"
    >
      <div className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-emerald-400/50 bg-[#070D1F]/95 px-4 py-3 text-slate-100 shadow-[0_12px_36px_rgba(16,185,129,0.3)] backdrop-blur-xl transition-all animate-in fade-in slide-in-from-top-3 duration-200">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/20 text-emerald-300 shadow-sm">
          <CheckCircle2 className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-snug text-[#F8FAFC] sm:text-sm">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setToast(null)}
          aria-label="إغلاق الإشعار"
          className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
