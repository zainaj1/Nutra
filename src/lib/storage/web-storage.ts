import { validateFilename } from './filename';
import { StorageError, type StorageAdapter } from './storage-adapter';
import { storageFailure } from './storage-errors';

const KEY_PREFIX = 'nutra:file:';

/** Persistent, origin-scoped text storage; does not create downloaded files. */
export class WebStorage implements StorageAdapter {
    private getStorage(): Storage {
        // Access lazily so importing the service during server rendering is safe.
        if (typeof window === 'undefined' || !window.localStorage) {
            throw new StorageError('unavailable', 'Browser storage is unavailable');
        }
        return window.localStorage;
    }

    async read(filename: string): Promise<string | undefined> {
        validateFilename(filename);
        try {
            return this.getStorage().getItem(KEY_PREFIX + filename) ?? undefined;
        } catch (error) {
            throw storageFailure(error, 'read', filename);
        }
    }

    async write(filename: string, contents: string): Promise<void> {
        validateFilename(filename);
        try {
            this.getStorage().setItem(KEY_PREFIX + filename, contents);
        } catch (error) {
            throw storageFailure(error, 'write', filename);
        }
    }

    async deleteMatching(matches: (filename: string) => boolean): Promise<void> {
        try {
            const storage = this.getStorage();
            // Listed first, because removing a key moves the others.
            const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? '');
            for (const key of keys) {
                if (key.startsWith(KEY_PREFIX) && matches(key.slice(KEY_PREFIX.length))) storage.removeItem(key);
            }
        } catch (error) {
            throw storageFailure(error, 'delete');
        }
    }
}
