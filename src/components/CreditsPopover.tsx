import {useEffect, useRef, useState} from 'react';
import {Coins, ShieldCheck, Sparkles} from 'lucide-react';
import type {Translations} from '../i18n';
import type {Language} from '../types';
import {games} from '../data/gamesRegistry';

const STARTING_CREDITS = 20;

interface CreditsPopoverProps {
  credits: number;
  deductKey: number;
  lastDeduction: number;
  t: Translations;
  lang: Language;
  isAuthenticated: boolean;
  guestRemaining: number;
  onOpenAuth: () => void;
  onResetCredits: () => void;
}

export function CreditsPopover({
  credits,
  deductKey,
  lastDeduction,
  t,
  lang,
  isAuthenticated,
  guestRemaining,
  onOpenAuth,
}: CreditsPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const isAr = lang === 'ar';
  const displayMax = Math.max(STARTING_CREDITS, credits);
  const displayValue = isAuthenticated ? credits : 0;
  const percent = isAuthenticated ? Math.max(0, Math.min(100, (displayValue / displayMax) * 100)) : 100;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F59E0B]/45 bg-[#151F32] px-2.5 text-[11px] font-bold text-[#FBBF24] transition-colors hover:border-[#F59E0B] hover:bg-[#1C2942] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:h-10 sm:gap-2 sm:px-3 sm:text-xs"
      >
        <Coins className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
        <span className="font-bold">
          {isAuthenticated ? displayValue : isAr ? 'مجاني 100%' : '100% Free'}
        </span>
        {isAuthenticated && (
          <span className="hidden font-mono text-[11px] tabular-nums text-emerald-300 sm:inline">
            · {isAr ? 'مجاني' : 'Free'}
          </span>
        )}
        {deductKey > 0 && (
          <span
            key={deductKey}
            aria-hidden="true"
            className={`animate-credit-float pointer-events-none absolute -bottom-3 end-2 font-mono text-[11px] font-semibold ${
              lastDeduction < 0 ? 'text-[#FBBF24]' : 'text-[#38BDF8]'
            }`}
          >
            {lastDeduction < 0 ? `+${Math.abs(lastDeduction)}` : `-${lastDeduction}`}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.credits.remaining}
          className="animate-soft-reveal absolute end-0 top-12 z-40 w-72 rounded-2xl border border-slate-700/60 bg-[#151F32] p-4 shadow-xl shadow-black/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9FB0C9]">
              {isAr ? 'حالة المنصة' : 'Platform Access'}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F59E0B]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isAr ? 'مجانية بالكامل' : '100% Free'}
            </span>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-[#CBD5E1]">
            {isAr
              ? `جميع الألعاب الـ ${games.length} وأكاديمية اللغات الـ 5 واستوديو حقق حلمك متاحة مجاناً بدون اشتراكات أو خصم أرصدة.`
              : `All ${games.length} games, 5 language courses, and Dream Studio are completely free with no subscriptions or credit deductions.`}
          </p>

          {isAuthenticated ? (
            <div className="mt-3.5 space-y-2 border-t border-slate-700/45 pt-3 text-xs">
              <div className="flex items-center justify-between text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1.5 text-[#9FB0C9]">
                  <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {t.credits.remaining}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#FBBF24]">
                  {displayValue}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#38BDF8] transition-all duration-300"
                  style={{width: `${percent}%`}}
                />
              </div>
              <p className="pt-1 text-[11px] text-[#7084A3]">{t.credits.costPerRequest}</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenAuth();
              }}
              className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-3 text-xs font-extrabold text-[#0B1120] transition-colors hover:bg-[#FBBF24]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isAr ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Create Account'}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
