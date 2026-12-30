import type {Language} from '../../types';

export type TravelerMood = 'thinking' | 'urgent' | 'happy' | 'facepalm';

interface ArabTravelerMascotProps {
  mood: TravelerMood;
  combo: number;
  countryFlag?: string;
  countryName?: string;
  lang: Language;
  isSpeaking?: boolean;
  mouthOpen?: boolean;
}

export function ArabTravelerMascot({
  mood,
  combo,
  countryFlag,
  countryName,
  lang,
  isSpeaking = false,
  mouthOpen = false,
}: ArabTravelerMascotProps) {
  const isAr = lang === 'ar';

  const statusText =
    mood === 'happy'
      ? combo >= 2
        ? isAr
          ? `أسطوري! كومبو 🔥 x${combo}`
          : `LEGEND! COMBO 🔥 x${combo}`
        : isAr
          ? 'صح! المعلم مبسوط 🎉'
          : 'NAILED IT! 🎉'
      : mood === 'facepalm'
        ? isAr
          ? 'أوبس! ضاعت البوصلة 😅'
          : 'OOPS! FACEPALM 😅'
        : mood === 'urgent'
          ? isAr
            ? 'بسرعة! آخر ٣ ثوانٍ 💦'
            : 'HURRY! FINAL 3s 💦'
          : isAr
            ? 'ممم.. شو معناها يا ترى؟ 🤔'
            : 'Hmm.. what could this mean? 🤔';

  const bubbleColors =
    mood === 'happy'
      ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200'
      : mood === 'facepalm'
        ? 'border-rose-400/70 bg-rose-950/90 text-rose-200'
        : mood === 'urgent'
          ? 'border-amber-400/80 bg-amber-950/90 text-amber-200 animate-pulse'
          : 'border-cyan-400/45 bg-slate-950/85 text-cyan-100';

  const characterMotion =
    mood === 'happy'
      ? '-translate-y-2 scale-105'
      : mood === 'urgent'
        ? 'animate-[bounce_0.45s_ease-in-out_infinite]'
        : mood === 'facepalm'
          ? 'rotate-[-4deg] translate-y-1'
          : 'translate-y-0';

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Speech Bubble + Country Stamp */}
      <div className="mb-1 flex items-center gap-1.5">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black shadow-lg backdrop-blur-md transition-colors ${bubbleColors}`}
        >
          <span>{statusText}</span>
        </div>
        {countryFlag && countryName && (
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 px-2 py-1 text-[10px] font-bold text-slate-200 backdrop-blur-md">
            <span>{countryFlag}</span>
            <span className="hidden xs:inline">{countryName}</span>
          </span>
        )}
      </div>

      {/* Cartoon Traveler SVG */}
      <div className={`relative transition-transform duration-200 ${characterMotion}`}>
        <svg
          viewBox="0 0 180 132"
          className="h-[104px] w-[144px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="travelerGlow" cx="50%" cy="55%" r="50%">
              <stop
                offset="0%"
                stopColor={
                  mood === 'happy'
                    ? '#34D399'
                    : mood === 'facepalm'
                      ? '#FB7185'
                      : mood === 'urgent'
                        ? '#FBBF24'
                        : '#38BDF8'
                }
                stopOpacity="0.35"
              />
              <stop offset="100%" stopColor="#07041A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="skinTone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8C89B" />
              <stop offset="100%" stopColor="#E6A56E" />
            </linearGradient>
            <linearGradient id="vestGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>

          {/* Mood Aura */}
          <ellipse cx="90" cy="74" rx="74" ry="52" fill="url(#travelerGlow)" />

          {/* Backpack Straps & Shirt Shoulders */}
          <path
            d="M44 128 C44 98, 136 98, 136 128 Z"
            fill="#0F766E"
            stroke="#042F2E"
            strokeWidth="3"
          />
          {/* Explorer Vest */}
          <path
            d="M52 128 C54 102, 74 98, 80 100 L80 128 Z"
            fill="url(#vestGrad)"
            stroke="#78350F"
            strokeWidth="2.5"
          />
          <path
            d="M128 128 C126 102, 106 98, 100 100 L100 128 Z"
            fill="url(#vestGrad)"
            stroke="#78350F"
            strokeWidth="2.5"
          />
          {/* Gold Compass Pendant */}
          <circle cx="90" cy="112" r="7" fill="#FDE047" stroke="#854D0E" strokeWidth="2" />
          <path d="M90 107 L92 112 L90 117 L88 112 Z" fill="#EF4444" />

          {/* Ears */}
          <circle cx="52" cy="68" r="8.5" fill="#E6A56E" stroke="#7C4A22" strokeWidth="2.5" />
          <circle cx="128" cy="68" r="8.5" fill="#E6A56E" stroke="#7C4A22" strokeWidth="2.5" />

          {/* Head */}
          <rect
            x="54"
            y="32"
            width="72"
            height="68"
            rx="32"
            fill="url(#skinTone)"
            stroke="#6B3E1B"
            strokeWidth="3"
          />

          {/* Cheek Blush */}
          <ellipse cx="66" cy="76" rx="6" ry="3.5" fill="#FB7185" opacity="0.4" />
          <ellipse cx="114" cy="76" rx="6" ry="3.5" fill="#FB7185" opacity="0.4" />

          {/* Traveler Safari / Fez Hybrid Hat */}
          <path
            d="M44 42 Q90 28 136 42 Q128 49 90 48 Q52 49 44 42 Z"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="2.8"
          />
          <path
            d="M57 38 C59 14, 121 14, 123 38 Z"
            fill="#FBBF24"
            stroke="#78350F"
            strokeWidth="2.8"
          />
          {/* Keffiyeh-inspired Band */}
          <path
            d="M57 34 Q90 29 123 34 L123 39 Q90 34 57 39 Z"
            fill="#EF4444"
            stroke="#7F1D1D"
            strokeWidth="1.5"
          />
          <circle cx="90" cy="23" r="5" fill="#FEF08A" stroke="#92400E" strokeWidth="2" />

          {/* Cute Mustache & Goatee */}
          <path
            d="M75 79 Q84 74 90 79 Q96 74 105 79 Q98 83 90 80 Q82 83 75 79 Z"
            fill="#1E293B"
          />

          {/* EXPRESSIONS BY MOOD */}
          {mood === 'thinking' && (
            <>
              {/* Quizzical Brows */}
              <path
                d="M66 53 Q74 47 82 52"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M98 55 Q106 53 114 54"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Thinking Eyes looking up-sideways */}
              <circle cx="74" cy="63" r="7.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <circle cx="106" cy="63" r="7.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <circle cx="76" cy="61" r="3.6" fill="#0F172A" />
              <circle cx="108" cy="61" r="3.6" fill="#0F172A" />
              <circle cx="77" cy="59.5" r="1.2" fill="#FFFFFF" />
              <circle cx="109" cy="59.5" r="1.2" fill="#FFFFFF" />
              {/* Talking / Thinking Mouth */}
              {isSpeaking ? (
                mouthOpen ? (
                  <>
                    <ellipse
                      cx="90"
                      cy="89"
                      rx="9.5"
                      ry="6.5"
                      fill="#991B1B"
                      stroke="#450A0A"
                      strokeWidth="2.4"
                    />
                    <path d="M83 85 Q90 88 97 85" fill="#FFFFFF" />
                    <ellipse cx="90" cy="92.5" rx="4.5" ry="2.2" fill="#FB7185" />
                  </>
                ) : (
                  <ellipse
                    cx="90"
                    cy="88"
                    rx="5"
                    ry="2.6"
                    fill="#7F1D1D"
                    stroke="#450A0A"
                    strokeWidth="2.2"
                  />
                )
              ) : (
                <path
                  d="M84 87 Q91 84 97 87"
                  fill="none"
                  stroke="#7F1D1D"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}
              {/* Hand on Chin */}
              <circle
                cx="103"
                cy="97"
                r="8.5"
                fill="#F8C89B"
                stroke="#6B3E1B"
                strokeWidth="2.5"
              />
              <path
                d="M98 94 L106 90"
                stroke="#6B3E1B"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Floating '?' */}
              <text
                x="138"
                y="34"
                fontSize="22"
                fontWeight="900"
                fill="#38BDF8"
                className="animate-bounce"
              >
                ؟
              </text>
            </>
          )}

          {mood === 'urgent' && (
            <>
              {/* High Alarmed Brows */}
              <path
                d="M65 48 Q74 42 82 48"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M98 48 Q106 42 115 48"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Bulging Panic Eyes */}
              <circle cx="74" cy="62" r="9.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
              <circle cx="106" cy="62" r="9.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
              <circle cx="74" cy="62" r="2.6" fill="#0F172A" />
              <circle cx="106" cy="62" r="2.6" fill="#0F172A" />
              {/* Wavy Nervous / Talking Mouth */}
              {isSpeaking ? (
                mouthOpen ? (
                  <>
                    <ellipse
                      cx="90"
                      cy="89"
                      rx="9"
                      ry="6.8"
                      fill="#991B1B"
                      stroke="#450A0A"
                      strokeWidth="2.4"
                    />
                    <ellipse cx="90" cy="92.5" rx="4" ry="2.2" fill="#FB7185" />
                  </>
                ) : (
                  <ellipse
                    cx="90"
                    cy="88"
                    rx="5"
                    ry="2.6"
                    fill="#7F1D1D"
                    stroke="#450A0A"
                    strokeWidth="2.2"
                  />
                )
              ) : (
                <path
                  d="M78 88 Q84 82 90 88 Q96 94 102 88"
                  fill="#7F1D1D"
                  stroke="#450A0A"
                  strokeWidth="2.5"
                />
              )}
              {/* Animated Sweat Drops */}
              <path
                d="M44 48 C40 56, 48 58, 44 48 Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="1.5"
                className="animate-ping"
              />
              <path
                d="M136 52 C131 61, 141 63, 136 52 Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="1.5"
              />
              <path
                d="M132 34 C128 42, 136 44, 132 34 Z"
                fill="#7DD3FC"
              />
            </>
          )}

          {mood === 'happy' && (
            <>
              {/* Joyous Raised Brows */}
              <path
                d="M65 49 Q74 43 82 49"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M98 49 Q106 43 115 49"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Happy Crescent Laughing Eyes */}
              <path
                d="M65 64 Q74 53 83 64"
                fill="none"
                stroke="#0F172A"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <path
                d="M97 64 Q106 53 115 64"
                fill="none"
                stroke="#0F172A"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              {/* Big Open Laughing Mouth */}
              <path
                d="M75 82 Q90 100 105 82 Z"
                fill="#991B1B"
                stroke="#450A0A"
                strokeWidth="2.5"
              />
              <path d="M81 84 Q90 88 99 84" fill="#FFFFFF" />
              {/* Cheering Raised Hands */}
              <circle cx="32" cy="84" r="9" fill="#F8C89B" stroke="#6B3E1B" strokeWidth="2.5" />
              <circle cx="148" cy="84" r="9" fill="#F8C89B" stroke="#6B3E1B" strokeWidth="2.5" />
              {/* Joy Sparkles */}
              <path d="M28 32 L32 40 L40 44 L32 48 L28 56 L24 48 L16 44 L24 40 Z" fill="#FDE047" />
              <path d="M150 28 L153 34 L159 37 L153 40 L150 46 L147 40 L141 37 L147 34 Z" fill="#34D399" />
            </>
          )}

          {mood === 'facepalm' && (
            <>
              {/* One Peeking Shocked Eye + Dizzy Swirl */}
              <circle cx="107" cy="63" r="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <circle cx="107" cy="63" r="3" fill="#0F172A" />
              <path
                d="M99 50 Q107 54 115 48"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Grimace Shocked Mouth */}
              <ellipse
                cx="92"
                cy="88"
                rx="8"
                ry="5"
                fill="#7F1D1D"
                stroke="#450A0A"
                strokeWidth="2.2"
              />
              {/* Giant Cartoon Facepalm Hand slapped over forehead & left eye */}
              <path
                d="M52 72 C48 56, 56 44, 65 44 C70 44, 72 52, 72 56 L73 43 C73 39, 79 39, 80 44 L81 40 C82 36, 88 37, 88 43 L89 45 C90 41, 96 42, 95 48 L92 67 C91 75, 84 82, 72 82 C60 82, 54 78, 52 72 Z"
                fill="#F8C89B"
                stroke="#6B3E1B"
                strokeWidth="2.8"
              />
              {/* Dizzy Stars Orbiting Head */}
              <text x="26" y="34" fontSize="16" fill="#FDE047">
                ★
              </text>
              <text x="142" y="36" fontSize="15" fill="#FB7185">
                💫
              </text>
            </>
          )}

          {/* Animated Cartoon Speech Waves while Gibberish Voice Plays */}
          {isSpeaking && (
            <>
              <text
                x="18"
                y="72"
                fontSize="16"
                fontWeight="900"
                fill="#FDE047"
                className={mouthOpen ? 'opacity-100' : 'opacity-45'}
              >
                ♪
              </text>
              <text
                x="148"
                y="68"
                fontSize="16"
                fontWeight="900"
                fill="#38BDF8"
                className={mouthOpen ? 'opacity-100' : 'opacity-45'}
              >
                ♫
              </text>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
