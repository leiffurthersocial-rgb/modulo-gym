import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import type { BodyweightEntry } from '@/domain/types';
import { displayWeight, fromDisplay } from '@/domain/units';
import { useBodyweight } from '@/stores/bodyweight';
import { useSettings } from '@/stores/settings';
import { BarButton, Sheet } from '@/ui/Sheet';
import { ListRow, ListSection } from '@/ui/List';
import { toast, undoToast } from '@/ui/toast';
import { NumberField } from '@/features/workout/live/NumberField';

/** Log a new weigh-in, or edit/delete an existing one. */
export function BodyweightSheet({ open, onClose, entry }: { open: boolean; onClose: () => void; entry?: BodyweightEntry }) {
  const units = useSettings((s) => s.settings.units);
  const items = useBodyweight((s) => s.items);
  const add = useBodyweight((s) => s.add);
  const update = useBodyweight((s) => s.update);
  const remove = useBodyweight((s) => s.remove);
  const restore = useBodyweight((s) => s.restore);
  const [value, setValue] = useState<number | undefined>();
  const [date, setDate] = useState(Date.now());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    const base = entry ?? items[0];
    setValue(base ? displayWeight(base.weightKg, units) : undefined);
    setDate(entry?.date ?? Date.now());
    setNote(entry?.note ?? '');
  }, [open, entry, items, units]);

  const save = () => {
    if (!value || value <= 0) return;
    const kg = fromDisplay(value, units);
    if (entry) update(entry.id, { weightKg: kg, date, note });
    else add(date, kg, note);
    toast(entry ? 'Weigh-in updated' : 'Bodyweight logged');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="auto"
      title={entry ? 'Edit Weigh-in' : 'Log Bodyweight'}
      trailing={
        <BarButton onClick={save} disabled={!value || value <= 0}>
          Save
        </BarButton>
      }
    >
      <div className="px-4 pt-4 pb-4">
        <div className="mx-auto flex w-56 items-center gap-2">
          <NumberField label={`Bodyweight in ${units}`} value={value} onChange={setValue} step={units === 'kg' ? 0.1 : 0.2} decimals={1} className="h-16 text-[34px]" />
          <span className="text-[22px] font-semibold text-text-2">{units}</span>
        </div>
      </div>
      <ListSection>
        <label className="group flex min-h-[48px] items-center pl-4">
          <span className="flex min-h-[48px] flex-1 items-center gap-2 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
            <span className="flex-1 text-[17px]">Date</span>
            <input
              type="datetime-local"
              value={format(date, "yyyy-MM-dd'T'HH:mm")}
              max={format(Date.now(), "yyyy-MM-dd'T'HH:mm")}
              onChange={(e) => {
                const t = new Date(e.target.value).getTime();
                if (Number.isFinite(t)) setDate(t);
              }}
              className="bg-transparent text-right text-[17px] text-text-2 outline-none"
            />
          </span>
        </label>
        <div className="flex min-h-[48px] items-center px-4">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            aria-label="Note"
            maxLength={120}
            className="h-12 w-full bg-transparent text-[17px] text-text outline-none placeholder:text-text-3"
          />
        </div>
      </ListSection>
      {entry && (
        <ListSection>
          <ListRow
            title="Delete weigh-in"
            destructive
            onClick={() => {
              const removed = remove(entry.id);
              onClose();
              if (removed) undoToast('Weigh-in deleted', () => restore(removed));
            }}
          />
        </ListSection>
      )}
    </Sheet>
  );
}
