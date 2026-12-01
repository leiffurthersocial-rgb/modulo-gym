import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Icon } from './icons';

export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="relative px-4 pb-2.5">
      <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-7.5 -translate-y-[calc(50%+4px)] text-text-2" />
      <input
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoFocus={autoFocus}
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-[var(--radius-field)] bg-surface-2 pr-9 pl-9 text-[17px] text-text outline-none placeholder:text-text-2 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="absolute top-0 right-5 grid h-11 w-10 place-items-center text-text-2"
        >
          <span className="grid size-[18px] place-items-center rounded-full bg-text-3 text-surface">
            <Icon name="x" size={12} strokeWidth={3} />
          </span>
        </button>
      )}
    </div>
  );
}

export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`pressable min-h-[38px] shrink-0 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 ${
        selected ? 'bg-accent text-on-accent' : 'bg-surface text-text shadow-[var(--shadow-card)]'
      }`}
    >
      {children}
    </button>
  );
}

export function ChipRow({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-1.5">
      {children}
    </div>
  );
}

export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="radiogroup" aria-label={label} className="relative flex h-10 rounded-full bg-surface-2 p-[3px]">
      <div
        aria-hidden="true"
        className="absolute top-[3px] bottom-[3px] rounded-full bg-[var(--seg-thumb)] shadow-[0_2px_8px_rgb(0_0_0/0.12),0_0_0_0.5px_rgb(0_0_0/0.04)] transition-transform duration-500 ease-[var(--ease-spring)]"
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 flex-1 text-[14px] font-semibold transition-colors ${o.value === value ? 'text-text' : 'text-text-2'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  id?: string;
}) {
  return (
    <span className="relative inline-flex shrink-0">
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer absolute inset-0 z-10 m-0 cursor-default opacity-0"
      />
      <span
        aria-hidden="true"
        className="h-[31px] w-[51px] rounded-full bg-surface-3 transition-colors duration-200 peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent-ink"
      />
      <span
        aria-hidden="true"
        className={`absolute top-[2px] left-[2px] size-[27px] rounded-full bg-white shadow-md transition-transform duration-200 ease-[var(--ease-ios)] ${checked ? 'translate-x-5' : ''}`}
      />
    </span>
  );
}

/** A list row containing a switch; the whole row is tappable. */
export function SwitchRow({
  title,
  subtitle,
  checked,
  onChange,
}: {
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="group flex min-h-[52px] w-full items-center pl-4">
      <span className="flex min-h-[52px] flex-1 items-center gap-3 py-2 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
        <span className="min-w-0 flex-1">
          <span className="block text-[17px]">{title}</span>
          {subtitle && <span className="mt-0.5 block text-[13px] text-text-2">{subtitle}</span>}
        </span>
        <Switch id={id} checked={checked} onChange={onChange} label={title} />
      </span>
    </label>
  );
}

/** A list row with a native <select> overlay: on iOS this opens the system picker. */
export function SelectRow<T extends string | number>({
  title,
  value,
  options,
  onChange,
  display,
  ...rest
}: {
  title: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  display?: string;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'>) {
  const id = useId();
  const current = options.find((o) => o.value === value);
  return (
    <div className="group relative flex min-h-[52px] w-full items-center pl-4 has-[select:active]:bg-surface-2">
      <span className="flex min-h-[52px] flex-1 items-center gap-2 py-2.5 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
        <label htmlFor={id} className="flex-1 text-[17px]">
          {title}
        </label>
        <span className="text-[17px] text-text-2">{display ?? current?.label}</span>
        <Icon name="chevronDown" size={14} strokeWidth={2.5} className="text-text-3" />
      </span>
      <select
        id={id}
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          const opt = options.find((o) => String(o.value) === raw);
          if (opt) onChange(opt.value);
        }}
        className="absolute inset-0 h-full w-full cursor-default opacity-0"
        {...rest}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** A text input row inside a ListSection. */
export function TextRow({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="group flex min-h-[52px] items-center pl-4">
      <div className="flex min-h-[52px] flex-1 items-center pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
        <input
          aria-label={label}
          placeholder={label}
          className="h-12 w-full bg-transparent text-[17px] text-text outline-none placeholder:text-text-3"
          {...props}
        />
      </div>
    </div>
  );
}
