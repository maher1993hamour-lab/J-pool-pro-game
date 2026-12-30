import React from 'react';
import {formatRank, isRedSuit, SUIT_SYMBOL} from './deck';
import {isHiddenCard, type PlayingCard, type VisibleOrHiddenCard} from './types';

interface PlayingCardViewProps {
  card: VisibleOrHiddenCard;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  highlighted?: boolean;
  badge?: string;
  onClick?: () => void;
  onDoubleClick?: () => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayingCardViewProps['size']>, string> = {
  xs: 'w-10 h-14 text-[10px] rounded-md',
  sm: 'w-12 h-[68px] sm:w-14 sm:h-20 text-xs rounded-lg',
  md: 'w-[54px] h-[78px] sm:w-[68px] sm:h-[98px] text-xs sm:text-sm rounded-xl',
  lg: 'w-[66px] h-[94px] sm:w-20 sm:h-28 text-sm sm:text-base rounded-xl',
};

export const PlayingCardView: React.FC<PlayingCardViewProps> = ({
  card,
  size = 'md',
  selected = false,
  playable = false,
  dimmed = false,
  highlighted = false,
  badge,
  onClick,
  onDoubleClick,
  disabled = false,
  className = '',
  ariaLabel,
}) => {
  const sizeClass = SIZE_CLASSES[size];

  if (isHiddenCard(card) || card.faceUp === false) {
    const interactive = Boolean(onClick) && !disabled;
    return (
      <button
        type="button"
        onClick={interactive ? onClick : undefined}
        disabled={!interactive}
        aria-label={ariaLabel ?? 'Hidden card'}
        dir="ltr"
        className={`relative select-none shrink-0 ${sizeClass} border border-amber-300/45 bg-gradient-to-br from-[#0f2942] via-[#133554] to-[#091b2e] shadow-md flex items-center justify-center overflow-hidden transition-transform duration-150 ${
          interactive ? 'cursor-pointer hover:-translate-y-1 active:scale-95' : 'cursor-default'
        } ${highlighted ? 'ring-2 ring-amber-400' : ''} ${className}`}
      >
        <div className="absolute inset-1 rounded-[inherit] border border-amber-300/35 pointer-events-none" />
        <div className="w-4 h-4 sm:w-5 sm:h-5 rotate-45 border border-amber-300/60 bg-amber-400/15 flex items-center justify-center">
          <div className="w-1.5 h-1.5 bg-amber-300/80" />
        </div>
      </button>
    );
  }

  const face = card as PlayingCard;
  const isJoker = face.suit === 'joker';
  const isRed = isJoker ? face.jokerColor === 'red' : isRedSuit(face.suit);
  const rankStr = isJoker ? '★' : formatRank(face.rank);
  const suitSym = SUIT_SYMBOL[face.suit];
  const colorClass = isJoker
    ? isRed
      ? 'text-rose-700'
      : 'text-slate-900'
    : isRed
      ? 'text-red-600'
      : 'text-slate-900';

  const interactive = Boolean(onClick || onDoubleClick) && !disabled;

  return (
    <button
      type="button"
      onClick={interactive ? onClick : undefined}
      onDoubleClick={interactive ? onDoubleClick : undefined}
      disabled={!interactive}
      aria-label={ariaLabel ?? (isJoker ? 'Joker' : `${rankStr} of ${face.suit}`)}
      dir="ltr"
      className={`relative select-none shrink-0 ${sizeClass} bg-[#faf8f3] ${colorClass} border shadow-md flex flex-col justify-between p-1 sm:p-1.5 transition-all duration-150 ${
        selected
          ? '-translate-y-3 border-amber-400 ring-2 ring-amber-400 shadow-amber-500/30 shadow-lg z-20'
          : highlighted
            ? 'border-emerald-500 ring-2 ring-emerald-400 shadow-emerald-500/20'
            : playable
              ? 'border-slate-300 hover:-translate-y-2 hover:border-amber-400 hover:shadow-lg'
              : 'border-slate-300/90'
      } ${dimmed ? 'opacity-50 grayscale-[20%]' : ''} ${
        interactive ? 'cursor-pointer active:scale-95' : 'cursor-default'
      } ${className}`}
    >
      {/* Top-left rank & suit */}
      <div className="flex flex-col items-center leading-none self-start font-bold tracking-tight">
        <span>{rankStr}</span>
        {!isJoker && <span className="text-[0.82em] -mt-0.5">{suitSym}</span>}
      </div>

      {/* Center emblem */}
      <div className="flex flex-col items-center justify-center leading-none pointer-events-none">
        {isJoker ? (
          <>
            <span className={size === 'xs' ? 'text-sm' : 'text-lg sm:text-xl'}>★</span>
            {size !== 'xs' && (
              <span className="text-[8px] font-black tracking-wider uppercase text-amber-700">
                JOKER
              </span>
            )}
          </>
        ) : (
          <span
            className={
              size === 'xs'
                ? 'text-sm'
                : size === 'sm'
                  ? 'text-lg sm:text-xl'
                  : 'text-xl sm:text-2xl'
            }
          >
            {suitSym}
          </span>
        )}
      </div>

      {/* Bottom-right rank & suit */}
      <div className="flex flex-col items-center leading-none self-end rotate-180 font-bold tracking-tight">
        <span>{rankStr}</span>
        {!isJoker && <span className="text-[0.82em] -mt-0.5">{suitSym}</span>}
      </div>

      {badge && (
        <span className="absolute -top-2 -right-1.5 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-black shadow">
          {badge}
        </span>
      )}
    </button>
  );
};
