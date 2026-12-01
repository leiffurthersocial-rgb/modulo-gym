import { useEffect, useMemo, useState } from 'react';
import type { Routine, RoutineExercise } from '@/domain/types';
import { MUSCLE_LABEL } from '@/domain/labels';
import { formatRest, resolveRest, restOptions } from '@/domain/rest';
import { routineExercise } from '@/domain/routines';
import { useExercises } from '@/stores/exercises';
import { useRoutines } from '@/stores/routines';
import { useSettings } from '@/stores/settings';
import { BarButton, Sheet } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { SelectRow, SwitchRow, TextRow } from '@/ui/Controls';
import { usePrograms } from '@/stores/programs';
import { Button } from '@/ui/Button';
import { Stepper } from '@/ui/Stepper';
import { PillSelect } from '@/ui/PillSelect';
import { SortableList } from '@/ui/SortableList';
import { Icon } from '@/ui/icons';
import { toast, undoToast } from '@/ui/toast';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';

interface Draft {
  name: string;
  notes: string;
  inRotation: boolean;
  programId?: string;
  exercises: RoutineExercise[];
}

const REP_OPTIONS = Array.from({ length: 50 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const RIR_OPTIONS = [{ value: -1, label: '—' }, ...[0, 1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }))];

export function RoutineEditor({
  open,
  onClose,
  routine,
  onSaved,
  defaultProgramId,
}: {
  open: boolean;
  onClose: () => void;
  /** Undefined → create a new routine. */
  routine?: Routine;
  onSaved?: (r: Routine) => void;
  /** Program for a new session (defaults to the active program). */
  defaultProgramId?: string;
}) {
  const programs = usePrograms((s) => s.items);
  const add = useRoutines((s) => s.add);
  const update = useRoutines((s) => s.update);
  const remove = useRoutines((s) => s.remove);
  const restore = useRoutines((s) => s.restore);
  const count = useRoutines((s) => s.items.length);
  const byId = useExercises((s) => s.byId);
  const settings = useSettings((s) => s.settings);
  const [draft, setDraft] = useState<Draft>({ name: '', notes: '', inRotation: true, exercises: [] });
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(
      routine
        ? { name: routine.name, notes: routine.notes, inRotation: routine.inRotation, exercises: routine.exercises, programId: routine.programId }
        : {
            name: `Session ${String.fromCharCode(65 + Math.min(count, 25))}`,
            notes: '',
            inRotation: true,
            exercises: [],
            programId: defaultProgramId ?? settings.activeProgramId,
          },
    );
  }, [open, routine, count, defaultProgramId]);

  const name = draft.name.trim();
  const dirty = useMemo(() => {
    if (!routine) return name.length > 0 || draft.exercises.length > 0;
    return (
      draft.name !== routine.name ||
      draft.notes !== routine.notes ||
      draft.inRotation !== routine.inRotation ||
      draft.programId !== routine.programId ||
      draft.exercises !== routine.exercises
    );
  }, [draft, routine, name]);

  const patchExercise = (id: string, p: Partial<RoutineExercise>) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === id ? { ...e, ...p } : e)) }));

  const removeExercise = (id: string) => {
    const index = draft.exercises.findIndex((e) => e.id === id);
    const item = draft.exercises[index];
    if (!item) return;
    setDraft((d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== id) }));
    undoToast(`Removed ${byId[item.exerciseId]?.name ?? 'exercise'}`, () =>
      setDraft((d) => {
        const list = [...d.exercises];
        list.splice(index, 0, item);
        return { ...d, exercises: list };
      }),
    );
  };

  const save = () => {
    if (!name) return;
    if (routine) {
      update(routine.id, { ...draft, name });
      onSaved?.({ ...routine, ...draft, name });
    } else {
      const created = add({ ...draft, name });
      onSaved?.(created);
      toast(`Created “${created.name}”`);
    }
    onClose();
  };

  const deleteRoutine = () => {
    if (!routine) return;
    const removed = remove(routine.id);
    onClose();
    if (removed) undoToast(`Deleted “${removed.name}”`, () => restore(removed));
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      dismissible={!dirty}
      title={routine ? 'Edit Session' : 'New Session'}
      trailing={
        <BarButton onClick={save} disabled={!name}>
          Save
        </BarButton>
      }
    >
      <div className="pt-4">
        <ListSection>
          <TextRow
            label="Session name"
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={60}
          />
          {programs.length > 0 && (
            <SelectRow
              title="Program"
              value={draft.programId ?? ''}
              options={[...programs.map((p) => ({ value: p.id, label: p.name })), { value: '', label: 'No program' }]}
              onChange={(v) => setDraft((d) => ({ ...d, programId: v || undefined }))}
            />
          )}
          <SwitchRow
            title="Include in “Start next”"
            subtitle="Rotates with the other sessions in its program"
            checked={draft.inRotation}
            onChange={(inRotation) => setDraft((d) => ({ ...d, inRotation }))}
          />
        </ListSection>

        <h3 className="mx-5 mb-2 text-[19px] leading-tight font-bold tracking-tight text-text">
          Exercises{draft.exercises.length ? ` · ${draft.exercises.length}` : ''}
        </h3>
        {draft.exercises.length === 0 && (
          <p className="mx-4 mb-3 card px-4 py-5 text-center text-[15px] text-text-2">
            Add the exercises for this session in the order you do them.
          </p>
        )}
        <SortableList
          items={draft.exercises}
          onReorder={(exercises) => setDraft((d) => ({ ...d, exercises }))}
          className="flex flex-col gap-3 px-4"
          renderItem={(re, handle) => {
            const ex = byId[re.exerciseId];
            const fallbackRest = resolveRest(undefined, ex, settings).seconds;
            return (
              <div className="card pb-3">
                <div className="flex items-center pr-1">
                  {handle}
                  <div className="min-w-0 flex-1 py-2">
                    <div className="truncate text-[17px] font-semibold">{ex?.name ?? 'Unknown exercise'}</div>
                    {ex && <div className="truncate text-[13px] text-text-2">{MUSCLE_LABEL[ex.primaryMuscle]}</div>}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${ex?.name ?? 'exercise'}`}
                    onClick={() => removeExercise(re.id)}
                    className="pressable grid size-11 place-items-center text-text-2"
                  >
                    <Icon name="x" size={20} strokeWidth={2.4} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 md:grid-cols-4">
                  <Field label="Sets">
                    <Stepper label="sets" value={re.targetSets} min={1} max={20} onChange={(targetSets) => patchExercise(re.id, { targetSets })} />
                  </Field>
                  <Field label="Reps">
                    <div className="flex items-center gap-1.5">
                      <PillSelect
                        label="Minimum reps"
                        value={re.repMin}
                        options={REP_OPTIONS}
                        onChange={(repMin) => patchExercise(re.id, { repMin, repMax: Math.max(repMin, re.repMax) })}
                      />
                      <span className="text-text-2">–</span>
                      <PillSelect
                        label="Maximum reps"
                        value={re.repMax}
                        options={REP_OPTIONS}
                        onChange={(repMax) => patchExercise(re.id, { repMax, repMin: Math.min(repMax, re.repMin) })}
                      />
                    </div>
                  </Field>
                  <Field label="Target RIR">
                    <PillSelect
                      label="Target reps in reserve"
                      value={re.targetRir ?? -1}
                      options={RIR_OPTIONS}
                      onChange={(v) => patchExercise(re.id, { targetRir: v < 0 ? undefined : v })}
                    />
                  </Field>
                  <Field label="Rest">
                    <PillSelect
                      label="Rest time"
                      value={re.restSeconds ?? -1}
                      options={restOptions(`Default (${formatRest(fallbackRest)})`)}
                      display={re.restSeconds === undefined ? `${formatRest(fallbackRest)}*` : formatRest(re.restSeconds)}
                      onChange={(v) => patchExercise(re.id, { restSeconds: v < 0 ? undefined : v })}
                    />
                  </Field>
                </div>
              </div>
            );
          }}
        />
        <p className="mx-8 mt-2 text-[13px] text-text-2">* Rest uses the exercise or app default unless you set it here.</p>
        <div className="px-4 pt-4 pb-8">
          <Button block variant="tinted" icon="plus" onClick={() => setPicking(true)}>
            Add exercises
          </Button>
        </div>

        <ListSection header="Notes">
          <textarea
            value={draft.notes}
            onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
            rows={3}
            placeholder="Optional"
            aria-label="Routine notes"
            className="block w-full resize-none bg-transparent px-4 py-3 text-[17px] text-text outline-none placeholder:text-text-3"
          />
        </ListSection>

        {routine && (
          <ListSection>
            <ListRow title="Delete session" destructive onClick={deleteRoutine} />
          </ListSection>
        )}
      </div>

      <ExercisePicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(list) =>
          setDraft((d) => ({
            ...d,
            exercises: [
              ...d.exercises,
              ...list.map((e) =>
                routineExercise(e.id, e.mechanic === 'isolation' ? { repMin: 10, repMax: 15 } : { repMin: 6, repMax: 10 }),
              ),
            ],
          }))
        }
      />
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-1 text-[12px] font-medium tracking-wide text-text-2 uppercase">{label}</div>
      {children}
    </div>
  );
}
