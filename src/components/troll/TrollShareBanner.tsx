import {useState} from 'react';
import {Check, Share2, Skull, Trophy} from 'lucide-react';
import type {Language} from '../../types';

interface TrollShareBannerProps {
  lang: Language;
  gameTitleAr: string;
  gameTitleEn: string;
  fails: number;
  wins: number;
  taunt: string;
}

export function TrollShareBanner({
  lang,
  gameTitleAr,
  gameTitleEn,
  fails,
  wins,
  taunt,
}: TrollShareBannerProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const challengeText = isAr
    ? `خسرت ${fails} مرة في لعبة "${gameTitleAr}" المستفزة على JuzoorPlay (فوز: ${wins})! 😂🔥 تقدر تفوز بدون ما تتعصب؟\nhttps://juzoorplay.com`
    : `I failed ${fails} times in "${gameTitleEn}" at JuzoorPlay Troll Zone (Wins: ${wins})! 😂🔥 Think you won't rage quit?\nhttps://juzoorplay.com`;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: isAr ? 'تحدي الأعصاب — JuzoorPlay' : 'Troll & Rage Challenge — JuzoorPlay',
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
    <div className="flex flex-col gap-3 rounded-xl border border-fuchsia-500/45 bg-gradient-to-r from-[#240B29]/95 via-[#170C2A]/95 to-[#2D0E1B]/95 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/50 bg-rose-500/20 text-rose-300">
          <Skull className="h-5 w-5" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold sm:text-sm">
            <span className="text-rose-300">
              {isAr ? `عدد مرات الخسارة: ${fails}` : `Fail Counter: ${fails}`}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>{isAr ? `فوز: ${wins}` : `Wins: ${wins}`}</span>
            </span>
          </div>
          <p className="truncate text-xs font-medium text-amber-300">{taunt}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleShare()}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-fuchsia-500 to-rose-500 px-4 text-xs font-bold text-white shadow-md shadow-fuchsia-500/20 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
      >
        {copied ? <Check className="h-4 w-4 shrink-0" /> : <Share2 className="h-4 w-4 shrink-0" />}
        <span>
          {copied
            ? isAr
              ? 'تم نسخ تحدي الخسائر!'
              : 'Fail Score Copied!'
            : isAr
              ? 'شارك عدد خساراتك وتحدَّ أصدقاءك'
              : 'Share Fail Score'}
        </span>
      </button>
    </div>
  );
}
