import { useNavigate } from 'react-router-dom';
import { Icon } from './icons';

/** Round glass back button (chevron only, labelled for VoiceOver). */
export function BackButton({ label = 'Back', to }: { label?: string; to?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => (to ? navigate(to) : navigate(-1))}
      aria-label={`Back to ${label}`}
      title={label}
      className="glass-flat pressable grid size-11 shrink-0 place-items-center rounded-full text-text"
    >
      <Icon name="chevronLeft" size={22} strokeWidth={2.6} className="-ml-0.5" />
    </button>
  );
}
