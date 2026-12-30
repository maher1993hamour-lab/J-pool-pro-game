import {useEffect, useState} from 'react';
import {trackAppInstalledOnce} from '../utils/pwaAnalytics';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform?: string}>;
}

interface PWAInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    !(window as unknown as {MSStream?: unknown}).MSStream
  );
}

function detectAndroid(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

const snapshot: PWAInstallSnapshot = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: detectIOS(),
  isAndroid: detectAndroid(),
};

const listeners = new Set<() => void>();
let initialized = false;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function ensureGlobalListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  snapshot.isInstalled = detectStandalone();
  snapshot.isIOS = detectIOS();
  snapshot.isAndroid = detectAndroid();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    snapshot.deferredPrompt = e as BeforeInstallPromptEvent;
    emitChange();
  });

  window.addEventListener('appinstalled', () => {
    snapshot.isInstalled = true;
    snapshot.deferredPrompt = null;
    trackAppInstalledOnce();
    emitChange();
  });

  try {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => {
      snapshot.isInstalled = detectStandalone();
      if (snapshot.isInstalled) {
        snapshot.deferredPrompt = null;
      }
      emitChange();
    };
    mq.addEventListener('change', onDisplayModeChange);
  } catch {
    // Ignore unsupported matchMedia event listeners
  }
}

ensureGlobalListeners();

export function usePWAInstall() {
  const [, setTick] = useState(0);

  useEffect(() => {
    ensureGlobalListeners();
    const forceUpdate = () => setTick((t) => t + 1);
    listeners.add(forceUpdate);
    // Sync in case standalone mode changed before mount
    snapshot.isInstalled = detectStandalone();
    return () => {
      listeners.delete(forceUpdate);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (!snapshot.deferredPrompt) return false;
    const promptEvent = snapshot.deferredPrompt;
    try {
      await promptEvent.prompt();
      const {outcome} = await promptEvent.userChoice;
      snapshot.deferredPrompt = null;
      if (outcome === 'accepted') {
        snapshot.isInstalled = true;
      }
      emitChange();
      return outcome === 'accepted';
    } catch {
      return false;
    }
  };

  return {
    isInstallable: Boolean(snapshot.deferredPrompt),
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    isAndroid: snapshot.isAndroid,
    promptInstall,
  };
}
