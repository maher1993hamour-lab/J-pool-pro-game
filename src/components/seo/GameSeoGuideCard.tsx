import {BookOpen, Gamepad2, Sparkles} from 'lucide-react';
import {getGameGuideById} from '../../seo/gameGuidesData';
import type {Language} from '../../types';

interface GameSeoGuideCardProps {
  gameId?: string | null;
  lang: Language;
  className?: string;
}

export function GameSeoGuideCard({gameId, lang, className = ''}: GameSeoGuideCardProps) {
  const guide = getGameGuideById(gameId);
  if (!guide) return null;

  const isAr = lang === 'ar';
  const title = isAr ? guide.titleAr : guide.titleEn;
  const about = isAr ? guide.aboutAr : guide.aboutEn;
  const controls = isAr ? guide.controlsAr : guide.controlsEn;
  const proTips = isAr ? guide.proTipsAr : guide.proTipsEn;

  return (
    <article
      aria-label={isAr ? `دليل لعبة ${title}` : `${title} Game Guide`}
      dir={isAr ? 'rtl' : 'ltr'}
      className={`juzoor-seo-guide-card rounded-2xl border border-[#F59E0B]/25 bg-[#151F32] p-5 text-slate-200 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.65)] sm:p-6 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/50 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#0B1120] text-[#F59E0B]">
            <BookOpen className="h-4 w-4" />
          </span>
          <h2 className="text-base font-extrabold tracking-tight text-[#F8FAFC] sm:text-lg">
            {isAr ? `دليل اللعبة الكامل: ${title}` : `${title} — Complete Player Guide`}
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-[#F59E0B]">
          {isAr ? 'مجاني أونلاين · بدون تحميل' : 'Free Online · No Download'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="space-y-2 rounded-xl border border-slate-700/45 bg-[#0B1120] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#F59E0B]">
            <BookOpen className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>{isAr ? 'عن اللعبة' : 'About the Game'}</span>
          </h3>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-[13px]">{about}</p>
        </section>

        <section className="space-y-2 rounded-xl border border-slate-700/45 bg-[#0B1120] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#38BDF8]">
            <Gamepad2 className="h-4 w-4 shrink-0 text-[#38BDF8]" />
            <span>{isAr ? 'طريقة اللعب والتحكم' : 'How to Play & Controls'}</span>
          </h3>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-[13px]">{controls}</p>
        </section>

        <section className="space-y-2 rounded-xl border border-slate-700/45 bg-[#0B1120] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#FBBF24]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>{isAr ? 'نصائح للمحترفين' : 'Pro Tips'}</span>
          </h3>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-[13px]">{proTips}</p>
        </section>
      </div>
    </article>
  );
}
