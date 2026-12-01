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

export function WorkoutCard({ w, byId, units, prCount, onClick, programName }: { w: Workout; byId: Record<ID, Exercise>; units: Units; prCount: number; onClick: () => void; programName?: string }) {
  const st = workoutStats(w, byId);
  const stats = [
    { label: 'Time', value: formatDurationWords(st.durationSec) },
    { label: 'Volume', value: st.volume > 0 ? formatVolume(st.volume, units) : '–' },
    { label: 'Sets', value: String(st.sets) },
  ];
  return (
    <button type="button" onClick={onClick} className="card pressable block w-full p-5 text-left">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-grad text-on-accent">
          <Icon name="dumbbell" size={20} strokeWidth={2.4} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[18px] leading-tight font-bold tracking-tight">{w.name}</div>
          <div className="truncate text-[13px] text-text-2">
            {format(w.startedAt, "EEEE d MMM 'at' HH:mm")}
            {programName ? ` · ${programName}` : ''}
          </div>
        </div>
        <Icon name="chevronRight" size={16} strokeWidth={2.5} className="shrink-0 text-text-3" />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {stats.map((x) => (
          <div key={x.label}>
            <dt className="text-[12px] font-medium text-text-2">{x.label}</dt>
            <dd className="font-rounded text-[21px] leading-tight font-semibold tabular">{x.value}</dd>
          </div>
        ))}
      </dl>
      {prCount > 0 && (
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[13px] font-semibold text-accent-ink">
          <Icon name="trophy" size={14} strokeWidth={2.5} />
          {prCount} personal record{prCount === 1 ? '' : 's'}
        </div>
      )}
      <ul className="mt-3 space-y-1 border-t-[0.5px] border-separator pt-3 text-[14px]">
        {w.exercises.slice(0, 4).map((we) => (
          <li key={we.id} className="flex gap-2 truncate">
            <span className="w-7 shrink-0 text-text-2 tabular">{we.sets.filter((x) => x.completed).length}×</span>
            <span className="truncate">{byId[we.exerciseId]?.name ?? 'Deleted exercise'}</span>
          </li>
        ))}
        {w.exercises.length > 4 && <li className="pl-9 text-text-2">+{w.exercises.length - 4} more</li>}
      </ul>
    </button>
  );
}
