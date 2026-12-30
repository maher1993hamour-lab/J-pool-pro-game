import {useState} from 'react';
import {Award, Check, Coins, Lock, Sparkles, X} from 'lucide-react';
import type {Language} from '../../../types';
import {
  ARROW_SKINS,
  BOW_SKINS,
  DART_SKINS,
  getArcheryRank,
} from './archeryTypes';
import type {
  ArcheryProfile,
  ArrowSkinId,
  BowSkinId,
  DartSkinId,
} from './archeryTypes';

interface ArcheryArmoryModalProps {
  open: boolean;
  lang: Language;
  profile: ArcheryProfile;
  onSelectBow: (id: BowSkinId) => void;
  onSelectArrow: (id: ArrowSkinId) => void;
  onSelectDart: (id: DartSkinId) => void;
  onClose: () => void;
}

export function ArcheryArmoryModal({
  open,
  lang,
  profile,
  onSelectBow,
  onSelectArrow,
  onSelectDart,
  onClose,
}: ArcheryArmoryModalProps) {
  const [tab, setTab] = useState<'bows' | 'arrows' | 'darts'>('bows');
  if (!open) return null;

  const isAr = lang === 'ar';
  const rank = getArcheryRank(profile.xp);

  const bowList = Object.values(BOW_SKINS);
  const arrowList = Object.values(ARROW_SKINS);
  const dartList = Object.values(DART_SKINS);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'متجر الأقواس والسهام' : 'Bow & Arrow Armory'}
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-400/35 bg-[#081224] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-base font-black text-amber-100 sm:text-lg">
              <Sparkles className="h-5 w-5 text-amber-300" />
              <span>{isAr ? 'متجر الأقواس والسهام' : 'Royal Armory Shop'}</span>
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {isAr
                ? '100% مجاني — افتح الأقواس والسهام النارية والنيون بعملات اللعب المكتسبة'
                : '100% Free — Unlock bows, fire arrows & neon darts with earned coins'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Balance & Rank Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 bg-slate-950/50 px-5 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-bold tabular-nums text-amber-300">
              <Coins className="h-4 w-4" />
              {profile.coins} {isAr ? 'عملة' : 'Coins'}
            </span>
            <span className="text-slate-600">·</span>
            <span
              className="inline-flex items-center gap-1 font-bold"
              style={{color: rank.color}}
            >
              <Award className="h-4 w-4" />
              {isAr ? rank.labelAr : rank.labelEn}
            </span>
          </div>
          <div className="text-[11px] tabular-nums text-slate-400">
            {isAr
              ? `${profile.wins} فوز · ${profile.bullseyes} إصابة مركزية`
              : `${profile.wins} Wins · ${profile.bullseyes} Bullseyes`}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1.5 border-b border-white/5 px-5 py-2.5">
          {[
            {id: 'bows' as const, label: isAr ? 'الأقواس' : 'Bows'},
            {id: 'arrows' as const, label: isAr ? 'الأسهم والتأثيرات' : 'Arrows & Trails'},
            {id: 'darts' as const, label: isAr ? 'سهام الدارتس' : 'Darts'},
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-9 flex-1 rounded-xl text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-3">
          {tab === 'bows' &&
            bowList.map((bow) => {
              const owned = profile.ownedBows.includes(bow.id);
              const equipped = profile.equippedBow === bow.id;
              const affordable = profile.coins >= bow.cost;
              return (
                <button
                  key={bow.id}
                  type="button"
                  onClick={() => onSelectBow(bow.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-start transition ${
                    equipped
                      ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                      : owned
                        ? 'border-slate-700 bg-slate-900/70 hover:border-amber-400/50'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="mb-3 flex h-20 items-center justify-center rounded-xl bg-slate-950/80">
                      <svg viewBox="0 0 120 70" className="h-14 w-24">
                        <path
                          d="M25,10 Q60,35 25,60"
                          fill="none"
                          stroke={bow.limbPrimary}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <path
                          d="M27,13 Q57,35 27,57"
                          fill="none"
                          stroke={bow.limbAccent}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M36,24 Q46,35 36,46"
                          fill="none"
                          stroke={bow.riserPrimary}
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                        <line x1="25" y1="10" x2="25" y2="60" stroke={bow.stringColor} strokeWidth="1.8" />
                        <line x1="16" y1="35" x2="96" y2="35" stroke="#E2E8F0" strokeWidth="2.2" />
                        <circle cx="52" cy="35" r="4" fill="none" stroke={bow.sightColor} strokeWidth="1.8" />
                      </svg>
                    </div>
                    <h4 className="text-xs font-black text-slate-50">
                      {isAr ? bow.nameAr : bow.nameEn}
                    </h4>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {isAr ? bow.descAr : bow.descEn}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-bold">
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        {isAr ? 'مُجهَّز' : 'Equipped'}
                      </span>
                    ) : owned ? (
                      <span className="text-amber-200">{isAr ? 'اضغط للتجهيز' : 'Tap to equip'}</span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 tabular-nums ${
                          affordable ? 'text-amber-300' : 'text-rose-300'
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        {bow.cost}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}

          {tab === 'arrows' &&
            arrowList.map((arrow) => {
              const owned = profile.ownedArrows.includes(arrow.id);
              const equipped = profile.equippedArrow === arrow.id;
              const affordable = profile.coins >= arrow.cost;
              return (
                <button
                  key={arrow.id}
                  type="button"
                  onClick={() => onSelectArrow(arrow.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-start transition ${
                    equipped
                      ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                      : owned
                        ? 'border-slate-700 bg-slate-900/70 hover:border-amber-400/50'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="mb-3 flex h-20 items-center justify-center rounded-xl bg-slate-950/80">
                      <svg viewBox="0 0 120 50" className="h-12 w-28">
                        {arrow.trailType !== 'air' && (
                          <line
                            x1="10"
                            y1="25"
                            x2="86"
                            y2="25"
                            stroke={arrow.trailColor}
                            strokeWidth="8"
                            opacity="0.38"
                            strokeLinecap="round"
                          />
                        )}
                        <line x1="20" y1="25" x2="98" y2="25" stroke={arrow.shaftColor} strokeWidth="3.2" />
                        <polygon points="108,25 94,19 94,31" fill={arrow.tipColor} />
                        <polygon points="34,25 18,14 26,25" fill={arrow.fletchColorA} />
                        <polygon points="34,25 18,36 26,25" fill={arrow.fletchColorB} />
                      </svg>
                    </div>
                    <h4 className="text-xs font-black text-slate-50">
                      {isAr ? arrow.nameAr : arrow.nameEn}
                    </h4>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {isAr ? arrow.descAr : arrow.descEn}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-bold">
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        {isAr ? 'مُجهَّز' : 'Equipped'}
                      </span>
                    ) : owned ? (
                      <span className="text-amber-200">{isAr ? 'اضغط للتجهيز' : 'Tap to equip'}</span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 tabular-nums ${
                          affordable ? 'text-amber-300' : 'text-rose-300'
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        {arrow.cost}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}

          {tab === 'darts' &&
            dartList.map((dart) => {
              const owned = profile.ownedDarts.includes(dart.id);
              const equipped = profile.equippedDart === dart.id;
              const affordable = profile.coins >= dart.cost;
              return (
                <button
                  key={dart.id}
                  type="button"
                  onClick={() => onSelectDart(dart.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-start transition ${
                    equipped
                      ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                      : owned
                        ? 'border-slate-700 bg-slate-900/70 hover:border-amber-400/50'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="mb-3 flex h-20 items-center justify-center rounded-xl bg-slate-950/80">
                      <svg viewBox="0 0 120 50" className="h-12 w-28">
                        {dart.trailType !== 'air' && (
                          <line
                            x1="14"
                            y1="25"
                            x2="82"
                            y2="25"
                            stroke={dart.trailColor}
                            strokeWidth="8"
                            opacity="0.35"
                            strokeLinecap="round"
                          />
                        )}
                        <polygon points="32,25 14,13 20,25 14,37" fill={dart.flightColor} />
                        <line x1="30" y1="25" x2="54" y2="25" stroke="#E2E8F0" strokeWidth="2.5" />
                        <ellipse cx="70" cy="25" rx="18" ry="5.5" fill={dart.barrelColor} />
                        <line x1="62" y1="20" x2="62" y2="30" stroke={dart.accentColor} strokeWidth="2" />
                        <line x1="72" y1="20" x2="72" y2="30" stroke={dart.accentColor} strokeWidth="2" />
                        <line x1="88" y1="25" x2="108" y2="25" stroke="#CBD5E1" strokeWidth="2.2" />
                      </svg>
                    </div>
                    <h4 className="text-xs font-black text-slate-50">
                      {isAr ? dart.nameAr : dart.nameEn}
                    </h4>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {isAr ? dart.descAr : dart.descEn}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-bold">
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        {isAr ? 'مُجهَّز' : 'Equipped'}
                      </span>
                    ) : owned ? (
                      <span className="text-amber-200">{isAr ? 'اضغط للتجهيز' : 'Tap to equip'}</span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 tabular-nums ${
                          affordable ? 'text-amber-300' : 'text-rose-300'
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        {dart.cost}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-amber-400 px-6 text-xs font-black text-slate-950 transition hover:bg-amber-300"
          >
            {isAr ? 'العودة للساحة' : 'Back to Arena'}
          </button>
        </div>
      </div>
    </div>
  );
}
