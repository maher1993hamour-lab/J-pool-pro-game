import {GERMAN_GENDER_STYLES, tokenizeGermanWithGender} from '../../data/academyGrammar';
import type {AcademySpeechCode, GermanGender} from '../../data/academyTypes';
import type {Language} from '../../types';

interface GermanTextProps {
  text: string;
  speechCode: AcademySpeechCode;
  className?: string;
}

/**
 * Automatically color-codes German articles and nouns inline:
 * der (Blue) · die (Pink/Red) · das (Green).
 * Non-German phrases render cleanly as plain text.
 */
export function GermanText({text, speechCode, className = ''}: GermanTextProps) {
  if (speechCode !== 'de-DE') {
    return <span className={className}>{text}</span>;
  }

  const tokens = tokenizeGermanWithGender(text);
  return (
    <span className={className} dir="ltr">
      {tokens.map((tok, idx) => {
        if (!tok.gender) {
          return <span key={idx}>{tok.text}</span>;
        }
        return (
          <span key={idx} className={GERMAN_GENDER_STYLES[tok.gender].textClass}>
            {tok.text}
          </span>
        );
      })}
    </span>
  );
}

export function GermanGenderBadge({
  gender,
  lang,
}: {
  gender: GermanGender;
  lang: Language;
}) {
  const style = GERMAN_GENDER_STYLES[gender];
  return (
    <span className={`text-[11px] font-semibold ${style.textClass}`}>
      {lang === 'ar' ? style.labelAr : style.labelEn}
    </span>
  );
}

export function GermanGenderLegend({lang}: {lang: Language}) {
  const isAr = lang === 'ar';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
      <span className="font-medium text-slate-400">
        {isAr ? 'تلوين جنس الاسم الألماني:' : 'German noun colors:'}
      </span>
      <span className="font-semibold text-sky-300">
        {isAr ? 'der · مذكر' : 'der · Masculine'}
      </span>
      <span aria-hidden="true" className="text-slate-600">
        /
      </span>
      <span className="font-semibold text-rose-300">
        {isAr ? 'die · مؤنث وجمع' : 'die · Feminine / Plural'}
      </span>
      <span aria-hidden="true" className="text-slate-600">
        /
      </span>
      <span className="font-semibold text-emerald-300">
        {isAr ? 'das · محايد' : 'das · Neuter'}
      </span>
    </div>
  );
}
