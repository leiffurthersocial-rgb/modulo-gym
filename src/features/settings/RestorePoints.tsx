import { useEffect, useState } from 'react';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { listRestorePoints, readRestorePoint, MAX_POINTS, type RestorePointInfo, type RestoreReason } from '@/data/safety';
import { repository } from '@/data';
import { replaceAllData } from '@/stores/sync';
import { useMeta } from '@/stores/meta';
import { snapshotNow } from '@/app/safetyNet';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';

const REASON: Record<RestoreReason, string> = {
  daily: 'Daily',
  workout: 'After workout',
  'before-import': 'Before import',
  'before-restore': 'Before restore',
  manual: 'Manual',
};

/** Browse and restore automatic local snapshots (stored in IndexedDB). */
export function RestorePoints({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [points, setPoints] = useState<RestorePointInfo[] | null>(null);
  const [confirm, setConfirm] = useState<RestorePointInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const meta = useMeta((s) => s.meta);

  const refresh = () => void listRestorePoints().then(setPoints).catch(() => setPoints([]));
  useEffect(() => {
    if (open) refresh();
  }, [open]);

  const restore = async (p: RestorePointInfo) => {
    setBusy(true);
    try {
      const data = await readRestorePoint(p.id);
      await snapshotNow('before-restore');
      await replaceAllData(repository, { ...data, meta: { ...data.meta, onboarded: true, installedAt: meta.installedAt, persist: meta.persist, lastBackupAt: meta.lastBackupAt } });
      setConfirm(null);
      onClose();
      toast(`Restored data from ${format(p.createdAt, 'd MMM, HH:mm')}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Restore Points">
        <div className="px-4 pt-3 pb-6">
          <p className="mb-4 px-1 text-[14px] text-text-2">
            Modulo keeps automatic snapshots on this device: daily, after each workout and before imports. The newest {MAX_POINTS} are kept.
          </p>
          <Button
            block
            variant="secondary"
            icon="plus"
            className="mb-5"
            onClick={() =>
              void snapshotNow('manual').then((ok) => {
                toast(ok ? 'Restore point created' : 'Nothing to save yet');
                refresh();
              })
            }
          >
            Create restore point now
          </Button>
          {points === null ? (
            <p className="py-8 text-center text-text-2">Loading…</p>
          ) : points.length === 0 ? (
            <p className="card p-6 text-center text-[15px] text-text-2">No restore points yet. The first one is made automatically today.</p>
          ) : (
            <ul className="card overflow-hidden">
              {points.map((p) => (
                <li key={p.id} className="group">
                  <button type="button" onClick={() => setConfirm(p)} className="row-pressable flex w-full items-center gap-3 pl-4 text-left">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
                      <Icon name={p.reason === 'workout' ? 'dumbbell' : p.reason === 'daily' ? 'calendar' : 'archive'} size={18} />
                    </span>
                    <span className="flex min-h-[62px] flex-1 items-center gap-2 py-2.5 pr-4 shadow-[inset_0_-0.5px_0_var(--separator)] group-last:shadow-none">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px] font-semibold">{format(p.createdAt, 'EEE d MMM, HH:mm')}</span>
                        <span className="block truncate text-[13px] text-text-2">
                          {REASON[p.reason]} · {p.workouts} workouts · {p.routines} routines
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] text-text-2">{Date.now() - p.createdAt < 60_000 ? 'just now' : formatDistanceToNowStrict(p.createdAt, { addSuffix: true })}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Sheet>

      <Sheet open={confirm !== null} onClose={() => setConfirm(null)} size="auto" leading={null}>
        {confirm && (
          <div className="px-4 pt-2 pb-4 text-center">
            <h2 className="text-[20px] font-bold">Restore {format(confirm.createdAt, 'd MMM, HH:mm')}?</h2>
            <p className="mt-1 text-[15px] text-text-2">
              Your data goes back to this point ({confirm.workouts} workouts). Your current data is saved as a restore point first, so you can undo this.
            </p>
            <Button size="lg" block className="mt-5" disabled={busy} onClick={() => void restore(confirm)}>
              {busy ? 'Restoring…' : 'Restore'}
            </Button>
            <Button size="lg" block variant="plain" className="mt-1" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
