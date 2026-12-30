import {lazy, Suspense, useEffect, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Crown,
  Dices,
  Layers,
  Target,
} from 'lucide-react';
import type {Language} from '../types';
import {useGameExit} from './campaign/GameExitContext';
import {ViralChallengeBar} from './campaign/ViralChallengeBar';
import {GameModeSelectorModal} from './strategy/GameModeSelectorModal';
import {HowToPlayModal} from './strategy/HowToPlayModal';
import type {StrategyGameId} from './strategy/strategyTypes';
import {STRATEGY_GAMES_COUNT, formatGamesCount} from '../data/gamesRegistry';
import {syncUrlToGameOrPortal} from '../utils/deepLinks';
import {
  STUDIO_FILTER_CLASSES,
  STUDIO_GLOW_CLASSES,
  useStudioMode,
} from '../hooks/useStudioMode';
import {SeoDetailSection} from './SeoDetailSection';
import {GameSeoGuideCard} from './seo/GameSeoGuideCard';
import {DeepLinkShareButton} from './common/DeepLinkShareButton';
import {GameChunkFallback} from './common/GameChunkFallback';
import {StudioModeButton} from './common/StudioModeButton';
import {markGameStart, trackPlayGame} from '../utils/gtagEvents';

const RoyalArcheryGame = lazy(() =>
  import('./strategy/archery/RoyalArcheryGame').then((m) => ({default: m.RoyalArcheryGame}))
);
const RoyalChessGame = lazy(() =>
  import('./strategy/chess/RoyalChessGame').then((m) => ({default: m.RoyalChessGame}))
);
const HelixSmashGame = lazy(() =>
  import('./strategy/helix/HelixSmashGame').then((m) => ({default: m.HelixSmashGame}))
);
const RoyalLudoGame = lazy(() =>
  import('./strategy/ludo/RoyalLudoGame').then((m) => ({default: m.RoyalLudoGame}))
);
const RoyalPoolGame = lazy(() =>
  import('./strategy/pool/RoyalPoolGame').then((m) => ({default: m.RoyalPoolGame}))
);

interface StrategyZoneViewProps {
  lang: Language;
  initialGame?: StrategyGameId | null;
  initialJoinRoom?: string | null;
  onBackToPortals?: () => void;
  onNavigatePath?: (path: string) => void;
}

