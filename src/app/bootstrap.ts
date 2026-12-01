import { repository } from '@/data';
import type { LoadResult } from '@/data/repository';
import { bindRepository, hydrateStores, isStorageFull, onPersistError } from '@/stores/sync';
import { useMeta } from '@/stores/meta';
import { requestPersistentStorage } from '@/lib/persist';
import { useToasts } from '@/ui/toast';
import { installAudioUnlock } from '@/lib/audio';
import { initSync } from '@/sync/controller';

/** Loads (and migrates) all data, hydrates stores and wires write-through persistence. */
export async function bootstrap(): Promise<LoadResult> {
  const result = await repository.load();
  hydrateStores(result.snapshot);
  bindRepository(repository);
  installAudioUnlock();
  initSync();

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
