import {ShieldCheck, Sparkles} from 'lucide-react';
import type {Language} from '../../types';

interface BrandCopyrightFooterProps {
  lang: Language;
}

export function BrandCopyrightFooter({lang}: BrandCopyrightFooterProps) {
  const isAr = lang === 'ar';

  return (
    <footer className="mt-8 rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-center backdrop-blur-md">
      <div className="flex flex-col items-center justify-center gap-2 text-xs text-slate-400 sm:flex-row sm:justify-between sm:text-start">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span className="font-semibold text-slate-300">
            © 2026 JuzoorPlay — جميع الحقوق محفوظة / All Rights Reserved
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <a
            href="https://juzoorplay.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-semibold text-amber-400 transition hover:text-amber-300 hover:underline"
          >
            <Sparkles className="h-3 w-3" />
            <span>juzoorplay.com</span>
          </a>
          <span>·</span>
          <span>{isAr ? '100% بدون استهلاك رصيد' : '100% Free · 0 API Credits'}</span>
        </div>
      </div>
    </footer>
  );
}
