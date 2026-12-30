import {useState} from 'react';
import {Check, Coins, Crown, Dices, Lock, Sparkles, X} from 'lucide-react';
import {
  LUDO_BOARD_THEMES,
  LUDO_DICE_SKINS,
  LUDO_PAWN_SKINS,
} from './ludoTypes';
import type {
  LudoBoardThemeId,
  LudoDiceSkinId,
  LudoPawnSkinId,
  LudoProfile,
} from './ludoTypes';

interface LudoArmoryModalProps {
  open: boolean;
  isAr: boolean;
  profile: LudoProfile;
  onClose: () => void;
  onBuyOrEquipBoard: (id: LudoBoardThemeId) => void;
  onBuyOrEquipDice: (id: LudoDiceSkinId) => void;
  onBuyOrEquipPawn: (id: LudoPawnSkinId) => void;
}

export function LudoArmoryModal({
  open,
  isAr,
  profile,
  onClose,
  onBuyOrEquipBoard,
  onBuyOrEquipDice,
  onBuyOrEquipPawn,
}: LudoArmoryModalProps) {
  const [tab, setTab] = useState<'boards' | 'dice' | 'pawns'>('boards');
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-400/45 bg-[#091224] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-amber-400/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-amber-50 sm:text-lg">
                {isAr ? 'متجر النرد والقطع الملكي' : 'Royal Armory Shop'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? 'افتح رقع القصر ونرد الألماس وبيادق التاج مجاناً بعملات اللعب!'
                  : 'Unlock luxury boards, diamond dice & crown pawns using free match coins.'}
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

        {/* Category Tabs */}
        <div className="flex gap-2 border-b border-white/10 px-5 py-3">
          {(
            [
              {id: 'boards', icon: Sparkles, label: isAr ? 'الرقع الملكية' : 'Boards'},
              {id: 'dice', icon: Dices, label: isAr ? 'النرد 3D' : '3D Dice'},
              {id: 'pawns', icon: Crown, label: isAr ? 'البيادق والقطع' : 'Pawns'},
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                  active
                    ? 'border-amber-300/70 bg-amber-400 text-slate-950'
                    : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-amber-400/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-3">
          {tab === 'boards' &&
            (Object.keys(LUDO_BOARD_THEMES) as LudoBoardThemeId[]).map((id) => {
              const item = LUDO_BOARD_THEMES[id];
              const owned = profile.ownedBoards.includes(id);
              const equipped = profile.equippedBoard === id;
              const canAfford = profile.coins >= item.cost;

              return (
                <div
                  key={id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    equipped
                      ? 'border-amber-300 bg-amber-500/12'
                      : 'border-slate-700/70 bg-slate-900/70'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div
                      style={{
                        background: `linear-gradient(135deg, ${item.frameLight}, ${item.frameDark})`,
                        borderColor: item.goldTrim,
                      }}
                      className="flex h-20 items-center justify-center rounded-xl border-2"
                    >
                      <div
                        style={{backgroundColor: item.tileBase, borderColor: item.goldBright}}
                        className="grid h-12 w-12 grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-lg border p-0.5"
                      >
                        <span className="rounded-sm bg-rose-600" />
                        <span className="rounded-sm bg-emerald-500" />
                        <span className="rounded-sm bg-blue-600" />
                        <span className="rounded-sm bg-amber-500" />
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-amber-50">
                        {isAr ? item.nameAr : item.nameEn}
                      </h4>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                        {isAr ? item.descAr : item.descEn}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipBoard(id)}
                    className={`inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl text-xs font-black transition ${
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
                        {isAr ? 'مُفعّلة' : 'Equipped'}
                      </>
                    ) : owned ? (
                      isAr ? 'تفعيل' : 'Equip'
                    ) : (
                      <>
                        {!canAfford && <Lock className="h-3 w-3" />}
                        <Coins className="h-3.5 w-3.5" />
                        {item.cost}
                      </>
                    )}
                  </button>
                </div>
              );
            })}

          {tab === 'dice' &&
            (Object.keys(LUDO_DICE_SKINS) as LudoDiceSkinId[]).map((id) => {
              const item = LUDO_DICE_SKINS[id];
              const owned = profile.ownedDice.includes(id);
              const equipped = profile.equippedDice === id;
              const canAfford = profile.coins >= item.cost;

              return (
                <div
                  key={id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    equipped
                      ? 'border-amber-300 bg-amber-500/12'
                      : 'border-slate-700/70 bg-slate-900/70'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex h-20 items-center justify-center rounded-xl bg-slate-950/70">
                      <div
                        style={{
                          background: item.faceBg,
                          borderColor: item.faceBorder,
                          boxShadow: `0 0 20px ${item.glow}`,
                        }}
                        className="grid h-12 w-12 grid-cols-2 grid-rows-2 place-items-center rounded-xl border-2 p-1.5"
                      >
                        <span style={{background: item.pipSixColor}} className="h-2.5 w-2.5 rounded-full" />
                        <span style={{background: item.pipSixColor}} className="h-2.5 w-2.5 rounded-full" />
                        <span style={{background: item.pipSixColor}} className="h-2.5 w-2.5 rounded-full" />
                        <span style={{background: item.pipSixColor}} className="h-2.5 w-2.5 rounded-full" />
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-amber-50">
                        {isAr ? item.nameAr : item.nameEn}
                      </h4>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                        {isAr ? item.descAr : item.descEn}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipDice(id)}
                    className={`inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl text-xs font-black transition ${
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
                      isAr ? 'تفعيل' : 'Equip'
                    ) : (
                      <>
                        {!canAfford && <Lock className="h-3 w-3" />}
                        <Coins className="h-3.5 w-3.5" />
                        {item.cost}
                      </>
                    )}
                  </button>
                </div>
              );
            })}

          {tab === 'pawns' &&
            (Object.keys(LUDO_PAWN_SKINS) as LudoPawnSkinId[]).map((id) => {
              const item = LUDO_PAWN_SKINS[id];
              const owned = profile.ownedPawns.includes(id);
              const equipped = profile.equippedPawn === id;
              const canAfford = profile.coins >= item.cost;

              return (
                <div
                  key={id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    equipped
                      ? 'border-amber-300 bg-amber-500/12'
                      : 'border-slate-700/70 bg-slate-900/70'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex h-20 items-center justify-center rounded-xl bg-slate-950/70">
                      <div className="relative flex flex-col items-center">
                        {id === 'royal_crown' && (
                          <Crown className="-mb-1 h-4 w-4 fill-amber-300 text-amber-200 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
                        )}
                        {id === 'crystal_gem' && (
                          <Sparkles className="-mb-1 h-4 w-4 text-sky-200 drop-shadow-[0_0_8px_rgba(125,211,252,0.95)]" />
                        )}
                        <div className="h-6 w-6 rounded-full border-2 border-amber-200 bg-gradient-to-br from-rose-300 via-rose-600 to-rose-950 shadow-lg" />
                        <div className="-mt-1 h-5 w-7 rounded-t-md rounded-b-xl border border-amber-300 bg-gradient-to-b from-rose-500 to-rose-950" />
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-amber-50">
                        {isAr ? item.nameAr : item.nameEn}
                      </h4>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                        {isAr ? item.descAr : item.descEn}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipPawn(id)}
                    className={`inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl text-xs font-black transition ${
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
                      isAr ? 'تفعيل' : 'Equip'
                    ) : (
                      <>
                        {!canAfford && <Lock className="h-3 w-3" />}
                        <Coins className="h-3.5 w-3.5" />
                        {item.cost}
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
