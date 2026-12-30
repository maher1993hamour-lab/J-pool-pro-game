export type PieceColor = 'w' | 'b';
export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';

interface StauntonPieceProps {
  color: PieceColor;
  type: PieceType;
  className?: string;
}

/**
 * Bespoke Staunton 3D-shaded SVG chess pieces with metallic/ivory gradients,
 * inner bevel highlights, and realistic soft drop shadow.
 */
export function StauntonPiece({color, type, className = 'h-full w-full'}: StauntonPieceProps) {
  const isWhite = color === 'w';
  const uid = `st_${color}_${type}`;
  const bodyGradId = `${uid}_body`;
  const rimGradId = `${uid}_rim`;
  const shadowId = `${uid}_shadow`;

  const stroke = isWhite ? '#5C4326' : '#E6B35A';
  const strokeOpacity = isWhite ? 0.55 : 0.42;
  const spec = isWhite ? '#FFFFFF' : '#94A3B8';
  const accent = isWhite ? '#D4A857' : '#E6B35A';

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      style={{filter: `drop-shadow(0px 4px 4px rgba(0,0,0,${isWhite ? '0.42' : '0.62'}))`}}
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="38%" stopColor="#F4E7CF" />
              <stop offset="78%" stopColor="#D7BFA0" />
              <stop offset="100%" stopColor="#B8986E" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#4A5568" />
              <stop offset="35%" stopColor="#232B3B" />
              <stop offset="75%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#050811" />
            </>
          )}
        </linearGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          {isWhite ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#C9A875" stopOpacity="0.35" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#F2CA7D" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#334155" stopOpacity="0.2" />
            </>
          )}
        </linearGradient>
        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle ambient base occlusion */}
      <ellipse cx="50" cy="89" rx="30" ry="5" fill={`url(#${shadowId})`} />

      {type === 'p' && (
        <g stroke={stroke} strokeWidth="2.1" strokeOpacity={strokeOpacity} strokeLinejoin="round">
          <circle cx="50" cy="27" r="12.5" fill={`url(#${bodyGradId})`} />
          <path d="M39 40 C39 36 61 36 61 40 L57 45 L43 45 Z" fill={`url(#${bodyGradId})`} />
          <path d="M42 45 C42 58 35 67 31 74 L69 74 C65 67 58 58 58 45 Z" fill={`url(#${bodyGradId})`} />
          <path d="M25 74 L75 74 C77 74 78 78 76 80 L76 84 C76 86 24 86 24 84 L24 80 C22 78 23 74 25 74 Z" fill={`url(#${bodyGradId})`} />
          <path d="M44 21 A7 7 0 0 1 53 19" fill="none" stroke={spec} strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.75" />
          <path d="M30 77 L70 77" fill="none" stroke={accent} strokeWidth="1.6" strokeOpacity="0.55" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={stroke} strokeWidth="2.1" strokeOpacity={strokeOpacity} strokeLinejoin="round">
          <path d="M27 18 L35 18 L35 26 L44 26 L44 18 L56 18 L56 26 L65 26 L65 18 L73 18 L73 34 L65 40 L35 40 L27 34 Z" fill={`url(#${bodyGradId})`} />
          <path d="M34 40 L66 40 L68 72 L32 72 Z" fill={`url(#${bodyGradId})`} />
          <path d="M22 72 L78 72 C80 72 81 76 79 79 L79 84 C79 86 21 86 21 84 L21 79 C19 76 20 72 22 72 Z" fill={`url(#${bodyGradId})`} />
          <path d="M34 46 L66 46" fill="none" stroke={`url(#${rimGradId})`} strokeWidth="2" />
          <path d="M37 48 L36 69" fill="none" stroke={spec} strokeWidth="2.6" strokeLinecap="round" strokeOpacity="0.5" />
          <rect x="44" y="51" width="12" height="11" rx="2" fill={isWhite ? '#B8986E' : '#0B142C'} stroke={accent} strokeWidth="1.1" strokeOpacity="0.6" />
          <path d="M26 76 L74 76" fill="none" stroke={accent} strokeWidth="1.6" strokeOpacity="0.6" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={stroke} strokeWidth="2.1" strokeOpacity={strokeOpacity} strokeLinejoin="round">
          <path
            d="M28 73 C29 63 34 54 33 47 C27 49 21 53 19 47 C18 42 23 36 30 30 L39 20 L42 13 L50 19 C56 17 65 20 71 27 C76 34 79 44 76 58 L71 73 Z"
            fill={`url(#${bodyGradId})`}
          />
          <path d="M51 22 C60 24 69 34 70 50 L64 71" fill="none" stroke={accent} strokeWidth="1.8" strokeOpacity="0.55" />
          <path d="M38 25 C31 32 25 38 24 44" fill="none" stroke={spec} strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.55" />
          <circle cx="38" cy="31" r="2.7" fill={isWhite ? '#3E2C18' : '#E6B35A'} stroke="none" />
          <path d="M24 45 L28 43" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M22 73 L78 73 C80 73 81 77 79 80 L79 84 C79 86 21 86 21 84 L21 80 C19 77 20 73 22 73 Z" fill={`url(#${bodyGradId})`} />
          <path d="M27 77 L73 77" fill="none" stroke={accent} strokeWidth="1.6" strokeOpacity="0.55" />
        </g>
      )}

      {type === 'b' && (
        <g stroke={stroke} strokeWidth="2.1" strokeOpacity={strokeOpacity} strokeLinejoin="round">
          <circle cx="50" cy="14" r="5" fill={`url(#${bodyGradId})`} />
          <path d="M50 19 C64 25 68 38 61 48 L39 48 C32 38 36 25 50 19 Z" fill={`url(#${bodyGradId})`} />
          <path d="M44 33 L56 27" fill="none" stroke={isWhite ? '#6E502B' : '#E6B35A'} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 48 C35 44 65 44 65 48 L60 52 L40 52 Z" fill={`url(#${bodyGradId})`} />
          <path d="M41 52 C41 61 34 68 30 74 L70 74 C66 68 59 61 59 52 Z" fill={`url(#${bodyGradId})`} />
          <path d="M23 74 L77 74 C79 74 80 78 78 80 L78 84 C78 86 22 86 22 84 L22 80 C20 78 21 74 23 74 Z" fill={`url(#${bodyGradId})`} />
          <path d="M41 31 C40 27 44 23 47 22" fill="none" stroke={spec} strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.65" />
          <path d="M28 77 L72 77" fill="none" stroke={accent} strokeWidth="1.6" strokeOpacity="0.6" />
        </g>
      )}

      {type === 'q' && (
        <g stroke={stroke} strokeWidth="2.1" strokeOpacity={strokeOpacity} strokeLinejoin="round">
          <path
            d="M17 28 L31 44 L36 21 L46 42 L50 16 L54 42 L64 21 L69 44 L83 28 L72 52 L28 52 Z"
            fill={`url(#${bodyGradId})`}
          />
          <circle cx="17" cy="25" r="4.3" fill={accent} />
          <circle cx="36" cy="18" r="4.3" fill={accent} />
          <circle cx="50" cy="13" r="4.8" fill={accent} />
          <circle cx="64" cy="18" r="4.3" fill={accent} />
          <circle cx="83" cy="25" r="4.3" fill={accent} />
          <path d="M29 52 L71 52 L65 73 L35 73 Z" fill={`url(#${bodyGradId})`} />
          <path d="M21 73 L79 73 C81 73 82 77 80 80 L80 84 C80 86 20 86 20 84 L20 80 C18 77 19 73 21 73 Z" fill={`url(#${bodyGradId})`} />
          <path d="M32 56 L68 56" fill="none" stroke={accent} strokeWidth="2" strokeOpacity="0.7" />
          <path d="M36 58 L39 71" fill="none" stroke={spec} strokeWidth="2.3" strokeLinecap="round" strokeOpacity="0.55" />
          <path d="M26 77 L74 77" fill="none" stroke={accent} strokeWidth="1.6" strokeOpacity="0.65" />
        </g>
      )}

      {type === 'k' && (
        <g stroke={stroke} strokeWidth="2.1" strokeOpacity={strokeOpacity} strokeLinejoin="round">
          <path d="M47 7 L53 7 L53 13 L59 13 L59 19 L53 19 L53 26 L47 26 L47 19 L41 19 L41 13 L47 13 Z" fill={accent} />
          <path
            d="M27 36 C25 27 37 22 46 27 L50 30 L54 27 C63 22 75 27 73 36 L68 50 L32 50 Z"
            fill={`url(#${bodyGradId})`}
          />
          <path d="M29 50 L71 50 L65 73 L35 73 Z" fill={`url(#${bodyGradId})`} />
          <path d="M20 73 L80 73 C82 73 83 77 81 80 L81 84 C81 86 19 86 19 84 L19 80 C17 77 18 73 20 73 Z" fill={`url(#${bodyGradId})`} />
          <path d="M34 33 C36 29 41 29 44 31" fill="none" stroke={spec} strokeWidth="2.3" strokeLinecap="round" strokeOpacity="0.6" />
          <path d="M32 54 L68 54" fill="none" stroke={accent} strokeWidth="2.1" strokeOpacity="0.72" />
          <path d="M26 77 L74 77" fill="none" stroke={accent} strokeWidth="1.7" strokeOpacity="0.65" />
        </g>
      )}
    </svg>
  );
}
