import {useState} from 'react';
import {Check, Link2} from 'lucide-react';
import type {Language} from '../types';
import {copyGameDeepLink} from '../utils/clipboardToast';

interface CopyInviteLinkButtonProps {
  lang: Language;
  gameId: string;
  roomCode?: string | null;
  compact?: boolean;
  className?: string;
}

export function CopyInviteLinkButton({
  lang,
  gameId,
  roomCode = null,
  compact = false,
  className = '',
}: CopyInviteLinkButtonProps) {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyGameDeepLink(gameId, lang, roomCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={isAr ? 'نسخ رابط الدعوة المباشر' : 'Copy Direct Invite Link'}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
        copied
          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
          : 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:border-amber-300/60 hover:bg-amber-500/20'
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
      ) : (
        <Link2 className="h-3.5 w-3.5 shrink-0" />
      )}
      <span className={compact ? 'hidden sm:inline' : ''}>
        {copied
          ? isAr
            ? 'تم نسخ الرابط!'
            : 'Link Copied!'
          : isAr
            ? 'نسخ رابط الدعوة'
            : 'Copy Invite Link'}
      </span>
    </button>
  );
}
