import {useCallback, useEffect, useRef, useState, type RefObject} from 'react';

export type FullscreenMode = 'normal' | 'native' | 'expanded';

interface FullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

let activeScrollLocks = 0;

function lockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  activeScrollLocks += 1;
  if (activeScrollLocks === 1) {
    document.documentElement.classList.add('juzoor-fs-lock');
    document.body.classList.add('juzoor-fs-lock');
  }
}

function unlockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  activeScrollLocks = Math.max(0, activeScrollLocks - 1);
  if (activeScrollLocks === 0) {
    document.documentElement.classList.remove('juzoor-fs-lock');
    document.body.classList.remove('juzoor-fs-lock');
  }
}

export function getActiveFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function isIosMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPhone|iPod/i.test(ua);
}

export function canUseNativeFullscreen(target?: HTMLElement | null): boolean {
  if (typeof document === 'undefined') return false;
  if (isIosMobileBrowser()) return false;
  const doc = document as FullscreenDocument;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled;
  if (enabled === false) return false;
  const candidate = (target ?? doc.documentElement) as FullscreenElement | null;
  if (!candidate) return false;
  return (
    typeof candidate.requestFullscreen === 'function' ||
    typeof candidate.webkitRequestFullscreen === 'function'
  );
}

async function requestNative(el: HTMLElement): Promise<boolean> {
  if (!canUseNativeFullscreen(el)) return false;
  const node = el as FullscreenElement;
  try {
    if (typeof node.requestFullscreen === 'function') {
      await node.requestFullscreen();
      return Boolean(getActiveFullscreenElement());
    }
    if (typeof node.webkitRequestFullscreen === 'function') {
      await node.webkitRequestFullscreen();
      return Boolean(getActiveFullscreenElement());
    }
  } catch {
    return false;
  }
  return false;
}

async function exitNative(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as FullscreenDocument;
  try {
    if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore errors when the document already exited fullscreen
  }
}

let resizeGuard = false;
function dispatchGameResize(onResize?: () => void): void {
  if (typeof window === 'undefined' || resizeGuard) return;
  const run = () => {
    if (resizeGuard) return;
    resizeGuard = true;
    try {
      onResize?.();
      window.dispatchEvent(new Event('resize'));
    } finally {
      resizeGuard = false;
    }
  };
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(run);
  });
  window.setTimeout(run, 140);
}

export interface UnifiedFullscreenOptions {
  targetRef: RefObject<HTMLElement | null>;
  onResize?: () => void;
  /** Allow Escape key to exit the in-page expanded fallback mode */
  exitOnEscape?: boolean;
  /** Controlled mode: parent owns boolean state */
  isFullscreen?: boolean;
  onChange?: (next: boolean) => void;
}

export interface UnifiedFullscreenResult {
  isFullscreen: boolean;
  isNative: boolean;
  isExpandedFallback: boolean;
  supportsNative: boolean;
  mode: FullscreenMode;
  enter: () => Promise<void>;
  exit: () => Promise<void>;
  toggle: () => Promise<void>;
  setActive: (next: boolean) => Promise<void>;
}

/**
 * Shared fullscreen controller for all 20 JuzoorPlay games.
 * - Uses native Element Fullscreen API when genuinely supported.
 * - Falls back honestly to an in-page expanded viewport (`mode: 'expanded'`)
 *   on platforms without Fullscreen API (e.g. iPhone Safari or restricted iframes).
 * - Locks page scroll, listens to fullscreenchange + orientationchange + visualViewport,
 *   and triggers safe resize events so Canvas/Three.js scenes stay crisp without clipping.
 */
