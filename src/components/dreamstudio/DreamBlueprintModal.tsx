import {useState} from 'react';
import {
  BookOpen,
  Briefcase,
  Compass,
  Heart,
  Home,
  Laptop,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type {Language} from '../../types';
import {
  DREAM_BLUEPRINTS,
  DREAM_CATEGORIES,
  instantiateDreamFromBlueprint,
} from './dreamBlueprints';
import type {DreamBlueprint} from './dreamBlueprints';
import {DREAM_THEME_STYLES} from './dreamTypes';
import type {
  DreamBoardItem,
  DreamCategoryId,
  DreamIconId,
  DreamThemeId,
} from './dreamTypes';

interface DreamBlueprintModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onCreateDream: (dream: DreamBoardItem) => void;
}

const ICON_OPTIONS: Array<{id: DreamIconId; icon: typeof Sparkles; labelAr: string; labelEn: string}> = [
  {id: 'sparkles', icon: Sparkles, labelAr: 'إلهام', labelEn: 'Spark'},
  {id: 'target', icon: Target, labelAr: 'هدف', labelEn: 'Target'},
  {id: 'home', icon: Home, labelAr: 'منزل', labelEn: 'Home'},
  {id: 'laptop', icon: Laptop, labelAr: 'رقمي', labelEn: 'Digital'},
  {id: 'book', icon: BookOpen, labelAr: 'تعلم', labelEn: 'Study'},
  {id: 'briefcase', icon: Briefcase, labelAr: 'عمل', labelEn: 'Career'},
  {id: 'heart', icon: Heart, labelAr: 'عادات', labelEn: 'Wellness'},
  {id: 'compass', icon: Compass, labelAr: 'مسار', labelEn: 'Compass'},
];

const THEME_OPTIONS: Array<{id: DreamThemeId; labelAr: string; labelEn: string; swatch: string}> = [
  {id: 'gold', labelAr: 'ذهبي', labelEn: 'Gold', swatch: 'bg-[#E6B35A]'},
  {id: 'sky', labelAr: 'سماوي', labelEn: 'Sky', swatch: 'bg-[#38BDF8]'},
  {id: 'emerald', labelAr: 'زمردي', labelEn: 'Emerald', swatch: 'bg-emerald-400'},
  {id: 'rose', labelAr: 'وردي', labelEn: 'Rose', swatch: 'bg-rose-400'},
  {id: 'violet', labelAr: 'بنفسجي', labelEn: 'Violet', swatch: 'bg-violet-400'},
];

