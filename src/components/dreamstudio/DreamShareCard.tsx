import {useState} from 'react';
import {Check, Copy, Flame, Share2, Sparkles, Trophy} from 'lucide-react';
import type {Language} from '../../types';
import {computeDreamProgress, DREAM_THEME_STYLES} from './dreamTypes';
import type {DreamBoardItem} from './dreamTypes';

interface DreamShareCardProps {
  lang: Language;
  dream: DreamBoardItem;
  onOpenAchievedModal?: () => void;
}

const APP_SHARE_URL = 'https://juzoorplay.com';

export function DreamShareCard({lang, dream, onOpenAchievedModal}: DreamShareCardProps) {
  const [copied, setCopied] = useState(false);
  const {completed, total, percent, completedPhases} = computeDreamProgress(dream);
  const style = DREAM_THEME_STYLES[dream.theme];
  const isAchieved = total > 0 && percent === 100;

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (percent / 100) * circumference;

  const shareText = isAchieved
    ? lang === 'ar'
      ? `🏆 حلم مُنجز 100%! "${dream.title}" على JuzoorPlay!\n✅ ${completed}/${total} خطوة · 🔥 سلسلة الالتزام: ${dream.checkInStreak} يوم\nاصنع خطتك خطوة بخطوة مجاناً: ${APP_SHARE_URL}`
      : `🏆 DREAM ACHIEVED 100%! "${dream.title}" on JuzoorPlay!\n✅ ${completed}/${total} steps · 🔥 Streak: ${dream.checkInStreak} days\nPlan your dream step by step free: ${APP_SHARE_URL}`
    : lang === 'ar'
      ? `🌟 حلمي على JuzoorPlay: "${dream.title}"\n📊 نسبة الإنجاز: ${percent}% (${completed}/${total} خطوة · ${completedPhases}/4 مراحل)\n🔥 سلسلة التركيز اليومي: ${dream.checkInStreak} يوم\nاصنع خطتك خطوة بخطوة مجاناً: ${APP_SHARE_URL}`
      : `🌟 My Dream on JuzoorPlay: "${dream.title}"\n📊 Progress: ${percent}% (${completed}/${total} steps · ${completedPhases}/4 phases)\n🔥 Daily Focus Streak: ${dream.checkInStreak} days\nPlan your dream step by step free: ${APP_SHARE_URL}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      const area = document.createElement('textarea');
      area.value = shareText;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: dream.title,
          text: shareText,
          url: APP_SHARE_URL,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await handleCopyShare();
  };

  return (
    <section
      className={`rounded-2xl border ${
        isAchieved ? 'border-[#E6B35A]/80 ring-1 ring-[#E6B35A]/30' : style.border
      } bg-gradient-to-br ${style.gradient} p-5 shadow-xl shadow-black/25 sm:p-6`}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {/* Circular SVG Completion Percentage Ring */}
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="7"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke={isAchieved ? '#34D399' : style.accentHex}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-lg font-extrabold tabular-nums text-[#F8FAFC]">
                {percent}%
              </span>
              <span className="text-[9px] font-semibold text-[#9FB0C9]">
                {isAchieved
                  ? lang === 'ar'
                    ? 'مُنجز!'
                    : 'DONE!'
                  : lang === 'ar'
                    ? 'مكتمل'
                    : 'DONE'}
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F2CA7D]">
              {isAchieved ? (
                <Trophy className="h-3.5 w-3.5 shrink-0 text-[#E6B35A]" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {isAchieved
                  ? lang === 'ar'
                    ? '🏆 حلم مُنجز بالكامل!'
                    : '🏆 Dream Achieved!'
                  : lang === 'ar'
                    ? 'بطاقة إنجاز حلمي'
                    : 'Dream Progress Card'}
              </span>
            </div>
            <h3 className="truncate text-base font-bold text-[#F8FAFC] sm:text-lg">
              {dream.title}
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
              <span className="font-mono tabular-nums">
                {lang === 'ar'
                  ? `${completed} من ${total} خطوة`
                  : `${completed}/${total} steps`}
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono tabular-nums">
                {lang === 'ar'
                  ? `${completedPhases}/4 مراحل`
                  : `${completedPhases}/4 phases`}
              </span>
              <span className="text-slate-500">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                <span>
                  {dream.checkInStreak}{' '}
                  {lang === 'ar' ? 'يوم تركيز' : 'day streak'}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAchieved && onOpenAchievedModal && (
            <button
              type="button"
              onClick={onOpenAchievedModal}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#E6B35A] to-emerald-300 px-4 text-xs font-extrabold text-[#070D1F] shadow-lg shadow-[#E6B35A]/25 transition-transform hover:-translate-y-0.5 sm:flex-none sm:text-sm"
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span>
                {lang === 'ar' ? 'بطاقة الإنجاز 100%' : 'Achievement Card'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#E6B35A] to-[#F2CA7D] px-4 text-xs font-bold text-[#070D1F] shadow-lg shadow-[#E6B35A]/20 transition-transform hover:-translate-y-0.5 sm:flex-none sm:text-sm"
          >
            {copied ? (
              <Check className="h-4 w-4 shrink-0" />
            ) : (
              <Share2 className="h-4 w-4 shrink-0" />
            )}
            <span>
              {copied
                ? lang === 'ar'
                  ? 'تم نسخ بطاقة الإنجاز!'
                  : 'Progress Card Copied!'
                : lang === 'ar'
                  ? 'شارك بطاقة إنجاز حلمي'
                  : 'Share Dream Progress'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyShare()}
            aria-label={lang === 'ar' ? 'نسخ نص المشاركة' : 'Copy share text'}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-600/55 bg-[#070D1F]/70 px-3 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#38BDF8]/60 hover:text-[#F8FAFC]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{lang === 'ar' ? 'نسخ' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
