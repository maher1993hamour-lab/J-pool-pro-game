import {useState} from 'react';
import {Check, Coins, Lock, Palette, X} from 'lucide-react';
import type {Language} from '../../types';
import {playSuccessChime} from '../../utils/academyAudio';
import {HERO_SKINS, useSkinStore} from './gameJuice';

interface SkinLockerBarProps {
  lang: Language;
  muted?: boolean;
}

export function SkinLockerBar({lang, muted = false}: SkinLockerBarProps) {
  const isAr = lang === 'ar';
  const {store, activeSkin, buyOrSelect} = useSkinStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/50 bg-[#0B142C]/85 px-3 py-2">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-base shadow-inner"
            style={{
              background: `linear-gradient(135deg, ${activeSkin.primary}, ${activeSkin.secondary})`,
            }}
          >
            {activeSkin.emoji}
          </span>
          <div className="text-xs leading-tight">
            <p className="font-bold text-white">
              {isAr ? activeSkin.nameAr : activeSkin.nameEn}
            </p>
            <p className="text-[11px] text-slate-400">
              {isAr
                ? `${store.unlocked.length}/${HERO_SKINS.length} سكنات مفتوحة`
                : `${store.unlocked.length}/${HERO_SKINS.length} skins unlocked`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-300 tabular-nums">
            <Coins className="h-3.5 w-3.5" />
            <span>{store.coins}</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/20"
          >
            {open ? <X className="h-3.5 w-3.5" /> : <Palette className="h-3.5 w-3.5" />}
            <span>{isAr ? (open ? 'إغلاق' : 'السكنات (6)') : open ? 'Close' : 'Skins (6)'}</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-700/50 bg-[#070D1F]/95 p-3 sm:grid-cols-3 lg:grid-cols-6">
          {HERO_SKINS.map((skin) => {
            const isUnlocked = store.unlocked.includes(skin.id);
            const isSelected = store.selected === skin.id;
            const canAfford = store.coins >= skin.cost;

            return (
              <button
                key={skin.id}
                type="button"
                disabled={!isUnlocked && !canAfford}
                onClick={() => {
                  const ok = buyOrSelect(skin.id);
                  if (ok && !muted) playSuccessChime(muted);
                }}
                className={`group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                    : isUnlocked
                    ? 'border-slate-700/60 bg-slate-900/70 hover:border-cyan-400/50'
                    : canAfford
                    ? 'border-emerald-400/45 bg-emerald-500/10 hover:bg-emerald-500/20'
                    : 'cursor-not-allowed border-slate-800 bg-slate-950/60 opacity-60'
                }`}
              >
                <span
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 text-xl shadow-md transition group-hover:scale-105"
                  style={{
                    background: `linear-gradient(135deg, ${skin.primary}, ${skin.secondary})`,
                  }}
                >
                  {skin.emoji}
                </span>
                <span className="line-clamp-1 text-[11px] font-bold text-white">
                  {isAr ? skin.nameAr : skin.nameEn}
                </span>

                {isSelected ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                    <Check className="h-3 w-3" />
                    <span>{isAr ? 'مُفعّل' : 'Active'}</span>
                  </span>
                ) : isUnlocked ? (
                  <span className="text-[10px] font-semibold text-cyan-300">
                    {isAr ? 'اختيار' : 'Equip'}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums ${
                      canAfford ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    <Lock className="h-2.5 w-2.5" />
                    <span>{skin.cost}</span>
                    <Coins className="h-2.5 w-2.5 text-amber-300" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
