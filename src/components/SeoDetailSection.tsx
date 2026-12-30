import {ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, Sparkles} from 'lucide-react';
import type {Language} from '../types';
import {formatFreeGamesBadge, formatGamesCount, games} from '../data/gamesRegistry';
import {SEO_BY_PATH, SEO_PAGES, type SeoPageEntry} from '../seo/seoCatalog';

interface SeoDetailSectionProps {
  pagePath: string;
  lang: Language;
  onNavigatePath?: (path: string) => void;
  showDirectory?: boolean;
}

export function SeoDetailSection({
  pagePath,
  lang,
  onNavigatePath,
  showDirectory = false,
}: SeoDetailSectionProps) {
  const isAr = lang === 'ar';
  const entry = SEO_BY_PATH.get(pagePath);
  if (!entry) return null;

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const related = entry.relatedPaths
    .map((p) => SEO_BY_PATH.get(p))
    .filter((item): item is SeoPageEntry => Boolean(item));
  const features = isAr ? entry.featuresAr : entry.featuresEn;
  const howTo = isAr ? entry.howToPlayAr : entry.howToPlayEn;
  const faqs = isAr ? entry.faqAr : entry.faqEn;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigatePath) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  const gamesList = showDirectory ? SEO_PAGES.filter((p) => p.section === 'game') : [];
  const langsList = showDirectory ? SEO_PAGES.filter((p) => p.section === 'language') : [];

  return (
    <section
      aria-label={isAr ? `دليل ${entry.nameAr}` : `${entry.nameEn} Guide`}
      className="mt-6 rounded-2xl border border-slate-700/45 bg-[#151F32] p-4 text-slate-300 sm:p-6"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#F59E0B] sm:text-base">
            <Sparkles className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>
              {showDirectory
                ? isAr
                  ? 'عن منصة JuzoorPlay'
                  : 'About JuzoorPlay (JuzoorPlay)'
                : isAr
                  ? `حول ${entry.nameAr}`
                  : `About ${entry.nameEn}`}
            </span>
          </h2>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            {isAr ? entry.descriptionAr : entry.descriptionEn}
          </p>
          {showDirectory && (
            <p className="text-xs leading-relaxed text-slate-400 sm:text-[13px]">
              {isAr
                ? `صُممت منصة JuzoorPlay لتمنحك تجربة سريعة ومباشرة على الهاتف والكمبيوتر بدون تحميل أي تطبيق. تضم ${formatFreeGamesBadge(games.length, 'ar')} وألعاب أونلاين مثل الشطرنج الملكي 3D والبلياردو 8-Ball وسباق الدريفت 3D والبرج الحلزوني، بالإضافة إلى أكاديمية مجانية لتعلّم 5 لغات عالمية، وبوابة حقق حلمك لتنظيم أهدافك وعاداتك اليومية مجاناً بالكامل.`
                : `Built for instant mobile and desktop play with zero downloads, JuzoorPlay combines ${games.length} free browser and online games with a free 5-language academy and Dream Studio daily habit & goal planning.`}
            </p>
          )}
        </div>

        <div className={`grid gap-4 ${howTo && howTo.length > 0 ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
          {howTo && howTo.length > 0 && (
            <div className="space-y-2 rounded-xl border border-slate-700/45 bg-[#0B1120] p-3.5">
              <h3 className="text-xs font-bold text-[#38BDF8]">
                {isAr ? 'طريقة اللعب' : 'How to Play'}
              </h3>
              <ol className="list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-slate-300">
                {howTo.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-slate-700/45 bg-[#0B1120] p-3.5">
            <h3 className="text-xs font-bold text-[#F59E0B]">
              {isAr ? 'أبرز المميزات' : 'Key Features'}
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
              {features.map((feat, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {faqs && faqs.length > 0 && (
          <div className="space-y-2 rounded-xl border border-slate-700/45 bg-[#0B1120] p-3.5">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#F59E0B]">
              <HelpCircle className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>{isAr ? 'أسئلة شائعة' : 'FAQ'}</span>
            </h3>
            <div className="space-y-2.5">
              {faqs.map((faq, i) => (
                <div key={i} className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-slate-100">{faq.q}</h4>
                  <p className="text-xs leading-relaxed text-slate-400">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {related.length > 0 && !showDirectory && (
          <nav
            aria-label={isAr ? 'روابط ذات صلة' : 'Related pages'}
            className="flex flex-wrap items-center gap-2 pt-1"
          >
            <span className="text-[11px] font-semibold text-slate-400">
              {isAr ? 'استكشف أيضاً:' : 'Explore next:'}
            </span>
            {related.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/60 bg-[#0B1120] px-2.5 py-1 text-[11px] font-medium text-[#38BDF8] transition-colors hover:border-[#F59E0B]/50 hover:text-[#FBBF24]"
              >
                <span>{isAr ? item.nameAr : item.nameEn}</span>
                <ArrowIcon className="h-3 w-3 shrink-0 opacity-70" />
              </a>
            ))}
          </nav>
        )}

        {showDirectory && (
          <nav
            aria-label={isAr ? 'فهرس أقسام JuzoorPlay' : 'JuzoorPlay Full Directory'}
            className="grid gap-4 border-t border-slate-800/80 pt-4 text-xs sm:grid-cols-3"
          >
            <div className="space-y-2">
              <h3 className="font-bold text-cyan-300">
                <a
                  href="/games"
                  onClick={(e) => handleLinkClick(e, '/games')}
                  className="hover:text-amber-200"
                >
                  {isAr
                    ? `الألعاب المجانية (${formatGamesCount(games.length, 'ar')})`
                    : `Free Browser Games (${games.length})`}
                </a>
              </h3>
              <ul className="space-y-1 text-[11px] text-slate-400">
                {gamesList.map((g) => (
                  <li key={g.path}>
                    <a
                      href={g.path}
                      onClick={(e) => handleLinkClick(e, g.path)}
                      className="hover:text-slate-100 hover:underline"
                    >
                      {isAr ? g.nameAr : g.nameEn}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-bold text-emerald-300">
                  <a
                    href="/languages"
                    onClick={(e) => handleLinkClick(e, '/languages')}
                    className="hover:text-amber-200"
                  >
                    {isAr ? 'أكاديمية اللغات المجانية (5)' : 'Language Academy (5)'}
                  </a>
                </h3>
                <ul className="space-y-1 text-[11px] text-slate-400">
                  {langsList.map((l) => (
                    <li key={l.path}>
                      <a
                        href={l.path}
                        onClick={(e) => handleLinkClick(e, l.path)}
                        className="hover:text-slate-100 hover:underline"
                      >
                        {isAr ? l.nameAr : l.nameEn}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-bold text-amber-300">
                  <a
                    href="/dreams"
                    onClick={(e) => handleLinkClick(e, '/dreams')}
                    className="hover:text-amber-200"
                  >
                    {isAr ? 'بوابة حقق حلمك' : 'Dream & Goal Studio'}
                  </a>
                </h3>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  <a
                    href="/arena"
                    onClick={(e) => handleLinkClick(e, '/arena')}
                    className="text-sky-300 hover:underline"
                  >
                    {isAr ? 'دخول الساحة الكبرى أونلاين' : 'Enter Pro Online Arena'}
                  </a>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-amber-300">
                <a
                  href="/dreams"
                  onClick={(e) => handleLinkClick(e, '/dreams')}
                  className="hover:text-amber-200"
                >
                  {isAr ? 'حقق حلمك · استوديو الأهداف والعادات' : 'Dream & Habit Studio'}
                </a>
              </h3>
              <p className="text-[11px] leading-relaxed text-slate-400">
                {isAr
                  ? 'خطط لأهدافك ومشاريعك الشخصية وتابع سلاسل الإنجاز والتذكيرات اليومية مجاناً بالكامل دون أي رصيد.'
                  : 'Track multiple personal goals with progress rings, 7-day habit streaks, and daily reminders — 100% free.'}
              </p>
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
