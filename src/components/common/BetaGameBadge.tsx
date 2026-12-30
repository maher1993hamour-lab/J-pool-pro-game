import type {Language} from '../../types';

interface BetaGameBadgeProps {
  lang: Language;
  className?: string;
}

/**
 * Elegant, unobtrusive status tag for playable games that remain in active development.
 */
export function BetaGameBadge({lang, className = ''}: BetaGameBadgeProps) {
  const isAr = lang === 'ar';
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-sky-400/35 bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-bold tracking-tight text-sky-200 backdrop-blur-sm ${className}`}
    >
      <span>{isAr ? 'نسخة تجريبية 🛠️' : 'Beta 🛠️'}</span>
    </span>
  );
}
