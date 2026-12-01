import { useMeta } from '@/stores/meta';
import { useWorkouts } from '@/stores/workouts';
import { Icon } from '@/ui/icons';
import { Button } from '@/ui/Button';
import { toast } from '@/ui/toast';
import { exportBackup, needsBackupReminder } from '@/features/settings/backupActions';

export function BackupReminder() {
  const meta = useMeta((s) => s.meta);
  const update = useMeta((s) => s.update);
  const count = useWorkouts((s) => s.items.length);
  if (!needsBackupReminder(meta, count)) return null;

  return (
    <section aria-label="Backup reminder" className="animate-rise-in flex gap-3 rounded-[var(--radius-card)] bg-surface p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
        <Icon name="shield" size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">Time for a backup</p>
        <p className="mt-0.5 text-[14px] text-text-2">
          {meta.lastBackupAt ? 'It’s been over 30 days since your last backup.' : 'You haven’t backed up yet.'} Your workouts only live on this
          device.
        </p>
        <div className="mt-3 flex gap-2">
          <Button
            size="sm"
            onClick={() =>
              void exportBackup().then((r) => {
                if (r !== 'cancelled') toast('Backup saved');
              })
            }
          >
            Back up now
          </Button>
          <Button size="sm" variant="secondary" onClick={() => update({ backupReminderSnoozedAt: Date.now() })}>
            Later
          </Button>
        </div>
      </div>
    </section>
  );
}
