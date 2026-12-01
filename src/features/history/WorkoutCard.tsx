import { format } from 'date-fns';
import type { ID, Exercise, Units, Workout } from '@/domain/types';
import { isCountedSet, setVolume } from '@/domain/e1rm';
import { formatDurationWords, formatVolume } from '@/domain/units';
import { Icon } from '@/ui/icons';

export function workoutStats(w: Workout, byId: Record<ID, Exercise>) {
  let sets = 0;
  let volume = 0;
  for (const we of w.exercises) {
    const ex = byId[we.exerciseId];
    for (const s of we.sets) {
      if (!isCountedSet(s)) continue;
      sets++;
      if (ex) volume += setVolume(s, ex.trackingType);
    }
  }
  const durationSec = w.endedAt ? (w.endedAt - w.startedAt) / 1000 : 0;
  return { sets, volume, durationSec };
}

export function WorkoutCard({ w, byId, units, prCount, onClick }: { w: Workout; byId: Record<ID, Exercise>; units: Units; prCount: number; onClick: () => void }) {
  const st = workoutStats(w, byId);
  return (
    <button type="button" onClick={onClick} className="pressable block w-full rounded-[var(--radius-card)] bg-surface p-4 text-left">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{w.name}</div>
          <div className="text-[13px] text-text-2">{format(w.startedAt, 'EEEE d MMM · HH:mm')}</div>
        </div>
        {prCount > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[12px] font-bold text-on-accent">
            <Icon name="trophy" size={12} strokeWidth={2.75} />
            {prCount}
          </span>
        )}
        <Icon name="chevronRight" size={16} strokeWidth={2.5} className="mt-1 shrink-0 text-text-3" />
      </div>
      <div className="mt-2.5 flex gap-4 text-[14px] text-text-2 tabular">
        <span className="flex items-center gap-1">
          <Icon name="clock" size={14} /> {formatDurationWords(st.durationSec)}
        </span>
        <span>{st.sets} sets</span>
        {st.volume > 0 && <span>{formatVolume(st.volume, units)}</span>}
      </div>
      <ul className="mt-2.5 space-y-0.5 text-[14px]">
        {w.exercises.slice(0, 5).map((we) => (
          <li key={we.id} className="truncate">
            <span className="text-text-2 tabular">{we.sets.filter((s) => s.completed).length} × </span>
            {byId[we.exerciseId]?.name ?? 'Deleted exercise'}
          </li>
        ))}
        {w.exercises.length > 5 && <li className="text-text-2">+{w.exercises.length - 5} more</li>}
      </ul>
    </button>
  );
}
