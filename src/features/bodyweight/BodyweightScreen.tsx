import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import type { BodyweightEntry } from '@/domain/types';
import { displayWeight, formatNumber } from '@/domain/units';
import { useBodyweight } from '@/stores/bodyweight';
import { useSettings } from '@/stores/settings';
import { Page } from '@/ui/Page';
import { BackButton } from '@/ui/BackButton';
import { IconButton } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';
import { SegmentedControl } from '@/ui/Controls';
import { SwipeRow } from '@/ui/SwipeRow';
import { undoToast } from '@/ui/toast';
import { BodyweightChart } from './BodyweightChart';
import { BodyweightSheet } from './BodyweightSheet';

type Range = 30 | 90 | 365 | 0;

export default function BodyweightScreen() {
  const items = useBodyweight((s) => s.items);
  const remove = useBodyweight((s) => s.remove);
  const restore = useBodyweight((s) => s.restore);
  const units = useSettings((s) => s.settings.units);
  const [range, setRange] = useState<Range>(90);
  const [editing, setEditing] = useState<BodyweightEntry | 'new' | null>(null);
  const visible = useMemo(() => (range ? items.filter((e) => e.date >= Date.now() - range * 86_400_000) : items), [items, range]);

  return (
    <div className="animate-push h-full">
      <Page
        title="Bodyweight"
        leading={<BackButton label="Stats" to="/stats" />}
        trailing={<IconButton icon="plus" label="Log bodyweight" onClick={() => setEditing('new')} />}
      >
        {items.length === 0 ? (
          <EmptyState icon="chart" title="No weigh-ins yet" message="Log your bodyweight to see the trend." action={<Button icon="plus" onClick={() => setEditing('new')}>Log bodyweight</Button>} />
        ) : (
          <>
            <div className="mx-4 mb-6 rounded-[18px] bg-surface p-4">
              <div className="mb-3">
                <SegmentedControl<Range>
                  label="Range"
                  value={range}
                  onChange={setRange}
                  options={[
                    { value: 30, label: '1M' },
                    { value: 90, label: '3M' },
                    { value: 365, label: '1Y' },
                    { value: 0, label: 'All' },
                  ]}
                />
              </div>
              {visible.length >= 2 ? (
                <BodyweightChart entries={visible} units={units} />
              ) : (
                <p className="py-10 text-center text-[15px] text-text-2">Not enough weigh-ins in this range.</p>
              )}
            </div>
            <section className="mx-4 overflow-hidden rounded-[var(--radius-card)] bg-surface" aria-label="Weigh-ins">
              {items.map((e, i) => {
                const prev = items[i + 1];
                const diff = prev ? displayWeight(e.weightKg, units) - displayWeight(prev.weightKg, units) : undefined;
                return (
                  <SwipeRow
                    key={e.id}
                    onDelete={() => {
                      const removed = remove(e.id);
                      if (removed) undoToast('Weigh-in deleted', () => restore(removed));
                    }}
                  >
                    <button type="button" onClick={() => setEditing(e)} className="row-pressable flex w-full items-center gap-3 pl-4 text-left">
                      <span className={`flex min-h-[56px] flex-1 items-center gap-3 py-2 pr-4 ${i < items.length - 1 ? 'shadow-[inset_0_-0.5px_0_var(--separator)]' : ''}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[16px]">{format(e.date, 'EEE d MMM yyyy')}</span>
                          <span className="block truncate text-[13px] text-text-2">{e.note || format(e.date, 'HH:mm')}</span>
                        </span>
                        {diff !== undefined && Math.abs(diff) >= 0.05 && (
                          <span className="text-[13px] text-text-2 tabular">
                            {diff > 0 ? '+' : '−'}
                            {formatNumber(Math.abs(diff), 1)}
                          </span>
                        )}
                        <span className="w-24 text-right text-[17px] font-semibold tabular">
                          {formatNumber(displayWeight(e.weightKg, units), 1)} {units}
                        </span>
                      </span>
                    </button>
                  </SwipeRow>
                );
              })}
            </section>
            <p className="mx-8 mt-2 text-[13px] text-text-2">Swipe left to delete. Tap to edit.</p>
          </>
        )}
      </Page>
      <BodyweightSheet open={editing !== null} onClose={() => setEditing(null)} entry={editing === 'new' || editing === null ? undefined : editing} />
    </div>
  );
}
