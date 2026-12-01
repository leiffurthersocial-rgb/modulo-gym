import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div className="animate-rise-in flex flex-col items-center px-8 py-14 text-center">
      <div className="animate-pop-in mb-5 grid size-20 place-items-center rounded-[24px] bg-accent-soft text-accent-ink">
        <Icon name={icon} size={38} strokeWidth={2.1} />
      </div>
      <h2 className="text-[22px] font-bold tracking-tight">{title}</h2>
      {message && <p className="mt-1.5 max-w-sm text-[15px] leading-snug text-text-2">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
