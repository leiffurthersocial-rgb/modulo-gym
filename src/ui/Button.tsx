import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './icons';

type Variant = 'primary' | 'secondary' | 'plain' | 'danger' | 'tinted';
type Size = 'lg' | 'md' | 'sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  block?: boolean;
  children?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent font-semibold',
  secondary: 'bg-surface-2 text-text font-semibold',
  tinted: 'bg-accent-soft text-accent-ink font-semibold',
  plain: 'bg-transparent text-accent-ink font-medium',
  danger: 'bg-danger-soft text-danger font-semibold',
};

const sizes: Record<Size, string> = {
  lg: 'min-h-[52px] px-5 text-[17px] rounded-[14px] gap-2',
  md: 'min-h-[44px] px-4 text-[16px] rounded-[12px] gap-1.5',
  sm: 'min-h-[44px] px-3 text-[15px] rounded-[10px] gap-1',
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
      className={`pressable inline-flex items-center justify-center select-none disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 22 : 20} strokeWidth={2.25} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
  tone?: 'accent' | 'default' | 'danger';
  filled?: boolean;
}

/** 44×44 minimum touch target, icon-only. */
export function IconButton({ icon, label, tone = 'accent', filled, className = '', type = 'button', ...rest }: IconButtonProps) {
  const color = tone === 'accent' ? 'text-accent-ink' : tone === 'danger' ? 'text-danger' : 'text-text';
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`pressable grid size-11 shrink-0 place-items-center rounded-full ${color} ${filled ? 'bg-surface-2' : ''} ${className}`}
      {...rest}
    >
      <Icon name={icon} size={22} strokeWidth={2.25} />
    </button>
  );
}
