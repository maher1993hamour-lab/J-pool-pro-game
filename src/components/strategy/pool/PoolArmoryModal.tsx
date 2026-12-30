import {useEffect, useState} from 'react';
import {ArrowUpCircle, Award, Check, Coins, Crown, Lock, Palette, Sparkles, X} from 'lucide-react';
import type {Language} from '../../../types';
import {
  CUE_STAT_META,
  MAX_CUE_STAT_LEVEL,
  getUpgradeCoinCost,
} from './poolArenas';
import type {CueStatKey} from './poolArenas';
import {
  CUE_SKINS,
  FELT_THEMES,
  SHOP_CUE_IDS,
  SHOP_THEME_IDS,
  getRankForXp,
} from './poolCosmetics';
import type {CueSkinDef, CueSkinId, FeltThemeDef, FeltThemeId, PoolProfile} from './poolCosmetics';

export type ShopTabId = 'tables' | 'cues';

interface PoolArmoryModalProps {
  open: boolean;
  lang: Language;
  profile: PoolProfile;
  initialTab?: ShopTabId;
  onSelectCue: (id: CueSkinId) => void;
  onSelectTheme: (id: FeltThemeId) => void;
  onUpgradeStat: (stat: CueStatKey) => void;
  onClose: () => void;
}

function CuePreviewSvg({cue}: {cue: CueSkinDef}) {
  return (
    <svg viewBox="0 0 240 22" className="h-6 w-full">
      <defs>
        <linearGradient id={`shaft-${cue.id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={cue.shaftStart} />
          <stop offset="100%" stopColor={cue.shaftEnd} />
        </linearGradient>
        <pattern id={`carbon-${cue.id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="6" fill="rgba(255,255,255,0.12)" />
          <rect x="3" width="3" height="6" fill="rgba(0,0,0,0.35)" />
        </pattern>
      </defs>
      {cue.accentGlow && (
        <line x1="10" y1="11" x2="232" y2="11" stroke={cue.accentGlow} strokeWidth="9" strokeLinecap="round" opacity="0.45" />
      )}
      <polygon points="4,9 10,8.7 10,13.3 4,13" fill={cue.tipColor} />
      <polygon points="10,8.7 17,8.5 17,13.5 10,13.3" fill={cue.ferruleColor} />
      <polygon points="17,8.5 122,7.2 122,14.8 17,13.5" fill={`url(#shaft-${cue.id})`} />
      {(cue.pattern === 'carbon' || cue.pattern === 'titanium') && (
        <polygon points="17,8.5 122,7.2 122,14.8 17,13.5" fill={`url(#carbon-${cue.id})`} />
      )}
      {(cue.pattern === 'plasma' || cue.pattern === 'titanium') && (
        <line x1="18" y1="11" x2="122" y2="11" stroke="#38BDF8" strokeWidth="1.5" opacity="0.85" />
      )}
      <rect x="122" y="7" width="6" height="8" fill={cue.jointColor} />
      <polygon points="128,7 172,6.3 172,15.7 128,15" fill={cue.forearm} />
      {cue.pattern === 'dragon' ? (
        <>
          <polygon points="135,11 142,8 149,11 142,14" fill={cue.inlayColor} />
          <polygon points="148,11 155,8 162,11 155,14" fill={cue.inlayColor} />
          <polygon points="161,11 167,8.5 171,11 167,13.5" fill={cue.inlayColor} />
        </>
      ) : (
        <>
          <polygon points="142,11 147,8.5 152,11 147,13.5" fill={cue.inlayColor} />
          <polygon points="155,11 160,8.5 165,11 160,13.5" fill={cue.inlayColor} />
        </>
      )}
      <polygon points="172,6.3 206,5.8 206,16.2 172,15.7" fill={cue.wrapColor} />
      <polygon points="206,5.8 230,5.5 230,16.5 206,16.2" fill={cue.buttColor} />
      <rect x="218" y="5.6" width="3" height="10.8" fill={cue.inlayColor} />
      <rect x="230" y="5.7" width="7" height="10.6" rx="2" fill={cue.bumperColor} />
      <line x1="17" y1="9.2" x2="228" y2="7.3" stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" />
    </svg>
  );
}

function FeltPreviewThumb({theme}: {theme: FeltThemeDef}) {
  const sightColor =
    theme.sightStyle === 'brass'
      ? '#E5A952'
      : theme.sightStyle === 'gold'
        ? '#FDE047'
        : theme.sightStyle === 'cyan'
          ? '#38BDF8'
          : '#F8FAFC';

  return (
    <div
      className="relative h-16 w-full overflow-hidden rounded-xl border-2"
      style={{
        borderColor: theme.isGoldFrame ? '#FBBF24' : theme.trim,
        background: `radial-gradient(circle at 50% 45%, ${theme.clothCenter}, ${theme.clothMid} 62%, ${theme.clothEdge})`,
      }}
    >
      <div
        className="absolute inset-0 rounded-[10px]"
        style={{
          boxShadow: theme.isNeon
            ? `inset 0 0 0 5px ${theme.railMid}, inset 0 0 14px rgba(56,189,248,0.52)`
            : theme.isGoldFrame
              ? `inset 0 0 0 5px ${theme.railTop}, inset 0 0 12px rgba(251,191,36,0.45)`
              : `inset 0 0 0 5px ${theme.railMid}, inset 0 0 12px rgba(0,0,0,0.72)`,
        }}
      />
      {/* Mini diamond sights */}
      <span
        className="absolute top-[1.5px] left-1/3 h-1 w-1 rotate-45"
        style={{backgroundColor: sightColor}}
      />
      <span
        className="absolute top-[1.5px] right-1/3 h-1 w-1 rotate-45"
        style={{backgroundColor: sightColor}}
      />
      {/* Subtle watermark hint */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] font-black tracking-[0.22em] text-white/20">
        JUZOORPLAY
      </span>
      <div className="relative flex h-full items-center justify-center gap-2">
        <span className="h-3.5 w-3.5 rounded-full bg-white shadow" />
        <span className="h-3.5 w-3.5 rounded-full bg-yellow-400 shadow" />
        <span className="h-3.5 w-3.5 rounded-full bg-slate-950 ring-1 ring-white/40 shadow" />
      </div>
    </div>
  );
}

export function PoolArmoryModal({
  open,
  lang,
  profile,
  initialTab = 'tables',
  onSelectCue,
  onSelectTheme,
  onUpgradeStat,
  onClose,
}: PoolArmoryModalProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<ShopTabId>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const rank = getRankForXp(profile.xp);
  const progressPct =
    rank.nextXp === null
      ? 100
      : Math.max(4, Math.min(100, ((profile.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100));

  const cues = SHOP_CUE_IDS.map((id) => CUE_SKINS[id]);
  const themes = SHOP_THEME_IDS.map((id) => FELT_THEMES[id]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0B1120]/86 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#1E293B] bg-[#0B1120] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1E293B] bg-[#151F32] px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]">
              <Crown className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h4 className="truncate text-base font-black text-slate-50 sm:text-lg">
                {isAr ? 'خزانة العصي والمتجر' : 'Cue Arsenal & Shop'}
              </h4>
              <p className="truncate text-xs text-slate-400">
                {isAr
                  ? 'افتح العصي الأصلية والطاولات الفاخرة بعملات المباريات'
                  : 'Unlock original cues & luxury tables with match coins'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Rank & Tokens Summary Strip */}
        <div className="grid shrink-0 grid-cols-1 gap-3 border-b border-[#1E293B] bg-[#0B1120] px-5 py-3.5 sm:grid-cols-[1fr_auto]">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Award className="h-4 w-4 text-amber-300" />
              <span className="font-bold text-amber-200">
                {isAr ? rank.labelAr : rank.labelEn}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono tabular-nums text-slate-300">
                {profile.xp} XP {rank.nextXp !== null ? `/ ${rank.nextXp}` : '(MAX)'}
              </span>
              <span className="text-slate-600">·</span>
              <span className="tabular-nums text-slate-400">
                {isAr
                  ? `فوز ${profile.wins} · سلسلة ${profile.streak}`
                  : `${profile.wins} Wins · Streak ${profile.streak}`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-300"
                style={{width: `${progressPct}%`}}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 self-center rounded-xl border border-amber-400/40 bg-amber-500/12 px-3.5 py-2">
            <Coins className="h-4 w-4 text-amber-300" />
            <span className="font-mono text-sm font-black tabular-nums text-amber-200">
              {profile.coins} {isAr ? 'توكن' : 'Tokens'}
            </span>
          </div>
        </div>

        {/* 2 Focused Shop Tabs: Tables & Cues */}
        <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-800/80 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab('tables')}
            className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-xs font-black transition ${
              tab === 'tables'
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Palette className="h-4 w-4" />
            <span>
              {isAr
                ? `الطاولات (${themes.filter((t) => profile.unlockedThemes.includes(t.id)).length}/${themes.length})`
                : `Tables (${themes.filter((t) => profile.unlockedThemes.includes(t.id)).length}/${themes.length})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cues')}
            className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-xs font-black transition ${
              tab === 'cues'
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {isAr
                ? `العصي (${cues.filter((c) => profile.unlockedCues.includes(c.id)).length}/${cues.length})`
                : `Cues (${cues.filter((c) => profile.unlockedCues.includes(c.id)).length}/${cues.length})`}
            </span>
          </button>
        </div>

        {/* Catalog Grid */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {tab === 'tables' ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {themes.map((th) => {
                const unlocked = profile.unlockedThemes.includes(th.id);
                const equipped = profile.equippedTheme === th.id;
                const affordable = profile.coins >= th.cost;
                return (
                  <div
                    key={th.id}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                      equipped
                        ? 'border-amber-400/75 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                        : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h5 className="truncate text-sm font-black text-slate-100">
                            {isAr ? th.nameAr : th.nameEn}
                          </h5>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                            {isAr ? th.descAr : th.descEn}
                          </p>
                        </div>
                        {equipped && <Check className="h-4 w-4 shrink-0 text-amber-300" />}
                      </div>
                      <FeltPreviewThumb theme={th} />
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !affordable}
                      onClick={() => onSelectTheme(th.id)}
                      className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-black transition ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : unlocked
                            ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                            : affordable
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              : 'cursor-not-allowed bg-slate-800/70 text-slate-500'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>{isAr ? 'مُفعّلة الآن' : 'Equipped'}</span>
                        </>
                      ) : unlocked ? (
                        <span>{isAr ? 'تبديل فوري' : 'Switch Table'}</span>
                      ) : (
                        <>
                          {affordable ? <Coins className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                          <span className="tabular-nums">
                            {isAr ? `شراء (${th.cost} توكن)` : `Buy (${th.cost} Tokens)`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Coin-based Legendary Cue Stat Upgrades Panel */}
              <div className="rounded-2xl border border-[#F59E0B]/35 bg-[#151F32] p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2 text-xs font-black">
                  <span className="inline-flex items-center gap-1.5 text-white">
                    <ArrowUpCircle className="h-4 w-4 text-[#F59E0B]" />
                    {isAr ? 'تطوير قدرات العصا بالعملات' : 'Upgrade Cue Stats with Coins'}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {isAr ? 'يُطبّق على العصا المُجهّزة' : 'Applies to equipped cue'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['force', 'aim', 'spin'] as CueStatKey[]).map((key) => {
                    const meta = CUE_STAT_META[key];
                    const level = profile.cueStats[key];
                    const isMax = level >= MAX_CUE_STAT_LEVEL;
                    const cost = getUpgradeCoinCost(level) * 2;
                    const canAfford = !isMax && profile.coins >= cost;
                    const pct = Math.round((level / MAX_CUE_STAT_LEVEL) * 100);
                    return (
                      <div
                        key={key}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-[#1E293B] bg-[#0B1120] p-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-black">
                            <span style={{color: meta.color}}>
                              {isAr ? meta.labelAr : meta.labelEn}
                            </span>
                            <span className="font-mono tabular-nums text-slate-300">
                              Lv.{level}/{MAX_CUE_STAT_LEVEL}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{width: `${pct}%`, backgroundColor: meta.color}}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUpgradeStat(key)}
                          className={`inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg text-[10px] font-black transition ${
                            isMax
                              ? 'cursor-default bg-emerald-500/15 text-emerald-300'
                              : canAfford
                                ? 'bg-[#F59E0B] text-[#0B1120] hover:bg-[#FBBF24]'
                                : 'cursor-not-allowed bg-[#1E293B] text-slate-500'
                          }`}
                        >
                          {isMax ? (
                            <span>{isAr ? 'الحد الأقصى' : 'MAXED'}</span>
                          ) : (
                            <>
                              <Coins className="h-3 w-3" />
                              <span className="font-mono tabular-nums">
                                {isAr ? `ترقية (${cost})` : `Upgrade (${cost})`}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Legendary World Cues Grid */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {cues.map((cue, idx) => {
                  const unlocked = profile.unlockedCues.includes(cue.id);
                  const equipped = profile.equippedCue === cue.id;
                  const affordable = profile.coins >= cue.cost;
                  const aimBarPct = cue.aimRating ?? Math.min(100, Math.round((cue.aimScaleBonus / 1.9) * 100));
                  const powerBarPct = cue.powerRating ?? 70;
                  const spinBarPct = cue.controlRating ?? 72;
                  return (
                    <div
                      key={cue.id}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                        equipped
                          ? 'border-amber-400/75 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h5 className="truncate text-sm font-black text-slate-100">
                              {isAr ? cue.nameAr : cue.nameEn}
                            </h5>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                              {isAr ? cue.descAr : cue.descEn}
                            </p>
                          </div>
                          {equipped && <Check className="h-4 w-4 shrink-0 text-amber-300" />}
                        </div>

                        <div className="rounded-xl bg-slate-950/80 px-2.5 py-3">
                          <CuePreviewSvg cue={cue} />
                        </div>

                        {/* 3 Stat Bars: Force, Aim, Spin Control */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                            <span>{isAr ? cue.powerBonusLabelAr : cue.powerBonusLabelEn}</span>
                            <span className="tabular-nums text-[#F59E0B]">
                              {cue.powerMultiplierLabel ?? (idx === 0 ? '1.0×' : idx === 1 ? '1.3×' : idx === 2 ? '1.45×' : '1.8×')}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 pt-0.5 text-[10px] font-semibold text-slate-400">
                            <div>
                              <div className="mb-0.5 flex justify-between">
                                <span>{isAr ? 'القوة' : 'Power'}</span>
                                <span className="tabular-nums text-[#F59E0B]">{powerBarPct}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                                <div
                                  className="h-full rounded-full bg-[#F59E0B] transition-all"
                                  style={{width: `${powerBarPct}%`}}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="mb-0.5 flex justify-between">
                                <span>{isAr ? 'الدقة' : 'Aim'}</span>
                                <span className="tabular-nums text-sky-300">{aimBarPct}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                                <div
                                  className="h-full rounded-full bg-sky-400 transition-all"
                                  style={{width: `${aimBarPct}%`}}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="mb-0.5 flex justify-between">
                                <span>{isAr ? 'اللف' : 'Spin'}</span>
                                <span className="tabular-nums text-emerald-300">{spinBarPct}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1120]">
                                <div
                                  className="h-full rounded-full bg-emerald-400 transition-all"
                                  style={{width: `${spinBarPct}%`}}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!unlocked && !affordable}
                        onClick={() => onSelectCue(cue.id)}
                        className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-black transition ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : unlocked
                              ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                              : affordable
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'cursor-not-allowed bg-slate-800/70 text-slate-500'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>{isAr ? 'مُجهّزة الآن' : 'Equipped'}</span>
                          </>
                        ) : unlocked ? (
                          <span>{isAr ? 'تبديل فوري' : 'Equip Cue'}</span>
                        ) : (
                          <>
                            {affordable ? <Coins className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                            <span className="tabular-nums">
                              {isAr ? `شراء (${cue.cost.toLocaleString()} توكن)` : `Buy (${cue.cost.toLocaleString()} Tokens)`}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
