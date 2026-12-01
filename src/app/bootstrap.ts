import { repository } from '@/data';
import type { LoadResult } from '@/data/repository';
import { bindRepository, hydrateStores, isStorageFull, onPersistError } from '@/stores/sync';
import { useMeta } from '@/stores/meta';
import { requestPersistentStorage } from '@/lib/persist';
import { useToasts } from '@/ui/toast';
import { installAudioUnlock } from '@/lib/audio';
import { dailyRestorePoint, installSafetyNet, recoverFromMirrorIfNeeded } from './safetyNet';

/** Loads (and migrates) all data, hydrates stores and wires write-through persistence. */
export async function bootstrap(): Promise<LoadResult> {
  const result = await repository.load();
  hydrateStores(result.snapshot);
  bindRepository(repository);
  installAudioUnlock();

  // Safety net: if localStorage lost its data but the IndexedDB mirror has it, bring it back.
  const recovered = await recoverFromMirrorIfNeeded(result.snapshot);
  installSafetyNet();
  if (recovered) {
    window.setTimeout(() => useToasts.getState().show({ message: 'Your data was restored from the automatic backup.', durationMs: 6000 }), 1200);
  }
  window.setTimeout(() => void dailyRestorePoint(), 4000);

  onPersistError((e) => {
    console.error(e);
    useToasts.getState().show({
      message: isStorageFull(e)
        ? 'Storage is full. Export a backup in Settings → Data.'
        : 'Couldn’t save your last change.',
      durationMs: 8000,
    });
  });

  // Ask the browser to keep our data (fire and forget; result shown in Settings).
  void requestPersistentStorage().then((persist) => useMeta.getState().update({ persist }));

  return result;
}
