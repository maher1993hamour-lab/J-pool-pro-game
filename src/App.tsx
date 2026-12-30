import {useEffect, useMemo} from 'react';
import {GlobalToastHost} from './components/common/GlobalToastHost';
import {OfflineIndicator} from './components/OfflineIndicator';
import {RoyalPoolGame} from './components/strategy/pool/RoyalPoolGame';
import {supabase} from './lib/supabase';
import {useSeoHead} from './seo/useSeoHead';
import {readDeepLinkFromUrl} from './utils/deepLinks';
import {markGameStart} from './utils/gtagEvents';
import './utils/iosAudioUnlock';
import {trackPageVisit, trackStandaloneLaunchOnce} from './utils/pwaAnalytics';

type PoolLaunchMode = 'ai' | 'private' | 'live' | 'trick' | null;

function readInitialMode(): PoolLaunchMode {
  try {
    const raw = new URLSearchParams(window.location.search).get('mode')?.trim().toLowerCase();
    if (raw === 'ai' || raw === 'private' || raw === 'live' || raw === 'trick') {
      return raw;
    }
  } catch {
    // Ignore URL parsing issues
  }
  return null;
}

export default function App() {
  const deepLink = useMemo(() => readDeepLinkFromUrl(), []);
  const initialMode = useMemo<PoolLaunchMode>(() => {
    const explicit = readInitialMode();
    if (explicit) return explicit;
    if (deepLink.room) return 'private';
    return null;
  }, [deepLink.room]);

  // Enforce English LTR document direction for standalone J Pool Pro build
  useEffect(() => {
    const html = document.documentElement;
    html.lang = 'en';
    html.dir = 'ltr';
    html.removeAttribute('translate');
    html.classList.remove('notranslate');
    const existingMeta = document.head.querySelector('meta[name="google"][content="notranslate"]');
    if (existingMeta) {
      existingMeta.remove();
    }
  }, []);

  useSeoHead('strategy_zone', 'en', 'pool', null);

  useEffect(() => {
    markGameStart('pool');
    if (!supabase) return;
    trackStandaloneLaunchOnce();
    void trackPageVisit(window.location.pathname);
  }, []);

  return (
    <div dir="ltr" className="h-[100dvh] w-full overflow-hidden bg-[#05080F] text-[#F8FAFC]">
      <RoyalPoolGame
        lang="en"
        standalone
        initialJoinRoom={deepLink.room}
        initialMode={initialMode}
      />
      <OfflineIndicator lang="en" />
      <GlobalToastHost />
    </div>
  );
}