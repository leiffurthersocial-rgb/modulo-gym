import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActiveWorkout } from '@/stores/activeWorkout';
import { remainingMs, useRestTimer } from '@/stores/restTimer';
import { formatDuration } from '@/domain/units';
import { useNow } from '@/lib/useNow';
import { Icon } from '@/ui/icons';

/** Floating "workout in progress" pill above the tab bar on other screens. */
export function MiniWorkoutBar() {
  const workout = useActiveWorkout((s) => s.workout);
  const timer = useRestTimer((s) => s.timer);
  const now = useNow(1000, Boolean(workout));
  const navigate = useNavigate();
  const visible = Boolean(workout);
  // Let scrolling pages reserve room for the bar.
  useEffect(() => {
    document.documentElement.style.setProperty('--mini-h', visible ? '64px' : '0px');
    return () => document.documentElement.style.setProperty('--mini-h', '0px');
  }, [visible]);
  if (!workout) return null;
  const rest = timer && !timer.dismissed ? remainingMs(timer, now) : 0;

  return (
    <div className="pointer-events-none absolute inset-x-0 z-30 flex justify-center px-3" style={{ bottom: 'calc(env(safe-area-inset-bottom) + var(--tabbar-h) + 8px)' }}>
      <button
        type="button"
        onClick={() => navigate('/live')}
        className="animate-rise-in pressable pointer-events-auto flex h-14 w-full max-w-[520px] items-center gap-3 rounded-[16px] bg-accent px-4 text-left text-on-accent shadow-xl shadow-black/40"
      >
        <Icon name="dumbbell" size={22} strokeWidth={2.4} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold">{workout.name}</span>
          <span className="block text-[12px] font-semibold opacity-70">{rest > 0 ? `Resting · ${formatDuration(Math.ceil(rest / 1000))} left` : 'Tap to resume'}</span>
        </span>
        <span className="text-[17px] font-bold tabular">{formatDuration((now - workout.startedAt) / 1000)}</span>
      </button>
    </div>
  );
}
