import { create } from 'zustand';
import type { ID, RestTimer } from '@/domain/types';

interface RestTimerState {
  timer: RestTimer | null;
  /** UI: big panel visible (vs. only the slim progress bar). */
  expanded: boolean;
}

/**
 * Timestamp-based rest timer: only `startedAt`/`endsAt` are stored, so the
 * remaining time is always correct after backgrounding, screen lock or a reload.
 */
export const useRestTimer = create<RestTimerState>(() => ({ timer: null, expanded: true }));

export const restTimerActions = {
  start(seconds: number, workoutExerciseId?: ID, now = Date.now()) {
    if (seconds <= 0) return;
    useRestTimer.setState({
      timer: { startedAt: now, endsAt: now + seconds * 1000, durationSec: seconds, workoutExerciseId },
      expanded: true,
    });
  },
  /** ±seconds; extends the total so the progress bar stays proportional. */
  adjust(deltaSec: number, now = Date.now()) {
    const t = useRestTimer.getState().timer;
    if (!t || t.dismissed) return;
    const endsAt = Math.max(now, t.endsAt + deltaSec * 1000);
    useRestTimer.setState({
      timer: { ...t, endsAt, durationSec: Math.max(1, Math.round((endsAt - t.startedAt) / 1000)) },
    });
  },
  skip() {
    useRestTimer.setState({ timer: null });
  },
  markDone() {
    const t = useRestTimer.getState().timer;
    if (t && !t.dismissed) useRestTimer.setState({ timer: { ...t, dismissed: true } });
  },
  setExpanded(expanded: boolean) {
    useRestTimer.setState({ expanded });
  },
};

export const remainingMs = (t: RestTimer, now = Date.now()) => Math.max(0, t.endsAt - now);
