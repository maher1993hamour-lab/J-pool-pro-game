import {memo} from 'react';
import type {ArenaId} from './poolArenas';

interface PoolTrophySvgProps {
  arenaId: ArenaId;
  unlocked?: boolean;
  earned?: boolean;
  className?: string;
}

export const PoolTrophySvg = memo(function PoolTrophySvg({
  arenaId,
  unlocked = true,
  earned = false,
  className = 'h-10 w-10',
}: PoolTrophySvgProps) {
  const dim = !unlocked;
  const opacity = dim ? 0.38 : 1;

  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} style={{opacity}} aria-hidden="true">
      {/* Subtle circular crest backing */}
      <circle
        cx="32"
        cy="32"
        r="29"
        fill={dim ? '#0F172A' : '#111827'}
        stroke={earned ? '#F59E0B' : dim ? '#334155' : '#475569'}
        strokeWidth={earned ? '2.5' : '1.6'}
      />

      {arenaId === 'imperial_jade' && (
        <g>
          {/* Green Jade Dragon Cup / Imperial Seal */}
          <path
            d="M20 18 H44 L40 34 C38 40 26 40 24 34 Z"
            fill={dim ? '#334155' : '#10B981'}
            stroke={dim ? '#475569' : '#A7F3D0'}
            strokeWidth="1.5"
          />
          <path
            d="M20 21 C13 21 13 30 21 31 M44 21 C51 21 51 30 43 31"
            fill="none"
            stroke={dim ? '#475569' : '#34D399'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect x="29" y="38" width="6" height="8" rx="1.5" fill={dim ? '#475569' : '#059669'} />
          <rect x="21" y="46" width="22" height="5" rx="2.5" fill={dim ? '#475569' : '#6EE7B7'} />
          <circle cx="32" cy="27" r="3.8" fill="#0B1120" opacity="0.65" />
          <circle cx="32" cy="27" r="1.8" fill={dim ? '#64748B' : '#A7F3D0'} />
        </g>
      )}

      {arenaId === 'athens' && (
        <g>
          {/* Golden Laurel Wreath of Athens */}
          <path
            d="M32 48 C18 46 14 33 19 20 C21 16 24 14 26 14"
            fill="none"
            stroke={dim ? '#475569' : '#F59E0B'}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M32 48 C46 46 50 33 45 20 C43 16 40 14 38 14"
            fill="none"
            stroke={dim ? '#475569' : '#F59E0B'}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {[
            [17, 29, -32],
            [19, 37, -45],
            [24, 43, -65],
            [47, 29, 32],
            [45, 37, 45],
            [40, 43, 65],
          ].map(([cx, cy, rot], i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx="4.2"
              ry="2"
              transform={`rotate(${rot} ${cx} ${cy})`}
              fill={dim ? '#64748B' : '#FDE047'}
            />
          ))}
          <path d="M27 36 L32 18 L37 36 Z" fill={dim ? '#475569' : '#FBBF24'} opacity="0.9" />
          <circle cx="32" cy="18" r="2.6" fill={dim ? '#64748B' : '#FEF3C7'} />
        </g>
      )}

      {arenaId === 'al_andalus' && (
        <g>
          {/* Andalusian 8-Point Geometric Star (Rub el Hizb) in Emerald & Gold */}
          <rect
            x="20"
            y="20"
            width="24"
            height="24"
            rx="1.5"
            fill={dim ? '#334155' : '#059669'}
            stroke={dim ? '#64748B' : '#F59E0B'}
            strokeWidth="2.2"
          />
          <rect
            x="20"
            y="20"
            width="24"
            height="24"
            rx="1.5"
            transform="rotate(45 32 32)"
            fill={dim ? '#334155' : '#10B981'}
            stroke={dim ? '#64748B' : '#FDE047'}
            strokeWidth="2.2"
          />
          <circle
            cx="32"
            cy="32"
            r="6.5"
            fill="#0B1120"
            stroke={dim ? '#64748B' : '#FBBF24'}
            strokeWidth="1.8"
          />
          <circle cx="32" cy="32" r="2.5" fill={dim ? '#64748B' : '#FDE047'} />
        </g>
      )}

      {arenaId === 'mayan_sun' && (
        <g>
          {/* Carved Golden Mayan Sun Disc */}
          <circle
            cx="32"
            cy="32"
            r="14"
            fill={dim ? '#334155' : '#F59E0B'}
            stroke={dim ? '#64748B' : '#FEF08A'}
            strokeWidth="2"
          />
          {Array.from({length: 8}).map((_, i) => {
            const ang = (i * Math.PI) / 4;
            const x1 = 32 + Math.cos(ang) * 16;
            const y1 = 32 + Math.sin(ang) * 16;
            const x2 = 32 + Math.cos(ang) * 23;
            const y2 = 32 + Math.sin(ang) * 23;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={dim ? '#475569' : '#FDE047'}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            );
          })}
          <circle cx="32" cy="32" r="8.5" fill="none" stroke="#78350F" strokeWidth="1.6" />
          <polygon points="32,26 36,32 32,38 28,32" fill="#0B1120" opacity="0.7" />
        </g>
      )}

      {arenaId === 'damascus_shield' && (
        <g>
          {/* Royal Damascus Steel Shield */}
          <path
            d="M32 11 L49 18 V33 C49 43 41 50 32 54 C23 50 15 43 15 33 V18 Z"
            fill={dim ? '#334155' : '#1E293B'}
            stroke={dim ? '#64748B' : '#CBD5E1'}
            strokeWidth="2.4"
          />
          <path
            d="M32 16 L44 21 V32 C44 39.5 38.5 45 32 48.2 C25.5 45 20 39.5 20 32 V21 Z"
            fill="none"
            stroke={dim ? '#475569' : '#38BDF8'}
            strokeWidth="1.2"
            opacity="0.9"
          />
          {/* Damascus geometric wave inlay */}
          <path
            d="M23 30 Q27.5 25 32 30 T41 30 M24 36 Q28 32 32 36 T40 36"
            fill="none"
            stroke={dim ? '#64748B' : '#E2E8F0'}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <polygon points="32,19 35.5,24 32,29 28.5,24" fill={dim ? '#64748B' : '#F59E0B'} />
        </g>
      )}

      {arenaId === 'pharaohs_crown' && (
        <g>
          {/* Royal Gold & Lapis Blue Pharaoh's Crown */}
          <path
            d="M14 42 L11 21 L23 30 L32 13 L41 30 L53 21 L50 42 Z"
            fill={dim ? '#334155' : '#F59E0B'}
            stroke={dim ? '#64748B' : '#FEF08A'}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Royal Sapphire / Lapis inlays */}
          <rect x="14" y="44" width="36" height="6" rx="3" fill={dim ? '#475569' : '#1D4ED8'} stroke={dim ? '#64748B' : '#FDE047'} strokeWidth="1.4" />
          <polygon points="32,21 36.5,29 32,37 27.5,29" fill={dim ? '#475569' : '#2563EB'} stroke="#FEF3C7" strokeWidth="1.2" />
          <circle cx="11" cy="18" r="3" fill={dim ? '#64748B' : '#FDE047'} />
          <circle cx="32" cy="10" r="3.4" fill={dim ? '#64748B' : '#38BDF8'} stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="53" cy="18" r="3" fill={dim ? '#64748B' : '#FDE047'} />
        </g>
      )}
    </svg>
  );
});
