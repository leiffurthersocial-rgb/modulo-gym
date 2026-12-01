import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';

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
        className={`relative flex w-full flex-col overflow-hidden bg-grouped shadow-[var(--shadow-float)] outline-none md:max-w-[580px] md:rounded-[var(--radius-sheet)] ${
          size === 'large'
            ? 'h-[93dvh] rounded-t-[var(--radius-sheet)] md:h-[min(86dvh,780px)]'
            : 'mx-2 mb-[max(env(safe-area-inset-bottom),8px)] max-h-[90dvh] rounded-[var(--radius-sheet)] md:mx-0 md:mb-0'
        } ${closing ? 'translate-y-full transition-transform duration-[260ms] ease-[var(--ease-ios)] md:translate-y-0 md:scale-95 md:opacity-0' : 'animate-slide-up md:animate-fade-in'}`}
      >
        <div
          className="shrink-0 touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="flex justify-center pt-2 md:hidden" aria-hidden="true">
            <div className="h-[5px] w-10 rounded-full bg-surface-3" />
          </div>
          {(title || leading !== null || trailing) && (
            <div className="flex h-14 items-center gap-2 px-3">
              <div className="flex flex-1 justify-start">
                {leading === undefined ? (
                  <button type="button" onClick={onClose} aria-label="Close" className="glass-flat pressable grid size-11 place-items-center rounded-full text-text">
                    <Icon name="x" size={20} strokeWidth={2.6} />
                  </button>
                ) : (
                  leading
                )}
              </div>
              {title && (
                <h2 id={titleId} className="truncate text-[17px] font-bold tracking-tight">
                  {title}
                </h2>
              )}
              <div className="flex flex-1 justify-end">{trailing}</div>
            </div>
          )}
        </div>
        <div className="scroller min-h-0 flex-1" style={{ paddingBottom: footer || size === 'auto' ? 0 : 'env(safe-area-inset-bottom)' }}>
          {children}
        </div>
        {footer && <div className="shrink-0 pb-safe">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Capsule bar button for sheet and nav headers. `bold` = prominent (accent-filled) confirm action. */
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
  const look = bold
    ? tone === 'danger'
      ? 'bg-danger text-white'
      : 'bg-accent text-on-accent'
    : tone === 'danger'
      ? 'glass-flat text-danger'
      : 'glass-flat text-text';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`pressable h-11 min-w-11 rounded-full px-4 text-[16px] font-semibold disabled:opacity-35 ${look}`}
    >
      {children}
    </button>
  );
}
