import {useEffect, useRef} from 'react';
import {Check, Coins, Lock, Rocket, Shield, X, Zap} from 'lucide-react';
import {drawHangarShowroom} from './spaceRenderer';
import {SPACE_SHIPS} from './spaceTypes';
import type {SpaceSaveState, SpaceShipId} from './spaceTypes';

interface SpaceHangarModalProps {
  isOpen: boolean;
  isAr: boolean;
  save: SpaceSaveState;
  onClose: () => void;
  onSelectOrBuyShip: (shipId: SpaceShipId) => void;
}

export function SpaceHangarModal({
  isOpen,
  isAr,
  save,
  onClose,
  onSelectOrBuyShip,
}: SpaceHangarModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const selectedShip = SPACE_SHIPS.find((s) => s.id === save.selectedShip) ?? SPACE_SHIPS[0];

  useEffect(() => {
    if (!isOpen) return;
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        const rect = canvas.getBoundingClientRect();
        const cw = Math.max(220, Math.round(rect.width * dpr));
        const ch = Math.max(120, Math.round(rect.height * dpr));
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawHangarShowroom(ctx, rect.width, rect.height, selectedShip, (now - start) / 1000);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, selectedShip]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-5"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-amber-500/55 bg-[#090d16]/95 text-slate-50 shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
        <div className="flex items-center justify-between gap-3 border-b border-amber-500/25 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-amber-100 sm:text-xl">
                {isAr ? 'متجر السفن الفضائية المجاني' : 'Free Starfighter Hangar'}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr
                  ? 'افتح أقوى مقاتلات الليزر بالعملات المجانية المكتسبة في المعارك'
                  : 'Unlock elite starfighters using free earned battle coins'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 font-mono text-sm font-black tabular-nums text-amber-200">
              <Coins className="h-4 w-4 text-amber-300" />
              <span>{save.coins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Live Hangar Turntable Canvas */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-500/35 bg-[#050811]">
            <canvas ref={canvasRef} className="block h-52 w-full sm:h-60" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3.5">
              <div>
                <p className="text-base font-black text-amber-200 sm:text-lg">
                  {isAr ? selectedShip.nameAr : selectedShip.nameEn}
                </p>
                <p className="text-xs text-cyan-300">
                  {isAr ? selectedShip.roleAr : selectedShip.roleEn}
                </p>
              </div>
              <span className="rounded-lg border border-amber-400/45 bg-amber-500/20 px-2.5 py-1 text-[11px] font-black text-amber-200">
                {isAr ? 'جاهزة للإطلاق' : 'Armed'}
              </span>
            </div>
          </div>

          {/* 3 Starfighter Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SPACE_SHIPS.map((ship) => {
              const unlocked = save.unlockedShips.includes(ship.id);
              const equipped = save.selectedShip === ship.id;
              const canBuy = save.coins >= ship.cost;
              return (
                <button
                  key={ship.id}
                  type="button"
                  onClick={() => onSelectOrBuyShip(ship.id)}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-start transition active:scale-[0.98] ${
                    equipped
                      ? 'border-amber-400 bg-amber-500/18 shadow-[0_0_24px_rgba(245,185,66,0.22)]'
                      : unlocked
                        ? 'border-slate-700 bg-[#0D1322] hover:border-amber-400/50'
                        : canBuy
                          ? 'border-cyan-400/55 bg-[#0A1424] hover:border-cyan-300'
                          : 'border-slate-800 bg-[#090D16] opacity-80'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div
                        className="h-9 w-9 rounded-xl border border-white/25"
                        style={{
                          background: `linear-gradient(135deg, ${ship.hullLight}, ${ship.hullMain} 60%, ${ship.hullDark})`,
                        }}
                      />
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                          <Check className="h-3 w-3" />
                          <span>{isAr ? 'مفعّلة' : 'Active'}</span>
                        </span>
                      ) : unlocked ? (
                        <span className="rounded-lg border border-slate-600 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                          {isAr ? 'اختر' : 'Equip'}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-[10px] font-black tabular-nums ${
                            canBuy ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {!canBuy && <Lock className="h-3 w-3" />}
                          <Coins className="h-3 w-3" />
                          <span>{ship.cost.toLocaleString()}</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-black text-white">
                        {isAr ? ship.nameAr : ship.nameEn}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                        {isAr ? ship.roleAr : ship.roleEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-[11px] font-bold text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Shield className="h-3.5 w-3.5 text-amber-300" />
                      <span>{`${ship.maxShields}`}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3.5 w-3.5 text-cyan-300" />
                      <span>{`x${ship.beamPower.toFixed(1)}`}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
