import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {CheckCircle2, Info, AlertTriangle} from 'lucide-react';
import {JUZOOR_TOAST_EVENT, type AppToastDetail} from '../../utils/clipboardToast';

export function GlobalToastHost() {
  const [toast, setToast] = useState<AppToastDetail | null>(null);

  useEffect(() => {
    let timer: number | null = null;

    const handleToast = (event: Event) => {
      const detail = (event as CustomEvent<AppToastDetail>).detail;
      if (!detail?.message) return;
      setToast(detail);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    };

    window.addEventListener(JUZOOR_TOAST_EVENT, handleToast);
    return () => {
      window.removeEventListener(JUZOOR_TOAST_EVENT, handleToast);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (!toast || typeof document === 'undefined') return null;

  const portalTarget =
    (document.fullscreenElement as HTMLElement | null) || document.body;

  const tone = toast.tone ?? 'success';
  const toneClasses =
    tone === 'warn'
      ? 'border-amber-400/70 bg-[#231704]/95 text-amber-100 shadow-amber-950/70'
      : tone === 'info'
        ? 'border-sky-400/70 bg-[#081b2e]/95 text-sky-100 shadow-sky-950/70'
        : 'border-emerald-400/70 bg-[#052E22]/95 text-emerald-50 shadow-emerald-950/80';

  const Icon =
    tone === 'warn' ? AlertTriangle : tone === 'info' ? Info : CheckCircle2;
  const iconColor =
    tone === 'warn'
      ? 'text-amber-300'
      : tone === 'info'
        ? 'text-sky-300'
        : 'text-emerald-300';

  return createPortal(
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-[2147483647] flex justify-center px-4"
    >
      <div
        className={`animate-soft-reveal inline-flex max-w-md items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-extrabold shadow-2xl backdrop-blur-md sm:text-sm ${toneClasses}`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <span>{toast.message}</span>
      </div>
    </div>,
    portalTarget
  );
}
