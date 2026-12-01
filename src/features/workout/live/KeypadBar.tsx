import { useEffect, useState } from 'react';
import { Icon } from '@/ui/icons';
import { focusNextSetInput, useKeypad } from './keypad';

/**
 * Floating bar that sits right above the on-screen keyboard while a set
 * input is focused: quick −/+ steps, Next and Done.
 */
export function KeypadBar() {
  const field = useKeypad((s) => s.field);
  const [top, setTop] = useState<number | null>(null);

  useEffect(() => {
    if (!field) return;
    const vv = window.visualViewport;
    const place = () => {
      const h = vv ? vv.height + vv.offsetTop : window.innerHeight;
      setTop(h);
    };
    place();
    vv?.addEventListener('resize', place);
    vv?.addEventListener('scroll', place);
    window.addEventListener('resize', place);
    return () => {
      vv?.removeEventListener('resize', place);
      vv?.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [field]);

  if (!field || top === null) return null;

  // Keep focus in the input: act on pointerdown and prevent the blur.
  const keep = (fn: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      fn();
    },
    onClick: (e: React.MouseEvent) => {
      // Keyboard activation (pointerdown doesn't fire)
      if (e.detail === 0) fn();
    },
  });

  const btn = 'pressable flex h-10 min-w-[64px] items-center justify-center gap-1 rounded-[10px] bg-surface-3 px-3 text-[16px] font-semibold tabular';
  return (
    <div
      role="toolbar"
      aria-label="Adjust value"
      className="chrome hairline-t px-safe fixed inset-x-0 z-[70] flex h-[52px] items-center gap-2 px-3"
      style={{ top: top - 52 }}
    >
      <button type="button" className={btn} aria-label={`Minus ${field.stepLabel}`} {...keep(() => field.adjust(-field.step))}>
        <Icon name="minus" size={16} strokeWidth={2.75} />
        {field.stepLabel}
      </button>
      <button type="button" className={btn} aria-label={`Plus ${field.stepLabel}`} {...keep(() => field.adjust(field.step))}>
        <Icon name="plus" size={16} strokeWidth={2.75} />
        {field.stepLabel}
      </button>
      <div className="flex-1" />
      <button
        type="button"
        className="pressable h-10 rounded-[10px] px-3 text-[16px] font-semibold text-accent-ink"
        {...keep(() => focusNextSetInput(document.activeElement as HTMLElement | null))}
      >
        Next
      </button>
      <button
        type="button"
        className="pressable h-10 rounded-[10px] bg-accent px-4 text-[16px] font-semibold text-on-accent"
        onPointerDown={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur();
          useKeypad.setState({ field: null });
        }}
      >
        Done
      </button>
    </div>
  );
}
