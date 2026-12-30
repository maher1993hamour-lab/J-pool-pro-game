import {useEffect, useRef, useState} from 'react';
import {Check, Copy, Download, Flame, Share2, Sparkles, Trophy, X} from 'lucide-react';
import type {AcademyLanguagePack} from '../../data/languageAcademyData';
import type {Language} from '../../types';

interface AchievementCardModalProps {
  open: boolean;
  lang: Language;
  pack: AcademyLanguagePack;
  xp: number;
  level: number;
  streak: number;
  completedStages: number;
  blitzHighScore: number;
  onClose: () => void;
}

export function AchievementCardModal({
  open,
  lang,
  pack,
  xp,
  level,
  streak,
  completedStages,
  blitzHighScore,
  onClose,
}: AchievementCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 960;
    const h = 540;
    canvas.width = w;
    canvas.height = h;

    // Background deep navy gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#070D1F');
    bg.addColorStop(0.5, '#0F1A36');
    bg.addColorStop(1, '#102447');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle accent radial glows
    const g1 = ctx.createRadialGradient(180, 120, 10, 180, 120, 260);
    g1.addColorStop(0, 'rgba(230, 179, 90, 0.28)');
    g1.addColorStop(1, 'rgba(230, 179, 90, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(780, 420, 10, 780, 420, 280);
    g2.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
    g2.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    // Outer hairline frame
    ctx.strokeStyle = 'rgba(230, 179, 90, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(24, 24, w - 48, h - 48, 28);
    ctx.stroke();

    // Brand top label
    ctx.fillStyle = '#E6B35A';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('JuzoorPlay', 64, 86);

    ctx.fillStyle = '#7DD3FC';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Free Language Academy  ·  4 Languages', w - 64, 86);

    // Main title & flag
    ctx.textAlign = 'center';
    ctx.font = '68px system-ui, -apple-system, sans-serif';
    ctx.fillText(pack.flag, w / 2, 182);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isAr
        ? `إنجاز ${pack.nameAr} — المستوى ${level}`
        : `${pack.nameEn} Explorer — Level ${level}`,
      w / 2,
      244
    );

    ctx.fillStyle = '#9FB0C9';
    ctx.font = '500 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      isAr
        ? '4 لغات مجانية 100% للأبد داخل منصة JuzoorPlay'
        : '4 Languages 100% Free Forever inside JuzoorPlay',
      w / 2,
      284
    );

    // 4 Stat boxes
    const totalStages = pack.stages.length || 15;
    const stats = [
      {label: isAr ? 'مجموع النقاط' : 'TOTAL XP', value: `${xp}`, color: '#E6B35A'},
      {label: isAr ? 'السلسلة اليومية' : 'DAY STREAK', value: `${streak} 🔥`, color: '#FB923C'},
      {label: isAr ? 'المراحل المكتملة' : 'STAGES', value: `${completedStages} / ${totalStages}`, color: '#10B981'},
      {label: isAr ? 'أعلى سكور بليتز' : '60S BLITZ', value: `${blitzHighScore}`, color: '#38BDF8'},
    ];

    const boxW = 192;
    const gap = 20;
    const totalW = stats.length * boxW + (stats.length - 1) * gap;
    const startX = (w - totalW) / 2;

    stats.forEach((stat, i) => {
      const x = startX + i * (boxW + gap);
      const y = 330;
      ctx.fillStyle = 'rgba(11, 20, 44, 0.9)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, 118, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = stat.color;
      ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stat.value, x + boxW / 2, y + 60);

      ctx.fillStyle = '#9FB0C9';
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.fillText(stat.label, x + boxW / 2, y + 92);
    });

    // Footer tagline
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '500 16px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Everything You Need in One Place  ·  كل ما تريده في مكان واحد .. ذكاءٌ يخدمك، ومعرفةٌ تُلهمك',
      w / 2,
      490
    );
  }, [open, pack, xp, level, streak, completedStages, blitzHighScore, isAr]);

  if (!open) return null;

  const totalStages = pack.stages.length || 15;
  const shareText = isAr
    ? `حققت المستوى ${level} (${xp} XP) في تعلم ${pack.nameAr} ${pack.flag} على أكاديمية اللغات المجانية في JuzoorPlay! سلسلة ${streak} يوم 🔥 | المراحل ${completedStages}/${totalStages} | تحدي الـ 60 ثانية: ${blitzHighScore}`
    : `I reached Level ${level} (${xp} XP) learning ${pack.nameEn} ${pack.flag} on JuzoorPlay Free Language Academy! ${streak}-day streak 🔥 | Stages ${completedStages}/${totalStages} | 60s Blitz Best: ${blitzHighScore}`;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `juzoor-academy-${pack.id}-lvl${level}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      // Ignore download restriction
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: isAr ? 'بطاقة إنجاز أكاديمية JuzoorPlay' : 'JuzoorPlay Language Academy Achievement',
          text: shareText,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-soft-reveal relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E6B35A]/45 bg-[#0B142C] p-5 shadow-2xl shadow-black/60 sm:p-6">
        <button
          type="button"
          aria-label={isAr ? 'إغلاق' : 'Close'}
          onClick={onClose}
          className="absolute end-4 top-4 rounded-lg p-1.5 text-[#9FB0C9] hover:bg-[#152242] hover:text-[#F8FAFC]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6B35A]/40 bg-[#E6B35A]/12 text-[#E6B35A]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 id="achievement-modal-title" className="text-lg font-semibold text-[#F8FAFC]">
              {isAr ? 'بطاقة إنجازك القابلة للمشاركة' : 'Shareable Achievement Card'}
            </h2>
            <p className="text-xs text-[#9FB0C9]">
              {isAr
                ? 'حمّل البطاقة كصورة PNG أو شارك تقدمك مع أصدقائك.'
                : 'Download as a crisp PNG or share your progress with friends.'}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-700/45 bg-[#070D1F]">
          <canvas ref={canvasRef} className="block h-auto w-full" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-[#E6B35A]" />
              <span className="font-mono tabular-nums">{xp} XP</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span className="font-mono tabular-nums">{streak}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#38BDF8]/45 bg-[#152242] px-4 text-xs font-semibold text-[#7DD3FC] transition-colors hover:bg-[#1E2F56]"
            >
              {copied ? <Check className="h-4 w-4" /> : typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? <Share2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>
                {copied
                  ? isAr
                    ? 'تم نسخ النص'
                    : 'Copied!'
                  : isAr
                    ? 'مشاركة الإنجاز'
                    : 'Share Text'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E6B35A] px-4 text-xs font-semibold text-[#070D1F] transition-colors hover:bg-[#F2CA7D]"
            >
              <Download className="h-4 w-4" />
              <span>{isAr ? 'تحميل البطاقة PNG' : 'Download PNG'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
