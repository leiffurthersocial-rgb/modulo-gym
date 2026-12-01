/** Vibration where supported (Android). iOS Safari has no Vibration API, so this is a no-op there. */
export function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}

export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