export function useUnifiedFullscreen({
  targetRef,
  onResize,
  exitOnEscape = true,
  isFullscreen: controlledValue,
  onChange,
}: UnifiedFullscreenOptions): UnifiedFullscreenResult {
  const isControlled = typeof controlledValue === 'boolean';
  const [internalActive, setInternalActive] = useState(false);
  const [isNative, setIsNative] = useState(false);
  const [supportsNative, setSupportsNative] = useState<boolean>(() =>
    typeof document !== 'undefined' ? canUseNativeFullscreen(null) : false
  );

  const isFullscreen = isControlled ? controlledValue : internalActive;
  const activeRef = useRef(isFullscreen);
  activeRef.current = isFullscreen;

  const isNativeRef = useRef(isNative);
  isNativeRef.current = isNative;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onResizeRef = useRef(onResize);
  onResizeRef.current = onResize;

  const lockHeldRef = useRef(false);
  const transitionByHookRef = useRef(false);
  const nativeAttemptedForSessionRef = useRef(false);
  const sessionIdRef = useRef(0);

  const commitActive = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalActive(next);
      }
      onChangeRef.current?.(next);
    },
    [isControlled]
  );

  // Re-evaluate native support when targetRef mounts
  useEffect(() => {
    setSupportsNative(canUseNativeFullscreen(targetRef.current));
  }, [targetRef]);

  // Body scroll lock synchronized with active state
  useEffect(() => {
    if (isFullscreen && !lockHeldRef.current) {
      lockBodyScroll();
      lockHeldRef.current = true;
    } else if (!isFullscreen && lockHeldRef.current) {
      unlockBodyScroll();
      lockHeldRef.current = false;
    }
    dispatchGameResize(onResizeRef.current);
  }, [isFullscreen]);

  // Release scroll lock & native fullscreen on unmount
  useEffect(() => {
    return () => {
      if (lockHeldRef.current) {
        unlockBodyScroll();
        lockHeldRef.current = false;
      }
      const fsEl = getActiveFullscreenElement();
      if (fsEl && targetRef.current && (fsEl === targetRef.current || fsEl.contains(targetRef.current))) {
        void exitNative();
      }
    };
  }, [targetRef]);

  // Sync when controlled boolean toggles externally (e.g. a button calling setIsFullscreen directly)
  useEffect(() => {
    if (!isControlled) return;
    const el = targetRef.current;
    if (controlledValue) {
      if (!nativeAttemptedForSessionRef.current && el && !getActiveFullscreenElement()) {
        nativeAttemptedForSessionRef.current = true;
        const sid = ++sessionIdRef.current;
        if (canUseNativeFullscreen(el)) {
          transitionByHookRef.current = true;
          void requestNative(el).then(async (entered) => {
            if (sessionIdRef.current !== sid || !activeRef.current) {
              if (entered || getActiveFullscreenElement()) {
                await exitNative();
              }
              setIsNative(false);
            } else {
              setIsNative(entered);
            }
            window.setTimeout(() => {
              if (sessionIdRef.current === sid) {
                transitionByHookRef.current = false;
              }
            }, 120);
            dispatchGameResize(onResizeRef.current);
          });
        } else {
          setIsNative(false);
        }
      }
    } else {
      sessionIdRef.current += 1;
      nativeAttemptedForSessionRef.current = false;
      if (isNativeRef.current || getActiveFullscreenElement()) {
        const fsEl = getActiveFullscreenElement();
        if (fsEl && (!el || fsEl === el || fsEl === document.documentElement)) {
          transitionByHookRef.current = true;
          void exitNative().finally(() => {
            setIsNative(false);
            window.setTimeout(() => {
              transitionByHookRef.current = false;
            }, 80);
            dispatchGameResize(onResizeRef.current);
          });
        } else {
          setIsNative(false);
        }
      }
    }
  }, [controlledValue, isControlled, targetRef]);

  // Listen to native fullscreenchange / webkitfullscreenchange & errors
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl = getActiveFullscreenElement();
      const target = targetRef.current;
      const matchesTarget =
        Boolean(fsEl) && (!target || fsEl === target || fsEl === document.documentElement);

      if (matchesTarget) {
        setIsNative(true);
        if (!activeRef.current) {
          commitActive(true);
        }
        dispatchGameResize(onResizeRef.current);
        return;
      }

      // Native fullscreen exited (e.g., user pressed Esc or Android Back)
      const wasNative = isNativeRef.current;
      setIsNative(false);
      if (wasNative && !transitionByHookRef.current && activeRef.current) {
        nativeAttemptedForSessionRef.current = false;
        commitActive(false);
      }
      dispatchGameResize(onResizeRef.current);
    };

    const handleFsError = () => {
      setIsNative(false);
      dispatchGameResize(onResizeRef.current);
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    document.addEventListener('fullscreenerror', handleFsError);
    document.addEventListener('webkitfullscreenerror', handleFsError);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      document.removeEventListener('fullscreenerror', handleFsError);
      document.removeEventListener('webkitfullscreenerror', handleFsError);
    };
  }, [commitActive, targetRef]);

  // Re-dispatch resize on orientationchange and mobile visualViewport resize while active
  useEffect(() => {
    if (!isFullscreen) return;
    const trigger = () => dispatchGameResize(onResizeRef.current);
    window.addEventListener('orientationchange', trigger);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', trigger);
    return () => {
      window.removeEventListener('orientationchange', trigger);
      vv?.removeEventListener('resize', trigger);
    };
  }, [isFullscreen]);

  // Optional Escape handler for expanded fallback mode
  useEffect(() => {
    if (!isFullscreen || !exitOnEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !getActiveFullscreenElement()) {
        nativeAttemptedForSessionRef.current = false;
        commitActive(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, exitOnEscape, commitActive]);

  const enter = useCallback(async () => {
    const el = targetRef.current;
    const sid = ++sessionIdRef.current;
    nativeAttemptedForSessionRef.current = true;
    commitActive(true);
    if (el && canUseNativeFullscreen(el)) {
      transitionByHookRef.current = true;
      const entered = await requestNative(el);
      if (sessionIdRef.current !== sid || !activeRef.current) {
        if (entered || getActiveFullscreenElement()) {
          await exitNative();
        }
        setIsNative(false);
      } else {
        setIsNative(entered);
      }
      window.setTimeout(() => {
        if (sessionIdRef.current === sid) {
          transitionByHookRef.current = false;
        }
      }, 120);
    } else {
      setIsNative(false);
    }
    dispatchGameResize(onResizeRef.current);
  }, [commitActive, targetRef]);

  const exit = useCallback(async () => {
    const sid = ++sessionIdRef.current;
    nativeAttemptedForSessionRef.current = false;
    transitionByHookRef.current = true;
    const fsEl = getActiveFullscreenElement();
    if (fsEl) {
      await exitNative();
    }
    setIsNative(false);
    commitActive(false);
    window.setTimeout(() => {
      if (sessionIdRef.current === sid) {
        transitionByHookRef.current = false;
      }
    }, 120);
    dispatchGameResize(onResizeRef.current);
  }, [commitActive]);

  const setActive = useCallback(
    async (next: boolean) => {
      if (next) {
        await enter();
      } else {
        await exit();
      }
    },
    [enter, exit]
  );

  const toggle = useCallback(async () => {
    if (activeRef.current) {
      await exit();
    } else {
      await enter();
    }
  }, [enter, exit]);

  const mode: FullscreenMode = !isFullscreen ? 'normal' : isNative ? 'native' : 'expanded';

  return {
    isFullscreen,
    isNative,
    isExpandedFallback: isFullscreen && !isNative,
    supportsNative,
    mode,
    enter,
    exit,
    toggle,
    setActive,
  };
}
