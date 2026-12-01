import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { parseBackup, type BackupPreview } from '@/data/backup';
import { repository } from '@/data';
import type { DataSnapshot } from '@/domain/types';
import { useMeta } from '@/stores/meta';
import { replaceAllData } from '@/stores/sync';
import { requestPersistentStorage } from '@/lib/persist';
import { ListRow, ListSection } from '@/ui/List';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { toast } from '@/ui/toast';
import { exportBackup } from './backupActions';
import { RestorePoints } from './RestorePoints';
import { snapshotNow, wipeSafetyNet } from '@/app/safetyNet';

const PERSIST_LABEL = {
  granted: 'Protected',
  denied: 'Not protected',
  unsupported: 'Not supported',
  unknown: 'Checking…',
} as const;

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}

export function DataSection() {
  const meta = useMeta((s) => s.meta);
  const updateMeta = useMeta((s) => s.update);
  const fileRef = useRef<HTMLInputElement>(null);
  const [usage, setUsage] = useState<number | null>(null);
  const [quota, setQuota] = useState<{ usage: number; quota: number } | null>(null);
  const [showPoints, setShowPoints] = useState(false);
  const [preview, setPreview] = useState<{ snapshot: DataSnapshot; info: BackupPreview } | null>(null);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    void repository.usageBytes().then(setUsage);
    void navigator.storage?.estimate?.().then((e) => {
      if (e.usage !== undefined && e.quota) setQuota({ usage: e.usage, quota: e.quota });
    });
  }, [meta]);

  const onExport = async () => {
    const r = await exportBackup();
    if (r !== 'cancelled') toast('Backup exported');
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = parseBackup(text);
    if (fileRef.current) fileRef.current.value = '';
    if (!res.ok) {
      toast(res.error);
      return;
    }
    setPreview({ snapshot: res.snapshot, info: res.preview });
  };

  const confirmImport = async () => {
    if (!preview) return;
    const snapshot: DataSnapshot = {
      ...preview.snapshot,
      meta: { ...preview.snapshot.meta, onboarded: true, installedAt: meta.installedAt, persist: meta.persist, lastBackupAt: Date.now() },
    };
    try {
      await snapshotNow('before-import');
      await replaceAllData(repository, snapshot);
      setPreview(null);
      toast(`Imported ${preview.info.workouts} workouts`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Import failed');
    }
  };

  const deleteEverything = async () => {
    await wipeSafetyNet();
    await repository.clearAll();
    window.location.replace('/');
  };

  const persistTone = meta.persist === 'granted' ? 'text-success' : meta.persist === 'denied' ? 'text-warning' : 'text-text-2';

  return (
    <>
      <ListSection
        header="Data"
        footer={
          <>
            Saved on this device twice (main storage plus an automatic mirror), with restore points.{' '}
            {meta.lastBackupAt ? `Last backup ${format(meta.lastBackupAt, 'd MMM yyyy')}.` : 'No backup yet.'} Export regularly and keep the
            file in iCloud Drive or Files.
          </>
        }
      >
        <ListRow title="Export backup" subtitle="JSON file with all workouts, routines and settings" icon="download" onClick={() => void onExport()} />
        <ListRow title="Import backup" subtitle="Replace this device’s data with a backup" icon="upload" onClick={() => fileRef.current?.click()} />
        <ListRow title="Restore points" subtitle="Automatic snapshots on this device" icon="clock" chevron onClick={() => setShowPoints(true)} />
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      </ListSection>

      <ListSection
        header="Storage"
        footer="“Protected” means the browser promised not to clear Modulo’s data when space runs low. On iPhone and iPad, deleting the home-screen app deletes its data."
      >
        <ListRow
          title="Persistent storage"
          icon="shield"
          detail={<span className={persistTone}>{PERSIST_LABEL[meta.persist]}</span>}
          onClick={
            meta.persist === 'granted'
              ? undefined
              : () =>
                  void requestPersistentStorage().then((persist) => {
                    updateMeta({ persist });
                    toast(persist === 'granted' ? 'Storage is now protected' : 'The browser declined. Keep regular backups.');
                  })
          }
        />
        <ListRow title="Workout data" icon="archive" iconTone="muted" detail={usage === null ? '…' : formatBytes(usage)} />
        {quota && (
          <ListRow
            title="Storage used / available"
            icon="info"
            iconTone="muted"
            detail={`${formatBytes(quota.usage)} / ${formatBytes(quota.quota)}`}
          />
        )}
      </ListSection>

      <ListSection>
        <ListRow title="Delete all data" icon="trash" iconTone="danger" destructive onClick={() => setDeleteStep(1)} />
      </ListSection>

      <RestorePoints open={showPoints} onClose={() => setShowPoints(false)} />

      {/* Import preview */}
      <Sheet open={preview !== null} onClose={() => setPreview(null)} title="Import Backup" size="auto">
        {preview && (
          <div className="px-4 pt-2 pb-4">
            <div className="rounded-[18px] bg-surface p-4">
              <dl className="grid grid-cols-2 gap-y-2 text-[15px]">
                <dt className="text-text-2">Exported</dt>
                <dd className="text-right">{preview.info.exportedAt ? format(preview.info.exportedAt, 'd MMM yyyy, HH:mm') : 'Unknown'}</dd>
                <dt className="text-text-2">Workouts</dt>
                <dd className="text-right tabular">{preview.info.workouts}</dd>
                {preview.info.firstWorkoutAt && (
                  <>
                    <dt className="text-text-2">Date range</dt>
                    <dd className="text-right">
                      {format(preview.info.firstWorkoutAt, 'd MMM yy')} – {format(preview.info.lastWorkoutAt ?? preview.info.firstWorkoutAt, 'd MMM yy')}
                    </dd>
                  </>
                )}
                <dt className="text-text-2">Programs</dt>
                <dd className="text-right tabular">{preview.info.programs}</dd>
                <dt className="text-text-2">Sessions</dt>
                <dd className="text-right tabular">{preview.info.routines}</dd>
                <dt className="text-text-2">Weigh-ins</dt>
                <dd className="text-right tabular">{preview.info.bodyweightEntries}</dd>
                <dt className="text-text-2">Custom exercises</dt>
                <dd className="text-right tabular">{preview.info.customExercises}</dd>
                {preview.info.hasActiveWorkout && (
                  <>
                    <dt className="text-text-2">In-progress workout</dt>
                    <dd className="text-right">Included</dd>
                  </>
                )}
              </dl>
            </div>
            <p className="mt-4 flex gap-2 text-[14px] text-text-2">
              <Icon name="info" size={18} className="mt-px shrink-0 text-warning" />
              Importing replaces everything currently on this device. Export a backup first if you want to keep it.
            </p>
            <Button size="lg" block className="mt-5" onClick={() => void confirmImport()}>
              Replace with this backup
            </Button>
            <Button size="lg" block variant="plain" className="mt-1" onClick={() => setPreview(null)}>
              Cancel
            </Button>
          </div>
        )}
      </Sheet>

      {/* Delete all: two confirmations */}
      <Sheet
        open={deleteStep > 0}
        onClose={() => {
          setDeleteStep(0);
          setConfirmText('');
        }}
        size="auto"
        leading={null}
      >
        <div className="px-4 pt-2 pb-4 text-center">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
            <Icon name="trash" size={28} />
          </div>
          {deleteStep === 1 ? (
            <>
              <h2 className="text-[20px] font-bold">Delete all data?</h2>
              <p className="mt-1 text-[15px] text-text-2">Every workout, routine, custom exercise and setting on this device will be erased.</p>
              <Button size="lg" block variant="secondary" className="mt-5" icon="download" onClick={() => void onExport()}>
                Export a backup first
              </Button>
              <Button size="lg" block className="mt-2 !bg-danger !text-white" onClick={() => setDeleteStep(2)}>
                Continue
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-[20px] font-bold">This can’t be undone</h2>
              <p className="mt-1 text-[15px] text-text-2">
                Type <b className="text-text">DELETE</b> to confirm.
              </p>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoCapitalize="characters"
                autoCorrect="off"
                aria-label="Type DELETE to confirm"
                className="mt-4 h-12 w-full rounded-[var(--radius-field)] bg-surface-2 text-center text-[17px] font-semibold tracking-widest outline-none focus:ring-2 focus:ring-danger"
              />
              <Button size="lg" block className="mt-3 !bg-danger !text-white" disabled={confirmText.trim().toUpperCase() !== 'DELETE'} onClick={() => void deleteEverything()}>
                Delete everything
              </Button>
            </>
          )}
          <Button
            size="lg"
            block
            variant="plain"
            className="mt-1"
            onClick={() => {
              setDeleteStep(0);
              setConfirmText('');
            }}
          >
            Cancel
          </Button>
        </div>
      </Sheet>
    </>
  );
}
