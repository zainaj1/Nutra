import type { StorageAdapter } from './storage-adapter';

/** Interface preview only; no files are read or written yet. */
export class IOSStorage implements StorageAdapter {
    async read(_filename: string): Promise<string | undefined> {
        // pass — implement ios reading and error translation here.
        return undefined;
    }

    async write(_filename: string, _contents: string): Promise<void> {
        // pass — implement ios writing and error translation here.
    }
}
