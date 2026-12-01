import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';

/** iOS inset-grouped section. */
export function ListSection({
  header,
  footer,
  children,
  className = '',
}: {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-4 mb-7 ${className}`}>
      {header && <h3 className="mb-1.5 px-4 text-[13px] font-normal tracking-wide text-text-2 uppercase">{header}</h3>}
      <div className="overflow-hidden rounded-[var(--radius-card)] bg-surface">{children}</div>
      {footer && <p className="mt-1.5 px-4 text-[13px] leading-snug text-text-2">{footer}</p>}
    </section>
  );
}

interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  detail?: ReactNode;
  icon?: IconName;
  iconTone?: 'accent' | 'danger' | 'muted';
  leading?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  destructive?: boolean;
  /** Render as a <label> so a nested control (switch/select) gets the tap. */
  as?: 'button' | 'label' | 'div';
  htmlFor?: string;
  className?: string;
}

export function ListRow({
  title,
  subtitle,
  detail,
  icon,
  iconTone = 'accent',
  leading,
  trailing,
  chevron,
  onClick,
  destructive,
  as,
  htmlFor,
  className = '',
}: ListRowProps) {
  const Tag = as ?? (onClick ? 'button' : 'div');
  const iconColor = iconTone === 'danger' ? 'bg-danger-soft text-danger' : iconTone === 'muted' ? 'bg-surface-2 text-text-2' : 'bg-accent-soft text-accent-ink';
  return (
    <Tag
      type={Tag === 'button' ? 'button' : undefined}
      onClick={onClick}
      htmlFor={Tag === 'label' ? htmlFor : undefined}
      className={`group relative flex min-h-[48px] w-full items-center gap-3 pl-4 text-left ${onClick || Tag === 'label' ? 'row-pressable' : ''} ${className}`}
    >
      {icon && (
        <span className={`grid size-[30px] shrink-0 place-items-center rounded-[8px] ${iconColor}`}>
          <Icon name={icon} size={18} strokeWidth={2.25} />
        </span>
      )}
      {leading}
      <span className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 py-2.5 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[17px] ${destructive ? 'text-danger' : ''}`}>{title}</span>
          {subtitle && <span className="mt-0.5 block truncate text-[13px] text-text-2">{subtitle}</span>}
        </span>
        {detail !== undefined && <span className="shrink-0 text-[17px] text-text-2 tabular">{detail}</span>}
        {trailing}
        {chevron && <Icon name="chevronRight" size={16} strokeWidth={2.5} className="shrink-0 text-text-3" />}
      </span>
    </Tag>
  );
}
