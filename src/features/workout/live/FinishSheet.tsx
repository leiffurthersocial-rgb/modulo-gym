import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Workout } from '@/domain/types';
import { summarize } from '@/domain/summary';
import { formatDurationWords, formatVolume } from '@/domain/units';
import { PR_LABEL } from '@/domain/prs';
import { finalizeWorkout, markAllDone, workoutActions } from '@/stores/activeWorkout';
import { SwitchRow } from '@/ui/Controls';
import { useExercises } from '@/stores/exercises';
import { useWorkouts } from '@/stores/workouts';
import { useSettings } from '@/stores/settings';
import { restTimerActions } from '@/stores/restTimer';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { ListSection } from '@/ui/List';
import { toast } from '@/ui/toast';
import { flushMirror, snapshotNow } from '@/app/safetyNet';

export function FinishSheet({ open, onClose, workout }: { open: boolean; onClose: () => void; workout: Workout }) {
  const byId = useExercises((s) => s.byId);
  const history = useWorkouts((s) => s.items);
  const addWorkout = useWorkouts((s) => s.add);
  const units = useSettings((s) => s.settings.units);
  const navigate = useNavigate();
  const checked = workout.exercises.reduce((n, we) => n + we.sets.filter((s) => s.completed).length, 0);
  const unchecked = workout.exercises.reduce((n, we) => n + we.sets.filter((s) => !s.completed).length, 0);
  const [includeUnchecked, setIncludeUnchecked] = useState(false);
  // Default on when nothing was ticked (e.g. you couldn't log this time).
  useEffect(() => {
    if (open) setIncludeUnchecked(checked === 0);
  }, [open]);
  // Recompute when opened so the duration is accurate.
  const summary = useMemo(
    () => (open ? summarize(includeUnchecked ? markAllDone(workout) : workout, byId, history, Date.now()) : null),
    [open, workout, byId, history, includeUnchecked],
  );

  if (!summary) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;

  const save = () => {
    const w = workoutActions.take();
    if (!w) return;
    const final = finalizeWorkout(w, Date.now(), includeUnchecked);
    addWorkout(final);
    restTimerActions.skip();
    onClose();
    navigate(`/history/${final.id}`, { replace: true });
    flushMirror();
    void snapshotNow('workout');
    toast(summary.prs.length ? `Workout saved · ${summary.prs.length} PR${summary.prs.length > 1 ? 's' : ''} 🎉` : 'Workout saved');
  };

  const stats = [
    { label: 'Duration', value: formatDurationWords(summary.durationSec) },
    { label: 'Sets', value: String(summary.completedSets) },
    { label: 'Volume', value: formatVolume(summary.volumeKg, units) },
    { label: 'PRs', value: String(summary.prs.reduce((n, p) => n + p.kinds.length, 0)) },
  ];

  return (
    <Sheet open={open} onClose={onClose} title="Finish Workout" size="auto">
      <div className="px-4 pt-2 pb-4">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 grid size-16 place-items-center rounded-full bg-accent text-on-accent">
            <Icon name={summary.prs.length ? 'trophy' : 'check'} size={32} strokeWidth={2.5} />
          </div>
          <input
            value={workout.name}
            onChange={(e) => workoutActions.rename(e.target.value)}
            aria-label="Workout name"
            className="w-full bg-transparent text-center text-[24px] font-bold outline-none"
          />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-[18px] bg-surface px-1 py-3 text-center">
              <div className="font-rounded text-[17px] font-semibold whitespace-nowrap tabular">{s.value}</div>
              <div className="mt-0.5 text-[12px] text-text-2">{s.label}</div>
            </div>
          ))}
        </div>

        {summary.prs.length > 0 && (
          <div className="-mx-4 mt-5">
            <ListSection header="Personal records">
              {summary.prs.map((p) => (
                <div key={p.exerciseId} className="group flex items-center gap-3 pl-4">
                  <Icon name="trophy" size={18} className="shrink-0 text-accent-ink" />
                  <div className="flex flex-1 items-center justify-between gap-2 py-3 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
                    <span className="truncate text-[16px]">{byId[p.exerciseId]?.name}</span>
                    <span className="shrink-0 text-[13px] text-text-2">{p.kinds.map((k) => PR_LABEL[k]).join(' · ')}</span>
                  </div>
                </div>
              ))}
            </ListSection>
          </div>
        )}

        <div className="-mx-4 mt-5">
          <ListSection header="Notes">
            <textarea
              value={workout.notes}
              onChange={(e) => workoutActions.setNotes(e.target.value)}
              rows={2}
              placeholder="How did it feel?"
              aria-label="Workout notes"
              className="block w-full resize-none bg-transparent px-4 py-3 text-[17px] text-text outline-none placeholder:text-text-3"
            />
          </ListSection>
        </div>

        {unchecked > 0 && (
          <div className="-mx-4">
            <ListSection
              footer={
                includeUnchecked
                  ? 'Unchecked sets are saved as done. Any numbers you entered are kept, and empty ones show as “not logged”.'
                  : `${unchecked} unchecked set${unchecked > 1 ? 's' : ''} won’t be saved.`
              }
            >
              <SwitchRow title="Count unchecked sets as done" subtitle="For when you trained but couldn’t log" checked={includeUnchecked} onChange={setIncludeUnchecked} />
            </ListSection>
          </div>
        )}
        <Button size="lg" block onClick={save}>
          Save workout
        </Button>
        <Button size="lg" block variant="plain" className="mt-1" onClick={onClose}>
          Keep logging
        </Button>
      </div>
    </Sheet>
  );
}

export function DiscardSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Sheet open={open} onClose={onClose} size="auto" leading={null}>
      <div className="px-4 pt-2 pb-4 text-center">
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
          <Icon name="trash" size={28} />
        </div>
        <h2 className="text-[20px] font-bold">Discard this workout?</h2>
        <p className="mt-1 text-[15px] text-text-2">Every set logged in this workout will be deleted. This can’t be undone.</p>
        <Button
          size="lg"
          block
          className="mt-5 !bg-danger !text-white"
          onClick={() => {
            workoutActions.take();
            restTimerActions.skip();
            onClose();
            navigate('/workout', { replace: true });
            toast('Workout discarded');
          }}
        >
          Discard workout
        </Button>
        <Button size="lg" block variant="plain" className="mt-1" onClick={onClose}>
          Keep logging
        </Button>
      </div>
    </Sheet>
  );
}
