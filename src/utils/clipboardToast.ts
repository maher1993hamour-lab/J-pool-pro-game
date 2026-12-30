import type {Language} from '../types';
import {buildDirectInviteUrl} from './deepLinks';

export interface AppToastDetail {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'warn';
}

export const JUZOOR_TOAST_EVENT = 'juzoor:toast';

let toastSeq = 0;

export function showAppToast(
  message: string,
  tone: 'success' | 'info' | 'warn' = 'success'
): void {
  try {
    toastSeq += 1;
    window.dispatchEvent(
      new CustomEvent<AppToastDetail>(JUZOOR_TOAST_EVENT, {
        detail: {id: toastSeq, message, tone},
      })
    );
  } catch {
    // Ignore event dispatch errors
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', 'true');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    temp.style.pointerEvents = 'none';
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    return ok;
  } catch {
    return false;
  }
}

export async function copyGameDeepLink(
  gameId: string,
  lang: Language,
  roomCode?: string | null
): Promise<string> {
  const url = buildDirectInviteUrl(gameId, roomCode);
  await copyTextToClipboard(url);
  showAppToast(
    lang === 'ar'
      ? 'تم نسخ رابط اللعبة بنجاح! شاركه مع أصدقائك 🎮'
      : 'Game link copied! Share it with your friends 🎮',
    'success'
  );
  return url;
}
