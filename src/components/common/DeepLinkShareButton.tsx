import {useState, type MouseEvent} from 'react';
import {Check, Link2} from 'lucide-react';
import type {Language} from '../../types';
import {copyGameDeepLink} from '../../utils/clipboardToast';

export type DeepLinkShareVariant = 'default' | 'card' | 'hud' | 'gold' | 'subtle';

interface DeepLinkShareButtonProps {
  lang: Language;
  gameId: string;
  roomCode?: string | null;
  compact?: boolean;
  variant?: DeepLinkShareVariant;
  stopPropagation?: boolean;
  className?: string;
  label?: string;
}

const VARIANT_CLASSES: Record<DeepLinkShareVariant, {normal: string; copied: string}> = {
  default: {
    normal:
      'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:border-amber-300/80 hover:bg-amber-500/25',
    copied: 'border-emerald-400/70 bg-emerald-500/25 text-emerald-100',
  },
  card: {
    normal:
      'border-slate-600/70 bg-[#070D1F]/85 text-slate-200 hover:border-amber-400/70 hover:bg-[#152242] hover:text-amber-200',
    copied: 'border-emerald-400/75 bg-emerald-500/25 text-emerald-100',
  },
  hud: {
    normal:
      'border-slate-700/80 bg-[#090d16]/90 text-amber-200 hover:border-amber-400/75 hover:bg-slate-800/95 hover:text-white',
    copied: 'border-emerald-400/75 bg-emerald-500/25 text-emerald-100',
  },
  gold: {
    normal:
      'border-amber-400/60 bg-[#090d16]/92 text-amber-200 hover:border-amber-300 hover:text-white',
    copied: 'border-emerald-400/75 bg-emerald-500/25 text-emerald-100',
  },
  subtle: {
    normal:
      'border-white/15 bg-white/5 text-slate-200 hover:border-amber-400/55 hover:bg-white/10 hover:text-amber-200',
    copied: 'border-emerald-400/70 bg-emerald-500/25 text-emerald-100',
  },
};

export function DeepLinkShareButton({
  lang,
  gameId,
  roomCode = null,
  compact = true,
  variant = 'default',
  stopPropagation = true,
  className = '',
  label,
}: DeepLinkShareButtonProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    void copyGameDeepLink(gameId, lang, roomCode).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  const palette = VARIANT_CLASSES[variant];
  const tooltip = isAr ? 'نسخ رابط اللعبة المباشر 🔗' : 'Copy direct game link 🔗';

  return (
    <button
      type="button"
      onClick={handleClick}
      title={tooltip}
      aria-label={tooltip}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border font-bold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
        compact ? 'h-9 w-9 text-xs' : 'h-9 px-3 text-xs'
      } ${copied ? palette.copied : palette.normal} ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
      ) : (
        <Link2 className="h-3.5 w-3.5 shrink-0" />
      )}
      {!compact && (
        <span>
          {copied
            ? isAr
              ? 'تم النسخ ✅'
              : 'Copied ✅'
            : label || (isAr ? 'مشاركة الرابط' : 'Share Link')}
        </span>
      )}
    </button>
  );
}
