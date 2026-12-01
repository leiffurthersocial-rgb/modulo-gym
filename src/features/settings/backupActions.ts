import { backupFileName, createBackup } from '@/data/backup';
import { currentSnapshot } from '@/stores/sync';
import { useMeta } from '@/stores/meta';

export type ExportResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Exports everything as JSON. Uses the share sheet where file sharing is
 * supported (iOS: "Save to Files", AirDrop…) and falls back to a download.
 */
export async function exportBackup(): Promise<ExportResult> {
  const backup = createBackup(currentSnapshot(), __APP_VERSION__);
  const json = JSON.stringify(backup);
  const name = backupFileName();
  const file = new File([json], name, { type: 'application/json' });

  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'Modulo Gym backup' });
      markBackedUp();
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }

  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  markBackedUp();
  return 'downloaded';
}

function markBackedUp() {
  useMeta.getState().update({ lastBackupAt: Date.now() });
}

const DAY = 24 * 60 * 60 * 1000;
export const BACKUP_REMINDER_DAYS = 30;

/** True when there's data worth backing up and no backup in the last 30 days. */
export function needsBackupReminder(
  meta: { lastBackupAt?: number; installedAt: number; backupReminderSnoozedAt?: number },
  workoutCount: number,
  now = Date.now(),
): boolean {
  if (workoutCount === 0) return false;
  if (meta.backupReminderSnoozedAt && now - meta.backupReminderSnoozedAt < 7 * DAY) return false;
  const since = meta.lastBackupAt ?? meta.installedAt;
  return now - since > BACKUP_REMINDER_DAYS * DAY;
}
