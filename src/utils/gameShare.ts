import type {Language} from '../types';

export const GAME_SHARE_TOAST_EVENT = 'juzoor:game-share-toast';

export interface GameShareToastDetail {
  gameId: string;
  message: string;
  url: string;
}

export function buildGameShareUrl(gameId: string): string {
  if (typeof window === 'undefined') {
    return `/?game=${encodeURIComponent(gameId)}`;
  }
  const origin = window.location.origin;
  return `${origin}/?game=${encodeURIComponent(gameId)}`;
}

export function fallbackCopyText(text: string): boolean {
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    temp.style.left = '-9999px';
    document.body.appendChild(temp);
    temp.select();
    const success = document.execCommand('copy');
    document.body.removeChild(temp);
    return success;
  } catch {
    return false;
  }
}

export async function copyGameShareLink(gameId: string, lang: Language = 'ar'): Promise<boolean> {
  const url = buildGameShareUrl(gameId);
  const isAr = lang === 'ar';
  const toastMessage = isAr
    ? 'تم نسخ رابط اللعبة بنجاح! شاركه مع أصدقائك 🎮'
    : 'Game link copied successfully! Share it with your friends 🎮';

  let copied = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      copied = true;
    } else {
      copied = fallbackCopyText(url);
    }
  } catch {
    copied = fallbackCopyText(url);
  }

  // Dispatch toast event so the persistent GameShareToast component displays it
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<GameShareToastDetail>(GAME_SHARE_TOAST_EVENT, {
          detail: {
            gameId,
            message: toastMessage,
            url,
          },
        })
      );
    }
  } catch {
    // Ignore CustomEvent dispatch restrictions
  }

  return copied;
}
