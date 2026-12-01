import { useNavigate } from 'react-router-dom';
import { Icon } from './icons';

export function BackButton({ label = 'Back', to }: { label?: string; to?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => (to ? navigate(to) : navigate(-1))}
      className="pressable flex min-h-11 max-w-full min-w-0 items-center gap-0.5 pr-2 text-[17px] text-accent-ink"
    >
      <Icon name="chevronLeft" size={26} strokeWidth={2.4} className="-ml-1 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}
