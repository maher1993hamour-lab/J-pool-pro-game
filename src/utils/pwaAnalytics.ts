import {supabase} from '../lib/supabase';

export const STANDALONE_TRACKED_KEY = 'juzoor_standalone_tracked';

export type PwaAnalyticsPage = '/app_installed' | '/app_installed_standalone';

let appInstalledTracked = false;
let standaloneChecked = false;

/**
 * Capture the visitor traffic source:
 * 1. Check URL query parameter ?src= first (e.g. youtube, tiktok, facebook)
 * 2. Otherwise check document.referrer:
 *    - youtube.com / youtu.be -> 'youtube'
 *    - tiktok.com -> 'tiktok'
 *    - facebook.com / fb.com -> 'facebook'
 *    - google. -> 'google'
 *    - empty or same-origin -> 'direct'
 */
export function getTrafficSource(): string {
  if (typeof window === 'undefined') return 'direct';

  try {
    // 1. Check URL query parameter ?src= first
    const searchParams = new URLSearchParams(window.location.search);
    const srcParam = searchParams.get('src');
    if (srcParam && srcParam.trim()) {
      return srcParam.trim().toLowerCase();
    }

    // Also check hash query params if hash-routing is used
    if (window.location.hash.includes('?')) {
      const hashQuery = window.location.hash.split('?')[1];
      const hashParams = new URLSearchParams(hashQuery);
      const hashSrc = hashParams.get('src');
      if (hashSrc && hashSrc.trim()) {
        return hashSrc.trim().toLowerCase();
      }
    }

    // 2. Check document.referrer
    const referrer =
      typeof document !== 'undefined' && document.referrer ? document.referrer.toLowerCase().trim() : '';
    if (!referrer) {
      return 'direct';
    }

    if (referrer.includes('youtube.com') || referrer.includes('youtu.be')) {
      return 'youtube';
    }

    if (referrer.includes('tiktok.com')) {
      return 'tiktok';
    }

    if (referrer.includes('facebook.com') || referrer.includes('fb.com')) {
      return 'facebook';
    }

    if (referrer.includes('google.')) {
      return 'google';
    }

    try {
      const refUrl = new URL(referrer);
      if (refUrl.hostname === window.location.hostname) {
        return 'direct';
      }
      return refUrl.hostname.replace(/^www\./, '') || 'direct';
    } catch {
      return 'direct';
    }
  } catch {
    return 'direct';
  }
}

/**
 * Inserts a page visit into Supabase page_visits with the source column.
 * Gracefully falls back if source column is not yet created in the table schema.
 */
export async function trackPageVisit(page: string = typeof window !== 'undefined' ? window.location.pathname : '/'): Promise<void> {
  const client = supabase;
  if (!client || typeof window === 'undefined') return;

  const source = getTrafficSource();
  const userAgent = navigator.userAgent;

  try {
    const {error} = await client.from('page_visits').insert({
      page,
      user_agent: userAgent,
      source,
    });

    if (error) {
      // Fallback without source if column does not exist
      await client.from('page_visits').insert({
        page,
        user_agent: userAgent,
      });
    }
  } catch {
    // Ignore analytics errors silently so user experience is never affected
  }
}

export async function trackPwaAnalyticsEvent(page: PwaAnalyticsPage): Promise<void> {
  await trackPageVisit(page);
}

export function trackAppInstalledOnce(): void {
  if (appInstalledTracked) return;
  appInstalledTracked = true;
  void trackPwaAnalyticsEvent('/app_installed');
}

export function trackStandaloneLaunchOnce(): void {
  if (standaloneChecked || typeof window === 'undefined') return;
  standaloneChecked = true;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true;

  if (!isStandalone) return;

  try {
    if (window.localStorage.getItem(STANDALONE_TRACKED_KEY)) {
      return;
    }
    window.localStorage.setItem(STANDALONE_TRACKED_KEY, '1');
  } catch {
    // Proceed cleanly even if localStorage is restricted
  }

  void trackPwaAnalyticsEvent('/app_installed_standalone');
}
