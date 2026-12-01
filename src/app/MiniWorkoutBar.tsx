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
        className="glass animate-pop-in pressable pointer-events-auto flex h-[54px] w-full max-w-[460px] items-center gap-3 rounded-full pr-5 pl-[7px] text-left"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-grad text-on-accent">
          <Icon name="dumbbell" size={20} strokeWidth={2.4} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{workout.name}</span>
          <span className="block text-[12px] font-medium text-text-2">{rest > 0 ? `Resting · ${formatDuration(Math.ceil(rest / 1000))} left` : 'Workout in progress'}</span>
        </span>
        <span className="font-rounded text-[18px] font-semibold tabular">{formatDuration((now - workout.startedAt) / 1000)}</span>
      </button>
    </div>
  );
}
