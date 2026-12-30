import {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  PartyPopper,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import type {Language} from '../../types';
import {getTierForLevel, TOTAL_CAMPAIGN_LEVELS} from './campaignTypes';

interface VictoryCelebrationModalProps {
  isOpen: boolean;
  lang: Language;
  gameTitle: string;
  mode: 'campaign' | 'endless';
  level?: number;
  scoreText?: string;
  isNewRecord?: boolean;
  stars?: number;
  onNextLevel?: () => void;
  onReplay: () => void;
  onClose: () => void;
}

export function VictoryCelebrationModal({
  isOpen,
  lang,
  gameTitle,
  mode,
  level = 1,
  scoreText = '',
  isNewRecord = false,
  stars = 3,
  onNextLevel,
  onReplay,
  onClose,
}: VictoryCelebrationModalProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const tier = getTierForLevel(level);
  const isFinalLevel = mode === 'campaign' && level >= TOTAL_CAMPAIGN_LEVELS;
  const clampedStars = Math.max(1, Math.min(3, stars));

  const handleShare = async () => {
    const shareUrl = 'https://juzoorplay.com';
    const text =
      mode === 'campaign'
        ? isFinalLevel
          ? isAr
            ? `👑 أسطورة JuzoorPlay! أنهيت جميع مراحل الـ 150 في لعبة "${gameTitle}" على منصة JuzoorPlay! هل يجرؤ أحد على التحدي؟\n${shareUrl}`
            : `👑 JuzoorPlay Legend! I conquered ALL 150 levels in "${gameTitle}" on JuzoorPlay! Who dares to challenge me?\n${shareUrl}`
          : isAr
          ? `🏆 فزت واجتزت المرحلة ${level} من أصل 150 في لعبة "${gameTitle}" على منصة JuzoorPlay! هل تستطيع التفوق عليّ؟\n${shareUrl}`
          : `🏆 I just conquered Level ${level}/150 in "${gameTitle}" on JuzoorPlay! Can you beat my streak?\n${shareUrl}`
        : isAr
        ? `🔥 حققت ${scoreText} في لعبة "${gameTitle}" على منصة JuzoorPlay! أتحداك أن تكسر رقمي!\n${shareUrl}`
        : `🔥 I just scored ${scoreText} in "${gameTitle}" on JuzoorPlay! I challenge you to beat my score!\n${shareUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: gameTitle,
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0B1120]/90 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#1E293B] bg-[#151F32] p-6 shadow-2xl sm:p-7">
        {/* Glow & Confetti Sparkles */}
        <div
          className={`pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full blur-3xl ${
            isFinalLevel ? 'bg-[#F59E0B]/30' : 'bg-amber-500/20'
          }`}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around opacity-80">
          <span className="h-2 w-2 rounded-full bg-amber-300 animate-bounce" />
          <span className="h-2 w-2 rounded-full bg-cyan-300 animate-ping" />
          <span className="h-2 w-2 rounded-full bg-[#F59E0B] animate-bounce" />
          <span className="h-2 w-2 rounded-full bg-emerald-300 animate-ping" />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? 'إغلاق' : 'Close'}
          className="absolute top-4 left-4 rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative space-y-4 text-center">
          {/* Trophy / Crown Icon */}
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-[#0B1120] shadow-lg ${
              isFinalLevel
                ? 'bg-[#F59E0B] shadow-amber-500/40'
                : 'bg-gradient-to-tr from-[#F59E0B] to-yellow-300 shadow-amber-500/30'
            }`}
          >
            {isFinalLevel ? (
              <Crown className="h-9 w-9 animate-bounce" />
            ) : mode === 'campaign' ? (
              <PartyPopper className="h-9 w-9 animate-bounce" />
            ) : isNewRecord ? (
              <Trophy className="h-9 w-9 animate-pulse" />
            ) : (
              <Sparkles className="h-9 w-9" />
            )}
          </div>

          {/* Stars Earned in Campaign */}
          {mode === 'campaign' && (
            <div className="flex items-center justify-center gap-1.5">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`h-6 w-6 transition-transform ${
                    idx <= clampedStars
                      ? 'fill-amber-400 text-amber-300 scale-110 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Heading & Badge */}
          <div>
            {isFinalLevel ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/60 bg-[#F59E0B]/20 px-3.5 py-1 text-xs font-extrabold text-amber-200">
                <Crown className="h-3.5 w-3.5 text-amber-300" />
                <span>{isAr ? '👑 أسطورة JuzoorPlay' : '👑 JuzoorPlay Legend'}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                <span>{tier.badge}</span>
                <span>{isAr ? tier.rankAr : tier.rankEn}</span>
              </div>
            )}

            <h3 className="mt-2.5 text-xl font-extrabold text-white sm:text-2xl">
              {mode === 'campaign'
                ? isFinalLevel
                  ? isAr
                    ? '👑 مبروك! ختمت جميع المراحل (150 / 150)!'
                    : '👑 Grand Champion! All 150 Levels Cleared!'
                  : isAr
                  ? `أحسنت! أكملت المرحلة ${level} / 150 🎉`
                  : `Awesome! Cleared Level ${level} / 150 🎉`
                : isNewRecord
                ? isAr
                  ? 'رقم قياسي جديد خارق! 🔥'
                  : 'New Personal Best! 🔥'
                : isAr
                ? 'جولة رائعة ومحاولة قوية! ⚡'
                : 'Great Run! ⚡'}
            </h3>

            <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
              {mode === 'campaign'
                ? isFinalLevel
                  ? isAr
                    ? 'لقد حطمت الرقم الأسطوري وحصلت على وسام التاج الذهبي الدائم «👑 أسطورة JuzoorPlay»!'
                    : 'You earned the permanent golden crown badge "👑 JuzoorPlay Legend"!'
                  : isAr
                  ? `المرحلة ${level + 1} جاهزة الآن بخريطة أكبر وتحدٍ أقوى!`
                  : `Level ${level + 1} is unlocked with a bigger arena and fresh challenge!`
                : isAr
                ? `النتيجة المسجلة: ${scoreText}`
                : `Score Achieved: ${scoreText}`}
            </p>
          </div>

          {/* Primary Actions: Side-by-side Next Level & Replay Stage */}
          <div className="space-y-2.5 pt-2">
            <div
              className={`grid gap-2.5 ${
                mode === 'campaign' && !isFinalLevel && onNextLevel
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {mode === 'campaign' && !isFinalLevel && onNextLevel && (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>{isAr ? 'المرحلة التالية' : 'Next Level'}</span>
                  {isAr ? (
                    <ArrowLeft className="h-4 w-4" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-slate-800/90 px-4 py-3 text-sm font-bold text-slate-100 transition-all hover:bg-slate-700 hover:text-white active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'إعادة المرحلة' : 'Replay Stage'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-300 transition-all hover:bg-emerald-500/25"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>{isAr ? 'تم نسخ رابط التحدي!' : 'Challenge Link Copied!'}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>
                    {isAr
                      ? 'شارك إنجازك وتحدَّ أصدقاءك'
                      : 'Share Score & Challenge Friends'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
