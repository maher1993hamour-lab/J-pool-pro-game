import {useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Flame,
  NotebookPen,
  Share2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type {Language} from '../../types';
import {computeDreamProgress, getTodayIsoDate} from './dreamTypes';
import type {DreamBoardItem} from './dreamTypes';

interface DreamAchievedModalProps {
  open: boolean;
  lang: Language;
  dream: DreamBoardItem | null;
  onClose: () => void;
}

const APP_SHARE_URL = 'https://juzoorplay.com';

export function DreamAchievedModal({open, lang, dream, onClose}: DreamAchievedModalProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!open || !dream) return null;

  const progress = computeDreamProgress(dream);
  const journalCount = dream.journalEntries?.length ?? 0;
  const achievedDate = dream.achievedAt || getTodayIsoDate();

  const shareText = isAr
    ? `🏆 حلم مُنجز 100%! أتممت حلمي "${dream.title}" على منصة JuzoorPlay!\n✅ ${progress.completed}/${progress.total} خطوة · 🔥 سلسلة التزام: ${dream.checkInStreak} يوم\n📅 تاريخ الإنجاز: ${achievedDate}\nابدأ حلمك الآن مجاناً: ${APP_SHARE_URL}`
    : `🏆 DREAM ACHIEVED 100%! I completed "${dream.title}" on JuzoorPlay!\n✅ ${progress.completed}/${progress.total} steps · 🔥 Streak: ${dream.checkInStreak} days\n📅 Completed: ${achievedDate}\nStart tracking your dream free: ${APP_SHARE_URL}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const area = document.createElement('textarea');
      area.value = shareText;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: isAr ? '🏆 حلم مُنجز!' : '🏆 Dream Achieved!',
          text: shareText,
          url: APP_SHARE_URL,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  const handleDownloadPng = () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, 1080, 1080);
      bg.addColorStop(0, '#1B1408');
      bg.addColorStop(0.45, '#0B142C');
      bg.addColorStop(1, '#072226');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1080);

      // Soft golden glow
      const glow = ctx.createRadialGradient(540, 290, 40, 540, 290, 420);
      glow.addColorStop(0, 'rgba(230, 179, 90, 0.32)');
      glow.addColorStop(1, 'rgba(230, 179, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1080, 1080);

      // Card border frame
      ctx.strokeStyle = 'rgba(230, 179, 90, 0.7)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(56, 56, 968, 968, 44);
      ctx.stroke();

      // Inner accent border
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(78, 78, 924, 924, 34);
      ctx.stroke();

      // Confetti dots
      const dots = [
        [160, 180, '#FDE68A'],
        [920, 200, '#34D399'],
        [220, 340, '#38BDF8'],
        [860, 330, '#F472B6'],
        [180, 760, '#E6B35A'],
        [900, 780, '#34D399'],
        [300, 150, '#C084FC'],
        [770, 160, '#FDE68A'],
      ] as const;
      dots.forEach(([x, y, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.textAlign = 'center';
      ctx.direction = isAr ? 'rtl' : 'ltr';

      // Trophy emoji & badge
      ctx.font = 'bold 110px sans-serif';
      ctx.fillText('🏆', 540, 240);

      ctx.fillStyle = '#F2CA7D';
      ctx.font = 'bold 34px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(isAr ? 'حلم مُنجز · 100%' : 'DREAM ACHIEVED · 100%', 540, 330);

      // Dream Title (wrapped)
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 54px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
      const titleWords = dream.title.split(' ');
      const lines: string[] = [];
      let line = '';
      for (const word of titleWords) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > 820 && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      lines.slice(0, 2).forEach((l, i) => {
        ctx.fillText(l, 540, 440 + i * 74);
      });

      // 100% progress bar
      const barY = lines.length > 1 ? 575 : 535;
      ctx.fillStyle = 'rgba(148,163,184,0.22)';
      ctx.beginPath();
      ctx.roundRect(220, barY, 640, 24, 12);
      ctx.fill();
      const barGrad = ctx.createLinearGradient(220, 0, 860, 0);
      barGrad.addColorStop(0, '#E6B35A');
      barGrad.addColorStop(1, '#34D399');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(220, barY, 640, 24, 12);
      ctx.fill();

      // Stats boxes
      const statsY = 660;
      const boxItems = [
        {
          value: `${progress.completed}/${progress.total}`,
          label: isAr ? 'خطوات منجزة' : 'Steps Done',
        },
        {
          value: `🔥 ${dream.checkInStreak}`,
          label: isAr ? 'أيام الالتزام' : 'Day Streak',
        },
        {
          value: `${journalCount}`,
          label: isAr ? 'تدوينات يومية' : 'Journal Notes',
        },
      ];

      boxItems.forEach((item, idx) => {
        const bx = 140 + idx * 270;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(230, 179, 90, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, statsY, 240, 140, 22);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 42px "IBM Plex Mono", sans-serif';
        ctx.fillText(item.value, bx + 120, statsY + 68);

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '500 22px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
        ctx.fillText(item.label, bx + 120, statsY + 112);
      });

      // Date & Footer Brand
      ctx.fillStyle = '#9FB0C9';
      ctx.font = '500 24px "IBM Plex Mono", sans-serif';
      ctx.fillText(achievedDate, 540, 880);

      ctx.fillStyle = '#E6B35A';
      ctx.font = 'bold 30px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';
      ctx.fillText('JuzoorPlay', 540, 945);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `juzoor-dream-achieved-${achievedDate}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      window.setTimeout(() => setDownloading(false), 600);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#E6B35A]/60 bg-gradient-to-b from-[#291F0B] via-[#0E1730] to-[#071F24] p-6 shadow-2xl ring-1 ring-white/10 sm:p-8">
        {/* Glow & Confetti Sparkles */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#E6B35A]/30 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-around opacity-85">
          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#FDE68A]" />
          <span className="h-2 w-2 animate-ping rounded-full bg-emerald-300" />
          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#38BDF8]" />
          <span className="h-2 w-2 animate-ping rounded-full bg-fuchsia-300" />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? 'إغلاق' : 'Close'}
          className="absolute top-4 end-4 rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative space-y-5 text-center">
          {/* Trophy Emblem */}
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-[#E6B35A] via-[#FDE68A] to-emerald-300 text-[#070D1F] shadow-xl shadow-[#E6B35A]/35">
            <Trophy className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6B35A]/50 bg-[#E6B35A]/15 px-3.5 py-1 text-xs font-extrabold text-[#FDE68A]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isAr ? '🏆 حلم مُنجز · 100%' : '🏆 Dream Achieved · 100%'}</span>
            </div>

            <h3 className="text-2xl font-extrabold text-white sm:text-3xl">
              {dream.title}
            </h3>

            <p className="text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
              {isAr
                ? 'مبروك من القلب! التزامك اليومي وخطواتك الصغيرة حوّلت هذا الحلم إلى إنجاز حقيقي 100%.'
                : 'Congratulations! Your daily consistency turned this dream into a real 100% achievement.'}
            </p>
          </div>

          {/* Achievement Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[#E6B35A]/30 bg-[#070D1F]/70 p-3">
              <div className="font-mono text-lg font-extrabold text-emerald-300">
                {progress.completed}/{progress.total}
              </div>
              <div className="text-[11px] text-[#9FB0C9]">
                {isAr ? 'خطوات مكتملة' : 'Steps Done'}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E6B35A]/30 bg-[#070D1F]/70 p-3">
              <div className="flex items-center justify-center gap-1 font-mono text-lg font-extrabold text-amber-300">
                <Flame className="h-4 w-4 text-orange-400" />
                <span>{dream.checkInStreak}</span>
              </div>
              <div className="text-[11px] text-[#9FB0C9]">
                {isAr ? 'سلسلة الالتزام' : 'Day Streak'}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E6B35A]/30 bg-[#070D1F]/70 p-3">
              <div className="flex items-center justify-center gap-1 font-mono text-lg font-extrabold text-[#7DD3FC]">
                <NotebookPen className="h-4 w-4" />
                <span>{journalCount}</span>
              </div>
              <div className="text-[11px] text-[#9FB0C9]">
                {isAr ? 'تدوينات اليوميات' : 'Journal Notes'}
              </div>
            </div>
          </div>

          <p className="font-mono text-[11px] text-[#9FB0C9]">
            {isAr ? `تاريخ الإنجاز: ${achievedDate}` : `Achieved on: ${achievedDate}`}
          </p>

          {/* Actions */}
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#E6B35A] to-[#FDE68A] px-4 text-sm font-extrabold text-[#070D1F] shadow-lg shadow-[#E6B35A]/25 transition hover:scale-[1.02] active:scale-[0.98]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                <span>
                  {copied
                    ? isAr
                      ? 'تم النسخ!'
                      : 'Copied!'
                    : isAr
                      ? 'شارك إنجازي'
                      : 'Share Card'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={downloading}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 px-4 text-sm font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-[0.98]"
              >
                <Download className="h-4 w-4" />
                <span>{isAr ? 'تحميل كصورة PNG' : 'Download PNG'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{isAr ? 'نسخ نص التهنئة والمشاركة' : 'Copy Achievement Message'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
