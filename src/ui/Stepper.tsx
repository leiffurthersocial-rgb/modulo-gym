import { Icon } from './icons';

/** Compact −/value/+ control with 44pt targets. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  label,
  format = (v: number) => String(v),
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  format?: (v: number) => string;
}) {
  const btn = 'pressable grid size-11 place-items-center rounded-[10px] bg-surface-2 text-text disabled:opacity-30';
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" className={btn} aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Icon name="minus" size={18} strokeWidth={2.5} />
      </button>
      <output aria-live="polite" className="min-w-[2.75rem] text-center text-[17px] font-semibold tabular">
        {format(value)}
      </output>
      <button type="button" className={btn} aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <Icon name="plus" size={18} strokeWidth={2.5} />
      </button>
    </div>
  );
}
