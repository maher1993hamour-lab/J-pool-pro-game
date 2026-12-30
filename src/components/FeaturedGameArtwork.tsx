import type {ReactNode} from 'react';

export type FeaturedGameKey =
  | 'royal_drift'
  | 'pool'
  | 'floor_lava'
  | 'brick_breaker'
  | 'sky_dash'
  | 'laser_defender';

/**
 * Custom multi-layered SVG miniature game illustrations for the 6 featured
 * landing portal cards. Zero external runtime assets, silky crisp at any DPR.
 */
export function FeaturedGameArtwork({gameKey}: {gameKey: FeaturedGameKey}): ReactNode {
  switch (gameKey) {
    case 'royal_drift':
      return (
        <svg
          viewBox="0 0 320 148"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rdSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090724" />
              <stop offset="52%" stopColor="#261248" />
              <stop offset="100%" stopColor="#4A1A48" />
            </linearGradient>
            <linearGradient id="rdRoad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#050712" />
            </linearGradient>
            <linearGradient id="rdCar" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
            <radialGradient id="rdGlow" cx="0.6" cy="0.62" r="0.48">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#E879F9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="148" fill="url(#rdSky)" />
          <ellipse cx="195" cy="70" rx="140" ry="62" fill="url(#rdGlow)" />
          {/* Neon city skyline */}
          <g fill="#0F1030" stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="0.8">
            <rect x="14" y="34" width="24" height="50" />
            <rect x="42" y="18" width="28" height="66" />
            <rect x="74" y="40" width="20" height="44" />
            <rect x="100" y="26" width="26" height="58" />
            <rect x="188" y="22" width="22" height="62" />
            <rect x="216" y="12" width="32" height="72" />
            <rect x="254" y="30" width="26" height="54" />
            <rect x="284" y="20" width="28" height="64" />
          </g>
          {/* Glowing window flecks */}
          <g fill="#FDE047" opacity="0.65">
            <rect x="48" y="26" width="4" height="2" />
            <rect x="56" y="34" width="4" height="2" />
            <rect x="108" y="34" width="4" height="2" />
            <rect x="224" y="22" width="5" height="2" />
            <rect x="234" y="36" width="4" height="2" />
            <rect x="292" y="30" width="4" height="2" />
          </g>
          <g fill="#22D3EE" opacity="0.65">
            <rect x="20" y="44" width="5" height="2" />
            <rect x="52" y="48" width="6" height="2" />
            <rect x="194" y="38" width="4" height="2" />
            <rect x="262" y="42" width="6" height="2" />
          </g>
          {/* Perspective Neon Highway */}
          <polygon points="120,82 200,82 330,148 -10,148" fill="url(#rdRoad)" />
          <line x1="120" y1="82" x2="-10" y2="148" stroke="#E879F9" strokeWidth="2.5" />
          <line x1="200" y1="82" x2="330" y2="148" stroke="#22D3EE" strokeWidth="2.5" />
          <line x1="160" y1="82" x2="160" y2="148" stroke="#FDE047" strokeWidth="2" strokeDasharray="8 8" opacity="0.85" />
          {/* Speed lines */}
          <g stroke="#22D3EE" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round">
            <line x1="28" y1="118" x2="72" y2="104" />
            <line x1="260" y1="102" x2="306" y2="118" />
            <line x1="210" y1="138" x2="294" y2="146" />
          </g>
          {/* Golden Drifting Supercar */}
          <g transform="translate(154, 96) rotate(-7)">
            {/* Tire skidmarks */}
            <path d="M-90,30 Q-40,22 -14,24" fill="none" stroke="#FB923C" strokeWidth="3.5" opacity="0.7" />
            <path d="M-84,38 Q-36,30 -6,30" fill="none" stroke="#FDE047" strokeWidth="2.5" opacity="0.65" />
            {/* Underglow */}
            <ellipse cx="14" cy="24" rx="46" ry="8" fill="#22D3EE" opacity="0.38" />
            {/* Shadow */}
            <ellipse cx="14" cy="26" rx="42" ry="7" fill="#000000" opacity="0.6" />
            {/* Aerodynamic Body */}
            <path
              d="M-30,16 L-24,4 L-2,-6 L26,-4 L44,5 L52,16 L46,22 L-28,22 Z"
              fill="url(#rdCar)"
              stroke="#FEF08A"
              strokeWidth="1.1"
            />
            {/* Cabin Glass */}
            <path d="M-6,4 L6,-4 L25,-2 L31,5 Z" fill="#0F172A" stroke="#7DD3FC" strokeWidth="1" />
            {/* GT Spoiler */}
            <path d="M-32,1 L-18,3 L-20,6 L-34,4 Z" fill="#18181B" stroke="#FACC15" strokeWidth="0.9" />
            {/* Glowing LED tail-light strip */}
            <line x1="-29" y1="11" x2="-15" y2="12" stroke="#FB7185" strokeWidth="3" strokeLinecap="round" />
            {/* Dual Cyan Nitro Flames */}
            <polygon points="-31,15 -58,19 -31,21" fill="#38BDF8" opacity="0.9" />
            <polygon points="-31,16 -46,18 -31,20" fill="#E0F2FE" />
            {/* Wheels */}
            <circle cx="-12" cy="21" r="8" fill="#09090B" stroke="#94A3B8" strokeWidth="1.8" />
            <circle cx="-12" cy="21" r="3" fill="#FDE047" />
            <circle cx="30" cy="21" r="8" fill="#09090B" stroke="#94A3B8" strokeWidth="1.8" />
            <circle cx="30" cy="21" r="3" fill="#FDE047" />
          </g>
        </svg>
      );

    case 'pool':
      return (
        <svg
          viewBox="0 0 320 148"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="poolFelt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0D9488" />
              <stop offset="55%" stopColor="#065F46" />
              <stop offset="100%" stopColor="#022C22" />
            </linearGradient>
            <radialGradient id="poolLight" cx="0.58" cy="0.44" r="0.55">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ball8" cx="0.34" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="45%" stopColor="#09090B" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
            <linearGradient id="cueWood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="40%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#451A03" />
            </linearGradient>
          </defs>
          {/* Mahogany rail backdrop */}
          <rect width="320" height="148" fill="#170E09" />
          {/* Table border */}
          <rect x="12" y="10" width="296" height="128" rx="18" fill="#3B1F11" stroke="#F59E0B" strokeWidth="2" />
          <rect x="24" y="21" width="272" height="106" rx="11" fill="url(#poolFelt)" stroke="#064E3B" strokeWidth="2" />
          <rect x="24" y="21" width="272" height="106" rx="11" fill="url(#poolLight)" />
          {/* Gold Corner Pockets */}
          <g fill="#020617" stroke="#F59E0B" strokeWidth="2.5">
            <circle cx="28" cy="25" r="10" />
            <circle cx="292" cy="25" r="10" />
            <circle cx="28" cy="123" r="10" />
            <circle cx="292" cy="123" r="10" />
          </g>
          {/* Aiming Laser */}
          <line x1="118" y1="86" x2="210" y2="54" stroke="#E0F2FE" strokeWidth="1.6" strokeDasharray="5 4" opacity="0.85" />
          <circle cx="212" cy="54" r="10" fill="none" stroke="#7DD3FC" strokeWidth="1.2" opacity="0.7" />
          {/* Rack Balls */}
          <g>
            <circle cx="236" cy="48" r="9.5" fill="#FACC15" stroke="#FEF9C3" strokeWidth="0.6" />
            <circle cx="255" cy="40" r="9.5" fill="#EF4444" stroke="#FECACA" strokeWidth="0.6" />
            <circle cx="255" cy="58" r="9.5" fill="#3B82F6" stroke="#BFDBFE" strokeWidth="0.6" />
            <circle cx="272" cy="49" r="9.5" fill="#A855F7" stroke="#E9D5FF" strokeWidth="0.6" />
            <circle cx="248" cy="76" r="9.5" fill="#F97316" stroke="#FED7AA" strokeWidth="0.6" />
            <circle cx="268" cy="69" r="9.5" fill="#10B981" stroke="#A7F3D0" strokeWidth="0.6" />
          </g>
          {/* Specular glossy glints on rack balls */}
          <g fill="#FFFFFF" opacity="0.75">
            <circle cx="233" cy="44" r="2.2" />
            <circle cx="252" cy="36" r="2.2" />
            <circle cx="252" cy="54" r="2.2" />
            <circle cx="269" cy="45" r="2.2" />
            <circle cx="245" cy="72" r="2.2" />
          </g>
          {/* Hero Glossy 8-Ball */}
          <g transform="translate(184, 62)">
            <ellipse cx="4" cy="14" rx="15" ry="5" fill="#000000" opacity="0.45" />
            <circle cx="0" cy="0" r="18" fill="url(#ball8)" stroke="#94A3B8" strokeWidth="0.8" />
            <circle cx="2" cy="1" r="7.5" fill="#F8FAFC" />
            <text x="2" y="4.5" textAnchor="middle" fill="#09090B" fontSize="11" fontWeight="900" fontFamily="sans-serif">
              8
            </text>
            <ellipse cx="-6" cy="-7" rx="5.5" ry="3.2" transform="rotate(-28 -6 -7)" fill="#FFFFFF" opacity="0.6" />
          </g>
          {/* Cue Ball */}
          <g transform="translate(116, 86)">
            <ellipse cx="3" cy="9" rx="10" ry="3.5" fill="#000000" opacity="0.45" />
            <circle cx="0" cy="0" r="11.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.6" />
            <circle cx="-3.5" cy="-3.5" r="2.8" fill="#FFFFFF" />
          </g>
          {/* Pro Inlaid Cue Stick */}
          <g transform="translate(106, 90) rotate(-19)">
            <rect x="-120" y="-3.2" width="118" height="6.4" rx="2.5" fill="url(#cueWood)" />
            <rect x="-8" y="-3.2" width="8" height="6.4" rx="1" fill="#38BDF8" />
            <rect x="-26" y="-3.2" width="6" height="6.4" fill="#FDE047" opacity="0.85" />
            <line x1="-118" y1="-1" x2="-12" y2="-1" stroke="#FEF3C7" strokeWidth="0.9" opacity="0.55" />
          </g>
        </svg>
      );

    case 'floor_lava':
      return (
        <svg
          viewBox="0 0 320 148"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lvBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#120512" />
              <stop offset="55%" stopColor="#3B0D12" />
              <stop offset="100%" stopColor="#7C1D0D" />
            </linearGradient>
            <linearGradient id="lvMagma" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="28%" stopColor="#FB923C" />
              <stop offset="72%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#450A0A" />
            </linearGradient>
          </defs>
          <rect width="320" height="148" fill="url(#lvBg)" />
          {/* Jagged basalt cavern walls */}
          <polygon points="0,0 56,0 42,32 62,68 38,108 54,148 0,148" fill="#0B060D" stroke="#F97316" strokeOpacity="0.45" strokeWidth="1.4" />
          <polygon points="320,0 264,0 278,36 256,74 282,112 266,148 320,148" fill="#0B060D" stroke="#F97316" strokeOpacity="0.45" strokeWidth="1.4" />
          {/* Emerald Bounce-Spring Ledge */}
          <rect x="190" y="40" width="66" height="11" rx="5" fill="#10B981" stroke="#A7F3D0" strokeWidth="1.2" />
          <rect x="208" y="34" width="30" height="5" rx="2.5" fill="#6EE7B7" />
          {/* Cracked Obsidian Ledge */}
          <rect x="68" y="74" width="68" height="11" rx="4" fill="#18181B" stroke="#FB923C" strokeWidth="1.2" />
          <polyline points="88,74 96,80 91,85" fill="none" stroke="#FDE047" strokeWidth="1.5" />
          <polyline points="116,74 111,81 118,85" fill="none" stroke="#FDE047" strokeWidth="1.5" />
          {/* Freeze Crystal Pickup */}
          <g transform="translate(94, 42)">
            <circle r="12" fill="#38BDF8" opacity="0.28" />
            <circle r="8.5" fill="#082F49" stroke="#BAE6FD" strokeWidth="1.5" />
            <line x1="0" y1="-5" x2="0" y2="5" stroke="#E0F2FE" strokeWidth="1.6" />
            <line x1="-5" y1="0" x2="5" y2="0" stroke="#E0F2FE" strokeWidth="1.6" />
          </g>
          {/* Rising Climber Hero + Thruster Flame */}
          <g transform="translate(184, 62) rotate(8)">
            <path d="M-8,14 L-12,34 L-4,24 L0,36 L5,22 L10,30 L7,14 Z" fill="#FB923C" opacity="0.9" />
            <path d="M-4,14 L0,27 L4,14 Z" fill="#FEF08A" />
            {/* Flowing neon scarf */}
            <path d="M-7,2 Q-26,-4 -36,12" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
            {/* Suit body */}
            <rect x="-8" y="0" width="16" height="14" rx="5" fill="#E2E8F0" stroke="#38BDF8" strokeWidth="1" />
            {/* Helmet */}
            <circle cx="0" cy="-9" r="10.5" fill="#F8FAFC" stroke="#38BDF8" strokeWidth="1.2" />
            <rect x="-7" y="-13" width="14" height="7" rx="3" fill="#0C4A6E" stroke="#7DD3FC" strokeWidth="1.1" />
            <rect x="-4" y="-10.5" width="3" height="2" rx="1" fill="#7DD3FC" />
            <rect x="2" y="-10.5" width="3" height="2" rx="1" fill="#7DD3FC" />
          </g>
          {/* Rising Embers */}
          <g fill="#FEF08A">
            <circle cx="145" cy="96" r="2.2" opacity="0.85" />
            <circle cx="242" cy="74" r="1.8" opacity="0.8" />
            <circle cx="132" cy="34" r="2" opacity="0.7" />
            <circle cx="212" cy="96" r="1.6" opacity="0.75" />
          </g>
          {/* Multi-layered Bubbling Molten Lava */}
          <path d="M0,118 Q40,104 80,116 T160,112 T240,118 T320,108 L320,148 L0,148 Z" fill="#991B1B" />
          <path d="M0,124 Q35,114 70,126 T150,122 T230,126 T320,118 L320,148 L0,148 Z" fill="url(#lvMagma)" />
          <circle cx="142" cy="122" r="7" fill="#FB923C" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="238" cy="123" r="5.5" fill="#FDE047" />
        </svg>
      );

    case 'brick_breaker':
      return (
        <svg
          viewBox="0 0 320 148"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bbBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D0726" />
              <stop offset="100%" stopColor="#1E0C42" />
            </linearGradient>
            <radialGradient id="bbFlash" cx="0.58" cy="0.46" r="0.32">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.85" />
              <stop offset="40%" stopColor="#EC4899" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="148" fill="url(#bbBg)" />
          {/* Subtle synth grid */}
          <g stroke="#A855F7" strokeOpacity="0.14" strokeWidth="1">
            <line x1="0" y1="40" x2="320" y2="40" />
            <line x1="0" y1="80" x2="320" y2="80" />
            <line x1="0" y1="120" x2="320" y2="120" />
            <line x1="80" y1="0" x2="80" y2="148" />
            <line x1="160" y1="0" x2="160" y2="148" />
            <line x1="240" y1="0" x2="240" y2="148" />
          </g>
          {/* Neon Brick Wall Rows */}
          <g stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.9">
            {/* Row 1 */}
            <rect x="28" y="16" width="48" height="13" rx="3" fill="#EC4899" />
            <rect x="82" y="16" width="48" height="13" rx="3" fill="#F43F5E" />
            <rect x="136" y="16" width="48" height="13" rx="3" fill="#F59E0B" />
            <rect x="190" y="16" width="48" height="13" rx="3" fill="#FACC15" />
            <rect x="244" y="16" width="48" height="13" rx="3" fill="#22D3EE" />
            {/* Row 2 */}
            <rect x="28" y="34" width="48" height="13" rx="3" fill="#8B5CF6" />
            <rect x="82" y="34" width="48" height="13" rx="3" fill="#06B6D4" />
            <rect x="136" y="34" width="48" height="13" rx="3" fill="#10B981" />
            <rect x="190" y="34" width="48" height="13" rx="3" fill="#38BDF8" />
            <rect x="244" y="34" width="48" height="13" rx="3" fill="#E879F9" />
            {/* Row 3 (partially smashed!) */}
            <rect x="28" y="52" width="48" height="13" rx="3" fill="#38BDF8" />
            <rect x="82" y="52" width="48" height="13" rx="3" fill="#10B981" />
            <rect x="244" y="52" width="48" height="13" rx="3" fill="#F59E0B" />
          </g>
          {/* Impact Explosion Burst */}
          <circle cx="186" cy="64" r="46" fill="url(#bbFlash)" />
          <g stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round">
            <line x1="186" y1="64" x2="160" y2="44" />
            <line x1="186" y1="64" x2="216" y2="42" />
            <line x1="186" y1="64" x2="220" y2="76" />
            <line x1="186" y1="64" x2="164" y2="86" />
          </g>
          {/* Ball Comet Trail + Energy Sphere */}
          <path d="M126,122 Q156,92 186,66" fill="none" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" opacity="0.45" />
          <path d="M148,100 Q168,82 186,66" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
          <circle cx="186" cy="66" r="8" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="2.2" />
          {/* Laser Paddle */}
          <rect x="114" y="124" width="92" height="11" rx="5.5" fill="#06B6D4" stroke="#E0F2FE" strokeWidth="1.5" />
          <rect x="128" y="126.5" width="64" height="3.5" rx="2" fill="#BAE6FD" opacity="0.85" />
        </svg>
      );

    case 'sky_dash':
      return (
        <svg
          viewBox="0 0 320 148"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sdBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040B1E" />
              <stop offset="65%" stopColor="#0B2147" />
              <stop offset="100%" stopColor="#082F49" />
            </linearGradient>
            <linearGradient id="sdTrack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect width="320" height="148" fill="url(#sdBg)" />
          {/* Glowing Moon */}
          <circle cx="246" cy="36" r="24" fill="#38BDF8" opacity="0.18" />
          <circle cx="246" cy="36" r="14" fill="#E0F2FE" opacity="0.9" />
          {/* Skyscrapers Silhouette */}
          <g fill="#0A1935" stroke="#22D3EE" strokeOpacity="0.3" strokeWidth="1">
            <rect x="10" y="54" width="28" height="58" />
            <rect x="44" y="34" width="32" height="78" />
            <rect x="82" y="60" width="22" height="52" />
            <rect x="114" y="28" width="34" height="84" />
            <rect x="158" y="48" width="28" height="64" />
            <rect x="196" y="40" width="26" height="72" />
            <rect x="268" y="32" width="38" height="80" />
          </g>
          {/* Glowing Neon Track */}
          <rect x="0" y="108" width="320" height="40" fill="url(#sdTrack)" />
          <line x1="0" y1="108" x2="320" y2="108" stroke="#22D3EE" strokeWidth="2.5" />
          <g stroke="#38BDF8" strokeOpacity="0.38" strokeWidth="1">
            <line x1="40" y1="108" x2="-20" y2="148" />
            <line x1="120" y1="108" x2="80" y2="148" />
            <line x1="200" y1="108" x2="210" y2="148" />
            <line x1="280" y1="108" x2="330" y2="148" />
          </g>
          {/* Glowing Spikes Ahead */}
          <g fill="#F43F5E" stroke="#FECDD3" strokeWidth="1">
            <polygon points="212,108 223,86 234,108" />
            <polygon points="236,108 247,86 258,108" />
          </g>
          {/* Cyber-Sphere Ribbon Trail + Glowing Orb */}
          <path d="M18,98 Q62,84 108,74" fill="none" stroke="#22D3EE" strokeWidth="9" strokeLinecap="round" opacity="0.28" />
          <path d="M36,92 Q74,80 108,74" fill="none" stroke="#A5F3FC" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
          <g transform="translate(114, 70)">
            <circle r="20" fill="#22D3EE" opacity="0.25" />
            <circle r="13.5" fill="#0E7490" stroke="#A5F3FC" strokeWidth="2.2" />
            <circle cx="-3" cy="-3" r="5" fill="#E0F2FE" opacity="0.8" />
            <circle cx="0" cy="0" r="18" fill="none" stroke="#22D3EE" strokeWidth="1.2" strokeDasharray="6 6" opacity="0.7" />
          </g>
          {/* Floating Jump Pad Orb */}
          <circle cx="176" cy="64" r="6" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );

    case 'laser_defender':
      return (
        <svg
          viewBox="0 0 320 148"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ldBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#050816" />
              <stop offset="50%" stopColor="#1A1530" />
              <stop offset="100%" stopColor="#0B2239" />
            </linearGradient>
            <radialGradient id="ldNebula" cx="0.65" cy="0.35" r="0.52">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.4" />
              <stop offset="48%" stopColor="#22D3EE" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ldShip" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#451A03" />
            </linearGradient>
          </defs>
          <rect width="320" height="148" fill="url(#ldBg)" />
          <rect width="320" height="148" fill="url(#ldNebula)" />
          {/* Ringed Planet */}
          <g transform="translate(82, 42) rotate(-18)">
            <ellipse cx="0" cy="0" rx="34" ry="8" fill="none" stroke="#FDE68A" strokeWidth="2.6" opacity="0.45" />
            <circle cx="0" cy="0" r="15" fill="#78350F" stroke="#FDE047" strokeWidth="0.9" opacity="0.88" />
          </g>
          {/* Distant stars */}
          <g fill="#FFFFFF" opacity="0.85">
            <circle cx="28" cy="22" r="1.2" />
            <circle cx="170" cy="18" r="1.4" />
            <circle cx="290" cy="28" r="1.3" />
            <circle cx="250" cy="108" r="1.1" />
            <circle cx="48" cy="122" r="1.2" />
          </g>
          {/* Twin Cyan-Gold Laser Beams */}
          <line x1="152" y1="74" x2="220" y2="28" stroke="#38BDF8" strokeWidth="5.5" strokeLinecap="round" opacity="0.55" />
          <line x1="152" y1="74" x2="220" y2="28" stroke="#FEF9C3" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="172" y1="90" x2="246" y2="42" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" opacity="0.55" />
          <line x1="172" y1="90" x2="246" y2="42" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          {/* Exploding Alien Drone / Asteroid */}
          <g transform="translate(234, 38)">
            <circle r="24" fill="#F97316" opacity="0.4" />
            <circle r="14" fill="#FEF08A" opacity="0.8" />
            <polygon points="-18,-8 -8,-18 2,-12 18,-10 10,8 -10,14" fill="#334155" stroke="#FDE047" strokeWidth="1" opacity="0.85" />
          </g>
          {/* Gold-and-Obsidian Starfighter */}
          <g transform="translate(132, 92) rotate(-32)">
            {/* Blue Plasma Thrusters */}
            <polygon points="-24,-6 -48,0 -24,6" fill="#38BDF8" opacity="0.9" />
            <polygon points="-24,-3 -38,0 -24,3" fill="#E0F2FE" />
            {/* Swept Wings */}
            <polygon points="-22,-32 10,-6 -18,-6" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.2" />
            <polygon points="-22,32 10,6 -18,6" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.2" />
            {/* Fuselage */}
            <polygon points="-24,-10 26,0 -24,10 -14,0" fill="url(#ldShip)" stroke="#FEF08A" strokeWidth="1.2" />
            {/* Cockpit */}
            <ellipse cx="2" cy="0" rx="8" ry="3.8" fill="#0C4A6E" stroke="#7DD3FC" strokeWidth="1.1" />
          </g>
          {/* MEGA BEAM HUD indicator badge */}
          <g transform="translate(274, 114)">
            <circle r="19" fill="#082F49" stroke="#38BDF8" strokeWidth="1.8" opacity="0.9" />
            <text x="0" y="3" textAnchor="middle" fill="#BAE6FD" fontSize="6.5" fontWeight="900" fontFamily="sans-serif">
              MEGA
            </text>
          </g>
        </svg>
      );
  }
}
