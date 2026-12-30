import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Compass,
  Crown,
  Gamepad2,
  GraduationCap,
  Search,
  Sparkles,
  Spade,
  X,
  Zap,
} from 'lucide-react';
import type {Language, WorkspaceView} from '../../types.ts';
import {games, isBetaGame} from '../../data/gamesRegistry.ts';

interface QuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onLaunchGame: (zone: WorkspaceView, gameId: string) => void;
  onNavigateView: (view: WorkspaceView) => void;
}

type SearchCategory = 'all' | 'strategy' | 'action' | 'cards' | 'portals';

interface SearchItem {
  id: string;
  type: 'game' | 'portal';
  zone: WorkspaceView;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  category: SearchCategory;
  isHot?: boolean;
}

export function QuickSearchModal({
  isOpen,
  onClose,
  lang,
  onLaunchGame,
  onNavigateView,
}: QuickSearchModalProps) {
  const isAr = lang === 'ar';
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');

  // Auto focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setCategory('all');
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const searchItems: SearchItem[] = useMemo(() => {
    const portalItems: SearchItem[] = [
      {
        id: 'portal_strategy',
        type: 'portal',
        zone: 'strategy_zone',
        titleAr: 'الساحة الكبرى أونلاين',
        titleEn: 'Pro Online Arena',
        descAr: 'بلياردو J Pool Pro، شطرنج 3D، لودو، ورماية سهام مع غرف أونلاين خاصة.',
        descEn: 'J Pool Pro, 3D Chess, Ludo, and Archery with private online rooms.',
        category: 'strategy',
        isHot: true,
      },
      {
        id: 'portal_card_games',
        type: 'portal',
        zone: 'card_games',
        titleAr: 'ألعاب الورق (8 ألعاب)',
        titleEn: 'Card Games (8 Games)',
        descAr: 'طرنيب، تركس سورية، هاند رامي، سوليتير، بلاك جاك، وبوكر.',
        descEn: 'Tarneeb, Syrian Trex, Hand Rummy, Solitaire, Blackjack, and Poker.',
        category: 'cards',
        isHot: true,
      },
      {
        id: 'portal_academy',
        type: 'portal',
        zone: 'academy',
        titleAr: 'أكاديمية اللغات المجانية',
        titleEn: 'Free Language Academy',
        descAr: 'تعلّم الألمانية، الإنجليزية، الفرنسية، الإسبانية، والتركية مجاناً.',
        descEn: 'Learn German, English, French, Spanish, and Turkish 100% free.',
        category: 'portals',
        isHot: true,
      },
      {
        id: 'portal_dream_studio',
        type: 'portal',
        zone: 'dream_studio',
        titleAr: 'بوابة حقق حلمك',
        titleEn: 'Dream & Habit Studio',
        descAr: 'تنظيم المشاريع والأهداف وبناء العادات اليومية مع يوميات شخصية.',
        descEn: 'Plan goals, track daily habits, and keep personal reflection notes.',
        category: 'portals',
      },
      {
        id: 'portal_games_portal',
        type: 'portal',
        zone: 'games_portal',
        titleAr: 'بوابة الألعاب السريعة',
        titleEn: 'Quick Games & Arcade',
        descAr: 'ألعاب السرعة، الأدرينالين، نادي الذاكرة، والمقالب.',
        descEn: 'Action arcade, adrenaline rush, brain gym, and rage challenges.',
        category: 'action',
      },
    ];

    const gameItems: SearchItem[] = games.map((g) => {
      let cat: SearchCategory = 'action';
      if (g.group === 'strategy') cat = 'strategy';
      else if (g.group === 'cards') cat = 'cards';

      let descAr = 'لعبة مجانية فورية بدون تحميل';
      let descEn = 'Instant free browser game with zero download';

      if (g.id === 'pool') {
        descAr = 'بلياردو عالمي بطاولات فاخرة، دوريات، وفيزياء تصادم واقعية 60 FPS.';
        descEn: 'Championship pool with luxury tables, leagues, and realistic physics.';
      } else if (g.id === 'chess') {
        descAr = 'شطرنج ملكي 3D مع ذكاء اصطناعي محترف وغرف لعب أونلاين.';
        descEn: 'Royal 3D Chess with grandmaster AI and online friend matches.';
      } else if (g.id === 'freefall_panic') {
        descAr = 'سقوط نيون سريع، مراوغة شفرات الليزر، وتحدي الكومبو 9:16.';
        descEn: 'Vertical neon fall, laser dodging, and high-adrenaline combo rush.';
      } else if (g.id === 'arabic_dialects') {
        descAr = '1040 مصطلحاً ومثلاً شعبياً من 19 دولة عربية مع نطق كرتوني ممتع.';
        descEn: '1040 colloquial phrases across 19 Arab countries with fun voice acting.';
      }

      const isHot =
        g.id === 'pool' ||
        g.id === 'chess' ||
        g.id === 'freefall_panic' ||
        g.id === 'arabic_dialects' ||
        g.id === 'brick_breaker' ||
        g.id === 'tarneeb' ||
        g.id === 'solitaire';

      return {
        id: g.id,
        type: 'game',
        zone: g.zone,
        titleAr: g.titleAr,
        titleEn: g.titleEn,
        descAr,
        descEn,
        category: cat,
        isHot,
      };
    });

    return [...portalItems, ...gameItems];
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return searchItems.filter((item) => {
      // Category match
      if (category !== 'all' && item.category !== category) return false;

      // Query match
      if (!q) return true;
      const matchAr = item.titleAr.toLowerCase().includes(q) || item.descAr.toLowerCase().includes(q);
      const matchEn = item.titleEn.toLowerCase().includes(q) || item.descEn.toLowerCase().includes(q);
      const matchId = item.id.toLowerCase().includes(q);
      return matchAr || matchEn || matchId;
    });
  }, [searchItems, query, category]);

  if (!isOpen) return null;

  const handleSelectItem = (item: SearchItem) => {
    onClose();
    if (item.type === 'game') {
      onLaunchGame(item.zone, item.id);
    } else {
      onNavigateView(item.zone);
    }
  };

  const categories: Array<{id: SearchCategory; labelAr: string; labelEn: string}> = [
    {id: 'all', labelAr: 'الكل', labelEn: 'All'},
    {id: 'strategy', labelAr: 'الألعاب الكبرى', labelEn: 'Pro Strategy'},
    {id: 'action', labelAr: 'حركة وسرعة', labelEn: 'Action & Rush'},
    {id: 'cards', labelAr: 'ألعاب الورق', labelEn: 'Cards'},
    {id: 'portals', labelAr: 'الأقسام واللغات', labelEn: 'Portals'},
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'البحث في JuzoorPlay' : 'Search JuzoorPlay'}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-md transition-opacity pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] px-3 sm:pt-16 sm:px-4"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-2xl max-h-[85dvh] flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-700/60 bg-[#151F32] text-slate-100 shadow-2xl shadow-black/70"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header Bar */}
        <div className="flex shrink-0 items-center gap-2.5 border-b border-slate-700/50 bg-[#0B1120] px-3.5 py-3 sm:px-5 sm:py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#F59E0B]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث عن أي لعبة (بلياردو، شطرنج، طرنيب، لغات)…'
                : 'Search any game (Pool, Chess, Tarneeb, Languages)…'
            }
            className="flex-1 bg-transparent text-sm sm:text-base font-medium text-white placeholder-slate-400 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-[#1C2942] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-[#151F32] text-slate-300 transition-colors hover:border-[#F59E0B]/50 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Categories Chips */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-700/45 bg-[#0F172A] px-3.5 py-2 sm:px-5">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition-colors active:scale-95 ${
                category === c.id
                  ? 'bg-[#F59E0B] text-[#0B1120]'
                  : 'text-slate-300 hover:bg-[#1C2942] hover:text-white'
              }`}
            >
              {isAr ? c.labelAr : c.labelEn}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 p-2 sm:p-3">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <Search className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-2 text-sm font-semibold text-slate-300">
                {isAr ? 'لم يتم العثور على نتائج' : 'No matching games or sections'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {isAr
                  ? 'جرّب البحث بكلمات أخرى مثل "بلياردو" أو "شطرنج" أو "لغات"'
                  : 'Try searching for "Pool", "Chess", or "Languages"'}
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isBeta = item.type === 'game' && isBetaGame(item.id);
              return (
                <button
                  key={`${item.type}_${item.id}`}
                  type="button"
                  onClick={() => handleSelectItem(item)}
                  className="flex w-full items-center gap-3 rounded-xl p-2.5 sm:p-3 text-start transition-colors hover:bg-[#1C2942]/80 active:bg-[#1C2942]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-[#0B1120] text-[#F59E0B] shadow-inner">
                    {item.category === 'strategy' ? (
                      <Crown className="h-5 w-5 text-[#F59E0B]" />
                    ) : item.category === 'cards' ? (
                      <Spade className="h-5 w-5 text-[#F59E0B]" />
                    ) : item.category === 'portals' ? (
                      <GraduationCap className="h-5 w-5 text-[#38BDF8]" />
                    ) : (
                      <Gamepad2 className="h-5 w-5 text-[#F59E0B]" />
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-slate-100 sm:text-base">
                        {isAr ? item.titleAr : item.titleEn}
                      </span>
                      {item.isHot && (
                        <span className="rounded bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-black text-[#0B1120]">
                          {isAr ? 'رائج' : 'HOT'}
                        </span>
                      )}
                      {isBeta && (
                        <span className="text-[10px] font-medium text-slate-400">
                          {isAr ? '· تجريبية' : '· Beta'}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {isAr ? item.descAr : item.descEn}
                    </p>
                  </div>

                  <div className="shrink-0 text-xs font-bold text-[#F59E0B]">
                    {item.type === 'game'
                      ? isAr
                        ? 'العب الآن'
                        : 'Play'
                      : isAr
                        ? 'فتح'
                        : 'Open'}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer info bar */}
        <div className="flex shrink-0 items-center justify-between border-t border-slate-700/50 bg-[#0B1120] px-4 py-2 text-[11px] text-slate-400">
          <span>
            {isAr
              ? `${filteredItems.length} نتيجة متاحة مجاناً 100%`
              : `${filteredItems.length} free items available`}
          </span>
          <span className="hidden sm:inline">
            {isAr ? 'اضغط ESC للإغلاق' : 'Press ESC to close'}
          </span>
        </div>
      </div>
    </div>
  );
}
