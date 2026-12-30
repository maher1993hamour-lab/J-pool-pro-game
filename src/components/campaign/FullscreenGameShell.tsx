import {useRef, type ReactNode} from 'react';
import {
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {Language} from '../../types';

import {useGameExit} from './GameExitContext';
import {getFeverInfo} from './gameJuice';
import {useUnifiedFullscreen} from '../../hooks/useUnifiedFullscreen';
import {StudioModeButton} from '../common/StudioModeButton';
import {UnifiedFullscreenButton} from '../common/UnifiedFullscreenButton';

interface FullscreenGameShellProps {
  lang: Language;
  gameId?: string;
  isFullscreen: boolean;
  title: string;
  badgeText?: string;
  progressPct?: number; // 0..100 optional top bar progress
  progressLabel?: string;
  feverCombo?: number;
  muted?: boolean;
  accentClass?: string; // e.g. "from-fuchsia-500 to-rose-500"
  onToggleFullscreen: () => void;
  onExitFullscreen: () => void;
  onRestart?: () => void;
  onToggleMute?: () => void;
  children: ReactNode;
}

export function FullscreenGameShell({
  lang,
  gameId,
  isFullscreen,
  title,
  badgeText,
  progressPct,
  progressLabel,
  feverCombo = 0,
  muted,
  accentClass = 'from-amber-400 to-cyan-400',
  onToggleFullscreen,
  onExitFullscreen,
  onRestart,
  onToggleMute,
  children,
}: FullscreenGameShellProps) {
  const isAr = lang === 'ar';
  const fever = getFeverInfo(feverCombo);
  const exitToGames = useGameExit();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const fs = useUnifiedFullscreen({
    targetRef: rootRef,
    isFullscreen,
    exitOnEscape: true,
    onChange: (next) => {
      if (!next && isFullscreen) {
        onExitFullscreen();
      } else if (next && !isFullscreen) {
        onToggleFullscreen();
      }
    },
  });

  // Single persistent root element so native Fullscreen API does not unmount when toggling
  return (
    <div
      ref={rootRef}
      data-juzoor-fs-root="true"
      data-juzoor-fs-mode={fs.mode}
      className={
        isFullscreen
          ? `juzoor-fs-active flex flex-col overflow-hidden bg-[#0B1120] text-white ${
              fever.isFever ? 'ring-2 ring-inset ring-amber-400/70' : ''
            }`
          : 'relative space-y-2'
      }
    >
      {isFullscreen ? (
        /* Compact floating top bar with safe-area insets */
        <div
          className={`juzoor-fs-safe-top juzoor-fs-safe-x shrink-0 border-b backdrop-blur-md ${
            fever.isFever
              ? 'border-[#F59E0B]/60 bg-[#151F32]/95'
              : 'border-[#1E293B] bg-[#151F32]/95'
          }`}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2.5 py-2 sm:px-4">
            {/* Back to games hub button */}
            <button
              type="button"
              onClick={() => {
                void fs.exit();
                exitToGames?.();
              }}
              aria-label={isAr ? 'العودة للألعاب' : 'Back to Games'}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isAr ? 'الألعاب' : 'Games'}</span>
            </button>

            {/* Title & Badge & Fever */}
            <div className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center">
              <span className="truncate text-xs font-extrabold text-white sm:text-sm">
                {title}
              </span>
              {fever.isFever ? (
                <span className="animate-pulse shrink-0 rounded-full border border-amber-300/70 bg-gradient-to-r from-amber-500/35 to-rose-500/35 px-2.5 py-0.5 text-[11px] font-black text-amber-200 shadow-md shadow-amber-500/25">
                  {fever.label}
                </span>
              ) : (
                badgeText && (
                  <span className="hidden shrink-0 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-200 sm:inline-flex">
                    {badgeText}
                  </span>
                )
              )}
              {fs.isExpandedFallback && (
                <span
                  className="hidden shrink-0 rounded-md border border-sky-400/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200 md:inline-flex"
                  title={
                    isAr
                      ? 'وضع توسيع مساحة اللعب داخل نافذة المتصفح'
                      : 'In-page expanded viewport mode'
                  }
                >
                  {isAr ? 'وضع التوسيع' : 'Expanded'}
                </span>
              )}
            </div>

            {/* Right controls */}
            <div className="flex shrink-0 items-center gap-1.5">
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isAr ? 'كتم/تشغيل الصوت' : 'Toggle Sound'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-rose-300" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-300" />
                  )}
                </button>
              )}
              {onRestart && (
                <button
                  type="button"
                  onClick={onRestart}
                  aria-label={isAr ? 'إعادة' : 'Restart'}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{isAr ? 'إعادة' : 'Restart'}</span>
                </button>
              )}
              <UnifiedFullscreenButton
                lang={lang}
                isFullscreen
                mode={fs.mode}
                supportsNative={fs.supportsNative}
                onClick={() => void fs.exit()}
                variant="gold"
              />
              <StudioModeButton lang={lang} compact />
            </div>
          </div>

          {/* Optional live progress bar */}
          {typeof progressPct === 'number' && (
            <div className="mx-auto flex max-w-6xl items-center gap-2 px-2.5 pb-2 sm:px-4">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${
                    fever.isFever ? 'from-amber-400 via-orange-500 to-rose-400' : accentClass
                  } transition-all duration-150`}
                  style={{width: `${Math.max(0, Math.min(100, progressPct))}%`}}
                />
              </div>
              {progressLabel && (
                <span className="shrink-0 text-[11px] font-bold text-slate-200 tabular-nums">
                  {progressLabel}
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          {typeof progressPct === 'number' ? (
            <div className="flex flex-1 items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${accentClass} transition-all duration-150`}
                  style={{width: `${Math.max(0, Math.min(100, progressPct))}%`}}
                />
              </div>
              {progressLabel && (
                <span className="shrink-0 text-[11px] font-bold text-slate-300 tabular-nums">
                  {progressLabel}
                </span>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            <UnifiedFullscreenButton
              lang={lang}
              isFullscreen={false}
              mode={fs.mode}
              supportsNative={fs.supportsNative}
              onClick={() => void fs.enter()}
              variant="gold"
            />
          </div>
        </div>
      )}

      {/* Playable area fills remaining viewport in fullscreen */}
      <div
        className={
          isFullscreen
            ? 'juzoor-fs-safe-bottom juzoor-fs-safe-x flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden p-2 sm:p-3'
            : ''
        }
      >
        {children}
      </div>
    </div>
  );
}
