import {useState} from 'react';
import {Check, Share2, Sparkles, Trophy} from 'lucide-react';
import type {Language} from '../../types';

interface ArcadeShareBannerProps {
  lang: Language;
  gameTitleAr: string;
  gameTitleEn: string;
  score: number;
  bestScore: number;
  isNewBest?: boolean;
}

export function ArcadeShareBanner({
  lang,
  gameTitleAr,
  gameTitleEn,
  score,
  bestScore,
  isNewBest = false,
}: ArcadeShareBannerProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const displayScore = Math.max(score, bestScore);

  const shareMessage = isAr
    ? `حققت ${displayScore} نقطة في لعبة "${gameTitleAr}" بركن ألعاب الحركة على JuzoorPlay! هل يمكنك كسر رقمي القياسي؟\nhttps://juzoorplay.com`
    : `I scored ${displayScore} in "${gameTitleEn}" at JuzoorPlay Arcade! Can you beat my high score?\nhttps://juzoorplay.com`;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isAr ? 'رقمي القياسي — JuzoorPlay' : 'My High Score — JuzoorPlay Arcade',
          text: shareMessage,
        });
        return;
      } catch {
        // Fall through to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = shareMessage;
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
    <div className="flex flex-col gap-3 rounded-xl border border-[#E6B35A]/45 bg-gradient-to-r from-[#0F2347]/95 via-[#0B142C]/95 to-[#1E193E]/95 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6B35A]/45 bg-[#E6B35A]/15 text-[#E6B35A]">
          <Trophy className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-[#F8FAFC] sm:text-sm">
              {isAr
                ? `الرقم القياسي: ${bestScore} نقطة`
                : `Personal Best: ${bestScore} pts`}
            </p>
            {isNewBest && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <Sparkles className="h-3 w-3" />
                <span>{isAr ? 'رقم جديد!' : 'New Record!'}</span>
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-[#7DD3FC]" dir="ltr">
            juzoorplay.com
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleShare()}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#E6B35A] to-[#F2CA7D] px-4 text-xs font-bold text-[#070D1F] shadow-md shadow-[#E6B35A]/15 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B35A]"
      >
        {copied ? <Check className="h-4 w-4 shrink-0" /> : <Share2 className="h-4 w-4 shrink-0" />}
        <span>
          {copied
            ? isAr
              ? 'تم نسخ التحدي!'
              : 'Challenge Copied!'
            : isAr
              ? 'شارك رقمك القياسي'
              : 'Share High Score'}
        </span>
      </button>
    </div>
  );
}
