import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useToasts } from '@/ui/toast';

const HOUR = 60 * 60 * 1000;

/** Registers the service worker and offers a one-tap reload when a new version is ready. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Check for updates periodically and whenever the app comes back to the foreground.
      window.setInterval(() => void registration.update(), HOUR);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update();
      });
    },
  });
  const show = useToasts((s) => s.show);

  useEffect(() => {
    if (needRefresh) {
      show({
        message: 'A new version of Modulo is ready.',
        actionLabel: 'Update',
        onAction: () => void updateServiceWorker(true),
        durationMs: 60_000,
      });
    }
  }, [needRefresh, show, updateServiceWorker]);

  return null;
}
