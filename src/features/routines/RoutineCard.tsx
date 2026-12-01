import type { Routine } from '@/domain/types';
import { useExercises } from '@/stores/exercises';
import { relativeDay } from '@/lib/dates';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';

export function useExerciseNames(routine: Routine) {
  const byId = useExercises((s) => s.byId);
  return routine.exercises.map((e) => byId[e.exerciseId]?.name).filter(Boolean).join(', ');
}

/** A session (routine) card with Start. */
export function RoutineCard({
  routine,
  lastDone,
  isNext,
  onOpen,
  onStart,
}: {
  routine: Routine;
  lastDone?: number;
  isNext?: boolean;
  onOpen: () => void;
  onStart: () => void;
}) {
  const names = useExerciseNames(routine);
  return (
    <div className="card flex flex-col">
      <button type="button" onClick={onOpen} className="row-pressable flex-1 rounded-t-[var(--radius-card)] px-5 pt-4 pb-2 text-left">
        <div className="flex items-center gap-2">
          <span className="truncate text-[17px] font-semibold">{routine.name}</span>
          {isNext && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-px text-[11px] font-bold text-accent-ink">NEXT</span>}
          <Icon name="chevronRight" size={16} strokeWidth={2.5} className="ml-auto shrink-0 text-text-3" />
        </div>
        <p className="mt-1 line-clamp-2 text-[14px] text-text-2">{names || 'No exercises yet'}</p>
      </button>
      <div className="flex items-center justify-between gap-2 px-5 pb-4">
        <span className="text-[13px] text-text-2">{lastDone ? relativeDay(lastDone) : 'Never done'}</span>
        <Button size="sm" variant="tinted" icon="play" onClick={onStart} disabled={!routine.exercises.length}>
          Start
        </Button>
      </div>
    </div>
  );
}
