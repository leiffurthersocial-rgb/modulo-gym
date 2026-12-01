import { useEffect, useRef, useState, type ReactNode } from 'react';

const ACTION_W = 88;

/**
 * Swipe left to reveal "Delete"; a long swipe deletes immediately.
 * Vertical scrolling is left to the browser (touch-action: pan-y).
 */
export function SwipeRow({
  children,
  onDelete,
  deleteLabel = 'Delete',
  className = '',
}: {
  children: ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
  className?: string;
}) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const g = useRef<{ x: number; y: number; id: number; base: number; locked: boolean | null } | null>(null);

  // Close when tapping anywhere else.
  useEffect(() => {
    if (dx === 0) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setDx(0);
    };
    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, [dx]);

  const width = () => ref.current?.offsetWidth ?? 320;

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    g.current = { x: e.clientX, y: e.clientY, id: e.pointerId, base: dx, locked: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s || s.id !== e.pointerId) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (s.locked === null) {
      if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) {
        s.locked = true;
        setDragging(true);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        (document.activeElement as HTMLElement | null)?.blur?.();
      } else if (Math.abs(my) > 10) {
        s.locked = false;
        g.current = null;
        return;
      } else return;
    }
    if (s.locked) {
      const next = Math.min(0, Math.max(-width(), s.base + mx));
      setDx(next);
    }
  };
  const end = () => {
    const s = g.current;
    g.current = null;
    if (!s?.locked) return;
    setDragging(false);
    if (dx < -width() * 0.55) {
      setDx(-width());
      window.setTimeout(onDelete, 160);
    } else if (dx < -ACTION_W / 2) setDx(-ACTION_W);
    else setDx(0);
  };

  const transition = dragging ? 'none' : 'transform 260ms var(--ease-ios)';

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-y-0 right-0 flex justify-end bg-danger" style={{ width: Math.max(ACTION_W, -dx) }} aria-hidden={dx === 0}>
        <button
          type="button"
          tabIndex={dx === 0 ? -1 : 0}
          onClick={onDelete}
          className="h-full font-semibold text-white"
          style={{ width: Math.max(ACTION_W, -dx) }}
        >
          {deleteLabel}
        </button>
      </div>
      <div
        className="relative bg-surface"
        style={{ transform: `translate3d(${dx}px,0,0)`, transition, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {children}
      </div>
    </div>
  );
}
