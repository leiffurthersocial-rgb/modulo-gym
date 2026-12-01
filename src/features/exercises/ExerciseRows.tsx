import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '@/domain/labels';
import type { Exercise, ID } from '@/domain/types';
import { Icon } from '@/ui/icons';
import { groupByLetter } from './useExerciseFilter';

export function exerciseSubtitle(e: Exercise) {
  return `${MUSCLE_LABEL[e.primaryMuscle]} · ${EQUIPMENT_LABEL[e.equipment]}`;
}

/** Alphabetically sectioned exercise list, optionally with multi-select checkmarks. */
export function ExerciseRows({
  items,
  onSelect,
  selected,
}: {
  items: Exercise[];
  onSelect: (e: Exercise) => void;
  selected?: ID[];
}) {
  const groups = groupByLetter(items);
  return (
    <div>
      {groups.map(([letter, list]) => (
        <section key={letter} aria-label={letter} className="mx-4 mb-4">
          <h3 className="sticky top-0 z-[1] -mx-4 bg-grouped/90 px-8 py-1 text-[13px] font-semibold text-text-2 backdrop-blur">
            {letter}
          </h3>
          <ul className="overflow-hidden rounded-[var(--radius-card)] bg-surface">
            {list.map((e) => {
              const order = selected ? selected.indexOf(e.id) : -1;
              const isSel = order >= 0;
              return (
                <li key={e.id} className="group">
                  <button
                    type="button"
                    onClick={() => onSelect(e)}
                    aria-pressed={selected ? isSel : undefined}
                    className="row-pressable flex min-h-[56px] w-full items-center gap-3 pl-4 text-left"
                  >
                    <span className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 py-2 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[17px]">{e.name}</span>
                          {e.isCustom && (
                            <span className="shrink-0 rounded-[5px] bg-accent-soft px-1.5 py-px text-[11px] font-semibold text-accent-ink">CUSTOM</span>
                          )}
                          {e.archived && (
                            <span className="shrink-0 rounded-[5px] bg-surface-2 px-1.5 py-px text-[11px] font-semibold text-text-2">ARCHIVED</span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-text-2">{exerciseSubtitle(e)}</span>
                      </span>
                      {selected ? (
                        <span
                          className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold transition-colors ${
                            isSel ? 'bg-accent text-on-accent' : 'border-2 border-surface-3'
                          }`}
                        >
                          {isSel && (selected.length > 1 ? order + 1 : <Icon name="check" size={16} strokeWidth={3} />)}
                        </span>
                      ) : (
                        <Icon name="chevronRight" size={16} strokeWidth={2.5} className="shrink-0 text-text-3" />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
