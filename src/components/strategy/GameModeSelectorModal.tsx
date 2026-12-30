import {
  BookOpen,
  Bot,
  Crown,
  Link2,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type {ComponentType} from 'react';
import type {Language} from '../../types';
import type {StrategyGameId} from './strategyTypes';

interface GameModeSelectorModalProps {
  open: boolean;
  lang: Language;
  gameId: StrategyGameId;
  gameTitle: string;
  gameIcon?: ComponentType<{className?: string}>;
  onSelectAi: () => void;
  onSelectPrivateInvite: () => void;
  onSelectLiveLobby: () => void;
  onOpenHowToPlay?: () => void;
  onClose: () => void;
}

export function GameModeSelectorModal({
  open,
  lang,
  gameTitle,
  gameIcon: GameIcon = Crown,
  onSelectAi,
  onSelectPrivateInvite,
  onSelectLiveLobby,
  onOpenHowToPlay,
  onClose,
}: GameModeSelectorModalProps) {
  const isAr = lang === 'ar';

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'اختيار وضع اللعب' : 'Select Game Mode'}
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#1E293B] bg-[#0B1120] text-slate-100 shadow-[0_20px_60px_-15px_rgba(245,158,11,0.28)]">
        {/* Glow corner accents */}
        <span aria-hidden="true" className="pointer-events-none absolute -top-24 -end-16 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -start-16 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" />

        {/* Modal Header */}
        <div className="relative flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300 shadow-md">
              <GameIcon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight text-white sm:text-xl">
                {gameTitle}
              </h3>
              <p className="text-xs text-amber-200/90 font-medium">
                {isAr ? '👑 اختيار وضع اللعب أولًا' : '👑 Select Game Mode First'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3 Main Mode Selection Cards */}
        <div className="relative space-y-3.5 p-5 sm:p-6">
          {/* Option 1: Private Invite Room */}
          <button
            type="button"
            onClick={() => {
              onSelectPrivateInvite();
              onClose();
            }}
            className="group relative flex w-full items-start gap-4 rounded-2xl border border-[#F59E0B]/40 bg-[#151F32] p-4 text-start transition-all hover:-translate-y-0.5 hover:border-[#F59E0B] hover:bg-[#1E293B] hover:shadow-lg active:scale-[0.99]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-amber-500/20 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.25)]">
              <Link2 className="h-6 w-6" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-white sm:text-base">
                  {isAr ? '🔗 دعوة صديق خاص' : '🔗 Invite a Friend'}
                </h4>
                <span className="rounded-md border border-amber-400/40 bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                  {isAr ? 'رمز 4 أرقام + واتساب' : '4-Digit PIN + WhatsApp'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isAr
                  ? 'أنشئ غرفة خاصة فوراً برمز 4 أرقام أو رابط مباشر، وتحدَّ صديقك من أي هاتف أو كمبيوتر.'
                  : 'Instantly create a 4-digit code or share direct WhatsApp link with friends across any device.'}
              </p>
            </div>
          </button>

          {/* Option 2: Live Online Players Lobby */}
          <button
            type="button"
            onClick={() => {
              onSelectLiveLobby();
              onClose();
            }}
            className="group relative flex w-full items-start gap-4 rounded-2xl border border-[#1E293B] bg-[#151F32] p-4 text-start transition-all hover:-translate-y-0.5 hover:border-emerald-400/80 hover:bg-[#1E293B] hover:shadow-lg active:scale-[0.99]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/45 bg-emerald-500/20 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.25)]">
              <Swords className="h-6 w-6" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-white sm:text-base">
                  {isAr ? '⚔️ تحدّي لاعب متواجد أونلاين' : '⚔️ Live Online Challengers'}
                </h4>
                <span className="rounded-md border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
                  {isAr ? 'صالة مباشرة + مطابقة سريعة' : 'Live Matchmaking'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isAr
                  ? 'انضم إلى صالة اللاعبين المتواجدين حالياً وتحدَّ أي لاعب بضغطة زر عبر شبكة Supabase Realtime.'
                  : 'Join the live players lobby or enter instant quick matchmaking powered by Supabase Realtime.'}
              </p>
            </div>
          </button>

          {/* Option 3: Play vs Smart AI */}
          <button
            type="button"
            onClick={() => {
              onSelectAi();
              onClose();
            }}
            className="group relative flex w-full items-start gap-4 rounded-2xl border border-[#1E293B] bg-[#151F32] p-4 text-start transition-all hover:-translate-y-0.5 hover:border-[#F59E0B]/70 hover:bg-[#1E293B] hover:shadow-lg active:scale-[0.99]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sky-400/45 bg-sky-500/20 text-sky-300 shadow-[0_0_15px_rgba(56,189,248,0.25)]">
              <Bot className="h-6 w-6" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-white sm:text-base">
                  {isAr ? '🤖 اللعب ضد الذكاء الاصطناعي' : '🤖 Play vs. Smart AI'}
                </h4>
                <span className="rounded-md border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-[10px] font-extrabold text-sky-200">
                  {isAr ? '0 رصيد · سرعة 60fps' : '0 Credits · 60fps'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isAr
                  ? 'العب فوراً دون انتظار ضد محرك الذكاء الاصطناعي مع حركة انسيابية واضحة وتفكير واقعي.'
                  : 'Instant non-blocking play against our tactical AI with smooth animated moves and clear highlights.'}
              </p>
            </div>
          </button>
        </div>

        {/* Modal Footer with How to Play guide */}
        <div className="flex items-center justify-between border-t border-slate-800/80 px-6 py-3.5 text-xs">
          {onOpenHowToPlay ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHowToPlay();
              }}
              className="inline-flex items-center gap-1.5 font-bold text-amber-300 hover:text-amber-200"
            >
              <BookOpen className="h-4 w-4" />
              <span>{isAr ? '📖 تعلّم قواعد اللعبة بالتفصيل' : '📖 Visual How to Play Guide'}</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="font-medium text-slate-400 hover:text-slate-200"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
