import {Mail} from 'lucide-react';
import type {Language} from '../../types';
import {BrandMark, BrandWordmark} from '../BrandMark';
import {LEGAL_CONTENT, SUPPORT_EMAIL, type LegalPageId} from './legalContent';

interface SiteFooterProps {
  lang: Language;
  onOpenPage: (page: LegalPageId) => void;
}

const FOOTER_LINKS: LegalPageId[] = ['about', 'contact', 'terms', 'privacy'];

export function SiteFooter({lang, onOpenPage}: SiteFooterProps) {
  const isAr = lang === 'ar';
  const labels = LEGAL_CONTENT[lang];

  return (
    <footer
      data-site-footer="true"
      dir={isAr ? 'rtl' : 'ltr'}
      className="mt-8 w-full border-t border-slate-800/80 bg-[#0B1120] px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] text-slate-300 sm:px-8"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <BrandMark className="h-5 w-5 shrink-0" />
            <BrandWordmark sizeClass="text-sm" />
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-slate-400">
              {isAr
                ? 'منصة ألعاب مجانية فورية بدون تحميل · تعليم اللغات'
                : 'Instant Free Browser Games · Language Academy'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
            <span>
              © {new Date().getFullYear()} JuzoorPlay.{' '}
              {isAr ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
            </span>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              dir="ltr"
              className="inline-flex items-center gap-1 font-medium text-[#F59E0B] transition-colors hover:text-[#FBBF24] hover:underline"
            >
              <Mail className="h-3 w-3 shrink-0" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
          </div>
        </div>

        <nav
          aria-label={isAr ? 'الروابط القانونية ومعلومات المنصة' : 'Legal and platform links'}
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          {FOOTER_LINKS.map((pageId) => (
            <button
              key={pageId}
              type="button"
              onClick={() => onOpenPage(pageId)}
              className="whitespace-nowrap py-1 text-xs font-semibold text-slate-300 transition-colors hover:text-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              {labels[pageId].navLabel}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}
