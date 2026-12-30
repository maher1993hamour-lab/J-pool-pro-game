import {useState, type MouseEvent} from 'react';
import {Check, Link2, Share2} from 'lucide-react';
import {copyGameShareLink} from '../../utils/gameShare';
import type {Language} from '../../types';

export interface CopyGameLinkButtonProps {
  gameId: string;
  gameTitle?: string;
  lang?: Language;
  variant?: 'icon' | 'compact' | 'pill';
  size?: 'sm' | 'md';
  className?: string;
  iconType?: 'link' | 'share';
}

export function CopyGameLinkButton({
  gameId,
  gameTitle,
  lang = 'ar',
  variant = 'icon',
  size = 'md',
  className = '',
  iconType = 'share',
}: CopyGameLinkButtonProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const ok = await copyGameShareLink(gameId, lang);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const titleTooltip = isAr
    ? `نسخ رابط لعبة ${gameTitle ?? ''} ومشاركتها`
    : `Copy link & share ${gameTitle ?? ''}`;

  const Icon = iconType === 'link' ? Link2 : Share2;

  if (variant === 'icon') {
    const sizeClasses =
      size === 'sm'
        ? 'h-7 w-7 rounded-lg text-xs'
        : 'h-8 w-8 sm:h-9 sm:w-9 rounded-xl text-xs sm:text-sm';

    return (
      <button
        type="button"
        onClick={handleCopy}
        title={titleTooltip}
        aria-label={titleTooltip}
        className={`group/share relative inline-flex shrink-0 items-center justify-center border transition-all duration-150 active:scale-95 ${
          copied
            ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.4)]'
            : 'border-slate-700/60 bg-[#0B142C]/85 text-slate-300 hover:border-amber-400/70 hover:bg-[#142042] hover:text-[#F2CA7D] hover:shadow-[0_0_16px_rgba(230,179,90,0.3)]'
        } ${sizeClasses} ${className}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-300 animate-in zoom-in-50" />
        ) : (
          <Icon className="h-3.5 w-3.5 transition-transform group-hover/share:scale-110" />
        )}
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleCopy}
        title={titleTooltip}
        className={`group/share inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-all active:scale-95 ${
          copied
            ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-200'
            : 'border-slate-700/60 bg-[#0B142C]/80 text-slate-300 hover:border-amber-400/70 hover:bg-[#142042] hover:text-[#F2CA7D]'
        } ${className}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-300" />
        ) : (
          <Icon className="h-3.5 w-3.5" />
        )}
        <span>
          {copied
            ? isAr
              ? 'تم النسخ ✅'
              : 'Copied ✅'
            : isAr
              ? 'مشاركة'
              : 'Share'}
        </span>
      </button>
    );
  }

  // Pill variant
  return (
    <button
      type="button"
      onClick={handleCopy}
      title={titleTooltip}
      className={`group/share inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-95 sm:h-9 sm:px-3.5 ${
        copied
          ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-200 shadow-md shadow-emerald-500/20'
          : 'border-amber-400/40 bg-gradient-to-r from-amber-500/10 via-[#0B142C] to-cyan-500/10 text-amber-200 hover:border-amber-400/80 hover:text-white hover:shadow-[0_0_18px_rgba(245,185,66,0.3)]'
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-300" />
      ) : (
        <Icon className="h-3.5 w-3.5 text-amber-300" />
      )}
      <span>
        {copied
          ? isAr
            ? 'تم النسخ ✅'
            : 'Copied ✅'
          : isAr
            ? 'نسخ رابط اللعبة'
            : 'Copy Game Link'}
      </span>
    </button>
  );
}