export function StrategyZoneView({
  lang,
  initialGame = null,
  initialJoinRoom = null,
  onBackToPortals,
  onNavigatePath,
}: StrategyZoneViewProps) {
  const isAr = lang === 'ar';
  const {studioMode} = useStudioMode();
  const exitToGames = useGameExit();
  const handleBackToPortals = onBackToPortals || exitToGames;
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const OpenIcon = isAr ? ArrowLeft : ArrowRight;

  const [activeGame, setActiveGame] = useState<StrategyGameId | null>(initialGame);
  const [modeSelectGame, setModeSelectGame] = useState<StrategyGameId | null>(null);
  const [selectedModeForGame, setSelectedModeForGame] = useState<'ai' | 'private' | 'live' | null>(null);
  const [howToGame, setHowToGame] = useState<StrategyGameId | null>(null);

  useEffect(() => {
    if (initialGame) {
      setActiveGame(initialGame);
    }
  }, [initialGame]);

  // Keep browser URL synced with the currently opened game without reloading & scroll to top
  useEffect(() => {
    if (activeGame) {
      markGameStart(activeGame);
    }
    const roomToKeep = activeGame && activeGame === initialGame ? initialJoinRoom : null;
    syncUrlToGameOrPortal('strategy_zone', activeGame, roomToKeep);
    window.scrollTo(0, 0);
    document.querySelectorAll('.overflow-y-auto').forEach((el) => {
      if (el instanceof HTMLElement) {
        el.scrollTop = 0;
      }
    });
  }, [activeGame, initialGame, initialJoinRoom]);

  const getGameTitle = (id: StrategyGameId) => {
    if (id === 'pool') return 'J Pool Pro';
    if (id === 'chess') return isAr ? 'الشطرنج الملكي 3D' : 'Royal Staunton 3D Chess';
    if (id === 'ludo') return isAr ? 'لودو الملكي العالمي 3D' : 'Royal Ludo 4-Player Pro';
    if (id === 'archery') return isAr ? 'بطولة الرماية والسهام الملكية 3D' : 'Royal Archery & Darts Pro';
    return isAr ? 'تدمير البرج الحلزوني 3D' : 'Neon Helix Smash 3D';
  };

  const getGameIcon = (id: StrategyGameId) => {
    if (id === 'pool') return Target;
    if (id === 'chess') return Crown;
    if (id === 'ludo') return Dices;
    if (id === 'archery') return Crosshair;
    return Layers;
  };

  const openGameWithModeCheck = (gameId: StrategyGameId) => {
    trackPlayGame(gameId);
    if (gameId === 'pool' || gameId === 'helix' || gameId === 'archery' || gameId === 'ludo') {
      setSelectedModeForGame(null);
      setActiveGame(gameId);
    } else {
      setModeSelectGame(gameId);
    }
  };

  const poolCard = {
    id: 'pool' as StrategyGameId,
    icon: Target,
    accent: 'text-amber-300',
    badge: isAr ? 'جديد · فيزياء 60fps · أونلاين + 150 مرحلة' : 'NEW · 60fps Physics · Online + 150 Stages',
    title: 'J Pool Pro',
    subtitle: isAr
      ? '16 كرة ثلاثية الأبعاد · تصويب بالكرة الشبحية · مؤشر قوة سحب'
      : '16 Glossy 3D Balls · Ghost-Ball Laser Aim · Pull-Back Power Meter',
    desc: isAr
      ? 'فيزياء اصطدام حقيقية، طاولة زمردية وزرقاء ملكية، أصوات تصادم متدرجة القوة، ذكاء اصطناعي، تحدّي أونلاين مباشر، و150 مرحلة مهارات.'
      : 'Authentic elastic physics, emerald/royal-blue felt tables, velocity-scaled audio clacks, Smart AI, live online multiplayer, and 150 Trick-Shot stages.',
  };

  const boardGames: Array<{
    id: StrategyGameId;
    icon: typeof Crown;
    accent: string;
    borderHover: string;
    iconBg: string;
    badge: string;
    title: string;
    subtitle: string;
    desc: string;
  }> = [
    {
      id: 'chess',
      icon: Crown,
      accent: 'text-amber-300',
      borderHover: 'hover:border-amber-400/60',
      iconBg: 'border-amber-400/35 bg-amber-500/12',
      badge: isAr ? 'أونلاين + ذكاء اصطناعي' : 'Online + Smart AI',
      title: isAr ? 'الشطرنج الملكي 3D' : 'Royal Staunton 3D Chess',
      subtitle: isAr ? 'قطع ستونتون · تبييت · ترقية · أخذ بالتجاوز' : 'Staunton SVG · Castling · En Passant',
      desc: isAr
        ? 'قواعد الشطرنج الكاملة، 3 سمات للرقعة، ذكاء اصطناعي بـ 3 مستويات، ودعوة صديق عبر رابط خاص أو تحدّي مباشر أونلاين.'
        : 'Full FIDE rules, 3 luxury board themes, 3-level Minimax AI, and live cross-device online multiplayer.',
    },
    {
      id: 'ludo',
      icon: Dices,
      accent: 'text-amber-300',
      borderHover: 'hover:border-amber-400/75',
      iconBg: 'border-amber-400/45 bg-amber-500/15',
      badge: isAr ? 'جديد 3D · 2–4 لاعبين أونلاين ومحلي' : 'NEW 3D · 2–4P Online & Local',
      title: isAr ? 'لودو الملكي العالمي 3D' : 'Royal Ludo 4-Player Pro',
      subtitle: isAr ? 'رقعة ماهوجني وذهب · نرد 3D دوّار · متجر مجاني' : 'Mahogany & Gold Board · 3D Tumbling Die · Armory',
      desc: isAr
        ? 'لوحة لودو فاخرة بـ 4 ممالك مخملية وبيادق تاجية لامعة، نرد ثلاثي الأبعاد دوّار، بطولة فردية، لعب على نفس الجهاز، وغرف تحدي أونلاين.'
        : 'Luxury velvet-and-gold Ludo board with glossy crown pawns, tumbling 3D diamond die, Solo Tournament, Pass & Play, and 2–4P rooms.',
    },
    {
      id: 'archery',
      icon: Crosshair,
      accent: 'text-amber-300',
      borderHover: 'hover:border-amber-400/75',
      iconBg: 'border-amber-400/45 bg-amber-500/15',
      badge: isAr ? 'جديد 3D · حتى 4 لاعبين + 100 مرحلة' : 'NEW 3D · 2–4P + 100 Stages',
      title: isAr ? 'بطولة الرماية والسهام الملكية 3D' : 'Royal Archery & Darts Pro',
      subtitle: isAr
        ? 'كاميرا Bullet-Time · 30–90م + دارتس 301/501 · متجر مجاني'
        : 'Bullet-Time Cam · 30–90m Bow + 301/501 Darts · Free Armory',
      desc: isAr
        ? 'استعد لقوس مرن ثلاثي الأبعاد مع إضاءة استوديو ليلية، قصر ملكي، نادي سهام ماوغاني، رياح حية، تحدّي 2–4 لاعبين محلياً وأونلاين.'
        : 'First-person flexing bow & sisal dartboard with volumetric lighting, Bullet-Time slow-mo follow cam, 2–4P rooms & 100 skill stages.',
    },
    {
      id: 'helix',
      icon: Layers,
      accent: 'text-cyan-300',
      borderHover: 'hover:border-cyan-400/70',
      iconBg: 'border-cyan-400/40 bg-cyan-500/15',
      badge: isAr ? 'جديد 3D · 60 FPS + 150 مرحلة' : 'NEW 3D · 60 FPS + 150 Stages',
      title: isAr ? 'تدمير البرج الحلزوني 3D' : 'Neon Helix Smash 3D',
      subtitle: isAr ? 'كومبو ناري · تحطيم حلقات · لمس 1:1 فائق السلاسة' : 'Fireball Smash · Shattering Rings · 1:1 Twist Control',
      desc: isAr
        ? 'أدر البرج الحلزوني ثلاثي الأبعاد لإسقاط كرة الطاقة عبر الفتحات، تجنّب المناطق الحمراء الشائكة، واشعل كرة التدمير لتحطيم الحلقات في 150 مرحلة.'
        : 'Twist the neon 3D tower to drop the energy sphere through gaps, dodge spiked danger zones, and ignite Fireball Smash across 150 stages.',
    },
  ];

  if (activeGame) {
    return (
      <div className="min-h-full overflow-y-auto bg-[#0B1120]">
        <div className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden p-2 sm:h-[calc(100dvh-4rem)] sm:p-4">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (handleBackToPortals) {
                handleBackToPortals();
              } else {
                setActiveGame(null);
                setSelectedModeForGame(null);
              }
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 text-xs font-bold text-[#F59E0B] transition hover:border-[#F59E0B]/60 hover:text-[#FBBF24]"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{isAr ? 'الألعاب' : 'Games'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <StudioModeButton lang={lang} compact />
          </div>
        </div>

        <div className="mb-2 shrink-0">
          <ViralChallengeBar
            lang={lang}
            view="strategy_zone"
            gameId={activeGame}
            roomCode={activeGame === initialGame ? initialJoinRoom : null}
          />
        </div>

        <div
          className={`juzoor-studio-wrapper min-h-0 flex-1 rounded-2xl transition-all duration-300 ${
            studioMode ? `${STUDIO_FILTER_CLASSES} ${STUDIO_GLOW_CLASSES}` : ''
          }`}
        >
          <Suspense fallback={<GameChunkFallback lang={lang} minHeightClass="h-full min-h-[420px]" />}>
          {activeGame === 'pool' && (
            <RoyalPoolGame
              lang={lang}
              initialJoinRoom={initialGame === 'pool' ? initialJoinRoom : null}
              initialMode={activeGame === initialGame && initialJoinRoom ? 'private' : selectedModeForGame}
            />
          )}
          {activeGame === 'chess' && (
            <RoyalChessGame
              lang={lang}
              initialJoinRoom={initialGame === 'chess' ? initialJoinRoom : null}
              initialMode={activeGame === initialGame && initialJoinRoom ? 'private' : selectedModeForGame}
            />
          )}
          {activeGame === 'ludo' && (
            <RoyalLudoGame
              lang={lang}
              initialJoinRoom={initialGame === 'ludo' ? initialJoinRoom : null}
              initialMode={activeGame === initialGame && initialJoinRoom ? 'private' : selectedModeForGame}
            />
          )}
          {activeGame === 'archery' && (
            <RoyalArcheryGame
              lang={lang}
              initialJoinRoom={initialGame === 'archery' ? initialJoinRoom : null}
              initialMode={activeGame === initialGame && initialJoinRoom ? 'private' : selectedModeForGame}
            />
          )}
          {activeGame === 'helix' && (
            <HelixSmashGame lang={lang} onBackToHub={() => {
              setActiveGame(null);
              setSelectedModeForGame(null);
            }} />
          )}
          </Suspense>
        </div>
        </div>
        <div className="mx-auto w-full max-w-5xl px-3.5 pb-10 pt-4 sm:px-6">
          <GameSeoGuideCard gameId={activeGame} lang={lang} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full overflow-y-auto bg-[#0B1120] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-5xl space-y-7 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:pb-14">
        <div className="space-y-4">
          {handleBackToPortals && (
            <button
              type="button"
              onClick={handleBackToPortals}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-semibold text-[#F59E0B] transition-colors hover:text-[#FBBF24]"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{isAr ? 'العودة للبوابات' : 'Back to Portals'}</span>
            </button>
          )}

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#F59E0B]">
              {isAr
                ? `${formatGamesCount(STRATEGY_GAMES_COUNT, 'ar')} كبرى · لعب جماعي أونلاين عبر Supabase · دليل تعلّم تفاعلي لكل لعبة`
                : `${STRATEGY_GAMES_COUNT} Flagship Titles · Supabase Online Multiplayer · Visual How-to-Play Guides`}
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              {isAr ? 'بوابة الألعاب الكبرى والتحدي أونلاين' : 'Pro Strategy & Online Arena'}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
              {isAr
                ? 'اختر لعبتك المفضلة وتحدّى الذكاء الاصطناعي أو أصدقاءك أونلاين عبر رابط دعوة مباشر أو قائمة المتواجدين مجاناً.'
                : 'Pick a flagship title and challenge Smart AI, friends via invite link, or live online players at zero API cost.'}
            </p>
          </div>
        </div>

        {/* Featured Full-Width Royal 8-Ball Pool Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => openGameWithModeCheck('pool')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openGameWithModeCheck('pool');
            }
          }}
          className="group relative flex w-full cursor-pointer flex-col justify-between gap-5 overflow-hidden rounded-3xl border border-[#F59E0B]/55 bg-[#151F32] p-6 text-start shadow-[0_12px_40px_-20px_rgba(245,158,11,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B] sm:flex-row sm:items-center sm:p-8"
        >
          <div className="relative space-y-3 sm:max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#0B1120]">
                <Target className="h-6 w-6 text-[#F59E0B]" />
              </div>
              <span className="font-mono text-xs font-bold text-[#F59E0B]">
                {poolCard.badge}
              </span>
            </div>
            <h3 className="text-xl font-bold tracking-tight text-slate-50 sm:text-2xl">
              {poolCard.title}
            </h3>
            <p className="text-xs font-semibold text-[#FBBF24]">{poolCard.subtitle}</p>
            <p className="text-sm leading-relaxed text-slate-300">{poolCard.desc}</p>
          </div>
          <div className="relative flex shrink-0 items-center gap-2.5">
            <DeepLinkShareButton
              lang={lang}
              gameId="pool"
              compact
              variant="gold"
              className="h-12 w-12 rounded-2xl"
            />
            <div className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-6 py-3.5 text-sm font-black text-[#0B1120] shadow-lg transition group-hover:bg-[#FBBF24]">
              <span>{isAr ? 'العب البلياردو' : 'Play 8-Ball Pool'}</span>
              <OpenIcon className="h-4 w-4 shrink-0" />
            </div>
          </div>
        </div>

        {/* 2x2 Grid for Chess, Ludo, Archery, Helix */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {boardGames.map((game) => {
            const Icon = game.icon;
            return (
              <div
                key={game.id}
                role="button"
                tabIndex={0}
                onClick={() => openGameWithModeCheck(game.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openGameWithModeCheck(game.id);
                  }
                }}
                className="group flex h-full cursor-pointer flex-col justify-between gap-6 rounded-3xl border border-slate-700/45 bg-[#151F32] p-6 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/60 sm:p-7"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-700/60 bg-[#0B1120]">
                      <Icon className="h-6 w-6 text-[#F59E0B]" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-slate-400">
                        {game.badge}
                      </span>
                      <DeepLinkShareButton
                        lang={lang}
                        gameId={game.id}
                        compact
                        variant="card"
                        className="h-8 w-8"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg font-bold tracking-tight text-slate-50 group-hover:text-white">
                      {game.title}
                    </h3>
                    <p className="text-xs font-medium text-[#FBBF24]">{game.subtitle}</p>
                    <p className="text-sm leading-relaxed text-slate-400">{game.desc}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-700/50 pt-4 text-sm font-semibold">
                  <span className="text-xs font-normal text-slate-400">
                    {isAr ? 'دليل شرح تفاعلي + ملء الشاشة' : 'Visual Guide + Fullscreen'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#F59E0B] transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                    <span>{isAr ? 'ابدأ اللعب' : 'Play Now'}</span>
                    <OpenIcon className="h-4 w-4 shrink-0" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <SeoDetailSection pagePath="/arena" lang={lang} onNavigatePath={onNavigatePath} />
      </div>

      <GameModeSelectorModal
        open={Boolean(modeSelectGame)}
        lang={lang}
        gameId={modeSelectGame || 'chess'}
        gameTitle={modeSelectGame ? getGameTitle(modeSelectGame) : ''}
        gameIcon={modeSelectGame ? getGameIcon(modeSelectGame) : Crown}
        onSelectAi={() => {
          const g = modeSelectGame;
          setModeSelectGame(null);
          setSelectedModeForGame('ai');
          if (g) setActiveGame(g);
        }}
        onSelectPrivateInvite={() => {
          const g = modeSelectGame;
          setModeSelectGame(null);
          setSelectedModeForGame('private');
          if (g) setActiveGame(g);
        }}
        onSelectLiveLobby={() => {
          const g = modeSelectGame;
          setModeSelectGame(null);
          setSelectedModeForGame('live');
          if (g) setActiveGame(g);
        }}
        onOpenHowToPlay={() => {
          const g = modeSelectGame;
          setModeSelectGame(null);
          if (g) setHowToGame(g);
        }}
        onClose={() => setModeSelectGame(null)}
      />

      <HowToPlayModal
        open={Boolean(howToGame)}
        gameId={howToGame || 'chess'}
        lang={lang}
        onClose={() => setHowToGame(null)}
      />
    </div>
  );
}
