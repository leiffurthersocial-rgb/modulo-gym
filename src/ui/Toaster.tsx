import { useEffect } from 'react';
import { useToasts, type Toast } from './toast';

function ToastView({ t }: { t: Toast }) {
  const dismiss = useToasts((s) => s.dismiss);
  useEffect(() => {
    const h = window.setTimeout(() => dismiss(t.id), t.durationMs);
    return () => window.clearTimeout(h);
  }, [t, dismiss]);

  return (
    <div
      role="status"
      className="animate-rise-in pointer-events-auto flex min-h-[48px] w-full max-w-md items-center gap-3 rounded-2xl bg-surface-3 py-1.5 pr-1.5 pl-4 text-[15px] text-text shadow-2xl shadow-black/40"
    >
      <span className="flex-1">{t.message}</span>
      {t.actionLabel && (
        <button
          type="button"
          className="pressable min-h-[40px] rounded-xl px-4 font-semibold text-accent-ink"
          onClick={() => {
            t.onAction?.();
            dismiss(t.id);
          }}
        >
          {t.actionLabel}
        </button>
      )}
    </div>
  );
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + var(--tabbar-h) + 76px)' }}
    >
      {toasts.map((t) => (
        <ToastView key={t.id} t={t} />
      ))}
    </div>
  );
}