export function renderDreamIcon(iconId: DreamIconId, className = 'h-4 w-4') {
  switch (iconId) {
    case 'home':
      return <Home className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'target':
      return <Target className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export function DreamBlueprintModal({
  open,
  lang,
  onClose,
  onCreateDream,
}: DreamBlueprintModalProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | DreamCategoryId>('all');
  const [search, setSearch] = useState('');
  const [selectedBlueprint, setSelectedBlueprint] = useState<DreamBlueprint>(DREAM_BLUEPRINTS[0]);

  // Customization fields
  const [customTitle, setCustomTitle] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [whyStarted, setWhyStarted] = useState('');
  const [theme, setTheme] = useState<DreamThemeId>('gold');
  const [icon, setIcon] = useState<DreamIconId>('sparkles');

  if (!open) return null;

  const filteredBlueprints = DREAM_BLUEPRINTS.filter((bp) => {
    const catOk = activeCategory === 'all' || bp.category === activeCategory;
    if (!catOk) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      bp.titleAr.toLowerCase().includes(q) ||
      bp.titleEn.toLowerCase().includes(q) ||
      bp.whyAr.toLowerCase().includes(q) ||
      bp.whyEn.toLowerCase().includes(q)
    );
  });

  const handleSelectBlueprint = (bp: DreamBlueprint) => {
    setSelectedBlueprint(bp);
    setTheme(bp.theme);
    setIcon(bp.icon);
    setCustomTitle('');
    setWhyStarted('');
  };

  const handleAddBlueprintDream = () => {
    const dream = instantiateDreamFromBlueprint(selectedBlueprint, lang, {
      title: customTitle.trim() || undefined,
      targetDate: targetDate.trim() || undefined,
      theme,
      icon,
      whyStarted: whyStarted.trim() || undefined,
    });
    onCreateDream(dream);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-700/60 bg-[#070D1F] shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-[#F8FAFC] sm:text-lg">
                {lang === 'ar' ? '25 مساراً جاهزاً مجاناً' : '25 Free Ready-Made Blueprints'}
              </h2>
              <p className="text-xs text-[#9FB0C9]">
                {lang === 'ar'
                  ? 'اختر مساراً منظماً من 4 مراحل وخصّصه لحياتك اليومية وعاداتك'
                  : 'Pick a 4-phase structured blueprint and customize it for your daily goals'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/60 text-[#9FB0C9] transition-colors hover:bg-[#152242] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-5">
          {/* Search & Category Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7084A3]" />
              <input
                type="search"
                dir="auto"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'ابحث في 25 مساراً مجانياً (منزل، لغة، دراسة، ميزانية، عادة)…'
                    : 'Search 25 free blueprints (home, podcast, study, morning routine)…'
                }
                className="h-10 w-full rounded-xl border border-slate-700/50 bg-[#0B142C] ps-10 pe-4 text-xs text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/65 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeCategory === 'all'
                    ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#7DD3FC]'
                    : 'border-slate-700/45 bg-[#0B142C]/70 text-[#9FB0C9] hover:text-[#F8FAFC]'
                }`}
              >
                {lang === 'ar' ? 'الكل (25)' : 'All (25)'}
              </button>
              {DREAM_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeCategory === cat.id
                      ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#7DD3FC]'
                      : 'border-slate-700/45 bg-[#0B142C]/70 text-[#9FB0C9] hover:text-[#F8FAFC]'
                  }`}
                >
                  {lang === 'ar' ? cat.labelAr : cat.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Blueprints Grid */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredBlueprints.map((bp) => {
              const isSelected = selectedBlueprint.id === bp.id;
              const st = DREAM_THEME_STYLES[bp.theme];
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => handleSelectBlueprint(bp)}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-start transition-all ${
                    isSelected
                      ? `${st.border} bg-gradient-to-br ${st.gradient} ring-2 ring-[#E6B35A]/60`
                      : 'border-slate-700/40 bg-[#0B142C]/75 hover:border-slate-600/70 hover:bg-[#152242]/50'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${st.badgeBg}`}
                  >
                    {renderDreamIcon(bp.icon, 'h-4 w-4')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-bold text-[#F8FAFC] sm:text-sm">
                      {lang === 'ar' ? bp.titleAr : bp.titleEn}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#9FB0C9]">
                      {lang === 'ar' ? bp.whyAr : bp.whyEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Shared Board Personalization Form */}
          <div className="space-y-4 rounded-xl border border-slate-700/45 bg-[#0B142C]/70 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#7DD3FC]">
              {lang === 'ar' ? 'تخصيص البطاقة الشخصية (اختياري)' : 'Personalize Dream Card (Optional)'}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#9FB0C9]">
                  {lang === 'ar' ? 'عنوان مخصص للحلم' : 'Custom Dream Title'}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? selectedBlueprint.titleAr
                      : selectedBlueprint.titleEn
                  }
                  className="h-10 w-full rounded-lg border border-slate-700/50 bg-[#070D1F] px-3 text-xs text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/65 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#9FB0C9]">
                  {lang === 'ar' ? 'تاريخ الإنجاز المستهدف' : 'Target Date (Optional)'}
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-700/50 bg-[#070D1F] px-3 text-xs text-[#F8FAFC] focus:border-[#38BDF8]/65 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#9FB0C9]">
                {lang === 'ar' ? 'لماذا بدأت؟ (رسالتك المحفزة)' : 'Why Started? (Your daily motivation)'}
              </label>
              <input
                type="text"
                dir="auto"
                value={whyStarted}
                onChange={(e) => setWhyStarted(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? selectedBlueprint.whyAr
                    : selectedBlueprint.whyEn
                }
                className="h-10 w-full rounded-lg border border-slate-700/50 bg-[#070D1F] px-3 text-xs text-[#F8FAFC] placeholder:text-[#7084A3] focus:border-[#38BDF8]/65 focus:outline-none"
              />
            </div>

            {/* Icon & Theme Selectors */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs text-[#9FB0C9]">
                  {lang === 'ar' ? 'الأيقونة' : 'Icon'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIcon(opt.id)}
                      className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                        icon === opt.id
                          ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-white'
                          : 'border-slate-700/50 bg-[#070D1F] text-[#9FB0C9] hover:text-white'
                      }`}
                    >
                      {renderDreamIcon(opt.id, 'h-3.5 w-3.5')}
                      <span>{lang === 'ar' ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs text-[#9FB0C9]">
                  {lang === 'ar' ? 'طابع اللون' : 'Color Theme'}
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                        theme === opt.id
                          ? 'border-white bg-slate-800 text-white shadow-md'
                          : 'border-slate-700/50 bg-[#070D1F] text-[#9FB0C9] hover:text-white'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${opt.swatch}`} />
                      <span>{lang === 'ar' ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800/80 bg-[#050914] px-5 py-3.5 sm:px-6">
          <p className="text-xs text-slate-400">
            {lang === 'ar'
              ? 'مجاني بالكامل · يُحفظ محلياً على جهازك مع سلسلة الالتزام والتذكيرات'
              : '100% Free · Saved locally on your device with habit streaks and reminders'}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-slate-700/60 px-4 text-xs font-semibold text-[#CBD5E1] transition-colors hover:bg-slate-800"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleAddBlueprintDream}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 text-xs font-bold text-[#070D1F] shadow-lg shadow-emerald-500/20 transition-transform hover:-translate-y-0.5"
            >
              <Compass className="h-4 w-4" />
              <span>
                {lang === 'ar' ? 'إضافة المسار إلى لوحة أحلامي' : 'Add Blueprint to My Dreams'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
