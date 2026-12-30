import {useState} from 'react';
import {Coins, Gift, Sparkles, Target, X, Zap} from 'lucide-react';
import type {Language} from '../../../types';
import {CUE_STAT_META, VICTORY_BOX_META} from './poolArenas';
import type {BoxLootReward, CueStatKey, VictoryBox} from './poolArenas';

interface PoolVictoryBoxModalProps {
  open: boolean;
  lang: Language;
  box: VictoryBox | null;
  onOpenBox: (boxId: string) => BoxLootReward | null;
  onClose: () => void;
}

export function PoolVictoryBoxModal({
  open,
  lang,
  box,
  onOpenBox,
  onClose,
}: PoolVictoryBoxModalProps) {
  const isAr = lang === 'ar';
  const [phase, setPhase] = useState<'sealed' | 'shaking' | 'revealed'>('sealed');
  const [reward, setReward] = useState<BoxLootReward | null>(null);

  if (!open || !box) return null;

  const meta = VICTORY_BOX_META[box.tier];

  const handleCrack = () => {
    if (phase !== 'sealed') return;
    setPhase('shaking');
    window.setTimeout(() => {
      const r = onOpenBox(box.id);
      setReward(r);
      setPhase('revealed');
    }, 650);
  };

  const handleClose = () => {
    setPhase('sealed');
    setReward(null);
    onClose();
  };

  const StatIcon = ({k}: {k: CueStatKey}) => {
    if (k === 'force') return <Zap className="h-4 w-4 text-orange-300" />;
    if (k === 'aim') return <Target className="h-4 w-4 text-sky-300" />;
    return <Sparkles className="h-4 w-4 text-emerald-300" />;
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-3xl border bg-[#071329] p-6 text-center shadow-2xl"
        style={{borderColor: `${meta.color}88`}}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label={isAr ? 'إغلاق' : 'Close'}
          className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-1">
          <h4 className="text-lg font-black text-slate-50">
            {isAr ? meta.nameAr : meta.nameEn}
          </h4>
          <p className="text-xs text-slate-400">
            {isAr ? box.sourceAr : box.sourceEn}
          </p>
        </div>

        {phase !== 'revealed' ? (
          <div className="mt-6 flex flex-col items-center gap-5">
            <button
              type="button"
              onClick={handleCrack}
              className={`group relative flex h-32 w-32 items-center justify-center rounded-3xl border-2 transition-transform hover:scale-105 active:scale-95 ${
                phase === 'shaking' ? 'animate-bounce' : ''
              }`}
              style={{
                borderColor: meta.color,
                background: `radial-gradient(circle at 50% 35%, ${meta.glow}, rgba(15,23,42,0.92))`,
              }}
            >
              <Gift className="h-16 w-16" style={{color: meta.color}} />
              <span className="sr-only">{isAr ? 'فتح الصندوق' : 'Open Box'}</span>
            </button>

            <button
              type="button"
              onClick={handleCrack}
              disabled={phase === 'shaking'}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-70"
              style={{backgroundColor: meta.color}}
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {phase === 'shaking'
                  ? isAr
                    ? 'جاري الفتح...'
                    : 'Opening...'
                  : isAr
                    ? 'اضغط لفتح الصندوق!'
                    : 'Tap to Open Box!'}
              </span>
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-2.5 text-start">
              {reward && (
                <div className="flex items-center justify-between rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Coins className="h-5 w-5 text-amber-300" />
                    <span className="text-sm font-bold text-amber-100">
                      {isAr ? 'عملات المكافأة' : 'Bonus Coins'}
                    </span>
                  </div>
                  <span className="font-mono text-base font-black tabular-nums text-amber-300">
                    +{reward.coins}
                  </span>
                </div>
              )}

              {reward &&
                (Object.entries(reward.shards) as Array<[CueStatKey, number]>).map(
                  ([key, count]) => {
                    const sm = CUE_STAT_META[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <StatIcon k={key} />
                          <div>
                            <p className="text-xs font-bold text-slate-100">
                              {isAr ? `قطع ${sm.labelAr}` : `${sm.labelEn} Shards`}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {isAr ? sm.descAr : sm.descEn}
                            </p>
                          </div>
                        </div>
                        <span
                          className="font-mono text-base font-black tabular-nums"
                          style={{color: sm.color}}
                        >
                          +{count}
                        </span>
                      </div>
                    );
                  }
                )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="h-11 w-full rounded-xl bg-amber-400 text-sm font-black text-slate-950 transition hover:bg-amber-300"
            >
              {isAr ? 'استلام والعودة' : 'Claim & Continue'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
