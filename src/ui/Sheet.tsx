import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** Left bar button (defaults to "Cancel"). Pass null to hide. */
  leading?: ReactNode | null;
  trailing?: ReactNode;
  children: ReactNode;
  /** 'large' fills most of the screen (pickers, editors); 'auto' sizes to content. */
  size?: 'large' | 'auto';
  footer?: ReactNode;
  /** Disable swipe-down dismissal (e.g. unsaved changes). */
  dismissible?: boolean;
}

const CLOSE_MS = 260;

/**
 * iOS-style sheet: slides up on phones, becomes a centred form sheet on iPad.
 * Swipe the grabber/header down to dismiss.
 */
export function Sheet({
  open,
  onClose,
  title,
  leading,
  trailing,
  children,
  size = 'large',
  footer,
  dismissible = true,
}: SheetProps) {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; id: number } | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      setDragY(0);
    } else if (mounted) {
      setClosing(true);
      const h = window.setTimeout(() => {
        setMounted(false);
        setClosing(false);
      }, CLOSE_MS);
      return () => window.clearTimeout(h);
    }
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, dismissible]);

  if (!mounted) return null;

  const onPointerDown = (e: React.PointerEvent) => {
    if (!dismissible || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, select, textarea, a')) return;
    drag.current = { startY: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    setDragY(Math.max(0, e.clientY - drag.current.startY));
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dragY > 110) onClose();
    else setDragY(0);
  };

  const panelStyle = dragY ? { transform: `translate3d(0, ${dragY}px, 0)`, transition: 'none' } : undefined;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="presentation">
      <div
        className={`absolute inset-0 bg-overlay ${closing ? 'opacity-0 transition-opacity duration-200' : 'animate-fade-in'}`}
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        style={panelStyle}
        className={`relative flex w-full flex-col overflow-hidden rounded-t-[14px] bg-grouped shadow-2xl outline-none md:max-w-[560px] md:rounded-[16px] ${
          size === 'large' ? 'h-[92dvh] md:h-[min(86dvh,760px)]' : 'max-h-[92dvh]'
        } ${closing ? 'translate-y-full transition-transform duration-[260ms] ease-[var(--ease-ios)] md:translate-y-0 md:scale-95 md:opacity-0' : 'animate-slide-up md:animate-fade-in'}`}
      >
        <div
          className="shrink-0 touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="flex justify-center pt-1.5 md:hidden" aria-hidden="true">
            <div className="h-[5px] w-9 rounded-full bg-surface-3" />
          </div>
          {(title || leading !== null || trailing) && (
            <div className="flex h-12 items-center gap-2 px-2">
              <div className="flex flex-1 justify-start">
                {leading === undefined ? (
                  <button type="button" onClick={onClose} className="pressable min-h-11 px-2 text-[17px] text-accent-ink">
                    Cancel
                  </button>
                ) : (
                  leading
                )}
              </div>
              {title && (
                <h2 id={titleId} className="truncate text-[17px] font-semibold">
                  {title}
                </h2>
              )}
              <div className="flex flex-1 justify-end">{trailing}</div>
            </div>
          )}
        </div>
        <div className="scroller min-h-0 flex-1" style={{ paddingBottom: footer ? 0 : 'env(safe-area-inset-bottom)' }}>
          {children}
        </div>
        {footer && <div className="shrink-0 pb-safe">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Text-style bar button for sheet headers ("Save", "Done", "Add"). */
export function BarButton({
  children,
  onClick,
  disabled,
  bold = true,
  tone = 'accent',
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  bold?: boolean;
  tone?: 'accent' | 'danger';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`pressable min-h-11 px-2 text-[17px] disabled:opacity-35 ${bold ? 'font-semibold' : ''} ${tone === 'danger' ? 'text-danger' : 'text-accent-ink'}`}
    >
      {children}
    </button>
  );
}
