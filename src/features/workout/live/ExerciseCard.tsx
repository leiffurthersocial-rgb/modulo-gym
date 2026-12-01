import { useMemo, useState } from 'react';
import type { Exercise, ID, SetType, Settings, Workout, WorkoutExercise } from '@/domain/types';
import { MUSCLE_LABEL, SET_TYPE_LABEL } from '@/domain/labels';
import { lastSession } from '@/domain/history';
import { alignPrevious } from '@/domain/session';
import { bestsFor, prsForSets } from '@/domain/prs';
import { progressionHint } from '@/domain/progression';
import { formatRest, resolveRest, restOptions } from '@/domain/rest';
import { displayWeight, formatNumber } from '@/domain/units';
import { workoutActions } from '@/stores/activeWorkout';
import { restTimerActions } from '@/stores/restTimer';
import { Icon } from '@/ui/icons';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { PillSelect } from '@/ui/PillSelect';
import { toast, undoToast } from '@/ui/toast';
import { columnsFor } from './columns';
import { SET_GRID, SetRow } from './SetRow';

interface Props {
  we: WorkoutExercise;
  exercise: Exercise;
  history: Workout[];
  settings: Settings;
  onMenu: () => void;
  large?: boolean;
}

export function ExerciseCard({ we, exercise, history, settings, onMenu, large }: Props) {
  const [setMenu, setSetMenu] = useState<ID | null>(null);
  const [showNotes, setShowNotes] = useState(Boolean(we.notes));
  const tracking = exercise.trackingType;
  const columns = columnsFor(tracking, settings.units, exercise.equipment === 'bodyweight');

  const last = useMemo(() => lastSession(history, we.exerciseId), [history, we.exerciseId]);
  const previous = useMemo(() => alignPrevious(we.sets, last?.sets ?? []), [we.sets, last]);
  const bests = useMemo(() => bestsFor(history, we.exerciseId, tracking), [history, we.exerciseId, tracking]);
  const prs = useMemo(() => prsForSets(we.sets, tracking, bests), [we.sets, tracking, bests]);
  const hint = useMemo(
    () => (settings.progressionHints ? progressionHint(we, exercise, history, settings) : null),
    [we, exercise, history, settings],
  );
  const rest = resolveRest(we.restSeconds, exercise, settings);
  const fallbackRest = resolveRest(undefined, exercise, settings).seconds;

  const isPin = tracking === 'pin_reps';
  const loadStep = isPin ? 1 : settings.increments[settings.units][exercise.equipment === 'barbell' ? 'barbell' : exercise.equipment === 'dumbbell' ? 'dumbbell' : 'other'];
  const workingDone = we.sets.some((s) => s.completed && s.type !== 'warmup');
  const hintApplied = hint ? we.sets.filter((s) => s.type !== 'warmup' && !s.completed).every((s) => (s.weight ?? 0) >= hint.suggested - 1e-6) : true;

  const toggle = (setId: ID) => {
    const s = we.sets.find((x) => x.id === setId);
    if (!s) return;
    if (!s.completed) {
      const needsReps = columns.count === 'reps' && !(s.reps && s.reps > 0);
      const needsTime = columns.count === 'sec' && !(s.durationSec && s.durationSec > 0);
      if (needsReps || needsTime) {
        const p = previous[we.sets.indexOf(s)];
        if (p && (p.reps || p.durationSec)) {
          workoutActions.updateSet(we.id, setId, { weight: s.weight ?? p.weight, reps: p.reps, durationSec: p.durationSec });
        } else {
          toast(needsReps ? 'Enter your reps first' : 'Enter the time first');
          return;
        }
      }
    }
    const done = workoutActions.toggleSet(we.id, setId);
    if (done && settings.autoStartRest && rest.seconds > 0) restTimerActions.start(rest.seconds, we.id);
  };

  let workingNo = 0;
  const target = we.target;
  const menuSet = we.sets.find((s) => s.id === setMenu);

  return (
    <article className="card pb-3" aria-label={exercise.name}>
      <header className="flex items-start gap-2 pt-3 pr-1.5 pl-4">
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className={`font-bold tracking-tight text-accent-ink ${large ? 'text-[24px]' : 'text-[19px]'} leading-tight`}>{exercise.name}</h3>
          <p className="mt-0.5 text-[13px] text-text-2">
            {MUSCLE_LABEL[exercise.primaryMuscle]}
            {target ? ` · ${target.sets} × ${target.repMin === target.repMax ? target.repMin : `${target.repMin}–${target.repMax}`}` : ''}
            {target?.rir !== undefined ? ` · RIR ${target.rir}` : ''}
          </p>
        </div>
        <button type="button" onClick={() => setShowNotes((v) => !v)} aria-label="Exercise notes" className="pressable grid size-11 place-items-center rounded-full bg-surface-2 text-text-2">
          <Icon name="note" size={20} />
        </button>
        <button type="button" onClick={onMenu} aria-label={`${exercise.name} options`} className="pressable grid size-11 place-items-center rounded-full bg-surface-2 text-text-2">
          <Icon name="more" size={22} />
        </button>
      </header>

      {hint && !workingDone && !hintApplied && (
        <div className="mx-3 mt-2 flex items-center gap-3 rounded-[18px] bg-accent-soft py-2 pr-2 pl-3.5">
          <Icon name="arrowUp" size={18} strokeWidth={2.5} className="shrink-0 text-accent-ink" />
          <p className="min-w-0 flex-1 text-[14px] leading-snug">
            You hit {hint.repMax}+ reps on every set last time. Try{' '}
            <b className="tabular">{isPin ? `pin ${formatNumber(hint.suggested)}` : `${formatNumber(displayWeight(hint.suggested, settings.units))} ${settings.units}`}</b>.
          </p>
          <Button size="sm" variant="primary" onClick={() => workoutActions.applyWeight(we.id, hint.suggested)}>
            Apply
          </Button>
        </div>
      )}

      {(showNotes || we.notes) && (
        <div className="mx-3 mt-2">
          <textarea
            value={we.notes}
            onChange={(e) => workoutActions.setExerciseNotes(we.id, e.target.value)}
            placeholder={exercise.notes || 'Notes for this exercise…'}
            aria-label={`${exercise.name} notes`}
            rows={2}
            className="block w-full resize-none rounded-[var(--radius-field)] bg-surface-2 px-3 py-2 text-[16px] text-text outline-none placeholder:text-text-3"
          />
        </div>
      )}
      {!showNotes && !we.notes && exercise.notes && <p className="mx-4 mt-1.5 line-clamp-2 text-[13px] text-text-2 italic">{exercise.notes}</p>}

      <div
        className="set-grid mt-2 grid gap-1.5 px-2 text-[11px] font-semibold tracking-wider text-text-2 uppercase"
        style={{ gridTemplateColumns: SET_GRID(settings.showRir, columns.load !== null) }}
        aria-hidden="true"
      >
        <span className="text-center">Set</span>
        <span className="text-center">Previous</span>
        {columns.load !== null && <span className="text-center">{columns.load}</span>}
        <span className="text-center">{columns.count}</span>
        {settings.showRir && <span className="text-center">RIR</span>}
        <span className="grid place-items-center">
          <Icon name="check" size={14} strokeWidth={3} />
        </span>
      </div>

      <div className="mt-0.5">
        {we.sets.map((s, i) => {
          if (s.type !== 'warmup') workingNo++;
          return (
            <SetRow
              key={s.id}
              set={s}
              number={workingNo}
              previous={previous[i]}
              exercise={exercise}
              settings={settings}
              columns={columns}
              loadStep={loadStep}
              prs={prs.get(s.id)}
              onChange={(patch) => workoutActions.updateSet(we.id, s.id, patch)}
              onToggle={() => toggle(s.id)}
              onDelete={() => undoToast('Set deleted', workoutActions.removeSet(we.id, s.id))}
              onOpenMenu={() => setSetMenu(s.id)}
            />
          );
        })}
      </div>

      <div className="mt-1 flex items-center gap-2 px-3">
        <Button variant="secondary" size="sm" icon="plus" className="flex-1" onClick={() => workoutActions.addSet(we.id)}>
          Add set
        </Button>
        <PillSelect
          label={`Rest time for ${exercise.name}`}
          value={we.restSeconds ?? -1}
          options={restOptions(`Default (${formatRest(fallbackRest)})`)}
          display={`⏱ ${formatRest(rest.seconds)}`}
          onChange={(v) => workoutActions.setExerciseRest(we.id, v < 0 ? undefined : v)}
        />
      </div>

      <Sheet open={menuSet !== undefined} onClose={() => setSetMenu(null)} size="auto" title={menuSet ? 'Set options' : undefined}>
        {menuSet && (
          <div className="pt-2 pb-4">
            <ListSection header="Set type">
              {(['warmup', 'working', 'failure'] as SetType[]).map((t) => (
                <ListRow
                  key={t}
                  title={SET_TYPE_LABEL[t]}
                  onClick={() => {
                    workoutActions.setType(we.id, menuSet.id, t);
                    setSetMenu(null);
                  }}
                  trailing={menuSet.type === t ? <Icon name="check" size={20} strokeWidth={2.75} className="text-accent-ink" /> : undefined}
                />
              ))}
            </ListSection>
            <ListSection>
              <ListRow
                title="Duplicate set"
                icon="copy"
                onClick={() => {
                  workoutActions.duplicateSet(we.id, menuSet.id);
                  setSetMenu(null);
                }}
              />
              <ListRow
                title="Delete set"
                icon="trash"
                iconTone="danger"
                destructive
                onClick={() => {
                  const undo = workoutActions.removeSet(we.id, menuSet.id);
                  setSetMenu(null);
                  undoToast('Set deleted', undo);
                }}
              />
            </ListSection>
          </div>
        )}
      </Sheet>
    </article>
  );
}
