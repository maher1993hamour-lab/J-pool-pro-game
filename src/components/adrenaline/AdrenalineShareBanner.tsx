import {useState} from 'react';
import {Check, Flame, Share2, Sparkles} from 'lucide-react';
import type {Language} from '../../types';

interface AdrenalineShareBannerProps {
  lang: Language;
  gameTitleAr: string;
  gameTitleEn: string;
  score: number;
  bestScore: number;
  unitAr: string;
  unitEn: string;
  isNewBest?: boolean;
}

export function AdrenalineShareBanner({
  lang,
  gameTitleAr,
  gameTitleEn,
  score,
  bestScore,
  unitAr,
  unitEn,
  isNewBest = false,
}: AdrenalineShareBannerProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const displayScore = Math.max(score, bestScore);

  const challengeText = isAr
    ? `فجّرت الأدرينالين وحققت ${displayScore} ${unitAr} في "${gameTitleAr}" على JuzoorPlay! هل تقدر تكسر رقمي القياسي؟\nhttps://juzoorplay.com`
    : `I just crushed ${displayScore} ${unitEn} in "${gameTitleEn}" at JuzoorPlay Adrenaline Zone! Think you can beat me?\nhttps://juzoorplay.com`;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isAr
            ? 'تحدي الأدرينالين — JuzoorPlay'
            : 'Adrenaline Challenge — JuzoorPlay',
          text: challengeText,
        });
        return;
      } catch {
        // Fall through to copy
      }
    }

    try {
      await navigator.clipboard.writeText(challengeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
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

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-orange-500/45 bg-gradient-to-r from-[#2B0D14]/95 via-[#180E22]/95 to-[#2A150B]/95 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-500/50 bg-orange-500/20 text-orange-400">
          <Flame className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-[#F8FAFC] sm:text-sm">
              {isAr
                ? `الرقم القياسي: ${bestScore} ${unitAr}`
                : `Personal Best: ${bestScore} ${unitEn}`}
            </p>
            {isNewBest && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                <Sparkles className="h-3 w-3" />
                <span>{isAr ? 'رقم ناري جديد!' : 'New Blaze Record!'}</span>
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-orange-300" dir="ltr">
            juzoorplay.com
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleShare()}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-4 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        {copied ? <Check className="h-4 w-4 shrink-0" /> : <Share2 className="h-4 w-4 shrink-0" />}
        <span>
          {copied
            ? isAr
              ? 'تم النسخ! تحدَّ أصدقاءك الآن'
              : 'Copied! Challenge Friends'
            : isAr
              ? 'شارك رقمك القياسي وتحدَّ أصدقاءك'
              : 'Share High Score & Challenge'}
        </span>
      </button>
    </div>
  );
}
