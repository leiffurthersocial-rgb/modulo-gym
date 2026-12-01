import { useEffect } from 'react';
import { restTimerActions, useRestTimer } from '@/stores/restTimer';
import { useSettings } from '@/stores/settings';
import { playRestDoneBeep } from '@/lib/audio';
import { vibrate } from '@/lib/haptics';

/** How long the "Rest over" state lingers before the timer clears itself. */
const LINGER_MS = 6000;
/** Only beep if we notice the end within this window (not hours later on resume). */
const BEEP_WINDOW_MS = 4000;

/**
 * Headless: watches the rest timer, beeps/vibrates when it ends and clears it
 * afterwards. Runs app-wide so the timer works on any screen.
 */
export function RestTimerController() {
  const timer = useRestTimer((s) => s.timer);
  const sound = useSettings((s) => s.settings.timerSound);
  const vib = useSettings((s) => s.settings.timerVibrate);

  useEffect(() => {
    if (!timer) return;
    let handle = 0;
    const check = () => {
      window.clearTimeout(handle);
      const now = Date.now();
      if (!timer.dismissed && now >= timer.endsAt) {
        if (now - timer.endsAt < BEEP_WINDOW_MS && document.visibilityState === 'visible') {
          if (sound) playRestDoneBeep();
          if (vib) vibrate([200, 100, 200]);
        }
        restTimerActions.markDone();
        return;
      }
      if (timer.dismissed && now >= timer.endsAt + LINGER_MS) {
        restTimerActions.skip();
        return;
      }
      handle = window.setTimeout(check, timer.dismissed ? 500 : Math.min(250, Math.max(16, timer.endsAt - now)));
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearTimeout(handle);
      document.removeEventListener('visibilitychange', check);
    };
  }, [timer, sound, vib]);

  return null;
}
