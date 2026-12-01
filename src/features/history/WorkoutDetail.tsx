import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { useWorkouts } from '@/stores/workouts';
import { useExercises } from '@/stores/exercises';
import { useSettings } from '@/stores/settings';
import { formatSet } from '@/domain/format';
import { setE1rm } from '@/domain/e1rm';
import { PR_LABEL } from '@/domain/prs';
import { displayWeight, formatDurationWords, formatNumber, formatVolume } from '@/domain/units';
import { Page } from '@/ui/Page';
import { BackButton } from '@/ui/BackButton';
import { BarButton, Sheet } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';
import { workoutStats } from './WorkoutCard';
import { usePrIndex } from './usePrIndex';
import { WorkoutEditor } from './WorkoutEditor';

export default function WorkoutDetail() {
  const { id = '' } = useParams();
  const workout = useWorkouts((s) => s.items.find((w) => w.id === id));
  const remove = useWorkouts((s) => s.remove);
  const byId = useExercises((s) => s.byId);
  const units = useSettings((s) => s.settings.units);
  const { byWorkout } = usePrIndex();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!workout) return <Navigate to="/history" replace />;
  const st = workoutStats(workout, byId);
  const prs = byWorkout.get(workout.id) ?? [];

  const stats = [
    { label: 'Duration', value: formatDurationWords(st.durationSec) },
    { label: 'Sets', value: String(st.sets) },
    { label: 'Volume', value: st.volume > 0 ? formatVolume(st.volume, units) : '–' },
    { label: 'PRs', value: String(prs.length) },
  ];

  return (
    <div className="animate-push h-full">
      <Page
        title={workout.name}
        leading={<BackButton label="History" to="/history" />}
        trailing={
          <BarButton bold={false} onClick={() => setEditing(true)}>
            Edit
          </BarButton>
        }
      >
        <p className="-mt-1 mb-4 px-4 text-[15px] text-text-2">{format(workout.startedAt, "EEEE d MMMM yyyy 'at' HH:mm")}</p>
        <div className="mb-6 grid grid-cols-4 gap-2 px-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-[18px] bg-surface px-1 py-3 text-center">
              <div className="font-rounded text-[19px] font-semibold tabular">{s.value}</div>
              <div className="mt-0.5 text-[12px] text-text-2">{s.label}</div>
            </div>
          ))}
        </div>

        {workout.notes && (
          <ListSection header="Notes">
            <p className="px-4 py-3 text-[16px] whitespace-pre-wrap">{workout.notes}</p>
          </ListSection>
        )}

        {workout.exercises.map((we) => {
          const ex = byId[we.exerciseId];
          let n = 0;
          return (
            <ListSection
              key={we.id}
              header={
                <button type="button" className="font-semibold text-accent-ink normal-case" onClick={() => ex && navigate(`/exercises/${ex.id}`)}>
                  {ex?.name ?? 'Deleted exercise'}
                </button>
              }
              footer={we.notes || undefined}
            >
              {we.sets.map((s) => {
                if (s.type !== 'warmup') n++;
                const setPrs = prs.filter((p) => p.set.id === s.id);
                const e1 = ex ? setE1rm(s, ex.trackingType) : 0;
                return (
                  <div key={s.id} className="group flex items-center gap-3 pl-4">
                    <span className={`w-6 text-center text-[15px] font-bold tabular ${s.type === 'warmup' ? 'text-warning' : s.type === 'failure' ? 'text-danger' : ''}`}>
                      {s.type === 'warmup' ? 'W' : s.type === 'failure' ? 'F' : n}
                    </span>
                    <div className="min-h-[46px] flex-1 py-2.5 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
                      <div className="flex items-baseline gap-2">
                        <span className="flex-1 text-[16px] tabular">
                          {ex ? formatSet(s, ex.trackingType, units) : '–'}
                          {s.rir !== undefined && <span className="text-text-2"> · RIR {s.rir}</span>}
                        </span>
                        {e1 > 0 && (
                          <span className="text-[13px] text-text-2 tabular">
                            e1RM {ex?.trackingType === 'pin_reps' ? formatNumber(e1, 1) : `${formatNumber(displayWeight(e1, units), 1)} ${units}`}
                          </span>
                        )}
                      </div>
                      {setPrs.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {setPrs.map((p) => (
                            <span key={p.kind} className="flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-px text-[11px] font-bold text-on-accent">
                              <Icon name="trophy" size={11} strokeWidth={2.75} />
                              {PR_LABEL[p.kind]} PR
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </ListSection>
          );
        })}

        <ListSection>
          <ListRow title="Delete workout" destructive onClick={() => setConfirmDelete(true)} />
        </ListSection>
      </Page>

      <WorkoutEditor open={editing} onClose={() => setEditing(false)} workout={workout} />

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} size="auto" leading={null}>
        <div className="px-4 pt-2 pb-4 text-center">
          <h2 className="text-[20px] font-bold">Delete “{workout.name}”?</h2>
          <p className="mt-1 text-[15px] text-text-2">This removes the workout and its sets from your history and stats. This can’t be undone.</p>
          <Button
            size="lg"
            block
            className="mt-5 !bg-danger !text-white"
            onClick={() => {
              remove(workout.id);
              setConfirmDelete(false);
              navigate('/history', { replace: true });
              toast('Workout deleted');
            }}
          >
            Delete workout
          </Button>
          <Button size="lg" block variant="plain" className="mt-1" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
