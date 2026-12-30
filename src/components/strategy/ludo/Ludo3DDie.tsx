import {useEffect, useMemo, useState} from 'react';
import {LUDO_DICE_SKINS} from './ludoTypes';
import type {LudoDiceSkinId} from './ludoTypes';

interface Ludo3DDieProps {
  value: number; // 1..6
  rolling: boolean;
  skinId: LudoDiceSkinId;
  size?: number;
  disabled?: boolean;
  highlight?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

const PIP_MAP: Record<number, Array<[number, number]>> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
};

// Base rotation to bring face N forward
const FACE_ROTATIONS: Record<number, {x: number; y: number}> = {
  1: {x: 0, y: 0},
  2: {x: 0, y: -90},
  3: {x: -90, y: 0},
  4: {x: 90, y: 0},
  5: {x: 0, y: 90},
  6: {x: 0, y: 180},
};

function DieFace({
  faceValue,
  size,
  transform,
  skinId,
  shade = 0,
}: {
  faceValue: number;
  size: number;
  transform: string;
  skinId: LudoDiceSkinId;
  shade?: number;
}) {
  const skin = LUDO_DICE_SKINS[skinId];
  const pips = PIP_MAP[faceValue] || PIP_MAP[1];
  const pipColor = faceValue === 6 ? skin.pipSixColor : skin.pipColor;
  const pipSize = Math.max(6, Math.round(size * 0.195));

  return (
    <div
      style={{
        width: size,
        height: size,
        transform,
        background: skin.faceBg,
        borderColor: skin.faceBorder,
        backfaceVisibility: 'hidden',
        filter: shade > 0 ? `brightness(${1 - shade})` : undefined,
      }}
      className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center overflow-hidden rounded-[22%] border-[2.5px] p-[13%] shadow-[inset_0_3px_7px_rgba(255,255,255,0.82),inset_0_-4px_9px_rgba(0,0,0,0.28)]"
    >
      {/* Diagonal studio glass specular sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 bg-[linear-gradient(125deg,rgba(255,255,255,0.52)_0%,rgba(255,255,255,0)_38%,rgba(255,255,255,0.16)_65%,rgba(255,255,255,0)_100%)]"
      />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => {
          const active = pips.some(([pr, pc]) => pr === r && pc === c);
          return (
            <div key={`${r}-${c}`} className="relative z-10 flex items-center justify-center">
              {active && (
                <span
                  style={{
                    width: pipSize,
                    height: pipSize,
                    background: pipColor,
                  }}
                  className="block rounded-full shadow-[inset_0_2px_3.5px_rgba(0,0,0,0.62),0_1px_1.5px_rgba(255,255,255,0.58)]"
                />
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

export function Ludo3DDie({
  value,
  rolling,
  skinId,
  size = 64,
  disabled = false,
  highlight = false,
  onClick,
  ariaLabel = 'Roll die',
}: Ludo3DDieProps) {
  const skin = LUDO_DICE_SKINS[skinId];
  const [spinSeed, setSpinSeed] = useState(0);

  useEffect(() => {
    if (rolling) {
      setSpinSeed((s) => s + 1);
    }
  }, [rolling]);

  // True 3D isometric perspective angle at rest so 3 beveled faces are ALWAYS visible!
  const rotation = useMemo(() => {
    const base = FACE_ROTATIONS[Math.max(1, Math.min(6, value))] || FACE_ROTATIONS[1];
    if (rolling) {
      const rx = base.x + 720 + (spinSeed % 2 === 0 ? 360 : 540) - 22;
      const ry = base.y + 720 + (spinSeed % 3 === 0 ? 360 : 540) + 26;
      return `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${spinSeed % 2 === 0 ? 22 : -22}deg) scale(1.12)`;
    }
    return `rotateX(${base.x - 22}deg) rotateY(${base.y + 26}deg) rotateZ(-4deg) scale(1)`;
  }, [value, rolling, spinSeed]);

  const half = size / 2;
  const isSix = !rolling && value === 6;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || rolling}
      aria-label={ariaLabel}
      style={{width: size + 24, height: size + 22, perspective: size * 3.8}}
      className={`group relative flex shrink-0 items-center justify-center rounded-2xl transition ${
        disabled || rolling ? 'cursor-default opacity-95' : 'cursor-pointer hover:scale-105 active:scale-95'
      }`}
    >
      {/* Grounded golden shadow halo directly beneath floating 3D cube */}
      <span
        aria-hidden="true"
        style={{
          background: isSix
            ? 'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(245,158,11,0.35) 55%, rgba(0,0,0,0) 75%)'
            : `radial-gradient(circle, ${skin.glow} 0%, rgba(0,0,0,0) 72%)`,
        }}
        className={`pointer-events-none absolute -bottom-1 h-6 w-16 rounded-full blur-sm transition-opacity ${
          isSix || rolling || highlight ? 'opacity-100' : 'opacity-65'
        }`}
      />

      {/* Golden sparkle dots around cube when rolling, highlighted, or showing a 6 */}
      {(isSix || rolling || highlight) && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-0.5 right-1 h-2 w-2 animate-ping rounded-full bg-amber-200"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-yellow-300"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-2 h-1.5 w-1.5 animate-pulse rounded-full bg-white"
          />
        </>
      )}

      <div
        style={{
          width: size,
          height: size,
          transformStyle: 'preserve-3d',
          transform: rotation,
          transition: rolling
            ? 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        className="relative"
      >
        <DieFace faceValue={1} size={size} skinId={skinId} shade={0} transform={`translateZ(${half}px)`} />
        <DieFace faceValue={6} size={size} skinId={skinId} shade={0.04} transform={`rotateY(180deg) translateZ(${half}px)`} />
        <DieFace faceValue={2} size={size} skinId={skinId} shade={0.14} transform={`rotateY(90deg) translateZ(${half}px)`} />
        <DieFace faceValue={5} size={size} skinId={skinId} shade={0.12} transform={`rotateY(-90deg) translateZ(${half}px)`} />
        <DieFace faceValue={3} size={size} skinId={skinId} shade={0} transform={`rotateX(90deg) translateZ(${half}px)`} />
        <DieFace faceValue={4} size={size} skinId={skinId} shade={0.18} transform={`rotateX(-90deg) translateZ(${half}px)`} />
      </div>
    </button>
  );
}
