import { useMemo } from 'react';
import { addDays, addMonths, endOfMonth, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { Icon } from '@/ui/icons';

export function Calendar({
  month,
  onMonthChange,
  workoutDays,
  selected,
  onSelect,
  weekStartsOn,
}: {
  month: Date;
  onMonthChange: (d: Date) => void;
  /** Keys: yyyy-MM-dd */
  workoutDays: Set<string>;
  selected: Date | null;
  onSelect: (d: Date | null) => void;
  weekStartsOn: 0 | 1;
}) {
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn });
    const end = endOfMonth(month);
    const list: Date[] = [];
    for (let d = start; d <= end || list.length % 7 !== 0; d = addDays(d, 1)) list.push(d);
    return list;
  }, [month, weekStartsOn]);
  const today = new Date();
  const weekdayLabels = days.slice(0, 7).map((d) => format(d, 'EEEEE'));

  return (
    <div className="mx-4 rounded-[var(--radius-card)] bg-surface p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => onMonthChange(addMonths(month, -1))} className="pressable grid size-11 place-items-center text-accent-ink">
          <Icon name="chevronLeft" size={22} strokeWidth={2.5} />
        </button>
        <h2 className="text-[17px] font-semibold" aria-live="polite">
          {format(month, 'MMMM yyyy')}
        </h2>
        <button type="button" aria-label="Next month" onClick={() => onMonthChange(addMonths(month, 1))} className="pressable grid size-11 place-items-center text-accent-ink">
          <Icon name="chevronRight" size={22} strokeWidth={2.5} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-text-2" aria-hidden="true">
        {weekdayLabels.map((l, i) => (
          <span key={i} className="py-1">
            {l}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7" role="grid" aria-label={format(month, 'MMMM yyyy')}>
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd');
          const has = workoutDays.has(key);
          const inMonth = isSameMonth(d, month);
          const isSel = selected ? isSameDay(d, selected) : false;
          const isToday = isSameDay(d, today);
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              aria-selected={isSel}
              aria-label={`${format(d, 'EEEE d MMMM')}${has ? ', workout' : ''}`}
              disabled={!has}
              onClick={() => onSelect(isSel ? null : d)}
              className="relative grid h-11 place-items-center"
            >
              <span
                className={`grid size-9 place-items-center rounded-full text-[16px] tabular transition-colors ${
                  isSel ? 'bg-accent font-bold text-on-accent' : has ? 'bg-accent-soft font-semibold text-accent-ink' : isToday ? 'font-bold text-text' : ''
                } ${inMonth ? '' : 'opacity-30'} ${!has && !isSel && !isToday ? 'text-text-2' : ''}`}
              >
                {format(d, 'd')}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
