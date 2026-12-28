import { Directory, File, Paths } from 'expo-file-system';

import { validateFilename } from './filename';
import type { StorageAdapter } from './storage-adapter';
import { classifyStorageFailure, storageFailure } from './storage-errors';

/** Shared Expo implementation for app-owned iOS and Android document files. */
export class NativeStorage implements StorageAdapter {
    async read(filename: string): Promise<string | undefined> {
        validateFilename(filename);
        try {
            // Do not use exists: Expo also returns false when read permission is denied.
            return await new File(Paths.document, filename).text();
        } catch (error) {
            if (classifyStorageFailure(error, filename) === 'missing') return undefined;
            throw storageFailure(error, 'read', filename);
        }
    }

    async write(filename: string, contents: string): Promise<void> {
        validateFilename(filename);
        try {
            // Expo write creates or replaces the file; await its asynchronous result.
            await new File(Paths.document, filename).write(contents);
        } catch (error) {
            throw storageFailure(error, 'write', filename);
        }
    }

    async deleteMatching(matches: (filename: string) => boolean): Promise<void> {
        try {
            for (const entry of new Directory(Paths.document).list()) {
                if (entry instanceof File && matches(entry.name)) entry.delete();
            }
        } catch (error) {
            throw storageFailure(error, 'delete');
        }
    }
}
