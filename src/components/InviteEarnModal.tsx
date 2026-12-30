import {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Gift, Share2, Sparkles, Users, X} from 'lucide-react';
import type {Language} from '../types';
import {formatFreeGamesBadge, games} from '../data/gamesRegistry';

const REF_CODE_KEY = 'juzoor_referral_code';

function getOrCreateRefCode(): string {
  try {
    const existing = window.localStorage.getItem(REF_CODE_KEY);
    if (existing) return existing;
    const code = `JZR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    window.localStorage.setItem(REF_CODE_KEY, code);
    return code;
  } catch {
    return 'JZR-FRIEND';
  }
}

interface InviteEarnModalProps {
  open: boolean;
  lang: Language;
  isAuthenticated: boolean;
  onClose: () => void;
  onAddCredits: (amount: number) => Promise<boolean>;
}

export function InviteEarnModal({
  open,
  lang,
  isAuthenticated,
  onClose,
  onAddCredits,
}: InviteEarnModalProps) {
  const [refCode] = useState<string>(() => getOrCreateRefCode());
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const inviteLink = useMemo(() => {
    try {
      const url = new URL(window.location.href);
      url.search = `?ref=${encodeURIComponent(refCode)}`;
      url.hash = '';
      return url.toString();
    } catch {
      return `https://juzoorplay.com/?ref=${refCode}`;
    }
  }, [refCode]);

  const shareMessage =
    lang === 'ar'
      ? `جرّب منصة JuzoorPlay — ${formatFreeGamesBadge(games.length, 'ar')} بدون تحميل، وتعليم 5 لغات مجاناً، واستوديو حقق حلمك: ${inviteLink}`
      : `Try JuzoorPlay — ${games.length} free instant browser games, 5 free language courses, and Dream Studio goal tracking: ${inviteLink}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'JuzoorPlay — Invite & Earn',
          text: shareMessage,
          url: inviteLink,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-soft-reveal relative w-full max-w-lg rounded-2xl border border-slate-700/50 bg-[#0B142C] p-6 shadow-2xl shadow-black/60 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          onClick={onClose}
          className="absolute top-4 end-4 rounded-lg p-1.5 text-[#9FB0C9] transition-colors hover:bg-[#152242] hover:text-[#F8FAFC]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6B35A]/45 bg-[#E6B35A]/12 text-[#E6B35A]">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h2 id="invite-modal-title" className="text-lg font-semibold text-[#F8FAFC]">
              {lang === 'ar' ? 'ادعُ أصدقاءك إلى JuzoorPlay' : 'Invite Friends to JuzoorPlay'}
            </h2>
            <p className="text-xs text-[#9FB0C9]">
              {lang === 'ar'
                ? 'شارك رابط المنصة المجانية مع أصدقائك لتلعبوا وتتعلّموا معاً بدون اشتراكات.'
                : 'Share the free platform link with friends to play and learn together with no subscriptions.'}
            </p>
          </div>
        </div>

        {/* Highlights strip */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-700/40 bg-[#070D1F] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[#7084A3]">
              <Users className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'دخول الأصدقاء' : 'Friend Access'}</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-300">
              {lang === 'ar' ? 'مجاني 100% للجميع' : '100% free for everyone'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/40 bg-[#070D1F] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[#7084A3]">
              <Sparkles className="h-3.5 w-3.5 text-[#E6B35A]" />
              <span>{lang === 'ar' ? 'نظام المكافآت' : 'Rewards'}</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#CBD5E1]">
              {lang === 'ar' ? 'غير مفعّل — المنصة مجانية' : 'Not active — platform is free'}
            </p>
          </div>
        </div>

        {/* Referral Code & Link */}
        <div className="mt-5 space-y-2">
          <label className="block text-xs font-medium text-[#9FB0C9]">
            {lang === 'ar' ? 'رابط الدعوة الخاص بك' : 'Your personal invite link'}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={inviteLink}
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-700/40 bg-[#070D1F] px-3 font-mono text-xs text-[#CBD5E1] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#38BDF8]/45 bg-[#152242] px-3.5 text-xs font-semibold text-[#7DD3FC] transition-colors hover:bg-[#1E2F56]"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>
                {copiedLink
                  ? lang === 'ar'
                    ? 'تم النسخ'
                    : 'Copied'
                  : lang === 'ar'
                    ? 'نسخ'
                    : 'Copy'}
              </span>
            </button>
          </div>
          <p className="text-[11px] text-[#7084A3]">
            {lang === 'ar' ? 'رمز الدعوة: ' : 'Referral code: '}
            <span className="font-mono text-[#E6B35A]">{refCode}</span>
          </p>
        </div>

        {/* Share action */}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[#38BDF8]/45 bg-[#152242] px-4 text-xs font-semibold text-[#F1F5F9] transition-colors hover:border-[#38BDF8]/70 hover:bg-[#1E2F56]"
          >
            {copiedMsg ? <Check className="h-4 w-4 text-[#38BDF8]" /> : <Share2 className="h-4 w-4" />}
            <span>
              {copiedMsg
                ? lang === 'ar'
                  ? 'تم نسخ رسالة الدعوة'
                  : 'Invite message copied'
                : lang === 'ar'
                  ? 'مشاركة رسالة الدعوة'
                  : 'Share Invite Message'}
            </span>
          </button>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[#7084A3]">
          {isAuthenticated
            ? lang === 'ar'
              ? 'جميع مزايا المنصة مجانية بالكامل للجميع دون الحاجة لمكافآت أو أرصدة. يظل أي رصيد سابق في حسابك محفوظاً كما هو.'
              : 'All platform features are completely free for everyone with no credits required. Any existing balance in your account remains preserved.'
            : lang === 'ar'
              ? 'شارك رابط JuzoorPlay مع أصدقائك ليبدأوا اللعب والتعلم فوراً وبالمجان بدون تسجيل إلزامي.'
              : 'Share JuzoorPlay with friends so they can start playing and learning immediately for free.'}
        </p>
      </div>
    </div>
  );
}
