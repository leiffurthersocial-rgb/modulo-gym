import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './icons';

type Variant = 'primary' | 'secondary' | 'plain' | 'danger' | 'tinted' | 'glass';
type Size = 'lg' | 'md' | 'sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  block?: boolean;
  children?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-accent-grad text-on-accent font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_8px_20px_-8px_rgb(217_58_16/0.65)]',
  secondary: 'bg-surface-2 text-text font-semibold',
  tinted: 'bg-accent-soft text-accent-ink font-semibold',
  plain: 'bg-transparent text-accent-ink font-semibold',
  danger: 'bg-danger-soft text-danger font-semibold',
  glass: 'glass-flat text-text font-semibold',
};

/** Capsule buttons, Apple-style. */
const sizes: Record<Size, string> = {
  lg: 'min-h-[54px] px-6 text-[17px] gap-2',
  md: 'min-h-[46px] px-5 text-[16px] gap-1.5',
  sm: 'min-h-[44px] px-4 text-[15px] gap-1',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  block,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`pressable inline-flex items-center justify-center rounded-full select-none disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 21 : 19} strokeWidth={2.4} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
  tone?: 'accent' | 'default' | 'danger';
  /** Glass circle (nav bars). Default true. */
  glass?: boolean;
  /** Solid accent circle for the primary action. */
  prominent?: boolean;
}

/** Round 44×44 icon button: a glass circle in bars, like modern iOS. */
export function IconButton({ icon, label, tone = 'default', glass = true, prominent, className = '', type = 'button', ...rest }: IconButtonProps) {
  const color = prominent ? 'bg-accent text-on-accent' : tone === 'accent' ? 'text-accent-ink' : tone === 'danger' ? 'text-danger' : 'text-text';
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`pressable grid size-11 shrink-0 place-items-center rounded-full ${!prominent && glass ? 'glass-flat' : ''} ${color} ${className}`}
      {...rest}
    >
      <Icon name={icon} size={21} strokeWidth={2.4} />
    </button>
  );
}
