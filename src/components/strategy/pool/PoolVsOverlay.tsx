import {useEffect, useRef, useState} from 'react';
import {Crown, Sparkles, X} from 'lucide-react';
import type {Language} from '../../../types';

export interface PoolVsPlayerInfo {
  name: string;
  rankLabel: string;
  rankColor: string;
  cueName: string;
  variant: 'player' | 'ai' | 'opponent';
}

interface PoolVsOverlayProps {
  open: boolean;
  lang: Language;
  player: PoolVsPlayerInfo;
  opponent: PoolVsPlayerInfo;
  arenaTitleAr?: string;
  arenaTitleEn?: string;
  arenaSubtitleAr?: string;
  arenaSubtitleEn?: string;
  durationMs?: number;
  onComplete: () => void;
}

function CrestAvatarSvg({
  variant,
  accent,
}: {
  variant: 'player' | 'ai' | 'opponent';
  accent: string;
}) {
  return (
    <svg viewBox="0 0 88 88" className="h-20 w-20 sm:h-24 sm:w-24" aria-hidden="true">
      <defs>
        <radialGradient id={`vs-av-${variant}`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0B1120" stopOpacity="0.98" />
        </radialGradient>
      </defs>
      <circle
        cx="44"
        cy="44"
        r="40"
        fill={`url(#vs-av-${variant})`}
        stroke={accent}
        strokeWidth="2.5"
      />
      <circle
        cx="44"
        cy="44"
        r="34"
        fill="none"
        stroke={accent}
        strokeWidth="0.9"
        strokeDasharray="4 4"
        opacity="0.5"
      />
      {variant === 'player' ? (
        <g transform="translate(22, 23)">
          <path
            d="M4 30 L8 12 L16 20 L22 6 L28 20 L36 12 L40 30 Z"
            fill={accent}
            fillOpacity="0.95"
          />
          <rect x="6" y="33" width="32" height="5" rx="2.5" fill={accent} />
          <circle cx="22" cy="4" r="2.6" fill="#FEF3C7" />
        </g>
      ) : variant === 'ai' ? (
        <g transform="translate(22, 22)">
          <rect
            x="6"
            y="8"
            width="32"
            height="28"
            rx="8"
            fill="none"
            stroke={accent}
            strokeWidth="2.8"
          />
          <circle cx="16" cy="21" r="3.2" fill={accent} />
          <circle cx="28" cy="21" r="3.2" fill={accent} />
          <line x1="15" y1="30" x2="29" y2="30" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="22" y1="2" x2="22" y2="8" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="22" cy="2" r="2" fill="#E0F2FE" />
        </g>
      ) : (
        <g transform="translate(22, 22)">
          <polygon
            points="22,4 38,14 38,32 22,42 6,32 6,14"
            fill="none"
            stroke={accent}
            strokeWidth="2.6"
          />
          <circle cx="22" cy="23" r="8" fill={accent} fillOpacity="0.85" />
          <circle cx="22" cy="23" r="3.2" fill="#0B1120" />
        </g>
      )}
    </svg>
  );
}

export function PoolVsOverlay({
  open,
  lang,
  player,
  opponent,
  arenaTitleAr = 'ساحة النخبة',
  arenaTitleEn = 'Sovereign Arena',
  arenaSubtitleAr,
  arenaSubtitleEn,
  durationMs = 2500,
  onComplete,
}: PoolVsOverlayProps) {
  const isAr = lang === 'ar';
  const [entered, setEntered] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const onCompleteRef = useRef(onComplete);
  const dismissedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      setFadingOut(false);
      dismissedRef.current = false;
      return;
    }

    dismissedRef.current = false;
    const enterRaf = window.requestAnimationFrame(() => setEntered(true));
    const fadeTimer = window.setTimeout(() => setFadingOut(true), Math.max(400, durationMs - 340));
    const doneTimer = window.setTimeout(() => {
      if (!dismissedRef.current) {
        dismissedRef.current = true;
        onCompleteRef.current();
      }
    }, durationMs);

    return () => {
      window.cancelAnimationFrame(enterRaf);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [open, durationMs]);

  if (!open) return null;

  const handleDismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => onCompleteRef.current(), 180);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'مواجهة المباراة' : 'Match Face-Off'}
      onClick={handleDismiss}
      className={`fixed inset-0 z-[130] flex cursor-pointer items-center justify-center bg-[#0B1120]/88 p-4 backdrop-blur-md transition-opacity duration-300 ${
        entered && !fadingOut ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Ambient gold & slate radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(245,158,11,0.16) 0%, rgba(11,17,32,0) 58%)',
        }}
      />

      <div
        className={`relative w-full max-w-2xl overflow-hidden rounded-3xl border border-[#F59E0B]/35 bg-[#151F32]/92 p-5 shadow-2xl backdrop-blur-xl transition-transform duration-300 sm:p-7 ${
          entered && !fadingOut ? 'scale-100 translate-y-0' : 'scale-95 translate-y-3'
        }`}
      >
        {/* Top arena header */}
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#1E293B] pb-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]">
              <Crown className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs font-black tracking-wide text-[#F59E0B] sm:text-sm">
                <span>{isAr ? arenaTitleAr : arenaTitleEn}</span>
                {(arenaSubtitleAr || arenaSubtitleEn) && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-300 font-bold">
                      {isAr ? arenaSubtitleAr : arenaSubtitleEn}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-400">
                {isAr ? 'JuzoorPlay · مواجهة رسمية' : 'JuzoorPlay · Official Matchup'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDismiss();
            }}
            aria-label={isAr ? 'تخطي' : 'Skip'}
            className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-[#1E293B] bg-[#0B1120]/80 px-3 text-[11px] font-bold text-slate-300 transition hover:border-[#F59E0B]/50 hover:text-white"
          >
            <span>{isAr ? 'تخطي' : 'Skip'}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Face-off grid */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 sm:gap-5">
          {/* Player 1 Card */}
          <div
            className={`flex min-w-0 flex-col items-center rounded-2xl border border-[#F59E0B]/30 bg-[#0B1120]/80 px-2.5 py-4 text-center transition-transform duration-500 sm:px-4 sm:py-5 ${
              entered ? 'translate-x-0' : isAr ? 'translate-x-6' : '-translate-x-6'
            }`}
          >
            <CrestAvatarSvg variant={player.variant} accent="#F59E0B" />
            <h3 className="mt-3 max-w-full truncate text-sm font-black text-white sm:text-base">
              {player.name}
            </h3>
            <span
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold"
              style={{color: player.rankColor}}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">{player.rankLabel}</span>
            </span>
            <div className="mt-2.5 max-w-full truncate rounded-lg border border-[#1E293B] bg-[#151F32] px-2.5 py-1 text-[10px] font-bold text-slate-200 sm:text-[11px]">
              {player.cueName}
            </div>
          </div>

          {/* Center Animated VS Emblem */}
          <div className="flex flex-col items-center justify-center">
            <div
              className={`relative flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#F59E0B] bg-[#0B1120] shadow-[0_0_28px_rgba(245,158,11,0.3)] transition-transform duration-500 sm:h-16 sm:w-16 ${
                entered ? 'scale-100 rotate-0' : 'scale-50 -rotate-12'
              }`}
            >
              <span className="text-xl font-black tracking-wider text-[#F59E0B] sm:text-2xl">
                VS
              </span>
            </div>
            <span className="mt-2 text-[10px] font-bold tracking-[0.2em] text-slate-400">
              {isAr ? 'جاهز' : 'READY'}
            </span>
          </div>

          {/* Opponent Card */}
          <div
            className={`flex min-w-0 flex-col items-center rounded-2xl border border-sky-400/25 bg-[#0B1120]/80 px-2.5 py-4 text-center transition-transform duration-500 sm:px-4 sm:py-5 ${
              entered ? 'translate-x-0' : isAr ? '-translate-x-6' : 'translate-x-6'
            }`}
          >
            <CrestAvatarSvg variant={opponent.variant} accent="#38BDF8" />
            <h3 className="mt-3 max-w-full truncate text-sm font-black text-white sm:text-base">
              {opponent.name}
            </h3>
            <span
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold"
              style={{color: opponent.rankColor}}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">{opponent.rankLabel}</span>
            </span>
            <div className="mt-2.5 max-w-full truncate rounded-lg border border-[#1E293B] bg-[#151F32] px-2.5 py-1 text-[10px] font-bold text-slate-200 sm:text-[11px]">
              {opponent.cueName}
            </div>
          </div>
        </div>

        {/* 2.5s Progress Countdown Bar */}
        <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-[#0B1120]">
          <div
            className="h-full origin-left bg-[#F59E0B] transition-transform ease-linear"
            style={{
              transform: entered ? 'scaleX(0)' : 'scaleX(1)',
              transitionDuration: `${durationMs}ms`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
