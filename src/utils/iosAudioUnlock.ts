/**
 * iOS Safari Web Audio & Web Speech Compatibility Utility
 *
 * iOS Safari strictly blocks Web Audio API and SpeechSynthesis until a user gesture occurs.
 * This utility:
 * 1. Tracks all AudioContext instances created across the platform.
 * 2. Unlocks them via audioCtx.resume() and plays a brief 1-frame silent buffer
 *    on user click or first touch/pointerdown anywhere on screen.
 * 3. Provides helper to unlock specific contexts directly inside click handlers.
 */

const registeredContexts = new Set<AudioContext>();

/**
 * Force unlock a Web Audio context on iOS Safari by resuming and playing a silent buffer.
 */
export function unlockAudioContext(ctx: AudioContext | null | undefined): void {
  if (!ctx || typeof window === 'undefined') return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    // Play a tiny 1-sample silent buffer directly to destination
    // This is the canonical, battle-tested trick to force iOS Safari hardware audio engine running
    const silentBuffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Fallback: minimal silent oscillator node
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.00001, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(0);
      osc.stop(ctx.currentTime + 0.01);
    } catch {
      // Ignore fallback errors
    }
  }
}

/**
 * Register an AudioContext so it is automatically unlocked on any subsequent user touch/tap.
 */
export function registerAudioContext(ctx: AudioContext | null | undefined): AudioContext | null {
  if (!ctx) return null;
  registeredContexts.add(ctx);
  // If we are currently inside a user event, attempt immediate unlock
  unlockAudioContext(ctx);
  return ctx;
}

/**
 * Unlock all registered audio contexts at once.
 */
export function unlockAllAudioContexts(): void {
  registeredContexts.forEach((ctx) => {
    unlockAudioContext(ctx);
  });
}

// Global first-touch listener for iOS Safari
if (typeof window !== 'undefined') {
  const handleUserGesture = () => {
    unlockAllAudioContexts();
  };

  window.addEventListener('touchstart', handleUserGesture, {capture: true, passive: true});
  window.addEventListener('touchend', handleUserGesture, {capture: true, passive: true});
  window.addEventListener('pointerdown', handleUserGesture, {capture: true, passive: true});
  window.addEventListener('click', handleUserGesture, {capture: true, passive: true});
}
