import { useId } from 'react';
import { Icon } from './icons';

/** Compact pill showing a value; tapping opens the native picker (wheel on iOS). */
export function PillSelect<T extends string | number>({
  value,
  options,
  onChange,
  label,
  display,
  className = '',
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  display?: string;
  className?: string;
}) {
  const id = useId();
  const current = options.find((o) => o.value === value);
  return (
    <span className={`relative inline-flex min-h-11 items-center gap-1 rounded-[var(--radius-field)] bg-surface-2 pr-2.5 pl-3 has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-accent-ink ${className}`}>
      <span className="text-[16px] font-semibold tabular">{display ?? current?.label ?? '—'}</span>
      <Icon name="chevronDown" size={13} strokeWidth={2.75} className="text-text-3" />
      <select
        id={id}
        aria-label={label}
        value={String(value)}
        onChange={(e) => {
          const opt = options.find((o) => String(o.value) === e.target.value);
          if (opt) onChange(opt.value);
        }}
        className="absolute inset-0 h-full w-full cursor-default opacity-0"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}
