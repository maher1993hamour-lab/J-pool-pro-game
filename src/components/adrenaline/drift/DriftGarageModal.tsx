import {useEffect, useRef} from 'react';
import {Check, Coins, Flame, Gauge, Lock, Shield, Wrench, X} from 'lucide-react';
import {DriftGarage3DShowroom} from './driftScene3d';
import {
  DRIFT_CARS,
  getEffectiveCarStats,
  getTuningCost,
  MAX_TUNING_LEVEL,
} from './driftTypes';
import type {DriftCarId, DriftSaveState, DriftTuningKey} from './driftTypes';

interface DriftGarageModalProps {
  isOpen: boolean;
  isAr: boolean;
  save: DriftSaveState;
  onClose: () => void;
  onSelectOrBuyCar: (carId: DriftCarId) => void;
  onUpgradeTuning: (carId: DriftCarId, stat: DriftTuningKey) => void;
}

export function DriftGarageModal({
  isOpen,
  isAr,
  save,
  onClose,
  onSelectOrBuyCar,
  onUpgradeTuning,
}: DriftGarageModalProps) {
  const showroomRef = useRef<HTMLDivElement | null>(null);
  const selectedCar = DRIFT_CARS.find((c) => c.id === save.selectedCar) ?? DRIFT_CARS[0];
  const selectedCarRef = useRef(selectedCar);
  selectedCarRef.current = selectedCar;

  const tuning = save.carTuning[selectedCar.id] ?? {topSpeed: 0, handling: 0, nitro: 0};
  const effective = getEffectiveCarStats(selectedCar, tuning);

  useEffect(() => {
    if (!isOpen) return;
    const container = showroomRef.current;
    if (!container) return;

    const showroom = new DriftGarage3DShowroom(container);
    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const rect = container.getBoundingClientRect();
      showroom.render(selectedCarRef.current, (now - start) / 1000, rect.width, rect.height);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      showroom.dispose();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const tuningRows: Array<{
    key: DriftTuningKey;
    labelAr: string;
    labelEn: string;
    icon: typeof Gauge;
    color: string;
    displayVal: string;
  }> = [
    {
      key: 'topSpeed',
      labelAr: 'السرعة القصوى',
      labelEn: 'Top Speed',
      icon: Gauge,
      color: 'from-amber-400 to-orange-500',
      displayVal: `${effective.topSpeedKmh} KM/H`,
    },
    {
      key: 'handling',
      labelAr: 'الثبات والدريفت',
      labelEn: 'Drift Handling',
      icon: Shield,
      color: 'from-cyan-400 to-sky-500',
      displayVal: `${effective.handling}%`,
    },
    {
      key: 'nitro',
      labelAr: 'سعة وقوة النيترو',
      labelEn: 'Nitro Capacity',
      icon: Flame,
      color: 'from-blue-400 to-cyan-300',
      displayVal: `${effective.nitroCap}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-amber-500/50 bg-[#090d16]/95 text-slate-50 shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-amber-500/25 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-amber-100 sm:text-xl">
                {isAr ? 'معرض وتطوير السيارات الخارقة 3D' : '3D Supercar Garage & Tuning Lab'}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr ? '4 سيارات خارقة مجانية بالكامل — طوّرها بالعملات المكتسبة' : '4 supercars unlocked with free earned race coins'}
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
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-200 transition hover:border-amber-400/60 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-12">
          {/* Live Three.js 3D Showroom Preview + Tuning Sliders */}
          <div className="space-y-4 lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-amber-500/35 bg-[#060810]">
              <div ref={showroomRef} className="h-52 w-full sm:h-60" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3.5">
                <div>
                  <p className="text-base font-black text-amber-200 sm:text-lg">
                    {isAr ? selectedCar.nameAr : selectedCar.nameEn}
                  </p>
                  <p className="text-[11px] font-semibold text-cyan-300 tabular-nums">
                    {`${effective.topSpeedKmh} KM/H · ${effective.handling}% ${isAr ? 'ثبات' : 'Grip'} · ${effective.nitroCap} ${isAr ? 'نيترو' : 'Nitro'}`}
                  </p>
                </div>
                <span className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                  {isAr ? 'مُختارة للسباق' : 'Equipped'}
                </span>
              </div>
            </div>

            {/* Tuning Upgrade Panel */}
            <div className="space-y-3 rounded-2xl border border-slate-700/60 bg-[#0D1322] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">
                  {isAr ? 'تطوير أداء السيارة الحالية' : 'Performance Tuning Upgrades'}
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  {isAr ? 'الحد الأقصى Lv 5' : 'Max Lv 5'}
                </span>
              </div>

              <div className="space-y-3">
                {tuningRows.map((row) => {
                  const Icon = row.icon;
                  const level = tuning[row.key];
                  const isMax = level >= MAX_TUNING_LEVEL;
                  const cost = getTuningCost(level);
                  const canAfford = save.coins >= cost;
                  return (
                    <div
                      key={row.key}
                      className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-[#090D16] p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-100">
                            <Icon className="h-4 w-4 text-amber-300" />
                            <span>{isAr ? row.labelAr : row.labelEn}</span>
                          </span>
                          <span className="font-mono font-extrabold tabular-nums text-amber-300">
                            {row.displayVal}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {Array.from({length: MAX_TUNING_LEVEL}).map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-2 rounded-full ${
                                idx < level
                                  ? `bg-gradient-to-r ${row.color}`
                                  : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isMax || !canAfford}
                        onClick={() => onUpgradeTuning(selectedCar.id, row.key)}
                        className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-black transition active:scale-95 sm:min-w-[126px] ${
                          isMax
                            ? 'cursor-default border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : canAfford
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 hover:brightness-110'
                              : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                        }`}
                      >
                        {isMax ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>{isAr ? 'مكتمل MAX' : 'MAXED'}</span>
                          </>
                        ) : (
                          <>
                            <Coins className="h-3.5 w-3.5" />
                            <span className="font-mono tabular-nums">
                              {isAr ? `تطوير (${cost})` : `Upgrade (${cost})`}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4 Supercars Selector Grid */}
          <div className="space-y-2.5 lg:col-span-5">
            <h3 className="text-sm font-black text-amber-100">
              {isAr ? 'اختر سيارتك الخارقة (4 سيارات)' : 'Select Supercar (4 Cars)'}
            </h3>
            <div className="space-y-2.5">
              {DRIFT_CARS.map((car) => {
                const unlocked = save.unlockedCars.includes(car.id);
                const equipped = save.selectedCar === car.id;
                const canBuy = save.coins >= car.cost;
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => onSelectOrBuyCar(car.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-start transition active:scale-[0.98] ${
                      equipped
                        ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(245,185,66,0.2)]'
                        : unlocked
                          ? 'border-slate-700/70 bg-[#0D1322] hover:border-amber-400/50'
                          : canBuy
                            ? 'border-cyan-500/45 bg-[#0B1526] hover:border-cyan-400'
                            : 'border-slate-800 bg-[#0A0E17] opacity-80'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="h-10 w-10 shrink-0 rounded-xl border border-white/25 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${car.bodyLight}, ${car.bodyMain} 55%, ${car.bodyDark})`,
                        }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black text-white">
                          {isAr ? car.nameAr : car.nameEn}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-slate-400">
                          {`${car.baseSpeedKmh} KM/H · ${car.baseHandling}%`}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950">
                          <Check className="h-3.5 w-3.5" />
                          <span>{isAr ? 'مفعّلة' : 'Active'}</span>
                        </span>
                      ) : unlocked ? (
                        <span className="rounded-lg border border-slate-600 px-2.5 py-1 text-[11px] font-bold text-slate-200">
                          {isAr ? 'اختر' : 'Equip'}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-black tabular-nums ${
                            canBuy
                              ? 'bg-cyan-400 text-slate-950'
                              : 'border border-slate-700 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {!canBuy && <Lock className="h-3 w-3" />}
                          <Coins className="h-3 w-3" />
                          <span>{car.cost.toLocaleString()}</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
