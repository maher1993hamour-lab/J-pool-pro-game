import type {Language} from '../../types';
import {BrandMark, BrandWordmark} from '../BrandMark';

interface GameChunkFallbackProps {
  lang?: Language;
  minHeightClass?: string;
}

export function GameChunkFallback({
  lang = 'ar',
  minHeightClass = 'min-h-[380px]',
}: GameChunkFallbackProps) {
  const isAr = lang === 'ar';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex w-full flex-col items-center justify-center gap-4 rounded-3xl border border-amber-500/30 bg-[#0B1120] px-6 py-16 text-center shadow-2xl ${minHeightClass}`}
    >
      <div className="flex items-center gap-2.5 animate-pulse">
        <BrandMark className="h-8 w-8" />
        <BrandWordmark sizeClass="text-lg" />
      </div>
      <div className="flex items-center gap-2.5 pt-2">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-amber-400" />
        <p className="text-xs font-bold tracking-wide text-amber-200">
          {isAr ? 'جاري تحميل اللعبة...' : 'Loading game...'}
        </p>
      </div>
    </div>
  );
}
