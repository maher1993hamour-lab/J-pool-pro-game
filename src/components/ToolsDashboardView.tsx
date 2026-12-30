import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Crown,
  Gamepad2,
  GraduationCap,
  Orbit,
  Spade,
  Star,
} from 'lucide-react';
import type {Language, WorkspaceView} from '../types';
import {
  CARD_GAMES_COUNT,
  QUICK_GAMES_COUNT,
  STRATEGY_GAMES_COUNT,
  formatFreeGamesBadge,
  formatGamesCount,
  games,
  isBetaGame,
} from '../data/gamesRegistry';
import {BrandMark, BrandWordmark} from './BrandMark';
import {LandingFeedbackSection} from './LandingFeedbackSection';
import {PWAInstallButton} from './PWAInstallButton';
import {SeoDetailSection} from './SeoDetailSection';
import {BetaGameBadge} from './common/BetaGameBadge';
import {DeepLinkShareButton} from './common/DeepLinkShareButton';
import {trackPlayGame} from '../utils/gtagEvents';

interface ToolsDashboardViewProps {
  lang: Language;
  brandName: string;
  tagline: string;
  onOpenAcademy: () => void;
  onOpenGamesPortal: () => void;
  onOpenDreamStudio: () => void;
  onOpenStrategyArena: () => void;
  onLaunchGame?: (zone: WorkspaceView, gameId: string) => void;
  onNavigatePath?: (path: string) => void;
  onAddBonusCredits?: (amount: number) => void;
}

interface FeaturedGameCard {
  key: string;
  zone: WorkspaceView;
  gameId: string;
  imageSrc: string;
  imageSrcSet: string;
  titleAr: string;
  titleEn: string;
  subLabel: string;
  badgeAr?: string;
  badgeEn?: string;
  highlighted?: boolean;
}

