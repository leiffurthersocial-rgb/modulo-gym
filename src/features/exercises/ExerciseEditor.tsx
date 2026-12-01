import { useEffect, useState } from 'react';
import { EQUIPMENT, MUSCLES, TRACKING_TYPES, type Exercise, type Mechanic, type Muscle } from '@/domain/types';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, TRACKING_LABEL } from '@/domain/labels';
import { restOptions } from '@/domain/rest';
import { useExercises, type ExerciseDraft } from '@/stores/exercises';
import { BarButton, Sheet } from '@/ui/Sheet';
import { ListSection } from '@/ui/List';
import { Chip, SegmentedControl, SelectRow, TextRow } from '@/ui/Controls';
import { toast } from '@/ui/toast';

const empty: ExerciseDraft = {
  name: '',
  primaryMuscle: 'chest',
  secondaryMuscles: [],
  equipment: 'barbell',
  trackingType: 'weight_reps',
  mechanic: 'compound',
  defaultRestSeconds: undefined,
  notes: '',
};

function toDraft(e: Exercise): ExerciseDraft {
  const { name, primaryMuscle, secondaryMuscles, equipment, trackingType, mechanic, defaultRestSeconds, notes } = e;
  return { name, primaryMuscle, secondaryMuscles, equipment, trackingType, mechanic, defaultRestSeconds, notes };
}

/** Create (exercise undefined) or edit an exercise. */
export function ExerciseEditor({
  open,
  onClose,
  exercise,
  onCreated,
  initialName,
}: {
  open: boolean;
  onClose: () => void;
  exercise?: Exercise;
  onCreated?: (e: Exercise) => void;
  initialName?: string;
}) {
  const add = useExercises((s) => s.add);
  const update = useExercises((s) => s.update);
  const items = useExercises((s) => s.items);
  const [draft, setDraft] = useState<ExerciseDraft>(empty);

  useEffect(() => {
    if (open) setDraft(exercise ? toDraft(exercise) : { ...empty, name: initialName ?? '' });
  }, [open, exercise, initialName]);

  const set = <K extends keyof ExerciseDraft>(k: K, v: ExerciseDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const name = draft.name.trim();
  const duplicate = items.some((e) => e.id !== exercise?.id && e.name.toLowerCase() === name.toLowerCase());

  const save = () => {
    if (!name) return;
    if (exercise) {
      update(exercise.id, { ...draft, name });
      toast('Exercise saved');
    } else {
      const created = add({ ...draft, name });
      onCreated?.(created);
      toast(`Added “${created.name}”`);
    }
    onClose();
  };

  const toggleSecondary = (m: Muscle) =>
    set('secondaryMuscles', draft.secondaryMuscles.includes(m) ? draft.secondaryMuscles.filter((x) => x !== m) : [...draft.secondaryMuscles, m]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={exercise ? 'Edit Exercise' : 'New Exercise'}
      trailing={
        <BarButton onClick={save} disabled={!name}>
          Save
        </BarButton>
      }
    >
      <div className="pt-4">
        <ListSection footer={duplicate ? 'An exercise with this name already exists.' : undefined}>
          <TextRow
            label="Name"
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={80}
          />
        </ListSection>

        <ListSection header="Muscles">
          <SelectRow
            title="Primary"
            value={draft.primaryMuscle}
            options={MUSCLES.map((m) => ({ value: m, label: MUSCLE_LABEL[m] }))}
            onChange={(v) => {
              setDraft((d) => ({ ...d, primaryMuscle: v, secondaryMuscles: d.secondaryMuscles.filter((x) => x !== v) }));
            }}
          />
        </ListSection>
        <div className="-mt-5 mb-7">
          <p className="px-8 pb-1 text-[13px] text-text-2">Secondary (counts as ½ set each in weekly volume)</p>
          <div className="flex flex-wrap gap-2 px-4">
            {MUSCLES.filter((m) => m !== draft.primaryMuscle).map((m) => (
              <Chip key={m} selected={draft.secondaryMuscles.includes(m)} onClick={() => toggleSecondary(m)}>
                {MUSCLE_LABEL[m]}
              </Chip>
            ))}
          </div>
        </div>

        <ListSection header="Type">
          <SelectRow
            title="Equipment"
            value={draft.equipment}
            options={EQUIPMENT.map((e) => ({ value: e, label: EQUIPMENT_LABEL[e] }))}
            onChange={(v) => set('equipment', v)}
          />
          <SelectRow
            title="Tracking"
            value={draft.trackingType}
            options={TRACKING_TYPES.map((t) => ({ value: t, label: TRACKING_LABEL[t] }))}
            onChange={(v) => set('trackingType', v)}
            display={TRACKING_LABEL[draft.trackingType].split(' (')[0]}
          />
          <div className="flex min-h-[52px] items-center gap-3 px-4">
            <span className="text-[17px]">Mechanic</span>
            <div className="ml-auto w-52">
              <SegmentedControl<Mechanic>
                label="Mechanic"
                value={draft.mechanic}
                onChange={(v) => set('mechanic', v)}
                options={[
                  { value: 'compound', label: 'Compound' },
                  { value: 'isolation', label: 'Isolation' },
                ]}
              />
            </div>
          </div>
        </ListSection>

        <ListSection header="Rest" footer="A routine can still override this per exercise.">
          <SelectRow
            title="Default rest"
            value={draft.defaultRestSeconds ?? -1}
            options={restOptions('Use app default')}
            onChange={(v) => set('defaultRestSeconds', v < 0 ? undefined : v)}
          />
        </ListSection>

        <ListSection header="Notes">
          <textarea
            value={draft.notes}
            onChange={(e) => set('notes', e.target.value)}
            rows={4}
            placeholder="Setup, cues, seat height…"
            aria-label="Notes"
            className="block w-full resize-none bg-transparent px-4 py-3 text-[17px] text-text outline-none placeholder:text-text-3"
          />
        </ListSection>
      </div>
    </Sheet>
  );
}
