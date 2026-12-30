import {useState} from 'react';
import {Check, Copy, Share2, Sparkles, Trophy} from 'lucide-react';
import type {Language} from '../../types';
import type {BrainGameResultSummary} from './brainGymTypes';

interface ShareScoreCardProps {
  lang: Language;
  summary: BrainGameResultSummary;
}

export function ShareScoreCard({lang, summary}: ShareScoreCardProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const challengeText = isAr
    ? `${summary.headlineAr}\nجرّب تحدي العقل وسرعة البديهة مجاناً 100% على JuzoorPlay:\nhttps://juzoorplay.com`
    : `${summary.headlineEn}\nTry the 100% free Brain & Memory Gym on JuzoorPlay:\nhttps://juzoorplay.com`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(challengeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via textarea if clipboard API is restricted
      try {
        const el = document.createElement('textarea');
        el.value = challengeText;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // Ignore clipboard errors
      }
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isAr ? 'نتيجتي في نادي الذاكرة — JuzoorPlay' : 'My Brain Gym Score — JuzoorPlay',
          text: challengeText,
        });
        return;
      } catch {
        // Fall through to copy
      }
    }
    await handleCopy();
  };

  return (
    <div className="mx-auto mt-5 w-full max-w-xl rounded-2xl border border-[#E6B35A]/55 bg-gradient-to-br from-[#0F2347] via-[#0B142C] to-[#1A1636] p-5 text-start shadow-xl shadow-black/40">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/40 pb-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-[#E6B35A]" />
          <span className="text-xs font-bold text-[#F2CA7D]">
            {isAr ? 'بطاقة تحدي الأصدقاء' : 'Challenge Score Card'}
          </span>
        </div>

        {summary.isNewBest && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isAr ? 'رقم قياسي شخصي جديد!' : 'New Personal Best!'}</span>
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-base font-bold leading-snug text-[#F8FAFC] sm:text-lg">
            {isAr ? summary.headlineAr : summary.headlineEn}
          </p>
          <p className="text-xs text-[#7DD3FC]" dir="ltr">
            juzoorplay.com
          </p>
        </div>

        <div className="shrink-0 rounded-xl border border-slate-700/45 bg-[#070D1F]/80 px-4 py-2.5 text-center">
          <p className="font-mono text-xl font-extrabold tabular-nums text-[#E6B35A]">
            {summary.metricValue}
          </p>
          <p className="text-[11px] text-[#9FB0C9]">
            {isAr ? summary.metricLabelAr : summary.metricLabelEn}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#E6B35A] px-4 text-xs font-bold text-[#070D1F] transition-colors hover:bg-[#F2CA7D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B35A]"
        >
          {copied ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
          <span>
            {copied
              ? isAr
                ? 'تم النسخ! تحدَّ أصدقاءك الآن'
                : 'Copied! Challenge Your Friends'
              : isAr
                ? 'انسخ نتيجتي وتحدَّ أصدقاءك'
                : 'Copy Challenge Score'}
          </span>
        </button>

        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            aria-label={isAr ? 'مشاركة' : 'Share'}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#38BDF8]/45 bg-[#152242] px-4 text-xs font-semibold text-[#7DD3FC] transition-colors hover:bg-[#1E2F56]"
          >
            <Share2 className="h-4 w-4" />
            <span>{isAr ? 'مشاركة' : 'Share'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