export function ToolsDashboardView({
  lang,
  brandName,
  tagline: _tagline,
  onOpenAcademy,
  onOpenGamesPortal,
  onOpenDreamStudio,
  onOpenStrategyArena,
  onLaunchGame,
  onNavigatePath,
  onAddBonusCredits,
}: ToolsDashboardViewProps) {
  const isAr = lang === 'ar';
  const OpenArrow = isAr ? ArrowLeft : ArrowRight;

  const featuredGames: FeaturedGameCard[] = [
    {
      key: 'pool',
      zone: 'strategy_zone',
      gameId: 'pool',
      imageSrc: '/assets/covers/pool.webp',
      imageSrcSet: '/assets/covers/pool_sm.webp 400w, /assets/covers/pool.webp 640w',
      titleAr: 'J Pool Pro',
      titleEn: 'J Pool Pro',
      subLabel: 'Billiard 3D',
      badgeAr: 'رائج',
      badgeEn: 'HOT',
      highlighted: true,
    },
    {
      key: 'arabic_dialects',
      zone: 'brain_gym',
      gameId: 'arabic_dialects',
      imageSrc: '/assets/covers/arabic_dialects.webp',
      imageSrcSet: '/assets/covers/arabic_dialects_sm.webp 400w, /assets/covers/arabic_dialects.webp 640w',
      titleAr: 'تحدي اللهجات العربية',
      titleEn: 'Arabic Dialects Challenge',
      subLabel: 'Arabic Brain Quiz',
      badgeAr: 'جديد',
      badgeEn: 'NEW',
    },
    {
      key: 'freefall_panic',
      zone: 'adrenaline',
      gameId: 'freefall_panic',
      imageSrc: '/assets/covers/freefall_panic.webp',
      imageSrcSet: '/assets/covers/freefall_panic_sm.webp 400w, /assets/covers/freefall_panic.webp 640w',
      titleAr: 'السقوط المرعب',
      titleEn: 'Freefall Panic',
      subLabel: 'Freefall Panic 3D',
      badgeAr: 'جديد',
      badgeEn: 'NEW',
    },
    {
      key: 'chess',
      zone: 'strategy_zone',
      gameId: 'chess',
      imageSrc: '/assets/covers/chess.webp',
      imageSrcSet: '/assets/covers/chess_sm.webp 400w, /assets/covers/chess.webp 640w',
      titleAr: 'الشطرنج الملكي 3D',
      titleEn: 'Royal 3D Chess',
      subLabel: 'Chess Masters',
      badgeAr: 'رائج',
      badgeEn: 'HOT',
    },
    {
      key: 'floor_lava',
      zone: 'adrenaline',
      gameId: 'floor_lava',
      imageSrc: '/assets/covers/floor_lava.webp',
      imageSrcSet: '/assets/covers/floor_lava_sm.webp 400w, /assets/covers/floor_lava.webp 640w',
      titleAr: 'الهروب من الحمم',
      titleEn: 'Lava Escape',
      subLabel: 'Floor is Lava',
      badgeAr: 'رائج',
      badgeEn: 'HOT',
    },
    {
      key: 'brick_breaker',
      zone: 'arcade',
      gameId: 'brick_breaker',
      imageSrc: '/assets/covers/brick_breaker.webp',
      imageSrcSet: '/assets/covers/brick_breaker_sm.webp 400w, /assets/covers/brick_breaker.webp 640w',
      titleAr: 'تحطيم المكعبات',
      titleEn: 'Brick Breaker Neon',
      subLabel: 'Neon Arcade',
    },
    {
      key: 'sky_dash',
      zone: 'arcade',
      gameId: 'sky_dash',
      imageSrc: '/assets/covers/sky_dash.webp',
      imageSrcSet: '/assets/covers/sky_dash_sm.webp 400w, /assets/covers/sky_dash.webp 640w',
      titleAr: 'عدّاء النيون',
      titleEn: 'Neon Runner',
      subLabel: 'Space Arcade',
    },
    {
      key: 'laser_defender',
      zone: 'troll_zone',
      gameId: 'laser_defender',
      imageSrc: '/assets/covers/laser_defender.webp',
      imageSrcSet: '/assets/covers/laser_defender_sm.webp 400w, /assets/covers/laser_defender.webp 640w',
      titleAr: 'حامي المجرة',
      titleEn: 'Galaxy Defender 3D',
      subLabel: 'Space Defender 3D',
    },
  ];

  const handleQuickLaunch = (card: FeaturedGameCard) => {
    trackPlayGame(card.gameId);
    if (onLaunchGame) {
      onLaunchGame(card.zone, card.gameId);
    } else if (card.zone === 'strategy_zone') {
      onOpenStrategyArena();
    } else {
      onOpenGamesPortal();
    }
  };

  const launchPoolHero = () => {
    trackPlayGame('pool');
    if (onLaunchGame) {
      onLaunchGame('strategy_zone', 'pool');
    } else {
      onOpenStrategyArena();
    }
  };

  const portals = [
    {
      id: 'academy',
      onClick: onOpenAcademy,
      icon: GraduationCap,
      eyebrow: isAr ? '5 لغات · 50 وحدة · A1–C1' : '5 Languages · 50 Units · A1–C1',
      title: isAr ? 'بوابة أكاديمية اللغات' : 'Language Academy',
      description: isAr
        ? 'منهج متدرج مع مدرب النطق التفاعلي، القصص الحوارية الواقعية، وخزنة المفردات بالبطاقات الذكية.'
        : 'Structured CEFR courses with live pronunciation coaching, interactive real-life stories, and 3D flashcards.',
      meta: isAr ? 'مجاني بالكامل' : '100% Free',
      cta: isAr ? 'ابدأ الآن' : 'Start Learning',
    },
    {
      id: 'games_portal',
      onClick: onOpenGamesPortal,
      icon: Gamepad2,
      eyebrow: isAr
        ? `${formatGamesCount(QUICK_GAMES_COUNT, 'ar')} · سباق 3D · ملء الشاشة`
        : `${QUICK_GAMES_COUNT} Games · 3D Drift · Fullscreen`,
      title: isAr ? 'الألعاب السريعة والمقالب' : 'Quick Arcade & Troll Games',
      description: isAr
        ? 'سباق الدريفت الملكي 3D، ألعاب الحركة والأدرينالين، نادي الذاكرة والتركيز، وتحديات الأعصاب.'
        : 'Royal Neon Drift 3D racing, action arcade, brain & memory gym, and troll challenges.',
      meta: isAr ? 'مجاني · بدون رصيد' : 'Free · Zero Credits',
      cta: isAr ? 'العب الآن' : 'Play Now',
    },
    {
      id: 'dream_studio',
      onClick: onOpenDreamStudio,
      icon: Compass,
      eyebrow: isAr ? 'متعدد الأحلام · سلسلة يومية · تذكير' : 'Multi-Dream · Streaks · Reminders',
      title: isAr ? 'بوابة الأحلام والمشاريع' : 'Dream & Habit Studio',
      description: isAr
        ? 'خطط لأهدافك ومشاريعك وتابع التقدم اليومي بسلسلة التزام، يوميات شخصية، وتنبيهات تحفيزية مجانية.'
        : 'Manage multiple goals side by side with daily streaks, reflection journaling, and smart reminders.',
      meta: isAr ? 'مساحة شخصية مجانية' : 'Free Personal Workspace',
      cta: isAr ? 'ابدأ الآن' : 'Open Studio',
    },
  ];

  return (
    <div className="relative min-h-full overflow-y-auto bg-[#0B1120] px-3.5 py-4 sm:px-8 sm:py-6">
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:gap-7">
        {/* 1. Unified Dark Royal Hero Spotlight Banner matching Reference Identity */}
        <header className="relative overflow-hidden rounded-3xl border border-slate-700/45 bg-[#151F32] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)]">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            {/* Hero Content Column */}
            <div className="relative z-10 flex flex-col justify-between gap-4 p-5 sm:p-8 lg:col-span-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300">
                  <BrandMark className="h-5 w-5" />
                  <BrandWordmark sizeClass="text-sm" />
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{formatFreeGamesBadge(games.length, lang)}</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{isAr ? '5 لغات (A1–C1)' : '5 Languages (A1–C1)'}</span>
                </div>

                <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                  {isAr ? 'J Pool Pro' : `${brandName} · J Pool Pro`}
                </h1>
                <p className="max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                  {isAr
                    ? 'بطولة البلياردو الاحترافية | العب مجاناً الآن بدون تحميل، واستمتع بعشرات الألعاب وأكاديمية اللغات وبوابة حقق حلمك.'
                    : 'Pro 8-Ball Championship · Play free online without downloads alongside arcade games, 5-language courses, and Dream Studio.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={launchPoolHero}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F59E0B] px-5 text-sm font-black text-[#0B1120] shadow-[0_8px_24px_-6px_rgba(245,158,11,0.5)] transition-all hover:bg-[#FBBF24] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <Gamepad2 className="h-4 w-4 shrink-0" />
                  <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenStrategyArena}
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-600/70 bg-[#0B1120]/75 px-4 text-sm font-bold text-slate-100 transition-colors hover:border-[#F59E0B]/60 hover:text-[#FBBF24] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <span>{isAr ? 'تحدي الأصدقاء' : 'Challenge Friends'}</span>
                </button>

                <PWAInstallButton lang={lang} variant="hero" />
              </div>
            </div>

            {/* Hero Artwork Column */}
            <div className="relative min-h-[200px] overflow-hidden lg:col-span-6 lg:min-h-[270px]">
              <img
                src="/assets/covers/pool.webp"
                srcSet="/assets/covers/pool_sm.webp 400w, /assets/covers/pool.webp 640w"
                sizes="(max-width: 1024px) 100vw, 560px"
                width={640}
                height={360}
                alt={isAr ? 'بطولة البلياردو الاحترافية J Pool Pro' : 'J Pool Pro Championship Table'}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
              {/* Measured Edge Scrim blending image seamlessly into #151F32 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#151F32] via-[#151F32]/25 to-transparent lg:bg-gradient-to-l lg:from-transparent lg:via-[#151F32]/35 lg:to-[#151F32] rtl:lg:bg-gradient-to-r"
              />
            </div>
          </div>
        </header>

        {/* 2. 'ألعاب رائجة الآن' Unified #151F32 Game Grid */}
        <section
          aria-label={isAr ? 'ألعاب رائجة الآن' : 'Trending Games Now'}
          className="space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="flex items-center gap-2 text-lg font-black tracking-tight text-white sm:text-xl">
              <span aria-hidden="true">🔥</span>
              <span>{isAr ? 'ألعاب رائجة الآن' : 'Trending Games Now'}</span>
            </h2>
            <button
              type="button"
              onClick={onOpenGamesPortal}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-[#38BDF8] transition-colors hover:text-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <span>{isAr ? 'عرض الكل' : 'View All'}</span>
              <OpenArrow className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {featuredGames.map((game, idx) => (
              <div
                key={game.key}
                onClick={() => handleQuickLaunch(game)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleQuickLaunch(game);
                  }
                }}
                className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-[#151F32] transition-all duration-200 hover:-translate-y-0.5 ${
                  game.highlighted
                    ? 'border-[#F59E0B]/75 shadow-[0_12px_30px_-14px_rgba(245,158,11,0.4)]'
                    : 'border-slate-700/50 hover:border-[#F59E0B]/60'
                }`}
              >
                {/* Top Game Artwork Frame */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B1120]">
                  <img
                    src={game.imageSrc}
                    srcSet={game.imageSrcSet}
                    sizes="(max-width: 640px) 50vw, 320px"
                    width={640}
                    height={360}
                    alt={isAr ? game.titleAr : game.titleEn}
                    loading={idx < 4 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#151F32] to-transparent" />

                  <div className="absolute top-2 start-2 flex flex-wrap items-center gap-1">
                    {(game.badgeAr || game.badgeEn) && (
                      <span className="inline-flex items-center rounded-md bg-[#F59E0B] px-2 py-0.5 text-[10px] font-black text-[#0B1120] shadow">
                        {isAr ? game.badgeAr : game.badgeEn}
                      </span>
                    )}
                    {isBetaGame(game.gameId) && <BetaGameBadge lang={lang} />}
                  </div>

                  <DeepLinkShareButton
                    lang={lang}
                    gameId={game.gameId}
                    compact
                    variant="hud"
                    className="absolute top-2 end-2 z-10 h-7 w-7 rounded-lg"
                  />
                </div>

                {/* Card Body on #151F32 */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-3 sm:p-3.5">
                  <div className="space-y-0.5">
                    <h3 className="truncate text-xs font-extrabold tracking-tight text-white sm:text-sm">
                      {isAr ? game.titleAr : game.titleEn}
                    </h3>
                    <p className="truncate text-[11px] font-medium text-slate-400">
                      {game.subLabel}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-slate-300">
                      <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      <span>4.8</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickLaunch(game);
                      }}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-black transition-all active:scale-95 ${
                        game.highlighted
                          ? 'bg-[#F59E0B] text-[#0B1120] hover:bg-[#FBBF24]'
                          : 'border border-[#F59E0B]/45 bg-[#0B1120]/70 text-[#FBBF24] group-hover:border-[#F59E0B] group-hover:bg-[#F59E0B] group-hover:text-[#0B1120]'
                      }`}
                    >
                      <Gamepad2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{isAr ? 'العب' : 'Play'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Highlighted Standalone Releases in Unified #151F32 Cards */}
          <div className="space-y-2.5 pt-1">
            {/* Neon Magnetic Sling */}
            <div
              onClick={() => (onLaunchGame ? onLaunchGame('arcade', 'magnetic_sling') : onOpenGamesPortal())}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (onLaunchGame) onLaunchGame('arcade', 'magnetic_sling');
                  else onOpenGamesPortal();
                }
              }}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-[#151F32] p-3.5 transition-all hover:border-[#F59E0B]/60 sm:px-5 sm:py-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-[#0B1120] text-[#38BDF8]">
                  <Orbit className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#F59E0B]">
                    <span>{isAr ? 'جديد 3D' : 'NEW 3D'}</span>
                    {isBetaGame('magnetic_sling') && <BetaGameBadge lang={lang} />}
                  </div>
                  <h3 className="truncate text-xs font-extrabold text-white sm:text-sm">
                    {isAr ? 'NEON MAGNETIC SLING – المغناطيس المداري' : 'NEON MAGNETIC SLING – 3D Orbital'}
                  </h3>
                  <p className="truncate text-[11px] text-slate-400">
                    {isAr
                      ? 'تحكّم بمدارات الكواكب المغناطيسية وانطلق بالزخم الذهبي x5 في الفضاء 3D!'
                      : 'Lock into magnetic planet orbits & slingshot through deep 3D space!'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <DeepLinkShareButton
                  lang={lang}
                  gameId="magnetic_sling"
                  compact
                  variant="card"
                  className="h-8 w-8 sm:h-9 sm:w-9"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    trackPlayGame('magnetic_sling');
                    if (onLaunchGame) onLaunchGame('arcade', 'magnetic_sling');
                    else onOpenGamesPortal();
                  }}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 text-xs font-black text-[#0B1120] transition-colors hover:bg-[#FBBF24] active:scale-95"
                >
                  <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                  <OpenArrow className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>

            {/* Ancient Worlds 3D */}
            <div
              onClick={() => {
                if (onNavigatePath) onNavigatePath('/games/ancient-worlds');
                else if (onLaunchGame) onLaunchGame('ancient_worlds', 'ancient_worlds');
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (onNavigatePath) onNavigatePath('/games/ancient-worlds');
                  else if (onLaunchGame) onLaunchGame('ancient_worlds', 'ancient_worlds');
                }
              }}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-[#151F32] p-3.5 transition-all hover:border-[#F59E0B]/60 sm:px-5 sm:py-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-[#0B1120] text-[#F59E0B]">
                  <Compass className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#F59E0B]">
                    <span className="font-semibold">{isAr ? 'جديد 3D مستقل' : 'New 3D Standalone'}</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-slate-400">
                      {isAr ? 'مصر · بلاد الشام · الرافدين' : 'Egypt · The Levant · Mesopotamia'}
                    </span>
                  </div>
                  <h3 className="truncate text-xs font-extrabold text-slate-50 sm:text-sm">
                    {isAr ? 'أسرار الحضارات | Ancient Worlds 3D' : 'Ancient Worlds | أسرار الحضارات 3D'}
                  </h3>
                  <p className="truncate text-[11px] text-slate-400">
                    {isAr
                      ? 'تنقيب أثري ثلاثي الأبعاد، تنظيف وترميم، متحف افتراضي، وخريطة تضم سوريا ولبنان والأردن وفلسطين.'
                      : '3D archaeological excavation, artifact lab, virtual museum & Levant atlas (Syria, Lebanon, Jordan, Palestine).'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <DeepLinkShareButton
                  lang={lang}
                  gameId="ancient_worlds"
                  compact
                  variant="card"
                  className="h-8 w-8 sm:h-9 sm:w-9"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    trackPlayGame('ancient_worlds');
                    if (onNavigatePath) onNavigatePath('/games/ancient-worlds');
                    else if (onLaunchGame) onLaunchGame('ancient_worlds', 'ancient_worlds');
                  }}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 text-xs font-black text-[#0B1120] transition-colors hover:bg-[#FBBF24] active:scale-95"
                >
                  <span>{isAr ? 'استكشف الآن' : 'Explore Now'}</span>
                  <OpenArrow className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>

            {/* Card Games Hub Showcase */}
            <div
              onClick={() => {
                if (onNavigatePath) onNavigatePath('/cards');
                else onOpenGamesPortal();
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (onNavigatePath) onNavigatePath('/cards');
                  else onOpenGamesPortal();
                }
              }}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-[#151F32] p-3.5 transition-all hover:border-[#F59E0B]/60 sm:px-5 sm:py-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-[#0B1120] text-[#F59E0B]">
                  <Spade className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#F59E0B]">
                    <span className="font-bold">{isAr ? 'قسم متكامل 🃏' : 'Full Card Hub 🃏'}</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-slate-400">
                      {isAr
                        ? `${formatGamesCount(CARD_GAMES_COUNT, 'ar')} ورق · ذكاء اصطناعي وغرف أونلاين`
                        : `${CARD_GAMES_COUNT} Card Games · Smart AI & Private Online Rooms`}
                    </span>
                    <BetaGameBadge lang={lang} />
                  </div>
                  <h3 className="truncate text-xs font-extrabold text-white sm:text-sm">
                    {isAr
                      ? 'ألعاب الورق | Card Games — طرنيب (5 نسخ)، تركس السورية، هاند، سوليتير والمزيد'
                      : 'Card Games 🃏 — Tarneeb (5 Variants), Syrian Trex, Hand, Solitaire, Poker & More'}
                  </h3>
                  <p className="truncate text-[11px] text-slate-400">
                    {isAr
                      ? 'طرنيب (تقليدي، سوري 41، مصري، أردني، سعودي)، تركس السورية، هاند، القلوب، الثمانيات، بلاك جاك، وبوكر بنقاط مجانية.'
                      : 'Solitaire, 5 regional Tarneeb rulesets, Syrian Trex, Hand Rummy, Hearts, Crazy Eights, Blackjack & Texas Hold’em.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onNavigatePath) onNavigatePath('/cards');
                  else onOpenGamesPortal();
                }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 text-xs font-black text-[#0B1120] transition-colors hover:bg-[#FBBF24] active:scale-95"
              >
                <span>{isAr ? 'دخول قسم الورق' : 'Open Cards'}</span>
                <OpenArrow className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </section>

        {/* Section label for Master Portals */}
        <div className="flex items-center justify-between pt-1 px-0.5">
          <h2 className="text-base font-extrabold tracking-tight text-slate-100 sm:text-lg">
            {isAr ? 'بوابات المنصة' : 'Master Portals'}
          </h2>
          <span className="text-xs text-slate-400">
            {isAr ? '4 بوابات مجانية متكاملة' : '4 Free Unified Portals'}
          </span>
        </div>

        {/* Flagship Master Portal: Pro Strategy & Online Arena */}
        <section aria-label={isAr ? 'البوابة الخامسة: الألعاب الكبرى والتحدي أونلاين' : 'Portal 5: Pro Strategy & Online Arena'}>
          <button
            type="button"
            onClick={onOpenStrategyArena}
            className="group relative flex w-full flex-col justify-between gap-5 overflow-hidden rounded-3xl border border-[#F59E0B]/45 bg-[#151F32] p-6 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:flex-row sm:items-center sm:p-7"
          >
            <div className="relative space-y-2.5 sm:max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#0B1120] text-[#F59E0B]">
                  <Crown className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold text-[#F59E0B]">
                  {isAr ? 'PRO ARENA' : 'PRO ARENA'}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="font-mono text-xs font-medium tabular-nums text-slate-300">
                  {isAr
                    ? `${formatGamesCount(STRATEGY_GAMES_COUNT, 'ar')} فاخرة · أونلاين مباشر`
                    : `${STRATEGY_GAMES_COUNT} Flagship Games · Live Online`}
                </span>
              </div>

              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {isAr ? 'بوابة الألعاب الكبرى والتحدي أونلاين' : 'Pro Strategy & Online Arena'}
              </h2>
              <p className="text-xs font-semibold text-[#FBBF24]">
                {isAr
                  ? 'J Pool Pro · الرماية والسهام الملكية 3D · الشطرنج الملكي 3D · لودو الملكي 3D · تدمير البرج الحلزوني 3D'
                  : 'J Pool Pro · Archery & Darts 3D · Staunton 3D Chess · Royal Ludo 3D · Neon Helix Smash 3D'}
              </p>
              <p className="text-sm leading-relaxed text-slate-300">
                {isAr
                  ? 'فيزياء واقعية 60 إطاراً، لعب مباشر مع الأصدقاء أو لاعبين أونلاين عبر Supabase Realtime، ذكاء اصطناعي متقدم، ودليل تعلّم بصري تفاعلي لكل لعبة.'
                  : '60fps real-time physics, cross-device multiplayer invites & live lobbies, smart AI engines, and interactive visual tutorials — zero credits.'}
              </p>
            </div>

            <div className="relative flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-6 py-3.5 text-sm font-black text-[#0B1120] shadow-lg transition-colors group-hover:bg-[#FBBF24]">
              <span>{isAr ? 'دخول الساحة الكبرى' : 'Enter Pro Arena'}</span>
              <OpenArrow className="h-4 w-4 shrink-0" />
            </div>
          </button>
        </section>

        {/* 3 Pillars Grid: Language Academy, Quick Games, Dream Studio */}
        <section
          aria-label={isAr ? 'البوابات الرئيسية' : 'Master Portals'}
          className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3"
        >
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <button
                key={portal.id}
                type="button"
                onClick={portal.onClick}
                className="group relative flex h-full min-h-[196px] flex-col justify-between overflow-hidden rounded-3xl border border-slate-700/45 bg-[#151F32] p-5 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] sm:p-6"
              >
                <div className="relative space-y-3.5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-700/60 bg-[#0B1120] text-[#F59E0B] transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="pt-1 text-end text-xs font-medium text-slate-400 tabular-nums">
                      {portal.eyebrow}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-lg font-bold tracking-tight text-slate-50 transition-colors group-hover:text-white sm:text-xl">
                      {portal.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                      {portal.description}
                    </p>
                  </div>
                </div>

                <div className="relative mt-5 flex items-center justify-between border-t border-slate-700/45 pt-3 text-xs sm:text-sm">
                  <span className="text-xs font-medium text-slate-400">{portal.meta}</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#F59E0B] transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                    <span>{portal.cta}</span>
                    <OpenArrow className="h-4 w-4 shrink-0" />
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Quiet Single-Line Footer Cue */}
        <p className="text-center text-xs text-slate-400">
          {isAr
            ? 'ألعاب مجانية · 5 لغات عالمية · تنظيم الأهداف والعادات · حفظ تلقائي آمن على جهازك'
            : 'Free games · 5 world languages · Goal & habit planning · Safe local device saving'}
        </p>

        {/* Compact Bilingual Community Feedback & Rewards Section (Auto-hides floating button on view) */}
        <LandingFeedbackSection lang={lang} onAddBonusCredits={onAddBonusCredits} />

        {/* Crawlable SEO Overview & Full Internal Directory */}
        <SeoDetailSection
          pagePath="/"
          lang={lang}
          onNavigatePath={onNavigatePath}
          showDirectory
        />
      </div>
    </div>
  );
}
