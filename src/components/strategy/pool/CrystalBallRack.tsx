import {useEffect, useRef} from 'react';
import {BALL_STYLES} from './poolEngine';

interface CrystalBallRackProps {
  pocketedIds: number[];
  isAr: boolean;
}

/**
 * Crystal Ball Rack — Translucent glass ball return channel with thin royal gold framing
 * mounted along the right side of the table. Newly pocketed balls roll down smoothly
 * with rotational motion and stack cleanly by color & number.
 */
export function CrystalBallRack({pocketedIds, isAr}: CrystalBallRackProps) {
  const prevLenRef = useRef<number>(pocketedIds.length);
  const newestId =
    pocketedIds.length > prevLenRef.current ? pocketedIds[pocketedIds.length - 1] : null;

  useEffect(() => {
    prevLenRef.current = pocketedIds.length;
  }, [pocketedIds]);

  return (
    <div
      aria-label={isAr ? 'مجرى الكرات الكريستالي' : 'Crystal Ball Rack'}
      title={isAr ? 'الكرات المدخلة' : 'Pocketed Balls'}
      className="relative flex h-[74%] max-h-[380px] min-h-[210px] w-7 shrink-0 flex-col items-center justify-end overflow-hidden rounded-full border border-amber-400/50 bg-gradient-to-b from-sky-200/[0.12] via-[#091834]/65 to-sky-400/[0.14] px-0.5 py-1.5 shadow-[inset_0_0_14px_rgba(125,211,252,0.18),0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-md sm:w-8 sm:px-1"
    >
      {/* Left specular crystal highlight streak */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 bottom-2 left-1 w-[2px] rounded-full bg-gradient-to-b from-white/40 via-sky-200/20 to-white/30"
      />
      {/* Top golden entry collar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-2.5 rounded-t-full border-b border-amber-300/45 bg-gradient-to-b from-amber-300/30 to-transparent"
      />
      {/* Bottom golden cushion stop */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-2 rounded-b-full border-t border-amber-400/40 bg-gradient-to-t from-amber-400/25 to-transparent"
      />

      {pocketedIds.length === 0 ? (
        <div className="pointer-events-none my-auto flex flex-col items-center gap-1 opacity-40">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300/60" />
          <span className="h-1.5 w-1.5 rounded-full bg-sky-300/50" />
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300/60" />
        </div>
      ) : (
        <div className="relative z-10 flex w-full flex-col-reverse items-center gap-[2px]">
          {pocketedIds.slice(0, 15).map((id, idx) => {
            const st = BALL_STYLES[id] || BALL_STYLES[1];
            const isFresh = idx === pocketedIds.length - 1 && newestId === id;
            return (
              <span
                key={`${id}-${idx}`}
                className="relative flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.75)] ring-1 ring-black/45 sm:h-[22px] sm:w-[22px]"
                style={{
                  background: st.stripe
                    ? `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.65) 0%, transparent 45%), linear-gradient(180deg, #F8FAFC 24%, ${st.color} 24%, ${st.color} 76%, #F8FAFC 76%)`
                    : `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.55) 0%, ${st.color} 55%, #020617 120%)`,
                  animation: isFresh ? 'crystalBallRollDrop 420ms cubic-bezier(0.22, 1.15, 0.36, 1) forwards' : undefined,
                }}
              >
                <span className="flex h-[10px] w-[10px] items-center justify-center rounded-full bg-white/95 text-[7px] font-black leading-none text-slate-950 shadow-inner sm:h-[11px] sm:w-[11px] sm:text-[8px]">
                  {st.label}
                </span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
