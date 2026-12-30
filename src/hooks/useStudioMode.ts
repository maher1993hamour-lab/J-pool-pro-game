import {useCallback, useEffect, useState} from 'react';

const STUDIO_MODE_STORAGE_KEY = 'juzoor_studio_mode_v1';
const STUDIO_MODE_EVENT = 'juzoor:studio-mode-change';

export const STUDIO_FILTER_CLASSES = 'brightness-125 saturate-[1.3]';
export const STUDIO_GLOW_CLASSES =
  'ring-4 ring-amber-300/85 shadow-[0_0_55px_rgba(253,224,71,0.58),0_0_105px_rgba(56,189,248,0.45)]';

function readStudioMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STUDIO_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function useStudioMode() {
  const [studioMode, setStudioModeState] = useState<boolean>(() => readStudioMode());

  useEffect(() => {
    const onCustomChange = (ev: Event) => {
      const detail = (ev as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setStudioModeState(detail);
      } else {
        setStudioModeState(readStudioMode());
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STUDIO_MODE_STORAGE_KEY) {
        setStudioModeState(ev.newValue === '1');
      }
    };
    window.addEventListener(STUDIO_MODE_EVENT, onCustomChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(STUDIO_MODE_EVENT, onCustomChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setStudioMode = useCallback((next: boolean) => {
    setStudioModeState(next);
    try {
      window.localStorage.setItem(STUDIO_MODE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent<boolean>(STUDIO_MODE_EVENT, {detail: next}));
  }, []);

  const toggleStudioMode = useCallback(() => {
    setStudioMode(!readStudioMode());
  }, [setStudioMode]);

  return {
    studioMode,
    setStudioMode,
    toggleStudioMode,
  };
}
