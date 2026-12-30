import {BookOpen, X} from 'lucide-react';
import type {Language} from '../../types';
import type {StrategyGameId} from './strategyTypes';

interface HowToPlayModalProps {
  open: boolean;
  gameId: StrategyGameId;
  lang: Language;
  onClose: () => void;
}

function MiniBoardDiagram({
  title,
  caption,
  cells,
}: {
  title: string;
  caption: string;
  cells: Array<{x: number; y: number; fill: string; label?: string; textFill?: string}>;
}) {
  return (
    <div className="space-y-1.5 rounded-2xl border border-slate-800 bg-[#070D1F] p-3">
      <p className="text-xs font-bold text-slate-100">{title}</p>
      <svg viewBox="0 0 125 125" className="mx-auto h-24 w-24 rounded-lg border border-slate-700/60">
        {Array.from({length: 5}).map((_, r) =>
          Array.from({length: 5}).map((__, c) => (
            <rect
              key={`${r}-${c}`}
              x={c * 25}
              y={r * 25}
              width={25}
              height={25}
              fill={(r + c) % 2 === 0 ? '#1E293B' : '#0F172A'}
            />
          ))
        )}
        {cells.map((cell, i) => (
          <g key={i}>
            <rect
              x={cell.x * 25 + 2}
              y={cell.y * 25 + 2}
              width={21}
              height={21}
              rx={5}
              fill={cell.fill}
            />
            {cell.label && (
              <text
                x={cell.x * 25 + 12.5}
                y={cell.y * 25 + 16.5}
                textAnchor="middle"
                fontSize={13}
                fontWeight="700"
                fill={cell.textFill || '#070D1F'}
              >
                {cell.label}
              </text>
            )}
          </g>
        ))}
      </svg>
      <p className="text-[11px] leading-snug text-slate-400">{caption}</p>
    </div>
  );
}

