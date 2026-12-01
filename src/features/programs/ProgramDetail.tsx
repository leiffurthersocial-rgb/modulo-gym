import { lazy, Suspense, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import type { Routine } from '@/domain/types';
import { lastDoneByRoutine, nextRoutine } from '@/domain/routines';
import { usePrograms } from '@/stores/programs';
import { useRoutines } from '@/stores/routines';
import { useSettings } from '@/stores/settings';
import { useWorkouts } from '@/stores/workouts';
import { Page } from '@/ui/Page';
import { BackButton } from '@/ui/BackButton';
import { BarButton } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import { ListRow, ListSection } from '@/ui/List';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';
import { RoutineCard } from '@/features/routines/RoutineCard';
import { RoutineEditor } from '@/features/routines/LazyRoutineEditor';
import { startWorkout } from '@/features/workout/startWorkout';
import { ProgramEditor } from './ProgramEditor';
import { deleteProgram, setActiveProgram } from './programActions';

const RoutineReorderList = lazy(() => import('@/features/routines/RoutineReorderList'));

export default function ProgramDetail() {
  const { id = '' } = useParams();
  const program = usePrograms((s) => s.items.find((p) => p.id === id));
  const routines = useRoutines((s) => s.items);
  const workouts = useWorkouts((s) => s.items);
  const activeId = useSettings((s) => s.settings.activeProgramId);
  const navigate = useNavigate();
  const [editingProgram, setEditingProgram] = useState(false);
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const [reordering, setReordering] = useState(false);

  const sessions = useMemo(() => routines.filter((r) => r.programId === id), [routines, id]);
  const lastDone = useMemo(() => lastDoneByRoutine(workouts), [workouts]);
  const next = useMemo(() => nextRoutine(routines, workouts, id), [routines, workouts, id]);

  if (!program) return <Navigate to="/workout/programs" replace />;
  const isActive = program.id === activeId;

  const start = (r: Routine) => {
    if (!startWorkout(r)) toast('Finish or discard your current workout first.');
    navigate('/live');
  };

  return (
    <div className="animate-push h-full">
      <Page
        title={program.name}
        leading={<BackButton label="Programs" to="/workout/programs" />}
        trailing={
          <BarButton bold={false} onClick={() => setEditingProgram(true)}>
            Edit
          </BarButton>
        }
      >
        <div className="px-4">
          {program.notes && <p className="-mt-1 mb-4 px-1 text-[15px] text-text-2">{program.notes}</p>}
          {isActive ? (
            <div className="mb-6 flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2.5 text-[15px] font-semibold text-accent-ink">
              <Icon name="check" size={18} strokeWidth={2.75} /> Active program{next ? ` · next up: ${next.name}` : ''}
            </div>
          ) : (
            <Button
              block
              className="mb-6"
              icon="check"
              onClick={() => {
                setActiveProgram(program.id);
                toast(`“${program.name}” is now active`);
              }}
            >
              Make active
            </Button>
          )}

          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-[22px] font-bold tracking-[-0.02em]">Sessions</h2>
            <div className="flex gap-2">
              {sessions.length > 1 && (
                <BarButton bold={reordering} onClick={() => setReordering((v) => !v)}>
                  {reordering ? 'Done' : 'Reorder'}
                </BarButton>
              )}
            </div>
          </div>

          {sessions.length === 0 ? (
            <p className="card mb-3 px-5 py-6 text-center text-[15px] text-text-2">No sessions yet. Add the workouts you rotate through, like “Upper A” and “Lower A”.</p>
          ) : reordering ? (
            <Suspense fallback={null}>
              <RoutineReorderList routines={sessions} />
            </Suspense>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {sessions.map((r) => (
                <RoutineCard key={r.id} routine={r} lastDone={lastDone.get(r.id)} isNext={isActive && r.id === next?.id} onOpen={() => setEditing(r)} onStart={() => start(r)} />
              ))}
            </div>
          )}
          <Button block variant="tinted" size="lg" icon="plus" className="mt-4 mb-8" onClick={() => setEditing('new')}>
            Add session
          </Button>
        </div>

        <ListSection>
          <ListRow title="Delete program" destructive onClick={() => {
            deleteProgram(program.id);
            navigate('/workout/programs', { replace: true });
          }} />
        </ListSection>
      </Page>

      <ProgramEditor open={editingProgram} onClose={() => setEditingProgram(false)} program={program} />
      <RoutineEditor
        open={editing !== null}
        onClose={() => setEditing(null)}
        routine={editing === 'new' || editing === null ? undefined : editing}
        defaultProgramId={program.id}
      />
    </div>
  );
}
