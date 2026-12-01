import { useEffect, useId, useRef, useState } from 'react';
import { formatNumber } from '@/domain/units';
import { useKeypad } from './keypad';

function parse(text: string): number | undefined {
  const t = text.replace(',', '.').trim();
  if (t === '' || t === '.' || t === '-') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

const fmt = (v: number | undefined, decimals: number) => (v === undefined ? '' : formatNumber(v, decimals));

/**
 * Numeric input tuned for logging sets: decimal/numeric keypad, selects its
 * contents on focus, accepts "," as decimal separator, and registers with the
 * floating ± keypad bar.
 */
export function NumberField({
  value,
  onChange,
  label,
  placeholder,
  step = 1,
  stepLabel,
  decimals = 2,
  integer = false,
  min = 0,
  max = 100000,
  className = '',
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  label: string;
  placeholder?: string;
  step?: number;
  stepLabel?: string;
  decimals?: number;
  integer?: boolean;
  min?: number;
  max?: number;
  className?: string;
}) {
  const id = useId();
  const [text, setText] = useState(() => fmt(value, decimals));
  const focused = useRef(false);
  const textRef = useRef(text);
  textRef.current = text;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!focused.current) setText(fmt(value, decimals));
  }, [value, decimals]);

  const commit = (t: string) => {
    setText(t);
    const n = parse(t);
    onChangeRef.current(n === undefined ? undefined : Math.min(max, Math.max(min, integer ? Math.round(n) : n)));
  };

  return (
    <input
      id={id}
      data-set-input
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      pattern={integer ? '[0-9]*' : undefined}
      enterKeyHint="next"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        const raw = e.target.value;
        if (!/^[0-9]*[.,]?[0-9]*$/.test(raw)) return;
        commit(raw);
      }}
      onFocus={(e) => {
        focused.current = true;
        const el = e.currentTarget;
        // iOS needs the selection after focus has settled.
        requestAnimationFrame(() => el.setSelectionRange(0, el.value.length));
        useKeypad.setState({
          field: {
            id,
            step,
            stepLabel: stepLabel ?? formatNumber(step),
            adjust: (delta) => {
              const base = parse(textRef.current) ?? 0;
              const next = Math.min(max, Math.max(min, Math.round((base + delta) * 1000) / 1000));
              commit(fmt(next, decimals));
            },
          },
        });
      }}
      onBlur={() => {
        focused.current = false;
        setText(fmt(value, decimals));
        // Defer so a tap on the keypad bar can keep the field registered.
        window.setTimeout(() => {
          const f = useKeypad.getState().field;
          if (f?.id === id && document.activeElement?.id !== id) useKeypad.setState({ field: null });
        }, 50);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-set-input]'));
          const i = inputs.indexOf(e.currentTarget);
          if (inputs[i + 1]) inputs[i + 1].focus();
          else e.currentTarget.blur();
        }
      }}
      className={`h-11 w-full min-w-0 rounded-[var(--radius-field)] bg-surface-2 px-1 text-center text-[17px] font-semibold text-text tabular outline-none placeholder:font-normal placeholder:text-text-3 focus:bg-surface-3 focus:ring-2 focus:ring-accent ${className}`}
    />
  );
}
