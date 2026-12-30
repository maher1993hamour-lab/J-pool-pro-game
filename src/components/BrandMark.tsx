interface BrandMarkProps {
  className?: string;
}

export function BrandMark({className = 'h-7 w-7'}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} shrink-0 select-none drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]`}
    >
      <path
        d="M4.5 23.5L2.5 8.5L10.5 14.5L18 4.5L25.5 14.5L33.5 8.5L31.5 23.5H4.5Z"
        fill="url(#juzoorCrownGrad)"
        stroke="#FBBF24"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="5" y="25.5" width="26" height="3.2" rx="1.6" fill="#F59E0B" />
      <circle cx="2.5" cy="7" r="2" fill="#FBBF24" />
      <circle cx="18" cy="3.5" r="2.2" fill="#FDE68A" />
      <circle cx="33.5" cy="7" r="2" fill="#FBBF24" />
      <defs>
        <linearGradient id="juzoorCrownGrad" x1="18" y1="4.5" x2="18" y2="23.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FCD34D" />
          <stop offset="0.55" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface BrandWordmarkProps {
  className?: string;
  sizeClass?: string;
}

export function BrandWordmark({
  className = '',
  sizeClass = 'text-base sm:text-lg',
}: BrandWordmarkProps) {
  return (
    <span
      translate="no"
      dir="ltr"
      className={`inline-flex items-center whitespace-nowrap font-black tracking-tight ${sizeClass} ${className}`}
    >
      <span className="text-[#F59E0B]">JUZOOR</span>
      <span className="text-[#38BDF8]">PLAY</span>
    </span>
  );
}
