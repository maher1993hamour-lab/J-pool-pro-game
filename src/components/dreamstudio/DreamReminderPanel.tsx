import {useEffect, useState} from 'react';
import {Bell, BellOff, BellRing, Check, Clock, Send} from 'lucide-react';
import type {Language} from '../../types';
import {
  buildReminderCopy,
  getNotificationSupportState,
  requestNotificationPermission,
  sendDreamNotification,
} from '../../utils/dreamReminder';
import type {NotificationSupportState} from '../../utils/dreamReminder';
import {
  loadDreamReminderSettings,
  saveDreamReminderSettings,
} from './dreamTypes';
import type {DreamBoardItem, DreamReminderSettings} from './dreamTypes';

interface DreamReminderPanelProps {
  lang: Language;
  activeDream: DreamBoardItem | null;
  unloggedCount: number;
}

export function DreamReminderPanel({
  lang,
  activeDream,
  unloggedCount,
}: DreamReminderPanelProps) {
  const isAr = lang === 'ar';
  const [settings, setSettings] = useState<DreamReminderSettings>(() =>
    loadDreamReminderSettings()
  );
  const [permission, setPermission] = useState<NotificationSupportState>(() =>
    getNotificationSupportState()
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    saveDreamReminderSettings(settings);
  }, [settings]);

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleToggle = async () => {
    if (settings.enabled) {
      setSettings((prev) => ({...prev, enabled: false}));
      showTempFeedback(
        isAr ? 'تم إيقاف التذكير اليومي.' : 'Daily reminder turned off.'
      );
      return;
    }

    const support = getNotificationSupportState();
    setPermission(support);

    if (support === 'unsupported') {
      // Still enable in-app reminder tracking gracefully
      setSettings((prev) => ({...prev, enabled: true}));
      showTempFeedback(
        isAr
          ? 'تم التفعيل! (متصفحك لا يدعم إشعارات الجهاز، سنذكّرك داخل التطبيق).'
          : 'Enabled! (Device notifications unavailable here; in-app nudges stay active).'
      );
      return;
    }

    let currentPerm: NotificationSupportState = support;
    if (currentPerm === 'default') {
      currentPerm = await requestNotificationPermission();
      setPermission(currentPerm);
    }

    if (currentPerm === 'granted') {
      setSettings((prev) => ({...prev, enabled: true}));
      showTempFeedback(
        isAr
          ? `تم تفعيل التذكير اليومي الساعة ${settings.time} 🔔`
          : `Daily reminder enabled for ${settings.time} 🔔`
      );
    } else {
      showTempFeedback(
        isAr
          ? 'يرجى السماح بالإشعارات من إعدادات المتصفح لتلقي التذكيرات.'
          : 'Please allow notifications in your browser settings to receive daily alerts.'
      );
    }
  };

  const handleTimeChange = (newTime: string) => {
    setSettings((prev) => ({
      ...prev,
      time: newTime,
      // Reset lastNotifiedDate so the user can test a new upcoming time today
      lastNotifiedDate: null,
    }));
  };

  const handleTestNotification = async () => {
    setTesting(true);
    try {
      let currentPerm = getNotificationSupportState();
      if (currentPerm === 'default') {
        currentPerm = await requestNotificationPermission();
        setPermission(currentPerm);
      }

      if (currentPerm !== 'granted') {
        showTempFeedback(
          isAr
            ? 'لم يتم منح إذن الإشعارات بعد (أو غير مدعوم على هذا الجهاز).'
            : 'Notification permission not granted (or unsupported on this device).'
        );
        return;
      }

      const copy = buildReminderCopy(lang, activeDream, Math.max(1, unloggedCount));
      const sent = await sendDreamNotification({
        title: copy.title,
        body: copy.body,
        tag: `juzoor-dream-test-${Date.now()}`,
      });

      showTempFeedback(
        sent
          ? isAr
            ? 'تم إرسال إشعار تجريبي إلى جهازك! ✅'
            : 'Test notification sent! ✅'
          : isAr
            ? 'تعذر عرض الإشعار الآن.'
            : 'Could not display notification right now.'
      );
    } finally {
      window.setTimeout(() => setTesting(false), 500);
    }
  };

  return (
    <section
      aria-label={isAr ? 'تذكير الحلم اليومي' : 'Daily Dream Reminder'}
      className="rounded-2xl border border-slate-700/45 bg-[#0B142C]/85 p-4 shadow-lg sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Title & Status */}
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              settings.enabled
                ? 'border-[#E6B35A]/50 bg-[#E6B35A]/15 text-[#F2CA7D]'
                : 'border-slate-700/50 bg-[#070D1F] text-[#9FB0C9]'
            }`}
          >
            {settings.enabled ? (
              <BellRing className="h-5 w-5" />
            ) : (
              <BellOff className="h-5 w-5" />
            )}
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? '🔔 تذكير الحلم اليومي' : '🔔 Daily Dream Reminder'}
              </h3>
              {settings.enabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  <Check className="h-3 w-3" />
                  <span>{isAr ? 'مُفعّل' : 'Active'}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#9FB0C9]">
              {isAr
                ? 'إشعار محلي يومي عبر المتصفح/PWA باسم حلمك وسلسلة الالتزام — مجاني بدون أي خادم.'
                : 'Zero-cost local PWA notification with your dream name and streak count.'}
            </p>
          </div>
        </div>

        {/* Controls: Toggle + Time Picker + Test Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-700/50 bg-[#070D1F] px-3 text-xs font-semibold text-[#CBD5E1]">
            <Clock className="h-3.5 w-3.5 text-[#7DD3FC]" />
            <span>{isAr ? 'الوقت:' : 'Time:'}</span>
            <input
              type="time"
              dir="ltr"
              value={settings.time}
              onChange={(e) => handleTimeChange(e.target.value)}
              className="bg-transparent font-mono text-xs font-bold text-[#F8FAFC] focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => void handleToggle()}
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
              settings.enabled
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-[#E6B35A]/60 bg-[#E6B35A]/15 text-[#FDE68A] hover:bg-[#E6B35A]/25'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>
              {settings.enabled
                ? isAr
                  ? 'إيقاف التذكير'
                  : 'Disable Reminder'
                : isAr
                  ? '🔔 تفعيل التذكير اليومي'
                  : '🔔 Enable Daily Reminder'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleTestNotification()}
            disabled={testing}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-600/55 bg-[#152242]/70 px-3 text-xs font-semibold text-[#CBD5E1] transition hover:border-[#38BDF8]/60 hover:text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>{isAr ? 'تجربة الإشعار' : 'Test'}</span>
          </button>
        </div>
      </div>

      {/* Permission Hint / Feedback */}
      {(feedback || permission === 'denied') && (
        <div className="mt-3 rounded-xl border border-slate-700/45 bg-[#070D1F]/70 px-3.5 py-2 text-xs text-[#CBD5E1]">
          {feedback ? (
            <span className="font-medium text-emerald-300">{feedback}</span>
          ) : (
            <span className="text-amber-300">
              {isAr
                ? 'الإشعارات محظورة في المتصفح حالياً — يمكنك تفعيلها من إعدادات الموقع، وسيبقى التذكير داخل التطبيق يعمل تلقائياً.'
                : 'Notifications are currently blocked in browser settings. In-app daily nudge banners will still remind you automatically.'}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
