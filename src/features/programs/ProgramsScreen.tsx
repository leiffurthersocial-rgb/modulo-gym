import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lastDoneByRoutine } from '@/domain/routines';
import { usePrograms } from '@/stores/programs';
import { useRoutines } from '@/stores/routines';
import { useSettings } from '@/stores/settings';
import { useWorkouts } from '@/stores/workouts';
import { relativeDay } from '@/lib/dates';
import { Page } from '@/ui/Page';
import { BackButton } from '@/ui/BackButton';
import { IconButton, Button } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { Icon } from '@/ui/icons';
import { ProgramEditor } from './ProgramEditor';

export default function ProgramsScreen() {
  const programs = usePrograms((s) => s.items);
  const routines = useRoutines((s) => s.items);
  const workouts = useWorkouts((s) => s.items);
  const activeId = useSettings((s) => s.settings.activeProgramId);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const lastDone = useMemo(() => lastDoneByRoutine(workouts), [workouts]);
  const unassigned = routines.filter((r) => !r.programId || !programs.some((p) => p.id === r.programId));

  return (
    <div className="animate-push h-full">
      <Page title="Programs" leading={<BackButton label="Workout" to="/workout" />} trailing={<IconButton icon="plus" label="New program" onClick={() => setCreating(true)} />}>
        {programs.length === 0 ? (
          <EmptyState
            icon="layers"
            title="No programs yet"
            message="A program groups the sessions you rotate through, like “Upper/Lower” or “Push Pull Legs”."
            action={<Button icon="plus" onClick={() => setCreating(true)}>New program</Button>}
          />
        ) : (
          <div className="flex flex-col gap-3 px-4">
            {programs.map((p) => {
              const sessions = routines.filter((r) => r.programId === p.id);
              const last = Math.max(0, ...sessions.map((r) => lastDone.get(r.id) ?? 0));
              const active = p.id === activeId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/workout/programs/${p.id}`)}
                  className="card pressable flex items-center gap-4 p-5 text-left"
                  style={active ? { backgroundImage: 'var(--hero-glow)' } : undefined}
                >
                  <span className={`grid size-12 shrink-0 place-items-center rounded-[16px] ${active ? 'bg-accent-grad text-on-accent' : 'bg-surface-2 text-text-2'}`}>
                    <Icon name="layers" size={24} strokeWidth={2.2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[18px] font-bold tracking-tight">{p.name}</span>
                      {active && <span className="shrink-0 rounded-full bg-accent-soft px-2 py-px text-[11px] font-bold text-accent-ink">ACTIVE</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-[14px] text-text-2">
                      {sessions.length} session{sessions.length === 1 ? '' : 's'}
                      {sessions.length > 0 && ` · ${sessions.map((s) => s.name).join(', ')}`}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-text-2">{last ? `Last trained ${relativeDay(last).toLowerCase()}` : 'Not started yet'}</span>
                  </span>
                  <Icon name="chevronRight" size={16} strokeWidth={2.5} className="shrink-0 text-text-3" />
                </button>
              );
            })}
            {unassigned.length > 0 && (
              <p className="px-2 pt-2 text-[13px] text-text-2">
                {unassigned.length} session{unassigned.length === 1 ? ' isn’t' : 's aren’t'} in a program. Open a session and choose a program to move it.
              </p>
            )}
          </div>
        )}
      </Page>
      <ProgramEditor open={creating} onClose={() => setCreating(false)} onCreated={(p) => navigate(`/workout/programs/${p.id}`)} />
    </div>
  );
}
