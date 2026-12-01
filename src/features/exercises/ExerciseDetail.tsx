import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { Page } from '@/ui/Page';
import { BackButton } from '@/ui/BackButton';
import { BarButton } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { useExercises } from '@/stores/exercises';
import { useWorkouts } from '@/stores/workouts';
import { useSettings } from '@/stores/settings';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, TRACKING_LABEL } from '@/domain/labels';
import { formatRest, resolveRest } from '@/domain/rest';
import { exerciseHistory } from '@/domain/history';
import { formatSet } from '@/domain/format';
import { undoToast } from '@/ui/toast';
import { ExerciseEditor } from './ExerciseEditor';
import { RepMaxTable } from './RepMaxTable';

export default function ExerciseDetail() {
  const { id = '' } = useParams();
  const exercise = useExercises((s) => s.byId[id]);
  const setArchived = useExercises((s) => s.setArchived);
  const workouts = useWorkouts((s) => s.items);
  const settings = useSettings((s) => s.settings);
  const [editing, setEditing] = useState(false);
  const history = useMemo(() => exerciseHistory(workouts, id, 20), [workouts, id]);

  if (!exercise) return <Navigate to="/exercises" replace />;

  const rest = resolveRest(undefined, exercise, settings);
  const toggleArchive = () => {
    const next = !exercise.archived;
    setArchived(exercise.id, next);
    if (next) undoToast(`Archived “${exercise.name}”`, () => setArchived(exercise.id, false));
  };

  return (
    <div className="animate-push h-full">
      <Page
        title={exercise.name}
        leading={<BackButton label="Exercises" to="/exercises" />}
        trailing={
          <BarButton onClick={() => setEditing(true)} bold={false}>
            Edit
          </BarButton>
        }
      >
        <div className="mb-6 flex flex-wrap gap-1.5 px-4">
          <span className="rounded-full bg-accent px-3 py-1 text-[13px] font-semibold text-on-accent">
            {MUSCLE_LABEL[exercise.primaryMuscle]}
          </span>
          {exercise.secondaryMuscles.map((m) => (
            <span key={m} className="rounded-full bg-surface-2 px-3 py-1 text-[13px] font-medium text-text-2">
              {MUSCLE_LABEL[m]}
            </span>
          ))}
        </div>

        <ListSection>
          <ListRow title="Equipment" detail={EQUIPMENT_LABEL[exercise.equipment]} />
          <ListRow title="Tracking" detail={TRACKING_LABEL[exercise.trackingType].split(' (')[0]} />
          <ListRow title="Mechanic" detail={exercise.mechanic === 'compound' ? 'Compound' : 'Isolation'} />
          <ListRow
            title="Rest"
            detail={`${formatRest(rest.seconds)}${rest.source === 'exercise' ? '' : ' (default)'}`}
          />
        </ListSection>

        {exercise.notes && (
          <ListSection header="Notes">
            <p className="px-4 py-3 text-[17px] whitespace-pre-wrap">{exercise.notes}</p>
          </ListSection>
        )}

        <RepMaxTable exercise={exercise} workouts={workouts} units={settings.units} />

        <ListSection header="History" footer={history.length ? undefined : 'Your sets for this exercise will appear here.'}>
          {history.length ? (
            history.map((h) => (
              <div key={h.workoutId} className="group pl-4">
                <div className="py-3 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[15px] font-semibold">{format(h.date, 'EEE d MMM yyyy')}</span>
                    <span className="truncate text-[13px] text-text-2">{h.workoutName}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[15px] text-text-2 tabular">
                    {h.sets.map((s) => (
                      <span key={s.id} className={s.type === 'warmup' ? 'opacity-60' : ''}>
                        {formatSet(s, exercise.trackingType, settings.units)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="px-4 py-3 text-[15px] text-text-2">No sets logged yet</div>
          )}
        </ListSection>

        <ListSection>
          <ListRow
            title={exercise.archived ? 'Restore exercise' : 'Archive exercise'}
            destructive={!exercise.archived}
            onClick={toggleArchive}
          />
        </ListSection>
      </Page>
      <ExerciseEditor open={editing} onClose={() => setEditing(false)} exercise={exercise} />
    </div>
  );
}
