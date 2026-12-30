import {Check, Coins, Lock, Swords, X} from 'lucide-react';
import {BLADE_SKINS} from './bladeTypes';
import type {BladeProfile, BladeSkinId} from './bladeTypes';

interface BladeArmoryModalProps {
  open: boolean;
  isAr: boolean;
  profile: BladeProfile;
  onClose: () => void;
  onBuyOrEquipSkin: (id: BladeSkinId) => void;
}

export function BladeArmoryModal({
  open,
  isAr,
  profile,
  onClose,
  onBuyOrEquipSkin,
}: BladeArmoryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-400/45 bg-[#090E1B] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-amber-400/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Swords className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-amber-50 sm:text-lg">
                {isAr ? 'متجر السيوف والليزر الملكي' : 'Royal Blade & Laser Armory'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? 'افتح أسلحة الليزر ومسارات الكتانا مجاناً بعملات اللعب!'
                  : 'Unlock glowing laser katana trails using free match coins.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-black tabular-nums text-amber-200">
              <Coins className="h-4 w-4 text-amber-300" />
              <span>{profile.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Skins Grid */}
        <div className="grid grid-cols-1 gap-3.5 overflow-y-auto p-5 sm:grid-cols-3">
          {(Object.keys(BLADE_SKINS) as BladeSkinId[]).map((id) => {
            const skin = BLADE_SKINS[id];
            const owned = profile.ownedSkins.includes(id);
            const equipped = profile.equippedSkin === id;
            const canAfford = profile.coins >= skin.cost;

            return (
              <div
                key={id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                  equipped
                    ? 'border-amber-300 bg-amber-500/10 shadow-[0_0_25px_-8px_rgba(251,191,36,0.4)]'
                    : 'border-slate-700/70 bg-slate-900/75'
                }`}
              >
                <div className="space-y-3">
                  {/* Glowing Katana Arc Visual Preview */}
                  <div className="relative flex h-24 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#050811]">
                    <svg viewBox="0 0 180 80" className="h-full w-full">
                      <defs>
                        <linearGradient id={`blade-grad-${id}`} x1="0" y1="1" x2="1" y2="0">
                          <stop offset="0%" stopColor={skin.outerColor} stopOpacity="0.2" />
                          <stop offset="50%" stopColor={skin.glowColor} />
                          <stop offset="100%" stopColor={skin.coreColor} />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 16 62 Q 86 52 162 16"
                        fill="none"
                        stroke={skin.outerColor}
                        strokeWidth="14"
                        strokeLinecap="round"
                        opacity="0.28"
                      />
                      <path
                        d="M 16 62 Q 86 52 162 16"
                        fill="none"
                        stroke={`url(#blade-grad-${id})`}
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 16 62 Q 86 52 162 16"
                        fill="none"
                        stroke={skin.coreColor}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  <div>
                    <h4 className="text-sm font-black text-amber-50">
                      {isAr ? skin.nameAr : skin.nameEn}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {isAr ? skin.descAr : skin.descEn}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquipSkin(id)}
                  className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-black transition ${
                    equipped
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : owned
                        ? 'bg-slate-800 text-amber-200 hover:bg-slate-700'
                        : canAfford
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : 'cursor-not-allowed bg-slate-800/70 text-slate-500'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      {isAr ? 'مُفعّل' : 'Equipped'}
                    </>
                  ) : owned ? (
                    isAr ? 'تفعيل السيف' : 'Equip Blade'
                  ) : (
                    <>
                      {!canAfford && <Lock className="h-3 w-3" />}
                      <Coins className="h-3.5 w-3.5" />
                      <span>{skin.cost}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
