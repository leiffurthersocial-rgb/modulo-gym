import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import type { ID, SetType, Workout, WorkoutExercise, WorkoutSet } from '@/domain/types';
import { newSet } from '@/domain/session';
import { displayWeight, fromDisplay } from '@/domain/units';
import { useWorkouts } from '@/stores/workouts';
import { useExercises } from '@/stores/exercises';
import { useSettings } from '@/stores/settings';
import { newId } from '@/lib/id';
import { BarButton, Sheet } from '@/ui/Sheet';
import { ListSection } from '@/ui/List';
import { TextRow } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { PillSelect } from '@/ui/PillSelect';
import { toast, undoToast } from '@/ui/toast';
import { NumberField } from '@/features/workout/live/NumberField';
import { columnsFor } from '@/features/workout/live/columns';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';

const TYPE_OPTIONS: { value: SetType; label: string }[] = [
  { value: 'warmup', label: 'W' },
  { value: 'working', label: '•' },
  { value: 'failure', label: 'F' },
];

/** Edit a finished workout: name, time, duration, notes, exercises and sets. */
export function WorkoutEditor({ open, onClose, workout }: { open: boolean; onClose: () => void; workout: Workout }) {
  const replace = useWorkouts((s) => s.replace);
  const byId = useExercises((s) => s.byId);
  const settings = useSettings((s) => s.settings);
  const [draft, setDraft] = useState<Workout>(workout);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (open) setDraft(workout);
  }, [open, workout]);

  const durationMin = Math.round(((draft.endedAt ?? draft.startedAt) - draft.startedAt) / 60000);

  const mapEx = (weId: ID, fn: (we: WorkoutExercise) => WorkoutExercise) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((we) => (we.id === weId ? fn(we) : we)) }));
  const mapSet = (weId: ID, setId: ID, patch: Partial<WorkoutSet>) =>
    mapEx(weId, (we) => ({ ...we, sets: we.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }));

  const save = () => {
    const cleaned: Workout = {
      ...draft,
      name: draft.name.trim() || workout.name,
      exercises: draft.exercises.filter((we) => we.sets.length > 0),
    };
    replace(cleaned);
    toast('Workout updated');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} dismissible={draft === workout} title="Edit Workout" trailing={<BarButton onClick={save}>Save</BarButton>}>
      <div className="pt-4">
        <ListSection>
          <TextRow label="Workout name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          <label className="group flex min-h-[48px] items-center pl-4">
            <span className="flex min-h-[48px] flex-1 items-center gap-2 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
              <span className="flex-1 text-[17px]">Started</span>
              <input
                type="datetime-local"
                value={format(draft.startedAt, "yyyy-MM-dd'T'HH:mm")}
                onChange={(e) => {
                  const t = new Date(e.target.value).getTime();
                  if (Number.isFinite(t)) setDraft((d) => ({ ...d, startedAt: t, endedAt: t + ((d.endedAt ?? d.startedAt) - d.startedAt) }));
                }}
                className="bg-transparent text-right text-[17px] text-text-2 outline-none"
              />
            </span>
          </label>
          <div className="flex min-h-[48px] items-center gap-2 px-4">
            <span className="flex-1 text-[17px]">Duration (min)</span>
            <div className="w-24">
              <NumberField
                label="Duration in minutes"
                value={durationMin}
                integer
                max={1440}
                onChange={(m) => setDraft((d) => ({ ...d, endedAt: d.startedAt + (m ?? 0) * 60000 }))}
              />
            </div>
          </div>
        </ListSection>

        {draft.exercises.map((we, wi) => {
          const ex = byId[we.exerciseId];
          const cols = columnsFor(ex?.trackingType ?? 'weight_reps', settings.units, ex?.equipment === 'bodyweight');
          const isPin = cols.load === 'pin';
          return (
            <section key={we.id} className="mx-4 mb-5 rounded-[var(--radius-card)] bg-surface pb-2">
              <div className="flex items-center gap-2 py-1 pr-1 pl-4">
                <h3 className="flex-1 truncate text-[17px] font-semibold text-accent-ink">{ex?.name ?? 'Deleted exercise'}</h3>
                <button
                  type="button"
                  aria-label={`Remove ${ex?.name ?? 'exercise'}`}
                  className="pressable grid size-11 place-items-center text-text-2"
                  onClick={() => {
                    const removed = we;
                    setDraft((d) => ({ ...d, exercises: d.exercises.filter((x) => x.id !== we.id) }));
                    undoToast(`Removed ${ex?.name ?? 'exercise'}`, () =>
                      setDraft((d) => {
                        const list = [...d.exercises];
                        list.splice(wi, 0, removed);
                        return { ...d, exercises: list };
                      }),
                    );
                  }}
                >
                  <Icon name="trash" size={20} />
                </button>
              </div>
              {we.sets.map((s, si) => (
                <div key={s.id} className="flex items-center gap-1.5 px-2 py-1">
                  <PillSelect label={`Set ${si + 1} type`} value={s.type} options={TYPE_OPTIONS} onChange={(type) => mapSet(we.id, s.id, { type })} className="w-[58px] justify-center px-2" />
                  {cols.load !== null && (
                    <NumberField
                      label={`Set ${si + 1} ${cols.load}`}
                      value={s.weight === undefined ? undefined : isPin ? s.weight : displayWeight(s.weight, settings.units)}
                      onChange={(v) => mapSet(we.id, s.id, { weight: v === undefined ? undefined : isPin ? v : fromDisplay(v, settings.units) })}
                      placeholder={cols.load}
                    />
                  )}
                  {cols.count === 'reps' ? (
                    <NumberField label={`Set ${si + 1} reps`} value={s.reps} integer onChange={(reps) => mapSet(we.id, s.id, { reps })} placeholder="reps" />
                  ) : (
                    <NumberField label={`Set ${si + 1} seconds`} value={s.durationSec} integer onChange={(durationSec) => mapSet(we.id, s.id, { durationSec })} placeholder="sec" />
                  )}
                  <div className="w-14 shrink-0">
                    <NumberField label={`Set ${si + 1} RIR`} value={s.rir} integer max={10} onChange={(rir) => mapSet(we.id, s.id, { rir })} placeholder="RIR" />
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete set ${si + 1}`}
                    className="pressable grid size-11 shrink-0 place-items-center text-text-2"
                    onClick={() => mapEx(we.id, (x) => ({ ...x, sets: x.sets.filter((y) => y.id !== s.id) }))}
                  >
                    <Icon name="x" size={18} strokeWidth={2.5} />
                  </button>
                </div>
              ))}
              <div className="px-3 pt-1">
                <Button
                  size="sm"
                  variant="secondary"
                  icon="plus"
                  block
                  onClick={() =>
                    mapEx(we.id, (x) => {
                      const last = x.sets.at(-1);
                      return {
                        ...x,
                        sets: [...x.sets, newSet(last?.type === 'warmup' ? 'working' : (last?.type ?? 'working'), { weight: last?.weight, reps: last?.reps, durationSec: last?.durationSec, completed: true, completedAt: draft.startedAt })],
                      };
                    })
                  }
                >
                  Add set
                </Button>
              </div>
            </section>
          );
        })}

        <div className="px-4 pb-6">
          <Button block variant="tinted" icon="plus" onClick={() => setPicking(true)}>
            Add exercise
          </Button>
        </div>

        <ListSection header="Notes">
          <textarea
            value={draft.notes}
            onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
            rows={3}
            aria-label="Workout notes"
            className="block w-full resize-none bg-transparent px-4 py-3 text-[17px] text-text outline-none"
          />
        </ListSection>
      </div>

      <ExercisePicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(list) =>
          setDraft((d) => ({
            ...d,
            exercises: [
              ...d.exercises,
              ...list.map((e) => ({ id: newId(), exerciseId: e.id, notes: '', sets: [newSet('working', { completed: true, completedAt: d.startedAt })] })),
            ],
          }))
        }
      />
    </Sheet>
  );
}
