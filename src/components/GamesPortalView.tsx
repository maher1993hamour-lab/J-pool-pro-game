import {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bomb,
  Calculator,
  Car,
  Flame,
  Globe2,
  Layers,
  LayoutGrid,
  Orbit,
  Palette,
  Rocket,
  Shuffle,
  Skull,
  Spade,
  Sparkles,
  Swords,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import type {Language, WorkspaceView} from '../types';
import {
  CARD_GAMES_COUNT,
  QUICK_GAMES_LIST,
  formatGamesCount,
  isBetaGame,
  type QuickGameCategory,
  type QuickGameIconKey,
} from '../data/gamesRegistry';
import {loadAdrenalineStats} from './adrenaline/adrenalineTypes';
import {loadArcadeStats} from './arcade/arcadeTypes';
import {loadMagneticSave} from './arcade/magnetic/magneticTypes';
import {getBestTrafficScore, loadTrafficSave} from './arcade/traffic/trafficTypes';
import {loadBrainGymStats} from './braingym/brainGymTypes';
import {loadTrollStats} from './troll/trollTypes';
import {CommunityCommentsSection} from './CommunityCommentsSection';
import {SeoDetailSection} from './SeoDetailSection';
import {BetaGameBadge} from './common/BetaGameBadge';
import {DeepLinkShareButton} from './common/DeepLinkShareButton';
import {trackPlayGame} from '../utils/gtagEvents';

interface GamesPortalViewProps {
  lang: Language;
  onSelectZone: (view: WorkspaceView) => void;
  onLaunchGame?: (zone: WorkspaceView, gameId: string) => void;
  onBackToPortals: () => void;
  onNavigatePath?: (path: string) => void;
  onAddBonusCredits?: (amount: number) => void;
}

type CategoryFilter = 'all' | QuickGameCategory;

const ICON_BY_KEY: Record<QuickGameIconKey, LucideIcon> = {
  car: Car,
  orbit: Orbit,
  flame: Flame,
  zap: Zap,
  layout_grid: LayoutGrid,
  rocket: Rocket,
  bomb: Bomb,
  sparkles: Sparkles,
  layers: Layers,
  calculator: Calculator,
  swords: Swords,
  palette: Palette,
  skull: Skull,
  shuffle: Shuffle,
  wind: Wind,
  globe: Globe2,
};

interface GameCardItem {
  id: string;
  zone: WorkspaceView;
  category: QuickGameCategory;
  icon: LucideIcon;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  scoreLabel: string;
  hasScore: boolean;
  iconBg: string;
  iconColor: string;
  iconGlow: string;
  borderHover: string;
  btnBg: string;
  isHot?: boolean;
}

export function GamesPortalView({
  lang,
  onSelectZone,
  onLaunchGame,
  onBackToPortals,
  onNavigatePath,
  onAddBonusCredits,
}: GamesPortalViewProps) {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const PlayArrow = isAr ? ArrowLeft : ArrowRight;

  const [filter, setFilter] = useState<CategoryFilter>('all');

  const launch = (zone: WorkspaceView, gameId: string) => {
    trackPlayGame(gameId);
    if (onLaunchGame) {
      onLaunchGame(zone, gameId);
    } else {
      onSelectZone(zone);
    }
  };

  const stats = useMemo(
    () => ({
      arcade: loadArcadeStats(),
      magnetic: loadMagneticSave(),
      traffic: loadTrafficSave(),
      adrenaline: loadAdrenalineStats(),
      brain: loadBrainGymStats(),
      troll: loadTrollStats(),
    }),
    []
  );

  const allGames: GameCardItem[] = useMemo(() => {
    const getScoreMeta = (id: string): {scoreLabel: string; hasScore: boolean} => {
      switch (id) {
        case 'freefall_panic':
          return {
            scoreLabel:
              stats.adrenaline.freefallBest > 0
                ? `${stats.adrenaline.freefallBest}${isAr ? 'م' : 'm'}`
                : isAr
                  ? 'جديد 9:16'
                  : 'NEW 9:16',
            hasScore: stats.adrenaline.freefallBest > 0,
          };
        case 'traffic_master': {
          const best = getBestTrafficScore(stats.traffic);
          return {
            scoreLabel: best > 0 ? `${best}` : isAr ? 'جديد 3D' : 'NEW 3D',
            hasScore: true,
          };
        }
        case 'magnetic_sling':
          return {
            scoreLabel: stats.magnetic.bestScore > 0 ? `${stats.magnetic.bestScore}` : isAr ? 'جديد 3D' : 'NEW 3D',
            hasScore: true,
          };
        case 'royal_drift':
          return {scoreLabel: isAr ? 'جديد 3D AAA' : 'NEW 3D AAA', hasScore: true};
        case 'floor_lava':
          return {
            scoreLabel:
              stats.adrenaline.lavaBest > 0
                ? `${stats.adrenaline.lavaBest}${isAr ? 'م' : 'm'}`
                : isAr
                  ? 'الأكثر طلباً'
                  : 'HOT',
            hasScore: stats.adrenaline.lavaBest > 0,
          };
        case 'sky_dash':
          return {
            scoreLabel: stats.arcade.skyDashBest > 0 ? `${stats.arcade.skyDashBest}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.arcade.skyDashBest > 0,
          };
        case 'brick_breaker':
          return {
            scoreLabel: stats.arcade.brickBest > 0 ? `${stats.arcade.brickBest}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.arcade.brickBest > 0,
          };
        case 'cosmic_dodge':
          return {
            scoreLabel: stats.arcade.cosmicBest > 0 ? `${stats.arcade.cosmicBest}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.arcade.cosmicBest > 0,
          };
        case 'smash_blast':
          return {
            scoreLabel: stats.adrenaline.smashBest > 0 ? `${stats.adrenaline.smashBest}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.adrenaline.smashBest > 0,
          };
        case 'lightning_reflex':
          return {
            scoreLabel:
              stats.adrenaline.lightningBest > 0 ? `${stats.adrenaline.lightningBest}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.adrenaline.lightningBest > 0,
          };
        case 'sequence':
          return {
            scoreLabel:
              stats.brain.sequenceBestLevel > 0
                ? isAr
                  ? `مستوى ${stats.brain.sequenceBestLevel}`
                  : `Lv ${stats.brain.sequenceBestLevel}`
                : isAr
                  ? 'مستوى 1'
                  : 'Lv 1',
            hasScore: stats.brain.sequenceBestLevel > 0,
          };
        case 'math':
          return {
            scoreLabel: stats.brain.mathBestScore > 0 ? `${stats.brain.mathBestScore}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.brain.mathBestScore > 0,
          };
        case 'reaction':
          return {
            scoreLabel:
              stats.brain.reactionBestMs !== null ? `${stats.brain.reactionBestMs}ms` : isAr ? 'جديد 3D' : 'NEW 3D',
            hasScore: stats.brain.reactionBestMs !== null,
          };
        case 'stroop':
          return {
            scoreLabel: stats.brain.stroopBestScore > 0 ? `${stats.brain.stroopBestScore}` : isAr ? '0 نقطة' : '0 pts',
            hasScore: stats.brain.stroopBestScore > 0,
          };
        case 'arabic_dialects':
          return {
            scoreLabel:
              stats.brain.dialectsBestScore > 0
                ? `${stats.brain.dialectsBestScore}`
                : isAr
                  ? '1040 مصطلح'
                  : '1040 Idioms',
            hasScore: stats.brain.dialectsBestScore > 0,
          };
        case 'troll_bridge':
          return {
            scoreLabel:
              stats.troll.bridgeEndlessBest > 0
                ? `${stats.troll.bridgeEndlessBest}${isAr ? 'م' : 'm'}`
                : stats.troll.bridgeWins > 0
                  ? `${stats.troll.bridgeWins} ${isAr ? 'فوز' : 'wins'}`
                  : isAr
                    ? 'تحدي الأعصاب'
                    : 'Troll Mode',
            hasScore: stats.troll.bridgeEndlessBest > 0 || stats.troll.bridgeWins > 0,
          };
        case 'laser_defender':
          return {scoreLabel: isAr ? 'جديد 3D' : 'NEW 3D', hasScore: true};
        case 'reverse_maze':
          return {
            scoreLabel:
              stats.troll.mazeEndlessBest > 0
                ? `${stats.troll.mazeEndlessBest}`
                : stats.troll.mazeWins > 0
                  ? `${stats.troll.mazeWins} ${isAr ? 'فوز' : 'wins'}`
                  : isAr
                    ? 'معكوس'
                    : 'Flipped',
            hasScore: stats.troll.mazeEndlessBest > 0 || stats.troll.mazeWins > 0,
          };
        default:
          return {scoreLabel: isAr ? 'جديد' : 'NEW', hasScore: false};
      }
    };

    return QUICK_GAMES_LIST.map((entry) => {
      const scoreMeta = getScoreMeta(entry.id);
      return {
        id: entry.id,
        zone: entry.zone,
        category: entry.category,
        icon: ICON_BY_KEY[entry.iconKey],
        titleAr: entry.titleAr,
        titleEn: entry.titleEn,
        descAr: entry.descAr,
        descEn: entry.descEn,
        scoreLabel: scoreMeta.scoreLabel,
        hasScore: scoreMeta.hasScore,
        iconBg: entry.iconBg,
        iconColor: entry.iconColor,
        iconGlow: entry.iconGlow,
        borderHover: entry.borderHover,
        btnBg: entry.btnBg,
        isHot: entry.isHot,
      };
    });
  }, [isAr, stats]);

  const filteredGames = useMemo(() => {
    if (filter === 'all') return allGames;
    return allGames.filter((g) => g.category === filter);
  }, [allGames, filter]);

  const filterTabs: Array<{id: CategoryFilter; label: string}> = [
    {id: 'all', label: isAr ? `الكل (${allGames.length})` : `All (${allGames.length})`},
    {id: 'action', label: isAr ? '🔥 الحركة والأدرينالين' : '🔥 Action & Adrenaline'},
    {id: 'brain', label: isAr ? '🧠 الذاكرة والتركيز' : '🧠 Memory & Focus'},
    {id: 'troll', label: isAr ? '😈 المقالب وتحدي الأعصاب' : '😈 Troll & Rage'},
  ];

  return (
    <div className="min-h-full overflow-y-auto bg-[#0B1120] px-3 py-5 sm:px-6 sm:py-7">
      <div className="mx-auto w-full max-w-6xl space-y-6 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-14">
        {/* Clean Breadcrumb + Title */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={onBackToPortals}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-semibold text-[#F59E0B] transition-colors hover:text-[#FBBF24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <BackIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{isAr ? 'العودة للبوابات' : 'Back to Portals'}</span>
          </button>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="space-y-1">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">
                {isAr ? 'مكتبة الألعاب السريعة والمقالب' : 'Arcade & Troll Game Library'}
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                {isAr
                  ? `جميع الـ ${formatGamesCount(allGames.length, 'ar')} جاهزة أمامك بضغطة واحدة — 0 رصيد.`
                  : `All ${allGames.length} games ready to launch in one tap — zero credits.`}
              </p>
            </div>
          </div>
        </div>

        {/* Card Games Full Section Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-700/50 bg-[#151F32] p-5 transition-colors hover:border-[#F59E0B]/55 sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1.5 sm:max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
                <Spade className="h-3.5 w-3.5" />
                <span>
                  {isAr
                    ? `قسم ألعاب الورق الشامل · ${formatGamesCount(CARD_GAMES_COUNT, 'ar')} حقيقية · أونلاين وضد الكمبيوتر`
                    : `Complete Card Games Hub · ${CARD_GAMES_COUNT} Real Games · Online & vs AI`}
                </span>
              </p>
              <BetaGameBadge lang={lang} />
            </div>
            <h3 className="text-xl font-bold text-slate-50 sm:text-2xl">
              {isAr ? 'ألعاب الورق | Card Games 🃏' : 'Card Games | ألعاب الورق 🃏'}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              {isAr
                ? 'سوليتير، طرنيب بـ 5 نسخ مستقلة (تقليدي، سوري 41، مصري، أردني، سعودي)، تركس السورية، هاند، القلوب، الثمانيات المجنونة، بلاك جاك، وبوكر بنقاط مجانية.'
                : 'Klondike Solitaire, Tarneeb (5 distinct variants), Syrian Trex, Hand Rummy, Hearts, Crazy Eights, Blackjack, and Texas Hold’em.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onNavigatePath) onNavigatePath('/cards');
              else launch('card_games', 'solitaire');
            }}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-6 text-sm font-black text-[#0B1120] transition hover:bg-[#FBBF24]"
          >
            <span>{isAr ? 'العب ألعاب الورق' : 'Play Card Games'}</span>
            <PlayArrow className="h-4 w-4 shrink-0" />
          </button>
        </div>

        {/* Ancient Worlds 3D Standalone Archaeology Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-700/50 bg-[#151F32] p-5 transition-colors hover:border-[#F59E0B]/55 sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1.5 sm:max-w-xl">
            <p className="text-xs font-semibold text-[#F59E0B]">
              {isAr
                ? 'لعبة مستقلة 3D · مصر القديمة · بلاد الشام · بلاد الرافدين'
                : 'Standalone 3D · Ancient Egypt · The Levant · Mesopotamia'}
            </p>
            <h3 className="text-xl font-bold text-slate-50 sm:text-2xl">
              {isAr ? 'أسرار الحضارات | Ancient Worlds' : 'Ancient Worlds | أسرار الحضارات'}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              {isAr
                ? 'تنقيب علمي بطبقات أثرية حقيقية في الجيزة وأوغاريت وأور، مع خريطة تضم سوريا ولبنان والأردن وفلسطين ومختبر ترميم ومتحف افتراضي.'
                : 'Scientific stratified 3D excavation at Giza, Ugarit, and Ur with an interactive Levant map (Syria, Lebanon, Jordan, Palestine), lab, and museum.'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <DeepLinkShareButton
              lang={lang}
              gameId="ancient_worlds"
              compact
              variant="card"
              className="h-11 w-11 rounded-xl"
            />
            <button
              type="button"
              onClick={() => {
                trackPlayGame('ancient_worlds');
                if (onNavigatePath) onNavigatePath('/games/ancient-worlds');
                else launch('ancient_worlds', 'ancient_worlds');
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-6 text-sm font-black text-[#0B1120] transition hover:bg-[#FBBF24]"
            >
              <span>{isAr ? 'ابدأ الاستكشاف' : 'Explore Now'}</span>
              <PlayArrow className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* 0. New Flagship AAA Showcase: Royal Neon Drift 3D */}
        <div className="relative min-h-[210px] overflow-hidden rounded-3xl border-2 border-amber-400/65 bg-[#090d16] shadow-[0_18px_60px_-16px_rgba(245,185,66,0.55)] sm:min-h-[220px]">
          <img
            src="/assets/covers/royal_drift_banner.webp"
            srcSet="/assets/covers/royal_drift_banner_sm.webp 640w, /assets/covers/royal_drift_banner.webp 960w"
            sizes="(max-width: 768px) 100vw, 960px"
            width={960}
            height={540}
            alt={isAr ? 'سباق الدريفت الملكي 3D' : 'Royal Neon Drift 3D'}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090d16]/95 via-[#090d16]/78 to-[#090d16]/35" />
          <div className="relative flex flex-col justify-between gap-5 p-5 sm:p-7 lg:flex-row lg:items-center">
            <div className="space-y-2 lg:max-w-xl">
              <p className="text-xs font-black tracking-wide text-amber-300">
                {isAr ? 'إصدار AAA جديد · مجاني 100%' : 'New AAA Flagship · 100% Free'}
              </p>
              <h3 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                {isAr ? 'سباق الدريفت الملكي 3D' : 'Royal Neon Drift 3D'}
              </h3>
              <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                {isAr
                  ? '4 حلبات 3D بإنعكاسات المطر، 100 مرحلة بطولة العالم، قفزات خوارق، تدمير المنافسين بالنيترو، معرض تطوير 5 سيارات، وسباق أونلاين أو شاشة مقسمة.'
                  : '4 dynamic 3D wet-asphalt worlds, 100 career stages, jump ramps, nitro takedowns, 5 tunable hypercars, 2P split-screen & online rooms.'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <DeepLinkShareButton
                lang={lang}
                gameId="royal_drift"
                compact
                variant="gold"
                className="h-12 w-12 rounded-2xl"
              />
              <button
                type="button"
                onClick={() => launch('adrenaline', 'royal_drift')}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-7 text-sm font-black text-slate-950 shadow-[0_0_28px_rgba(245,185,66,0.55)] transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
              >
                <Car className="h-4 w-4" />
                <span>{isAr ? 'انطلق للسباق' : 'Play Now'}</span>
                <PlayArrow className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* 1. Featured Game Spotlight: Floor is Lava */}
        <div className="relative overflow-hidden rounded-3xl border border-orange-400/55 bg-gradient-to-br from-[#2C100B]/95 via-[#1C0F24]/95 to-[#0C1226]/95 p-5 shadow-[0_14px_50px_-16px_rgba(249,115,22,0.5)] sm:p-7">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -end-16 h-60 w-60 rounded-full bg-orange-500/25 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -start-12 h-56 w-56 rounded-full bg-rose-500/20 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2.5 lg:max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-orange-400/55 bg-gradient-to-br from-orange-500/35 to-rose-600/35 shadow-[0_0_24px_rgba(249,115,22,0.5)]">
                  <Flame className="h-6 w-6 text-amber-200" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-amber-500/20 px-3 py-0.5 text-[11px] font-extrabold text-amber-200">
                  <Sparkles className="h-3 w-3" />
                  <span>{isAr ? 'مميزة · مطوّرة حديثاً' : 'Featured · Newly Upgraded'}</span>
                </span>
                {isBetaGame('floor_lava') && <BetaGameBadge lang={lang} />}
                {stats.adrenaline.lavaBest > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-200 tabular-nums">
                    <Trophy className="h-3 w-3" />
                    <span>{`${stats.adrenaline.lavaBest}m`}</span>
                  </span>
                )}
              </div>

              <h3 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                {isAr
                  ? '🔥 الهروب من الحمم (Floor is Lava — المطوّرة حديثاً)'
                  : '🔥 Floor is Lava (Newly Upgraded Edition)'}
              </h3>
              <p className="text-xs leading-relaxed text-orange-100/90 sm:text-sm">
                {isAr
                  ? 'شخصية نينجا سايبر بوشاح متحرك، منصات أوبسيديان وحمم متفجّرة، صاروخ +20 منصة، درع حماية، مغناطيس عملات، ونظام إيقاف مؤقت.'
                  : 'Cyber-Ninja mascot with flowing cape, shattering obsidian ledges, 🚀 Jetpacks (+20), 🛡️ Shield, 🧲 Coin Magnet, bubbling magma & Pause mode.'}
              </p>
            </div>

            <div className="relative flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <button
                type="button"
                onClick={() => launch('adrenaline', 'floor_lava')}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 px-6 text-sm font-black text-slate-950 shadow-lg shadow-orange-500/35 transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
              >
                <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                <PlayArrow className="h-4 w-4 shrink-0" />
              </button>

              <DeepLinkShareButton
                lang={lang}
                gameId="floor_lava"
                compact={false}
                variant="default"
                className="h-12 rounded-2xl px-4 text-sm"
                label={isAr ? 'نسخ الرابط' : 'Copy Link'}
              />
            </div>
          </div>
        </div>

        {/* 2. Instant Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 text-xs font-extrabold transition-all sm:text-sm ${
                  active
                    ? 'border-[#F59E0B] bg-[#F59E0B] text-[#0B1120] shadow-md'
                    : 'border-slate-700/60 bg-[#151F32] text-slate-300 hover:border-[#F59E0B]/50 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3. All 13 Games Grid (3 columns desktop, 2 columns tablet/mobile) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {filteredGames.map((game) => {
            const Icon = game.icon;
            return (
              <div
                key={game.id}
                className={`group flex h-full flex-col justify-between gap-4 rounded-2xl border bg-[#151F32] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/65 sm:rounded-3xl sm:p-5 ${
                  game.isHot
                    ? 'border-[#F59E0B]/60 shadow-[0_0_24px_-12px_rgba(245,158,11,0.35)]'
                    : 'border-slate-700/50'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Icon + Quiet High Score Metadata */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-700/60 bg-[#0B1120] sm:h-12 sm:w-12"
                    >
                      <Icon className="h-5 w-5 text-[#F59E0B] sm:h-6 sm:w-6" />
                    </div>

                    <span
                      className={`inline-flex max-w-[115px] items-center gap-1 truncate font-mono text-[10px] font-bold tabular-nums sm:text-[11px] ${
                        game.hasScore ? 'text-[#FBBF24]' : 'text-slate-400'
                      }`}
                    >
                      {game.hasScore && <Trophy className="h-3 w-3 shrink-0 text-[#F59E0B]" />}
                      <span className="truncate">{game.scoreLabel}</span>
                    </span>
                  </div>

                  {/* Title & 1-Line Description */}
                  <div className="space-y-1">
                    {isBetaGame(game.id) && (
                      <div className="pb-0.5">
                        <BetaGameBadge lang={lang} />
                      </div>
                    )}
                    <h3 className="text-sm font-extrabold tracking-tight text-slate-50 group-hover:text-white sm:text-base">
                      {isAr ? game.titleAr : game.titleEn}
                    </h3>
                    <p className="line-clamp-1 text-[11px] text-slate-400 sm:text-xs">
                      {isAr ? game.descAr : game.descEn}
                    </p>
                  </div>
                </div>

                {/* Instant One-Click Play + Direct Share Link */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => launch(game.zone, game.id)}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] px-3 text-xs font-black text-[#0B1120] transition-colors hover:bg-[#FBBF24] active:scale-95 sm:h-10 sm:text-sm"
                  >
                    <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                    <PlayArrow className="h-3.5 w-3.5 shrink-0" />
                  </button>
                  <DeepLinkShareButton
                    lang={lang}
                    gameId={game.id}
                    compact
                    variant="card"
                    className="h-9 w-9 sm:h-10 sm:w-10"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Community Comments & Rewards Promo Section */}
        <CommunityCommentsSection lang={lang} onAddBonusCredits={onAddBonusCredits} />

        {/* Crawlable SEO Games Guide & Internal Links */}
        <SeoDetailSection pagePath="/games" lang={lang} onNavigatePath={onNavigatePath} />
      </div>
    </div>
  );
}
