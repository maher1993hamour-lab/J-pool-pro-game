import {Maximize2, Minimize2} from 'lucide-react';
import type {Language} from '../../types';
import type {FullscreenMode} from '../../hooks/useUnifiedFullscreen';

export type UnifiedFullscreenButtonVariant = 'gold' | 'cyan' | 'subtle' | 'floating';

interface UnifiedFullscreenButtonProps {
  lang: Language;
  isFullscreen: boolean;
  mode?: FullscreenMode;
  supportsNative?: boolean;
  onClick: () => void;
  variant?: UnifiedFullscreenButtonVariant;
  compact?: boolean;
  showLabel?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<UnifiedFullscreenButtonVariant, {normal: string; active: string}> = {
  gold: {
    normal:
      'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:text-white',
    active:
      'border-amber-300 bg-amber-400 text-slate-950 hover:bg-amber-300',
  },
  cyan: {
    normal:
      'border-cyan-400/50 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25 hover:text-white',
    active:
      'border-amber-300 bg-amber-400 text-slate-950 hover:bg-amber-300',
  },
  subtle: {
    normal:
      'border-slate-700/75 bg-slate-900/90 text-slate-200 hover:border-amber-400/55 hover:text-white',
    active:
      'border-amber-400/70 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30',
  },
  floating: {
    normal:
      'border-amber-400/65 bg-[#090d16]/90 text-amber-200 backdrop-blur-md hover:border-amber-300 hover:text-white shadow-[0_6px_22px_rgba(0,0,0,0.55)]',
    active:
      'border-amber-300/90 bg-amber-400/95 text-slate-950 backdrop-blur-md hover:bg-amber-300 shadow-[0_6px_22px_rgba(245,158,11,0.35)]',
  },
};

export function UnifiedFullscreenButton({
  lang,
  isFullscreen,
  mode = isFullscreen ? 'expanded' : 'normal',
  supportsNative,
  onClick,
  variant = 'gold',
  compact = false,
  showLabel = !compact,
  className = '',
}: UnifiedFullscreenButtonProps) {
  const isAr = lang === 'ar';
  const palette = VARIANT_CLASSES[variant];
  const stateClasses = isFullscreen ? palette.active : palette.normal;

  const label = isFullscreen
    ? isAr
      ? 'تصغير'
      : 'Exit Full'
    : supportsNative === false
      ? isAr
        ? 'توسيع'
        : 'Expand'
      : isAr
        ? 'ملء الشاشة'
        : 'Fullscreen';

  const ariaLabel = isFullscreen
    ? mode === 'native'
      ? isAr
        ? 'إنهاء ملء الشاشة'
        : 'Exit Fullscreen'
      : isAr
        ? 'إنهاء وضع التوسيع'
        : 'Exit Expanded View'
    : supportsNative === false
      ? isAr
        ? 'توسيع مساحة اللعب داخل الصفحة'
        : 'Expand Play Area'
      : isAr
        ? 'ملء الشاشة'
        : 'Enter Fullscreen';

  const title = isFullscreen
    ? mode === 'native'
      ? isAr
        ? 'إنهاء ملء الشاشة'
        : 'Exit Fullscreen'
      : isAr
        ? 'إنهاء وضع التوسيع (ملء نافذة المتصفح)'
        : 'Exit Expanded View (in-page viewport)'
    : supportsNative === false
      ? isAr
        ? 'توسيع مساحة اللعب (المتصفح لا يدعم ملء الشاشة الأصلي)'
        : 'Expand view (native Fullscreen API unavailable in this browser)'
      : isAr
        ? 'ملء الشاشة الكامل'
        : 'Fullscreen';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={isFullscreen}
      title={title}
      data-juzoor-fs-btn="true"
      data-juzoor-fs-action={isFullscreen ? 'exit' : 'enter'}
      data-juzoor-fs-state={mode}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border font-bold transition active:scale-95 ${
        compact ? 'h-9 w-9 p-0' : 'h-9 min-w-[36px] px-2.5 text-xs'
      } ${stateClasses} ${className}`}
    >
      {isFullscreen ? (
        <Minimize2 className="h-4 w-4 shrink-0" />
      ) : (
        <Maximize2 className="h-4 w-4 shrink-0" />
      )}
      {showLabel && <span className="leading-none">{label}</span>}
    </button>
  );
}
