import { LocalStorageDriver } from './driver';
import { LocalStorageRepository } from './local/LocalStorageRepository';
import type { Repository } from './repository';

/** The app-wide repository. Swap this line to change the storage backend. */
export const repository: Repository = new LocalStorageRepository(new LocalStorageDriver());
