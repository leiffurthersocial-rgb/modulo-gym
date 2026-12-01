import { useEffect } from 'react';

type Sentinel = { release: () => Promise<void>; released?: boolean };
type WakeLockNav = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<Sentinel> } };

export const wakeLockSupported = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator;

/**
 * Keeps the screen on while `enabled`. Uses the Screen Wake Lock API and
 * falls back to a tiny muted looping video (the classic NoSleep trick) on
 * browsers without it. The lock is re-acquired whenever the app returns to
 * the foreground, because browsers release it when hidden.
 */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let sentinel: Sentinel | null = null;
    let video: HTMLVideoElement | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== 'visible' || cancelled) return;
      const nav = navigator as WakeLockNav;
      if (nav.wakeLock) {
        try {
          sentinel = await nav.wakeLock.request('screen');
          if (cancelled) void sentinel.release();
          return;
        } catch {
          /* fall through to the video fallback */
        }
      }
      if (!video) {
        video = document.createElement('video');
        video.setAttribute('playsinline', '');
        video.setAttribute('muted', '');
        video.muted = true;
        video.loop = true;
        video.src = '/keepawake.mp4';
        video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0';
        document.body.appendChild(video);
      }
      void video.play().catch(() => undefined);
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    // The video fallback needs a user gesture to start on iOS.
    const onGesture = () => {
      if (video?.paused) void video.play().catch(() => undefined);
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pointerdown', onGesture, { passive: true });
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pointerdown', onGesture);
      if (sentinel && !sentinel.released) void sentinel.release().catch(() => undefined);
      if (video) {
        video.pause();
        video.remove();
      }
    };
  }, [enabled]);
}
