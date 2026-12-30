import {
  Award,
  Flame,
  Lock,
  Send,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {Language} from '../../../types';
import {
  POOL_ARENAS,
  getDifficultyLabel,
  isArenaUnlocked,
  isTrophyEarned,
} from './poolArenas';
import {
  CUE_SKINS,
  PLAYER_MEDALLIONS,
  getRankForXp,
} from './poolCosmetics';
import type {PlayerMedallionDef, PoolProfile} from './poolCosmetics';
import {PoolTrophySvg} from './PoolTrophySvg';

interface PoolProfileModalProps {
  open: boolean;
  lang: Language;
  profile: PoolProfile;
  playerName: string;
  onOpenCues: () => void;
  onRemoveFriend?: (id: string) => void;
  onInviteFriend?: () => void;
  onClose: () => void;
}

function MedallionCrestSvg({
  medallion,
  unlocked,
}: {
  medallion: PlayerMedallionDef;
  unlocked: boolean;
}) {
  const strokeColor = unlocked ? medallion.accent : '#334155';
  const fillBg = unlocked ? medallion.secondary : '#0B1120';
  const iconFill = unlocked ? medallion.accent : '#475569';

  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <polygon
        points="32,4 56,16 56,42 32,60 8,42 8,16"
        fill={fillBg}
        stroke={strokeColor}
        strokeWidth="2.4"
      />
      <polygon
        points="32,10 50,19 50,39 32,53 14,39 14,19"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1"
        opacity={unlocked ? '0.65' : '0.35'}
      />
      {medallion.id === 'first_strike' && (
        <path d="M35 16 L21 34 H31 L29 48 L43 30 H33 Z" fill={iconFill} />
      )}
      {medallion.id === 'table_tactician' && (
        <g>
          <circle cx="32" cy="31" r="11" fill="none" stroke={iconFill} strokeWidth="2.4" />
          <circle cx="32" cy="31" r="4" fill={iconFill} />
          <line x1="32" y1="16" x2="32" y2="21" stroke={iconFill} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="32" y1="41" x2="32" y2="46" stroke={iconFill} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="17" y1="31" x2="22" y2="31" stroke={iconFill} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="42" y1="31" x2="47" y2="31" stroke={iconFill} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {medallion.id === 'crown_contender' && (
        <g transform="translate(16, 19)">
          <path d="M2 21 L5 7 L11 14 L16 3 L21 14 L27 7 L30 21 Z" fill={iconFill} />
          <rect x="3" y="23" width="26" height="3.5" rx="1.75" fill={iconFill} />
        </g>
      )}
      {medallion.id === 'juzoor_sovereign' && (
        <g>
          <path
            d="M32 14 L36.5 25 L48 26 L39 33.8 L41.8 45 L32 39 L22.2 45 L25 33.8 L16 26 L27.5 25 Z"
            fill={iconFill}
          />
          <circle cx="32" cy="31" r="3.2" fill="#0B1120" />
        </g>
      )}
    </svg>
  );
}

export function PoolProfileModal({
  open,
  lang,
  profile,
  playerName,
  onOpenCues,
  onRemoveFriend,
  onInviteFriend,
  onClose,
}: PoolProfileModalProps) {
  if (!open) return null;

  const isAr = lang === 'ar';
  const rank = getRankForXp(profile.xp);
  const progressPct =
    rank.nextXp === null
      ? 100
      : Math.max(4, Math.min(100, ((profile.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100));

  const matchesPlayed = profile.wins + profile.losses;
  const accuracyPct =
    (profile.shotsTaken || 0) > 0
      ? Math.round(((profile.shotsSuccessful || 0) / (profile.shotsTaken || 1)) * 100)
      : 0;
  const activeCue = CUE_SKINS[profile.equippedCue];
  const arenaWins = profile.arenaWins || {};
  const earnedTrophiesCount = POOL_ARENAS.filter((a) => isTrophyEarned(a.id, arenaWins)).length;
  const friends = profile.friends || [];
  const unlockedMedallionsCount = PLAYER_MEDALLIONS.filter((m) => profile.wins >= m.requiredWins).length;

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center bg-[#0B1120]/88 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'بطاقة اللاعب الاحترافية' : 'Juzoor Player Card'}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#F59E0B]/35 bg-[#0B1120] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1E293B] bg-[#151F32] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#F59E0B]/60 bg-[#0B1120]">
              <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
                <path d="M6 27 L9 12 L15.5 19 L20 7 L24.5 19 L31 12 L34 27 Z" fill="#F59E0B" />
                <rect x="7" y="29" width="26" height="4" rx="2" fill="#F59E0B" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-black text-white sm:text-lg">
                {playerName || (isAr ? 'لاعب JuzoorPlay' : 'JuzoorPlay Player')}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                <span style={{color: rank.color}}>{isAr ? rank.labelAr : rank.labelEn}</span>
                <span className="text-slate-600">·</span>
                <span className="font-mono tabular-nums text-[#F59E0B]">
                  {profile.coins.toLocaleString()} {isAr ? 'عملة' : 'Coins'}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-mono tabular-nums text-slate-300">{profile.xp} XP</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] text-slate-300 transition hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          {/* Rank XP Progress */}
          <div className="rounded-2xl border border-[#1E293B] bg-[#151F32] p-4">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <Award className="h-4 w-4 text-[#F59E0B]" />
                {isAr ? `الرتبة: ${rank.labelAr}` : `Rank: ${rank.labelEn}`}
              </span>
              <span className="font-mono tabular-nums text-[#F59E0B]">
                {rank.nextXp !== null ? `${profile.xp} / ${rank.nextXp} XP` : 'MAX'}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1120]">
              <div
                className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
                style={{width: `${progressPct}%`}}
              />
            </div>
          </div>

          {/* 5 Core Pro Stats Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-2xl border border-[#1E293B] bg-[#151F32] p-3 text-center">
              <Trophy className="mx-auto mb-1 h-4 w-4 text-[#F59E0B]" />
              <div className="font-mono text-lg font-black tabular-nums text-white">
                {matchesPlayed}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-400">
                {isAr ? 'المباريات' : 'Matches'}
              </div>
            </div>

            <div className="rounded-2xl border border-[#F59E0B]/35 bg-[#151F32] p-3 text-center">
              <Award className="mx-auto mb-1 h-4 w-4 text-emerald-400" />
              <div className="font-mono text-lg font-black tabular-nums text-emerald-300">
                {profile.wins}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-400">
                {isAr ? 'الانتصارات' : 'Wins'}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1E293B] bg-[#151F32] p-3 text-center">
              <Sparkles className="mx-auto mb-1 h-4 w-4 text-sky-400" />
              <div className="font-mono text-lg font-black tabular-nums text-sky-300">
                {accuracyPct}%
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-400">
                {isAr ? 'نسبة الدقة' : 'Accuracy %'}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1E293B] bg-[#151F32] p-3 text-center">
              <Flame className="mx-auto mb-1 h-4 w-4 text-amber-400" />
              <div className="font-mono text-lg font-black tabular-nums text-amber-300">
                {profile.bestStreak}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-400">
                {isAr ? 'أطول سلسلة فوز' : 'Best Streak'}
              </div>
            </div>

            <div className="col-span-2 rounded-2xl border border-[#1E293B] bg-[#151F32] p-3 text-center sm:col-span-1">
              <Target className="mx-auto mb-1 h-4 w-4 text-[#F59E0B]" />
              <div className="font-mono text-lg font-black tabular-nums text-white">
                {profile.ballsPotted || 0}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-400">
                {isAr ? 'إجمالي الكرات' : 'Total Balls'}
              </div>
            </div>
          </div>

          {/* Equipped Cue Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E293B] bg-[#151F32] px-4 py-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold text-slate-400">
                {isAr ? 'العصا المُجهّزة حالياً' : 'Equipped Cue'}
              </span>
              <span className="block truncate text-sm font-black text-white">
                {isAr ? activeCue.nameAr : activeCue.nameEn}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCues();
              }}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#F59E0B] px-3.5 text-xs font-black text-[#0B1120] transition hover:bg-[#FBBF24]"
            >
              <span>{isAr ? 'تطوير العصي والمتجر' : 'Upgrade Cues'}</span>
            </button>
          </div>

          {/* World Civilizations Trophies Shelf */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-slate-100">
                <Trophy className="h-4 w-4 text-[#F59E0B]" />
                {isAr ? 'كؤوس حضارات العالم' : 'World Civilizations Trophies'}
              </span>
              <span className="font-mono tabular-nums text-[#F59E0B]">
                {earnedTrophiesCount} / {POOL_ARENAS.length}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {POOL_ARENAS.map((arena) => {
                const unlocked = isArenaUnlocked(arena.id, arenaWins);
                const earned = isTrophyEarned(arena.id, arenaWins);
                const winsHere = Math.min(arena.requiredWins, arenaWins[arena.id] ?? 0);
                const pct = Math.min(100, Math.round((winsHere / arena.requiredWins) * 100));

                return (
                  <div
                    key={arena.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                      earned
                        ? 'border-[#F59E0B]/65 bg-[#151F32]'
                        : unlocked
                          ? 'border-[#1E293B] bg-[#151F32]'
                          : 'border-[#1E293B] bg-[#0B1120]/75 opacity-65'
                    }`}
                  >
                    <PoolTrophySvg
                      arenaId={arena.id}
                      unlocked={unlocked}
                      earned={earned}
                      className="h-12 w-12"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h4 className="truncate text-xs font-black text-white">
                          {isAr ? arena.nameAr : arena.nameEn}
                        </h4>
                        {!unlocked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        ) : earned ? (
                          <span className="shrink-0 rounded-md bg-[#F59E0B]/20 px-1.5 py-0.5 text-[9px] font-black text-[#F59E0B]">
                            {isAr ? 'مُكتسب' : 'Won'}
                          </span>
                        ) : (
                          <span className="shrink-0 text-[9px] font-bold text-slate-400">
                            {getDifficultyLabel(arena.aiDifficulty, isAr)}
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: earned ? '#F59E0B' : arena.accentColor,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
                        <span className="text-slate-400">
                          {isAr
                            ? `${winsHere}/${arena.requiredWins} فوز`
                            : `${winsHere}/${arena.requiredWins} wins`}
                        </span>
                        <span className="text-[#F59E0B]">
                          +{arena.prizePot.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Saved Friends List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-slate-100">
                <Users className="h-4 w-4 text-sky-400" />
                {isAr ? 'قائمة الأصدقاء' : 'Friends List'}
              </span>
              <span className="font-mono tabular-nums text-slate-400">{friends.length}</span>
            </div>

            {friends.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-[#1E293B] bg-[#151F32]/50 px-4 py-3 text-xs text-slate-400">
                <UserPlus className="h-4 w-4 shrink-0 text-slate-500" />
                <span>
                  {isAr
                    ? 'أضف خصومك من زر "+ إضافة صديق" أثناء اللعب أونلاين لتحديهم لاحقاً.'
                    : 'Use "+ Add Friend" during online matches to save opponents here.'}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#1E293B] bg-[#151F32] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1120] text-[11px] font-black text-[#F59E0B]">
                        {friend.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-100">
                        {friend.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {onInviteFriend && (
                        <button
                          type="button"
                          onClick={onInviteFriend}
                          className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#F59E0B]/15 px-2 text-[10px] font-black text-[#F59E0B] transition hover:bg-[#F59E0B] hover:text-[#0B1120]"
                        >
                          <Send className="h-3 w-3" />
                          <span>{isAr ? 'دعوة' : 'Invite'}</span>
                        </button>
                      )}
                      {onRemoveFriend && (
                        <button
                          type="button"
                          onClick={() => onRemoveFriend(friend.id)}
                          aria-label={isAr ? 'حذف صديق' : 'Remove friend'}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Original JuzoorPlay Medallions (Compact) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">
                {isAr ? 'الأوسمة الملكية' : 'Royal Medallions'}
              </span>
              <span className="font-mono tabular-nums text-[#F59E0B]">
                {unlockedMedallionsCount} / {PLAYER_MEDALLIONS.length}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PLAYER_MEDALLIONS.map((m) => {
                const unlocked = profile.wins >= m.requiredWins;
                const progressWins = Math.min(profile.wins, m.requiredWins);
                return (
                  <div
                    key={m.id}
                    className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition ${
                      unlocked
                        ? 'border-[#F59E0B]/40 bg-[#151F32]'
                        : 'border-[#1E293B] bg-[#0B1120]/70 opacity-70'
                    }`}
                  >
                    <MedallionCrestSvg medallion={m} unlocked={unlocked} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h4 className="truncate text-xs font-black text-white">
                          {isAr ? m.nameAr : m.nameEn}
                        </h4>
                        {!unlocked && <Lock className="h-3 w-3 shrink-0 text-slate-500" />}
                      </div>
                      <span
                        className="mt-0.5 inline-block font-mono text-[10px] font-bold tabular-nums"
                        style={{color: unlocked ? m.accent : '#64748B'}}
                      >
                        {unlocked
                          ? isAr
                            ? 'مُكتسب'
                            : 'Unlocked'
                          : isAr
                            ? `${progressWins}/${m.requiredWins} فوز`
                            : `${progressWins}/${m.requiredWins} wins`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
