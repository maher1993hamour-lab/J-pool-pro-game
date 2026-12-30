import type {Language} from '../types';
import {
  getTodayIsoDate,
  getUnloggedDreamsToday,
  loadDreamReminderSettings,
  loadDreamStudioStore,
  saveDreamReminderSettings,
} from '../components/dreamstudio/dreamTypes';
import type {DreamBoardItem} from '../components/dreamstudio/dreamTypes';

export type NotificationSupportState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationSupportState(): NotificationSupportState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationSupportState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission || 'denied';
  }
}

export async function sendDreamNotification(params: {
  title: string;
  body: string;
  tag?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const tag = params.tag || 'juzoor-dream-daily-reminder';

  // Prefer Service Worker registration so notifications work cleanly as a PWA on mobile/desktop
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(params.title, {
          body: params.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          data: {url: '/#dream_studio'},
        });
        return true;
      }
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'SHOW_DREAM_NOTIFICATION',
          title: params.title,
          body: params.body,
          tag,
        });
        return true;
      }
    } catch {
      // Fallback to direct Notification constructor below
    }
  }

  try {
    const notif = new Notification(params.title, {
      body: params.body,
      icon: '/pwa-192x192.png',
      tag,
    });
    notif.onclick = () => {
      window.focus();
      window.location.hash = 'dream_studio';
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function buildReminderCopy(
  lang: Language,
  dream: DreamBoardItem | null,
  unloggedCount: number
): {title: string; body: string} {
  const isAr = lang === 'ar';
  if (!dream) {
    return {
      title: isAr ? '🔔 تذكير الحلم اليومي · JuzoorPlay' : '🔔 Daily Dream Reminder · JuzoorPlay',
      body: isAr
        ? 'خطوة صغيرة اليوم تصنع فرقاً كبيراً! افتح لوحة أحلامك وسجّل إنجازك.'
        : 'A small step today makes a huge difference! Open your Dream Studio and log your progress.',
    };
  }

  const streak = dream.checkInStreak;
  if (isAr) {
    const extra = unloggedCount > 1 ? ` (+${unloggedCount - 1} أحلام أخرى)` : '';
    const streakMsg =
      streak > 0
        ? `سلسلة الالتزام: ${streak} ${streak >= 2 && streak <= 10 ? 'أيام' : 'يوم'} 🔥 — حافظ عليها!`
        : 'ابدأ سلسلة الالتزام اليوم!';
    return {
      title: `🔔 وقت حلمك: ${dream.title}`,
      body: `${streakMsg}${extra} — اضغط لتسجيل إنجاز اليوم.`,
    };
  }

  const extra = unloggedCount > 1 ? ` (+${unloggedCount - 1} more)` : '';
  const streakMsg =
    streak > 0
      ? `Current streak: ${streak} day${streak === 1 ? '' : 's'} 🔥 — keep it alive!`
      : 'Start your daily streak today!';
  return {
    title: `🔔 Dream Check-In: ${dream.title}`,
    body: `${streakMsg}${extra} — Tap to log today's progress.`,
  };
}

export async function checkAndTriggerScheduledReminder(lang: Language): Promise<void> {
  const settings = loadDreamReminderSettings();
  if (!settings.enabled) return;
  if (getNotificationSupportState() !== 'granted') return;

  const today = getTodayIsoDate();
  if (settings.lastNotifiedDate === today) return;

  const [targetH, targetM] = settings.time.split(':').map(Number);
  if (!Number.isFinite(targetH) || !Number.isFinite(targetM)) return;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = targetH * 60 + targetM;

  if (currentMinutes < targetMinutes) return;

  const store = loadDreamStudioStore();
  const unlogged = getUnloggedDreamsToday(store.dreams);
  if (unlogged.length === 0) return;

  const primary =
    unlogged.find((d) => d.id === store.activeDreamId) ?? unlogged[0] ?? null;
  const copy = buildReminderCopy(lang, primary, unlogged.length);

  const sent = await sendDreamNotification({
    title: copy.title,
    body: copy.body,
    tag: `juzoor-dream-${today}`,
  });

  if (sent) {
    saveDreamReminderSettings({
      ...settings,
      lastNotifiedDate: today,
    });
  }
}

export function startDreamReminderScheduler(
  getLang: () => Language,
  onNavigateToDreamStudio?: () => void
): () => void {
  const runCheck = () => {
    void checkAndTriggerScheduledReminder(getLang());
  };

  // Check shortly after mount
  const initTimer = window.setTimeout(runCheck, 2500);
  // Check periodically every 30s while app/PWA is open
  const intervalId = window.setInterval(runCheck, 30_000);

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      runCheck();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);

  const handleSwMessage = (event: MessageEvent) => {
    if (event.data?.type === 'NAVIGATE_DREAM_STUDIO') {
      onNavigateToDreamStudio?.();
    }
  };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
  }

  return () => {
    window.clearTimeout(initTimer);
    window.clearInterval(intervalId);
    document.removeEventListener('visibilitychange', handleVisibility);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    }
  };
}
