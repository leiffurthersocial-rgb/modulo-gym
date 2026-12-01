import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import type { Exercise, Units, Workout } from '@/domain/types';
import { repMaxTable } from '@/domain/repMax';
import { displayWeight, formatNumber } from '@/domain/units';

/** "Best weight for N reps" table with Epley estimates for rep counts never done. */
export function RepMaxTable({ exercise, workouts, units }: { exercise: Exercise; workouts: Workout[]; units: Units }) {
  const rows = useMemo(() => repMaxTable(workouts, exercise.id, exercise.trackingType, 12), [workouts, exercise]);
  const [showAll, setShowAll] = useState(false);
  const navigate = useNavigate();
  if (!rows.some((r) => r.actual)) return null;

  const isPin = exercise.trackingType === 'pin_reps';
  const prefix = exercise.trackingType === 'weighted_bodyweight' ? '+' : '';
  const fmt = (kg: number) => (isPin ? `Pin ${formatNumber(kg, 1)}` : `${prefix}${formatNumber(displayWeight(kg, units), 1)} ${units}`);
  const visible = showAll ? rows : rows.slice(0, 8);

  return (
    <section className="mx-4 mb-7" aria-labelledby="repmax-h">
      <h3 id="repmax-h" className="mb-1.5 px-4 text-[13px] tracking-wide text-text-2 uppercase">
        Rep maxes
      </h3>
      <div className="overflow-hidden rounded-[var(--radius-card)] bg-surface">
        <table className="w-full text-[15px] tabular">
          <thead>
            <tr className="text-left text-[12px] font-semibold tracking-wide text-text-2 uppercase">
              <th scope="col" className="py-2 pl-4 font-semibold">Reps</th>
              <th scope="col" className="py-2 font-semibold">Best</th>
              <th scope="col" className="py-2 font-semibold">Date</th>
              <th scope="col" className="py-2 pr-4 text-right font-semibold">Est.</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr
                key={r.reps}
                onClick={r.actual ? () => navigate(`/history/${r.actual?.workoutId}`) : undefined}
                className={`border-t-[0.5px] border-separator ${r.actual ? 'active:bg-surface-2' : ''}`}
              >
                <th scope="row" className="py-2.5 pl-4 text-left font-semibold">
                  {r.reps}RM
                </th>
                <td className="py-2.5 font-semibold">
                  {r.actual ? (
                    <>
                      {fmt(r.actual.weight)}
                      {r.actual.reps > r.reps && <span className="ml-1 text-[12px] font-normal text-text-2">×{r.actual.reps}</span>}
                    </>
                  ) : (
                    <span className="text-text-2">–</span>
                  )}
                </td>
                <td className="py-2.5 text-[13px] text-text-2">{r.actual ? format(r.actual.date, 'd MMM yy') : ''}</td>
                <td className="py-2.5 pr-4 text-right text-text-2">{r.estimated > 0 ? fmt(r.estimated) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-4 pt-1.5">
        <p className="text-[13px] text-text-2">Best = heaviest done for at least that many reps. Est. = Epley from your best e1RM.</p>
        <button type="button" onClick={() => setShowAll((v) => !v)} className="min-h-11 shrink-0 pl-3 text-[13px] font-semibold text-accent-ink">
          {showAll ? 'Less' : 'All 12'}
        </button>
      </div>
    </section>
  );
}
