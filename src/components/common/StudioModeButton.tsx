import {Sun} from 'lucide-react';
import {useStudioMode} from '../../hooks/useStudioMode';
import type {Language} from '../../types';

interface StudioModeButtonProps {
  lang: Language;
  compact?: boolean;
  className?: string;
}

export function StudioModeButton({
  lang,
  compact = false,
  className = '',
}: StudioModeButtonProps) {
  const isAr = lang === 'ar';
  const {studioMode, toggleStudioMode} = useStudioMode();

  const label = isAr ? 'وضع التصوير ☀️' : 'Studio ☀️';
  const ariaLabel = isAr
    ? studioMode
      ? 'إيقاف وضع التصوير المشرق'
      : 'تفعيل وضع التصوير المشرق'
    : studioMode
      ? 'Disable bright Studio Mode'
      : 'Enable bright Studio Mode';

  return (
    <button
      type="button"
      onClick={toggleStudioMode}
      aria-pressed={studioMode}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl border font-extrabold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
        compact ? 'h-8 px-2 text-[10px]' : 'h-9 px-2.5 text-[11px]'
      } ${
        studioMode
          ? 'border-amber-200 bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-300 text-slate-950 shadow-[0_0_18px_rgba(253,224,71,0.7)]'
          : 'border-amber-400/45 bg-slate-900/85 text-amber-200 hover:border-amber-300 hover:bg-amber-400/20 hover:text-amber-100'
      } ${className}`}
    >
      <Sun className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} shrink-0 ${studioMode ? 'scale-110 text-amber-900' : ''}`} />
      <span>{label}</span>
    </button>
  );
}