export function HowToPlayModal({open, gameId, lang, onClose}: HowToPlayModalProps) {
  if (!open) return null;
  const isAr = lang === 'ar';

  const titles: Record<StrategyGameId, string> = {
    pool: 'J Pool Pro',
    chess: isAr ? 'تعلّم الشطرنج الملكي واستراتيجيات الفوز' : 'Royal Chess — Rules & Strategy Guide',
    ludo: isAr ? 'دليل لودو الملكي العالمي 3D' : 'Royal Ludo 4-Player Pro — Rules Guide',
    archery: isAr ? 'دليل بطولة الرماية والسهام الملكية 3D' : 'Royal Archery & Darts 3D Guide',
    helix: isAr ? 'دليل تدمير البرج الحلزوني 3D' : 'Neon Helix Smash 3D Guide',
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={titles[gameId]}
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0B142C] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <h3 className="text-base font-bold text-slate-50 sm:text-lg">{titles[gameId]}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-6 text-sm leading-relaxed text-slate-300">
          {gameId === 'pool' && (
            <>
              <div className="rounded-2xl border border-slate-800 bg-[#06241B] p-4">
                <svg viewBox="0 0 320 155" className="mx-auto w-full max-w-md rounded-xl border-4 border-[#5C3118]">
                  <rect width="320" height="155" fill="#0D5C46" />
                  <circle cx="14" cy="14" r="12" fill="#090D16" />
                  <circle cx="306" cy="14" r="12" fill="#090D16" />
                  <circle cx="306" cy="141" r="12" fill="#090D16" />
                  <circle cx="14" cy="141" r="12" fill="#090D16" />
                  {/* Cue stick + Cue ball -> Ghost ball -> Object ball -> Corner pocket */}
                  <line x1="28" y1="115" x2="72" y2="95" stroke="#D9A066" strokeWidth="5" strokeLinecap="round" />
                  <line x1="90" y1="86" x2="188" y2="42" stroke="#FDE047" strokeWidth="2.5" strokeDasharray="6 4" />
                  {/* Ghost ball */}
                  <circle cx="192" cy="40" r="11" fill="none" stroke="#FEF08A" strokeWidth="1.8" strokeDasharray="3 3" />
                  {/* Object ball target line */}
                  <line x1="212" y1="34" x2="296" y2="17" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="5 3" />
                  {/* Cue ball deflection line */}
                  <line x1="192" y1="40" x2="215" y2="90" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.55" strokeDasharray="3 3" />
                  {/* Cue ball */}
                  <circle cx="88" cy="87" r="11" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
                  {/* Red 3-ball */}
                  <circle cx="212" cy="34" r="11" fill="#DC2626" />
                  <circle cx="212" cy="34" r="5" fill="#FFFFFF" />
                  <text x="212" y="37" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0F172A">3</text>
                  {/* Black 8-ball */}
                  <circle cx="242" cy="96" r="11" fill="#111827" stroke="#475569" strokeWidth="1" />
                  <circle cx="242" cy="96" r="5" fill="#FFFFFF" />
                  <text x="242" y="99" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0F172A">8</text>
                </svg>
                <p className="mt-2.5 text-center text-xs text-emerald-100/90">
                  {isAr
                    ? 'الدائرة المنقّطة (الكرة الشبحية) تُظهر مكان اصطدام الكرة البيضاء، والخط الأزرق يكشف مسار الهدف!'
                    : 'The dashed Ghost Ball shows exact impact point, while the blue line predicts the object ball’s path.'}
                </p>
              </div>
              <div className="space-y-2 rounded-2xl border border-slate-800 bg-[#070D1F] p-4 text-xs">
                <p><strong className="text-amber-300">{isAr ? 'الكرات الكاملة والمخطّطة (Solids / Stripes):' : 'Solids (1–7) vs Stripes (9–15):'}</strong> {isAr ? 'أول كرة قانونية تدخل الحفرة بعد كسر المثلث تحدّد مجموعتك.' : 'The first legal ball pocketed after the break assigns your group for the rack.'}</p>
                <p><strong className="text-sky-300">{isAr ? 'قاعدة الكرة السوداء (8-Ball):' : 'The Black 8-Ball:'}</strong> {isAr ? 'لا تُدخل الكرة 8 إلا بعد إنهاء جميع كرات مجموعتك. إدخالها مبكراً يعني الخسارة!' : 'Sink all 7 of your group balls first, then pocket the Black 8-Ball to win. Early 8-ball loss applies.'}</p>
                <p><strong className="text-rose-300">{isAr ? 'خطأ السكراتش (Ball-in-Hand):' : 'Scratch / Ball-in-Hand:'}</strong> {isAr ? 'إذا سقطت الكرة البيضاء في حفرة أو لم تلمس كرة من مجموعتك، يحصل الخصم على حرية تحريكها بأي مكان.' : 'Pocketing the cue ball gives your opponent Ball-in-Hand to place the cue ball anywhere on the table.'}</p>
                <p><strong className="text-emerald-300">{isAr ? 'التحكم السلس:' : 'Aim & Power:'}</strong> {isAr ? 'اسحب على الطاولة للتصويب بدقة، ثم اسحب مؤشر القوة واضرب. في وضع الحيل (150 مرحلة) أكمل الهدف بعدد ضربات محدود!' : 'Drag anywhere to aim, pull back the Power Meter to shoot. Clear all 150 Trick-Shot Stages within par shots!'}</p>
              </div>
            </>
          )}
          {gameId === 'chess' && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <MiniBoardDiagram
                  title={isAr ? 'الملك (King)' : 'King'}
                  caption={isAr ? 'خطوة واحدة بأي اتجاه.' : 'One square any direction.'}
                  cells={[
                    {x: 2, y: 2, fill: '#E6B35A', label: '♔'},
                    {x: 1, y: 1, fill: '#38BDF866'},
                    {x: 2, y: 1, fill: '#38BDF866'},
                    {x: 3, y: 1, fill: '#38BDF866'},
                    {x: 1, y: 2, fill: '#38BDF866'},
                    {x: 3, y: 2, fill: '#38BDF866'},
                    {x: 1, y: 3, fill: '#38BDF866'},
                    {x: 2, y: 3, fill: '#38BDF866'},
                    {x: 3, y: 3, fill: '#38BDF866'},
                  ]}
                />
                <MiniBoardDiagram
                  title={isAr ? 'الوزير (Queen)' : 'Queen'}
                  caption={isAr ? 'مستقيم وقطري لأي مسافة.' : 'Straight or diagonal any range.'}
                  cells={[
                    {x: 2, y: 2, fill: '#E6B35A', label: '♕'},
                    {x: 2, y: 0, fill: '#38BDF866'},
                    {x: 2, y: 1, fill: '#38BDF866'},
                    {x: 2, y: 3, fill: '#38BDF866'},
                    {x: 2, y: 4, fill: '#38BDF866'},
                    {x: 0, y: 2, fill: '#38BDF866'},
                    {x: 1, y: 2, fill: '#38BDF866'},
                    {x: 3, y: 2, fill: '#38BDF866'},
                    {x: 4, y: 2, fill: '#38BDF866'},
                    {x: 0, y: 0, fill: '#38BDF844'},
                    {x: 1, y: 1, fill: '#38BDF844'},
                    {x: 3, y: 3, fill: '#38BDF844'},
                    {x: 4, y: 4, fill: '#38BDF844'},
                  ]}
                />
                <MiniBoardDiagram
                  title={isAr ? 'القلعة (Rook)' : 'Rook'}
                  caption={isAr ? 'أفقي وعمودي فقط.' : 'Horizontal and vertical lines.'}
                  cells={[
                    {x: 2, y: 2, fill: '#E6B35A', label: '♖'},
                    {x: 2, y: 0, fill: '#38BDF866'},
                    {x: 2, y: 1, fill: '#38BDF866'},
                    {x: 2, y: 3, fill: '#38BDF866'},
                    {x: 2, y: 4, fill: '#38BDF866'},
                    {x: 0, y: 2, fill: '#38BDF866'},
                    {x: 1, y: 2, fill: '#38BDF866'},
                    {x: 3, y: 2, fill: '#38BDF866'},
                    {x: 4, y: 2, fill: '#38BDF866'},
                  ]}
                />
                <MiniBoardDiagram
                  title={isAr ? 'الفيل (Bishop)' : 'Bishop'}
                  caption={isAr ? 'يتحرك قطرياً دائماً.' : 'Moves strictly diagonally.'}
                  cells={[
                    {x: 2, y: 2, fill: '#E6B35A', label: '♗'},
                    {x: 0, y: 0, fill: '#38BDF866'},
                    {x: 1, y: 1, fill: '#38BDF866'},
                    {x: 3, y: 3, fill: '#38BDF866'},
                    {x: 4, y: 4, fill: '#38BDF866'},
                    {x: 4, y: 0, fill: '#38BDF866'},
                    {x: 3, y: 1, fill: '#38BDF866'},
                    {x: 1, y: 3, fill: '#38BDF866'},
                    {x: 0, y: 4, fill: '#38BDF866'},
                  ]}
                />
                <MiniBoardDiagram
                  title={isAr ? 'الحصان (Knight)' : 'Knight'}
                  caption={isAr ? 'حرف L ويقفز فوق القطع.' : 'L-shape; jumps over pieces.'}
                  cells={[
                    {x: 2, y: 2, fill: '#E6B35A', label: '♘'},
                    {x: 1, y: 0, fill: '#10B98188'},
                    {x: 3, y: 0, fill: '#10B98188'},
                    {x: 0, y: 1, fill: '#10B98188'},
                    {x: 4, y: 1, fill: '#10B98188'},
                    {x: 0, y: 3, fill: '#10B98188'},
                    {x: 4, y: 3, fill: '#10B98188'},
                    {x: 1, y: 4, fill: '#10B98188'},
                    {x: 3, y: 4, fill: '#10B98188'},
                  ]}
                />
                <MiniBoardDiagram
                  title={isAr ? 'الجندي (Pawn)' : 'Pawn'}
                  caption={isAr ? 'للأمام ويأكل قطرياً.' : 'Forward step; captures diagonally.'}
                  cells={[
                    {x: 2, y: 3, fill: '#E6B35A', label: '♙'},
                    {x: 2, y: 2, fill: '#38BDF866'},
                    {x: 2, y: 1, fill: '#38BDF844'},
                    {x: 1, y: 2, fill: '#F43F5E88', label: '×', textFill: '#FFF'},
                    {x: 3, y: 2, fill: '#F43F5E88', label: '×', textFill: '#FFF'},
                  ]}
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-800 bg-[#070D1F] p-4 text-xs">
                <p className="font-bold text-amber-300">
                  {isAr ? 'القواعد الخاصة' : 'Special Official Rules'}
                </p>
                <p>
                  <strong className="text-slate-100">{isAr ? 'التبييت (Castling):' : 'Castling:'}</strong>{' '}
                  {isAr
                    ? 'حرّك الملك خطوتين نحو القلعة بشرط عدم تحريكهما وخلوّ المسار وعدم وجود كش.'
                    : 'Move the King two squares toward an unmoved Rook when the path is clear and safe from check.'}
                </p>
                <p>
                  <strong className="text-slate-100">{isAr ? 'الأخذ بالتجاوز (En Passant):' : 'En Passant:'}</strong>{' '}
                  {isAr
                    ? 'إذا تقدّم جندي الخصم خطوتين بجانب جنديك مباشرة، يمكنك أخذه قطرياً في النقلة التالية فوراً.'
                    : 'If an enemy pawn advances two squares beside yours, capture it diagonally on your very next move.'}
                </p>
                <p>
                  <strong className="text-slate-100">{isAr ? 'ترقية الجندي (Promotion):' : 'Pawn Promotion:'}</strong>{' '}
                  {isAr
                    ? 'عند وصول الجندي لآخر صف، يتحول إلى وزير أو قلعة أو فيل أو حصان.'
                    : 'A pawn reaching the opposite back rank promotes into a Queen, Rook, Bishop, or Knight.'}
                </p>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs">
                <p className="font-bold text-emerald-300">
                  {isAr ? '3 نصائح ذهبية للافتتاح' : '3 Winning Opening Tips'}
                </p>
                <p>1. {isAr ? 'سيطر على وسط الرقعة بالجنود (e4 / d4) منذ النقلة الأولى.' : 'Claim the center immediately with your e- or d-pawns.'}</p>
                <p>2. {isAr ? 'طوّر الأحصنة والفيلة قبل تحريك الوزير مبكراً.' : 'Develop Knights and Bishops before bringing your Queen out early.'}</p>
                <p>3. {isAr ? 'قم بالتبييت مبكراً لحماية ملكك وربط القلعتين.' : 'Castle early to shelter your King and activate your Rooks.'}</p>
              </div>
            </>
          )}

          {gameId === 'ludo' && (
            <>
              <div className="space-y-2 rounded-2xl border border-amber-400/25 bg-[#070D1F] p-4 text-xs">
                <p>
                  <strong className="text-amber-300">{isAr ? '🎲 الخروج من البيت:' : '🎲 Leaving Home Yard:'}</strong>{' '}
                  {isAr
                    ? 'ارمِ رقم 6 لإخراج بيدقك من ساحة البداية إلى المربع الأول والحصول على رمية إضافية فورية.'
                    : 'Roll a 6 to move a pawn out onto your starting square and earn an immediate bonus roll.'}
                </p>
                <p>
                  <strong className="text-rose-300">{isAr ? '🔥 أكل الخصوم:' : '🔥 Capturing Rivals:'}</strong>{' '}
                  {isAr
                    ? 'إذا هبط بيدقك على مربع غير آمن فيه خصم، يعود الخصم لبيته وتكسب عملات ذهبية ورمية إضافية!'
                    : 'Land on an unprotected rival pawn to knock it back to its yard and earn bonus coins plus another roll!'}
                </p>
                <p>
                  <strong className="text-yellow-300">{isAr ? '⭐ مربعات الأمان:' : '⭐ Safe Star Squares:'}</strong>{' '}
                  {isAr
                    ? 'المربعات الثمانية المميّزة بنجمة ذهبية محمية تماماً ولا يمكن أكل أي بيدق يقف عليها.'
                    : 'All 8 golden star safe-squares (including every starting tile) shield pawns from capture.'}
                </p>
                <p>
                  <strong className="text-emerald-300">{isAr ? '👑 الفوز بالتاج:' : '👑 Reaching the Crown:'}</strong>{' '}
                  {isAr
                    ? 'أدخل بيادقك الأربعة إلى المثلث المركزي المتوّج بالرقم الدقيق للتتويج بلقب ملك اللودو!'
                    : 'Bring all 4 pawns into the golden center crown with exact rolls to be crowned Ludo King!'}
                </p>
              </div>
            </>
          )}

          {gameId === 'archery' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-[#070D1F] p-4 space-y-2">
                  <p className="text-xs font-bold text-amber-300">
                    {isAr ? '1. الرماية الأولمبية والرياح' : '1. Olympic Bow & Live Wind'}
                  </p>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {isAr
                      ? 'اسحب بإصبع واحد للتصويب وشدّ وتر القوس حتى يكتمل التوازن الذهبي، راقب اتجاه الشريط والرياح (m/s) وعوّض عكس اتجاهها قبل الإطلاق.'
                      : 'Drag with one finger to aim and pull back bowstring tension. Check the live wind ribbon (m/s) and aim slightly upwind before releasing.'}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#070D1F] p-4 space-y-2">
                  <p className="text-xs font-bold text-rose-300">
                    {isAr ? '2. السهام 301 / 501 (Double-Out)' : '2. World Darts 301 / 501'}
                  </p>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {isAr
                      ? 'ابدأ من 301 أو 501 وحاول الوصول للصفر بضربة أخيرة داخل الحلقة الخارجية المزدوجة (Double) أو مركز Bull 50. استخدم دليل الإنهاء الذكي!'
                      : 'Count down from 301 or 501 and finish exactly on zero with a Double ring or Inner Bull (50). Follow the live smart checkout guide!'}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/30 p-3.5 text-[11px] text-emerald-100">
                <strong className="text-emerald-300">{isAr ? 'نصيحة المحترفين: ' : 'Pro Tip: '}</strong>
                {isAr
                  ? 'افتح قوس الكربون وسهم نار العنقاء مجاناً من المتجر بعملاتك، والعب مع 2 إلى 4 أصدقاء محلياً أو عبر رمز الغرفة أونلاين!'
                  : 'Unlock the Royal Gold Bow & Phoenix Fire Arrow for free with coins, and play 2–4 player duels locally or via room code!'}
              </div>
            </>
          )}

          {gameId === 'helix' && (
            <>
              <div className="rounded-2xl border border-slate-800 bg-[#050914] p-4">
                <svg viewBox="0 0 320 140" className="mx-auto w-full max-w-md">
                  <rect width="320" height="140" rx="12" fill="#050914" />
                  <rect x="150" y="10" width="20" height="120" rx="4" fill="#1E293B" stroke="#22D3EE" strokeOpacity="0.45" />
                  {/* Top Ring */}
                  <path d="M 95 45 Q 160 60 225 45" fill="none" stroke="#10B981" strokeWidth="10" strokeLinecap="round" />
                  <path d="M 190 48 Q 210 47 228 43" fill="none" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" />
                  {/* Middle Smash Ring */}
                  <path d="M 95 82 Q 130 92 145 92" fill="none" stroke="#22D3EE" strokeWidth="10" strokeLinecap="round" />
                  <path d="M 180 92 Q 205 90 225 82" fill="none" stroke="#A855F7" strokeWidth="10" strokeLinecap="round" />
                  {/* Bottom Finish Disc */}
                  <ellipse cx="160" cy="122" rx="68" ry="10" fill="#F59E0B" fillOpacity="0.3" stroke="#FDE047" strokeWidth="2" />
                  {/* Falling Comet Ball */}
                  <line x1="162" y1="22" x2="162" y2="78" stroke="#F97316" strokeWidth="6" strokeLinecap="round" opacity="0.5" />
                  <circle cx="162" cy="80" r="10" fill="#FDE047" stroke="#F97316" strokeWidth="3" />
                </svg>
              </div>
              <div className="space-y-2 text-xs">
                <p><strong className="text-cyan-300">{isAr ? 'التحكم الدقيق 1:1:' : '1:1 Twist Control:'}</strong> {isAr ? 'اسحب إصبعك يميناً ويساراً (أو استخدم الأسهم) لتدوير البرج وتوجيه الكرة نحو الفتحات.' : 'Drag left or right anywhere on screen (or use A/D & Arrow keys) to rotate the tower and align open gaps.'}</p>
                <p><strong className="text-rose-400">{isAr ? 'المناطق الحمراء الشائكة:' : 'Red Hazard Zones:'}</strong> {isAr ? 'تجنّب هبوط الكرة العادية على القطع الحمراء ذات الأشواك وإلا ستتحطم وتخسر الجولة.' : 'Do not let the normal cyan sphere touch spiked red wedges — one hit ends the run.'}</p>
                <p><strong className="text-amber-300">{isAr ? '🔥 كرة التدمير (Combo x3+):' : '🔥 Fireball Smash Mode:'}</strong> {isAr ? 'اسقط عبر 3 حلقات متتالية دون لمس أي منصة لتشتعل الكرة وتحطم الحلقة التالية بالكامل حتى لو كانت حمراء!' : 'Drop through 3+ consecutive ring gaps to ignite the Smash Fireball and obliterate the next ring on impact — even red danger zones!'}</p>
                <p><strong className="text-emerald-300">{isAr ? 'القاعدة الذهبية:' : 'Golden Finish Disc:'}</strong> {isAr ? 'صل إلى المنصة الذهبية في قاع البرج للفوز وفتح المرحلة التالية من أصل 150 مرحلة.' : 'Reach the glowing golden platform at the bottom of the tower to conquer all 150 stages!'}</p>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-slate-800 px-6 py-3.5 text-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-amber-400 px-6 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            {isAr ? 'فهمت، لنبدأ اللعب!' : 'Got it, Let’s Play!'}
          </button>
        </div>
      </div>
    </div>
  );
}
