import { memo } from 'react';
import type { Exercise, Settings, WorkoutSet } from '@/domain/types';
import { displayWeight, formatNumber, fromDisplay, formatDuration } from '@/domain/units';
import { setE1rm } from '@/domain/e1rm';
import { PR_LABEL, type PRKind } from '@/domain/prs';
import { Icon } from '@/ui/icons';
import { SwipeRow } from '@/ui/SwipeRow';
import { NumberField } from './NumberField';
import type { Columns } from './columns';

/** Column widths come from CSS variables (see .set-grid in index.css) so iPad gets wider inputs. */
export const SET_GRID = (showRir: boolean, hasLoad: boolean) =>
  `var(--sg-set) minmax(0,1fr) ${hasLoad ? 'var(--sg-load) ' : ''}var(--sg-reps) ${showRir ? 'var(--sg-rir) ' : ''}var(--sg-check)`;

interface SetRowProps {
  set: WorkoutSet;
  /** Displayed number for working sets (warm-ups show "W"). */
  number: number;
  previous?: WorkoutSet;
  exercise: Exercise;
  settings: Settings;
  columns: Columns;
  loadStep: number;
  prs?: PRKind[];
  onChange: (patch: Partial<WorkoutSet>) => void;
  onToggle: () => void;
  onDelete: () => void;
  onOpenMenu: () => void;
}

function previousLabel(p: WorkoutSet | undefined, columns: Columns, units: Settings['units']): string {
  if (!p || (!p.reps && !p.durationSec && !p.weight)) return '—';
  const count = columns.count === 'sec' ? formatDuration(p.durationSec ?? 0) : String(p.reps ?? 0);
  if (!columns.load) return columns.count === 'sec' ? count : `${count} reps`;
  const load = columns.load === 'pin' ? formatNumber(p.weight ?? 0) : formatNumber(displayWeight(p.weight ?? 0, units));
  return `${load}×${count}`;
}

export const SetRow = memo(function SetRow({
  set,
  number,
  previous,
  exercise,
  settings,
  columns,
  loadStep,
  prs,
  onChange,
  onToggle,
  onDelete,
  onOpenMenu,
}: SetRowProps) {
  const units = settings.units;
  const isPin = columns.load === 'pin';
  const loadDisplay = set.weight === undefined ? undefined : isPin ? set.weight : displayWeight(set.weight, units);
  const e1 = setE1rm(set, exercise.trackingType);
  const badge = set.type === 'warmup' ? 'W' : set.type === 'failure' ? 'F' : String(number);
  const badgeColor = set.type === 'warmup' ? 'text-warning' : set.type === 'failure' ? 'text-danger' : 'text-text';

  const copyPrevious = () => {
    if (!previous) return;
    onChange({ weight: previous.weight, reps: previous.reps, durationSec: previous.durationSec });
  };

  return (
    <SwipeRow onDelete={onDelete}>
      <div className={`mx-1.5 rounded-[16px] transition-colors duration-300 ${set.completed ? 'bg-accent-soft' : ''}`}>
        <div className="set-grid grid items-center gap-1.5 px-2 py-1" style={{ gridTemplateColumns: SET_GRID(settings.showRir, columns.load !== null) }}>
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={`Set ${badge}, ${set.type}. Options`}
            className={`pressable grid h-11 place-items-center rounded-full font-rounded text-[17px] font-semibold tabular ${badgeColor}`}
          >
            {badge}
          </button>
          <button
            type="button"
            onClick={copyPrevious}
            disabled={!previous}
            aria-label={previous ? `Previous: ${previousLabel(previous, columns, units)}. Tap to copy` : 'No previous set'}
            className="h-11 truncate rounded-[10px] px-0.5 text-center text-[13px] text-text-2 tabular active:bg-surface-2 md:text-[15px]"
          >
            {previousLabel(previous, columns, units)}
          </button>
          {columns.load !== null && (
            <NumberField
              label={`Set ${badge} ${columns.load}`}
              value={loadDisplay}
              placeholder={previous?.weight !== undefined ? formatNumber(isPin ? previous.weight : displayWeight(previous.weight, units)) : '0'}
              step={loadStep}
              decimals={isPin ? 0 : 2}
              integer={isPin}
              onChange={(v) => onChange({ weight: v === undefined ? undefined : isPin ? v : fromDisplay(v, units) })}
            />
          )}
          {columns.count === 'reps' ? (
            <NumberField
              label={`Set ${badge} reps`}
              value={set.reps}
              placeholder={previous?.reps !== undefined ? String(previous.reps) : '0'}
              integer
              max={999}
              onChange={(reps) => onChange({ reps })}
            />
          ) : (
            <NumberField
              label={`Set ${badge} seconds`}
              value={set.durationSec}
              placeholder={previous?.durationSec !== undefined ? String(previous.durationSec) : 'sec'}
              integer
              step={5}
              max={36000}
              onChange={(durationSec) => onChange({ durationSec })}
            />
          )}
          {settings.showRir && (
            <NumberField
              label={`Set ${badge} reps in reserve`}
              value={set.rir}
              placeholder="–"
              integer
              max={10}
              onChange={(rir) => onChange({ rir })}
              className="text-[15px]"
            />
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={set.completed}
            aria-label={set.completed ? `Set ${badge} done. Tap to undo` : `Complete set ${badge}`}
            className={`pressable grid size-11 place-items-center rounded-full transition-colors duration-200 ${
              set.completed ? 'bg-accent text-on-accent shadow-[0_2px_10px_color-mix(in_srgb,var(--accent)_45%,transparent)]' : 'bg-surface-2 text-text-2'
            }`}
          >
            <Icon name="check" size={22} strokeWidth={3} />
          </button>
        </div>
        {(e1 > 0 || (prs && prs.length > 0)) && (
          <div className="-mt-0.5 flex items-center justify-end gap-1.5 px-3 pb-1.5 text-[12px] text-text-2 tabular">
            {prs?.map((k) => (
              <span key={k} className="inline-flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-px text-[11px] font-bold text-on-accent">
                <Icon name="trophy" size={11} strokeWidth={2.75} />
                {PR_LABEL[k]} PR
              </span>
            ))}
            {e1 > 0 && (
              <span className={set.completed ? '' : 'opacity-60'}>
                e1RM {isPin ? formatNumber(e1, 1) : `${formatNumber(displayWeight(e1, units), 1)} ${units}`}
              </span>
            )}
          </div>
        )}
      </div>
    </SwipeRow>
  );
});
