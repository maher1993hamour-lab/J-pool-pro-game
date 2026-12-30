import {useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Play,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {Language, WorkspaceView} from '../../types';
import {
  AnyGameId,
  CAMPAIGN_TIERS,
  GameMode,
  getLevelGoal,
  getTierForLevel,
  TOTAL_CAMPAIGN_LEVELS,
} from './campaignTypes';
import {ViralChallengeBar} from './ViralChallengeBar';

function getZoneViewForGame(gameId: AnyGameId): WorkspaceView {
  if (
    gameId === 'sky_dash' ||
    gameId === 'brick_breaker' ||
    gameId === 'cosmic_dodge' ||
    gameId === 'magnetic_sling' ||
    gameId === 'traffic_master'
  ) {
    return 'arcade';
  }
  if (
    gameId === 'smash_blast' ||
    gameId === 'floor_lava' ||
    gameId === 'lightning_reflex' ||
    gameId === 'freefall_panic'
  ) {
    return 'adrenaline';
  }
  if (gameId === 'sequence' || gameId === 'math' || gameId === 'reaction' || gameId === 'stroop') {
    return 'brain_gym';
  }
  return 'troll_zone';
}

interface GameModeHeaderProps {
  lang: Language;
  gameId: AnyGameId;
  mode: GameMode;
  unlockedLevel: number;
  selectedLevel: number;
  completedLevels: number[];
  endlessBestText: string;
  accentColor?: string;
  onModeChange: (mode: GameMode) => void;
  onSelectLevel: (level: number) => void;
  onContinueCurrent: () => void;
}

export function GameModeHeader({
  lang,
  gameId,
  mode,
  unlockedLevel,
  selectedLevel,
  completedLevels,
  endlessBestText,
  accentColor = '#38BDF8',
  onModeChange,
  onSelectLevel,
  onContinueCurrent,
}: GameModeHeaderProps) {
  const isAr = lang === 'ar';
  const [showGrid, setShowGrid] = useState(false);
  const [activeTierIndex, setActiveTierIndex] = useState<number | 'all'>('all');

  const currentTier = getTierForLevel(selectedLevel);
  const currentGoal = getLevelGoal(gameId, selectedLevel);
  const isSelectedUnlocked = selectedLevel <= unlockedLevel;

  const filteredLevels = Array.from({length: TOTAL_CAMPAIGN_LEVELS}, (_, i) => i + 1).filter(
    (lvl) => {
      if (activeTierIndex === 'all') return true;
      const tier = CAMPAIGN_TIERS[activeTierIndex];
      return lvl >= tier.minLevel && lvl <= tier.maxLevel;
    }
  );

  return (
    <div className="space-y-3">
      {/* Unified Viral Challenge & Direct Link Header */}
      <ViralChallengeBar lang={lang} view={getZoneViewForGame(gameId)} gameId={gameId} />

      {/* Dual Mode Switcher Bar */}
      <div className="flex flex-col gap-2 rounded-2xl border border-[#1E293B] bg-[#151F32]/90 p-2 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1.5 sm:w-auto">
          {/* Campaign Mode Button */}
          <button
            type="button"
            onClick={() => onModeChange('campaign')}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              mode === 'campaign'
                ? 'bg-[#F59E0B] text-[#0B1120] shadow-lg shadow-[#F59E0B]/20 ring-2 ring-[#F59E0B]/50'
                : 'bg-[#0B1120]/70 text-slate-300 hover:bg-[#1E293B] hover:text-white'
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0" />
            <span>
              {isAr ? '🏆 وضع الـ 150 مرحلة' : '🏆 150-Level Campaign'}
            </span>
            <span className="rounded-full bg-[#0B1120]/30 px-1.5 py-0.5 text-[10px] font-extrabold text-current">
              {unlockedLevel}/150
            </span>
          </button>

          {/* Endless Mode Button */}
          <button
            type="button"
            onClick={() => onModeChange('endless')}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              mode === 'endless'
                ? 'bg-sky-500 text-[#0B1120] shadow-lg shadow-sky-500/20 ring-2 ring-sky-400/50'
                : 'bg-[#0B1120]/70 text-slate-300 hover:bg-[#1E293B] hover:text-white'
            }`}
          >
            <InfinityIcon className="h-4 w-4 shrink-0" />
            <span>
              {isAr ? '♾️ الوضع اللانهائي' : '♾️ Endless Mode'}
            </span>
            <span className="rounded-full bg-slate-950/30 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-200">
              {endlessBestText}
            </span>
          </button>
        </div>

        {/* Quick Action in Campaign Mode + Copy Direct Invite Link */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {mode === 'campaign' ? (
            <>
              <button
                type="button"
                onClick={onContinueCurrent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 transition-all hover:bg-amber-500/25"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>
                  {isAr
                    ? `تابع من المرحلة ${unlockedLevel}`
                    : `Continue Level ${unlockedLevel}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:bg-white/10 hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span>{isAr ? 'خريطة المراحل (1-150)' : 'Level Map (1-150)'}</span>
                {showGrid ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span>
                {isAr
                  ? 'سرعة متصاعدة بلا توقف · احصد أعلى رقم قياسي!'
                  : 'Escalating speed · Chase personal high score!'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Campaign Active Level Banner */}
      {mode === 'campaign' && (
        <div
          className={`relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 transition-all ${currentTier.border} bg-gradient-to-r ${currentTier.color}`}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="text-base">{currentTier.badge}</span>
                <span className="rounded-full bg-slate-900/60 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  {isAr
                    ? `المرحلة ${selectedLevel} من 150`
                    : `Level ${selectedLevel} of 150`}
                </span>
                <span className="text-slate-300">
                  {isAr ? currentTier.rankAr : currentTier.rankEn}
                </span>
                {completedLevels.includes(selectedLevel) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    {isAr ? 'تم الاجتياز' : 'Cleared'}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-extrabold text-white sm:text-base">
                {isAr ? currentGoal.labelAr : currentGoal.labelEn}
              </h3>
              <p className="text-xs text-slate-300">
                {isAr ? currentGoal.subAr : currentGoal.subEn}
              </p>
            </div>

            {/* Quick jump prev/next */}
            <div className="flex items-center gap-1.5 self-end sm:self-center">
              <button
                type="button"
                disabled={selectedLevel <= 1}
                onClick={() => onSelectLevel(Math.max(1, selectedLevel - 1))}
                className="rounded-lg border border-white/10 bg-slate-900/60 px-2.5 py-1 text-xs font-bold text-white transition-all hover:bg-slate-800 disabled:opacity-40"
              >
                {isAr ? '◀ السابقة' : '◀ Prev'}
              </button>
              <button
                type="button"
                disabled={selectedLevel >= unlockedLevel}
                onClick={() =>
                  onSelectLevel(Math.min(unlockedLevel, selectedLevel + 1))
                }
                className="rounded-lg border border-amber-500/40 bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-200 transition-all hover:bg-amber-500/30 disabled:opacity-40"
              >
                {isAr ? 'التالية ▶' : 'Next ▶'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expandable 150-Level Grid Modal/Drawer */}
      {mode === 'campaign' && showGrid && (
        <div className="rounded-2xl border border-[#1E293B] bg-[#0B1120]/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" />
              <h4 className="text-sm font-extrabold text-white">
                {isAr ? 'خريطة الـ 150 مرحلة' : '150-Level Campaign Grid'}
              </h4>
              <span className="text-xs text-slate-400">
                ({completedLevels.length} / 150{' '}
                {isAr ? 'مكتملة' : 'completed'})
              </span>
            </div>

            {/* Tier Filters */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveTierIndex('all')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                  activeTierIndex === 'all'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {isAr ? 'الكل (1-150)' : 'All (1-150)'}
              </button>
              {CAMPAIGN_TIERS.map((tier, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTierIndex(idx)}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all ${
                    activeTierIndex === idx
                      ? 'bg-white/20 text-white'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{tier.badge}</span>
                  <span>{tier.minLevel}-{tier.maxLevel}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Grid of Level Badges */}
          <div className="grid max-h-64 grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10 md:grid-cols-15">
            {filteredLevels.map((lvl) => {
              const isUnlocked = lvl <= unlockedLevel;
              const isSelected = lvl === selectedLevel;
              const isCleared = completedLevels.includes(lvl);
              const tier = getTierForLevel(lvl);

              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    onSelectLevel(lvl);
                    setShowGrid(false);
                  }}
                  className={`group relative flex flex-col items-center justify-center rounded-xl p-1.5 text-center transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/40 ring-2 ring-white scale-105'
                      : isCleared
                      ? 'bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/60'
                      : isUnlocked
                      ? 'bg-slate-800/80 border border-white/10 text-white hover:bg-slate-700 hover:scale-105'
                      : 'bg-slate-900/40 border border-white/5 text-slate-600 cursor-not-allowed opacity-50'
                  }`}
                  title={`${isAr ? 'المرحلة' : 'Level'} ${lvl} - ${
                    isAr ? tier.rankAr : tier.rankEn
                  }`}
                >
                  <span className="text-[11px] font-extrabold">{lvl}</span>
                  <div className="mt-0.5 text-[9px]">
                    {isCleared ? (
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />
                    ) : !isUnlocked ? (
                      <Lock className="h-2.5 w-2.5 text-slate-600" />
                    ) : (
                      <span className="opacity-80">{tier.badge}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
