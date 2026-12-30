import {useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  ListFilter,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {getFlagshipLanguage} from '../../data/flagshipPacksBuilder';
import type {
  AcademyCefrLevel,
  AcademyLangId,
  AcademySpeechCode,
  SavedVocabEntry,
  VocabMasteryStatus,
} from '../../data/academyTypes';
import {
  loadVocabVault,
  removeVaultWord,
  saveManyWordsToVault,
  subscribeVaultChanges,
  updateVaultWordStatus,
} from '../../data/vocabVaultStore';
import {playErrorTone, playSuccessChime, stopSpeech} from '../../utils/academyAudio';
import type {Language} from '../../types';
import {GermanGenderBadge, GermanGenderLegend, GermanText} from './GermanText';
import {SpeakingCoachBar} from './SpeakingCoachBar';

interface VocabVaultViewProps {
  langId: AcademyLangId;
  speechCode: AcademySpeechCode;
  lang: Language;
  muted: boolean;
  onGainXp: (amount: number) => void;
  onNotify: (msg: string) => void;
}

const LANG_SPEECH_MAP: Record<AcademyLangId, AcademySpeechCode> = {
  de: 'de-DE',
  en: 'en-US',
  fr: 'fr-FR',
  es: 'es-ES',
  tr: 'tr-TR',
};

export function VocabVaultView({
  langId,
  speechCode,
  lang,
  muted,
  onGainXp,
  onNotify,
}: VocabVaultViewProps) {
  const isAr = lang === 'ar';
  const [entries, setEntries] = useState<SavedVocabEntry[]>(() => loadVocabVault());
  const [subMode, setSubMode] = useState<'flashcards' | 'list'>('flashcards');
  const [filterLang, setFilterLang] = useState<'current' | 'all'>('current');
  const [filterLevel, setFilterLevel] = useState<AcademyCefrLevel | 'ALL'>('ALL');
  const [filterStatus, setFilterStatus] = useState<VocabMasteryStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    return subscribeVaultChanges(() => {
      setEntries(loadVocabVault());
    });
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (filterLang === 'current' && e.langId !== langId) return false;
      if (filterLevel !== 'ALL' && e.cefr !== filterLevel) return false;
      if (filterStatus !== 'ALL' && e.status !== filterStatus) return false;
      if (q) {
        const hay = `${e.target} ${e.ar} ${e.en} ${e.phonetic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filterLang, langId, filterLevel, filterStatus, searchQuery]);

  useEffect(() => {
    setCardIdx(0);
    setFlipped(false);
  }, [filterLang, langId, filterLevel, filterStatus, searchQuery]);

  const langEntries = useMemo(
    () => entries.filter((e) => (filterLang === 'current' ? e.langId === langId : true)),
    [entries, filterLang, langId]
  );
  const masteredCount = langEntries.filter((e) => e.status === 'mastered').length;
  const reviewCount = langEntries.filter((e) => e.status === 'review').length;
  const masteryPct =
    langEntries.length > 0 ? Math.round((masteredCount / langEntries.length) * 100) : 0;

  const handleSeedStarterWords = () => {
    const pack = getFlagshipLanguage(langId);
    const starter = pack.stages.slice(0, 3);
    let totalAdded = 0;
    for (const st of starter) {
      totalAdded += saveManyWordsToVault(st.vocab, {
        langId,
        cefr: st.cefr,
        unitNumber: st.number,
        unitTitleAr: st.titleAr,
        unitTitleEn: st.titleEn,
      });
    }
    onNotify(
      isAr
        ? `تمت إضافة ${totalAdded} كلمة أساسية من المستوى A1 إلى خزنتك!`
        : `Added ${totalAdded} essential A1 words to your Vault!`
    );
  };

  const activeCard = filtered[cardIdx] ?? null;

  const handleRateCard = (status: VocabMasteryStatus) => {
    if (!activeCard) return;
    stopSpeech();
    updateVaultWordStatus(activeCard.id, status);
    if (status === 'mastered') {
      playSuccessChime(muted);
      onGainXp(10);
    } else {
      playErrorTone(muted);
    }
    setFlipped(false);
    if (cardIdx + 1 < filtered.length) {
      setCardIdx((i) => i + 1);
    } else {
      setCardIdx(0);
    }
  };

  return (
    <section className="space-y-5">
      {/* Top Stats & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700/50 bg-[#0B142C]/85 p-5">
        <div className="space-y-1">
          <h3 className="text-xl font-bold text-slate-100">
            {isAr ? 'خزنة الكلمات وبطاقات المراجعة 3D' : 'Smart Vocabulary Vault & 3D Flashcards'}
          </h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 tabular-nums">
            <span>
              {isAr ? `الإجمالي: ${langEntries.length}` : `Total: ${langEntries.length}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-300">
              {isAr ? `متقَنة: ${masteredCount}` : `Mastered: ${masteredCount}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">
              {isAr ? `للمراجعة: ${reviewCount}` : `Review: ${reviewCount}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-300">{masteryPct}%</span>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-700/60 bg-slate-950/80 p-1">
          <button
            type="button"
            onClick={() => setSubMode('flashcards')}
            className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              subMode === 'flashcards'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{isAr ? 'بطاقات 3D' : '3D Flashcards'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('list')}
            className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              subMode === 'list'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ListFilter className="h-3.5 w-3.5" />
            <span>{isAr ? 'قائمة الخزنة' : 'Vault List'}</span>
          </button>
        </div>
      </div>

      {/* Mastery Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
          style={{width: `${masteryPct}%`}}
        />
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'ابحث في كلماتك…' : 'Search your saved words…'}
            className="h-10 w-full rounded-xl border border-slate-700/60 bg-slate-950/80 ps-9 pe-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <select
          value={filterLang}
          onChange={(e) => setFilterLang(e.target.value as 'current' | 'all')}
          className="h-10 rounded-xl border border-slate-700/60 bg-slate-950/80 px-3 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
        >
          <option value="current">{isAr ? 'اللغة الحالية' : 'Current Language'}</option>
          <option value="all">{isAr ? 'كل اللغات' : 'All Languages'}</option>
        </select>

        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value as AcademyCefrLevel | 'ALL')}
          className="h-10 rounded-xl border border-slate-700/60 bg-slate-950/80 px-3 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
        >
          <option value="ALL">{isAr ? 'كل المستويات' : 'All Levels'}</option>
          <option value="A1">A1</option>
          <option value="A2">A2</option>
          <option value="B1">B1</option>
          <option value="B2">B2</option>
          <option value="C1">C1</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as VocabMasteryStatus | 'ALL')}
          className="h-10 rounded-xl border border-slate-700/60 bg-slate-950/80 px-3 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
        >
          <option value="ALL">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
          <option value="new">{isAr ? 'جديدة' : 'New'}</option>
          <option value="review">{isAr ? 'أعدها لاحقًا' : 'Review Later'}</option>
          <option value="mastered">{isAr ? 'متقَنة' : 'Mastered'}</option>
        </select>
      </div>

      {speechCode === 'de-DE' && <GermanGenderLegend lang={lang} />}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="space-y-4 rounded-2xl border border-slate-700/45 bg-[#0B142C]/75 p-10 text-center">
          <p className="text-sm font-semibold text-slate-200">
            {entries.length === 0
              ? isAr
                ? 'خزنتك فارغة حالياً — ابدأ دراسة أي وحدة أو قصة لتُحفظ الكلمات تلقائياً.'
                : 'Your vault is empty — study any unit or story to auto-save words.'
              : isAr
                ? 'لا توجد كلمات تطابق الفلتر الحالي.'
                : 'No words match your current filter.'}
          </p>
          <button
            type="button"
            onClick={handleSeedStarterWords}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-400 px-5 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            <span>{isAr ? 'تحميل 18 كلمة أساسية للبدء الفوري' : 'Load 18 Starter Words Now'}</span>
          </button>
        </div>
      ) : subMode === 'flashcards' && activeCard ? (
        <div className="mx-auto max-w-xl space-y-5">
          {/* Card counter */}
          <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>
              {isAr
                ? `بطاقة ${cardIdx + 1} من ${filtered.length}`
                : `Card ${cardIdx + 1} of ${filtered.length}`}
            </span>
            <span>
              {activeCard.cefr} ·{' '}
              {activeCard.status === 'mastered'
                ? isAr
                  ? 'متقَنة ✅'
                  : 'Mastered ✅'
                : activeCard.status === 'review'
                  ? isAr
                    ? 'للمراجعة 🔄'
                    : 'Review Later 🔄'
                  : isAr
                    ? 'جديدة'
                    : 'New'}
            </span>
          </div>

          {/* True 3D Flip Card */}
          <div className="vault-perspective">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className={`vault-card-inner relative min-h-[270px] cursor-pointer select-none ${
                flipped ? 'vault-card-flipped' : ''
              }`}
            >
              {/* Front Face */}
              <div className="vault-card-face absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-600/60 bg-gradient-to-br from-slate-900 via-[#0E1933] to-slate-950 p-6 text-center shadow-xl">
                {activeCard.gender && (
                  <GermanGenderBadge gender={activeCard.gender} lang={lang} />
                )}
                <p className="text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl" dir="ltr">
                  <GermanText
                    text={activeCard.target}
                    speechCode={LANG_SPEECH_MAP[activeCard.langId]}
                  />
                </p>
                <p className="text-xs text-slate-400">
                  {isAr ? 'اضغط على البطاقة لقلبها ورؤية المعنى' : 'Tap card to flip for meaning & example'}
                </p>
              </div>

              {/* Back Face */}
              <div className="vault-card-face vault-card-back absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#132042] to-[#091124] p-6 text-center shadow-xl">
                <p className="text-2xl font-bold text-amber-200">
                  {isAr ? activeCard.ar : activeCard.en}
                </p>
                <p className="text-xs font-medium text-sky-300">{activeCard.phonetic}</p>
                <div className="mt-2 space-y-1 border-t border-slate-700/60 pt-3 text-xs">
                  <p className="font-semibold text-slate-100" dir="ltr">
                    <GermanText
                      text={activeCard.exampleTarget}
                      speechCode={LANG_SPEECH_MAP[activeCard.langId]}
                    />
                  </p>
                  <p className="text-slate-400">
                    {isAr ? activeCard.exampleAr : activeCard.exampleEn}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Audio + Speaking Coach */}
          <div className="rounded-xl border border-slate-700/45 bg-slate-950/75 p-3.5">
            <SpeakingCoachBar
              targetText={activeCard.target}
              speechCode={LANG_SPEECH_MAP[activeCard.langId]}
              lang={lang}
              onScore={(sc) => {
                if (sc >= 80) onGainXp(8);
              }}
            />
          </div>

          {/* Mastery Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleRateCard('review')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-xs font-bold text-amber-200 transition-transform hover:bg-amber-500/25 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isAr ? 'أعدها لاحقًا 🔄' : 'Review Later 🔄'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleRateCard('mastered')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-emerald-400/55 bg-emerald-500/20 px-4 text-xs font-bold text-emerald-100 transition-transform hover:bg-emerald-500/30 active:scale-95"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isAr ? 'أعرفها ✅' : 'I Know It ✅'}</span>
            </button>
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i - 1 + filtered.length) % filtered.length);
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900 px-3 text-xs text-slate-300 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{isAr ? 'السابقة' : 'Prev'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % filtered.length);
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900 px-3 text-xs text-slate-300 hover:text-white"
            >
              <span>{isAr ? 'التالية' : 'Next'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Filterable Vault List */
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-700/45 bg-[#0B142C]/80 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-amber-300">{entry.cefr}</span>
                    {entry.gender && <GermanGenderBadge gender={entry.gender} lang={lang} />}
                  </div>
                  <p className="text-base font-bold text-slate-100" dir="ltr">
                    <GermanText
                      text={entry.target}
                      speechCode={LANG_SPEECH_MAP[entry.langId]}
                    />
                  </p>
                  <p className="text-xs text-slate-300">{isAr ? entry.ar : entry.en}</p>
                  <p className="text-[11px] text-slate-400">{entry.phonetic}</p>
                </div>

                <button
                  type="button"
                  aria-label={isAr ? 'حذف الكلمة' : 'Remove word'}
                  onClick={() => removeVaultWord(entry.id)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <SpeakingCoachBar
                targetText={entry.target}
                speechCode={LANG_SPEECH_MAP[entry.langId]}
                lang={lang}
                compact
              />

              <div className="flex items-center gap-2 border-t border-slate-800 pt-2.5">
                <button
                  type="button"
                  onClick={() => updateVaultWordStatus(entry.id, 'mastered')}
                  className={`inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold ${
                    entry.status === 'mastered'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-700/60 bg-slate-900 text-slate-300 hover:border-emerald-400/50'
                  }`}
                >
                  <span>{isAr ? 'أعرفها ✅' : 'Mastered ✅'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateVaultWordStatus(entry.id, 'review')}
                  className={`inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold ${
                    entry.status === 'review'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700/60 bg-slate-900 text-slate-300 hover:border-amber-400/50'
                  }`}
                >
                  <span>{isAr ? 'أعدها لاحقًا 🔄' : 'Review 🔄'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
