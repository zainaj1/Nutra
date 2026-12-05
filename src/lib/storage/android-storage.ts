import type { StorageAdapter } from './storage-adapter';

/** Interface preview only; no files are read or written yet. */
export class AndroidStorage implements StorageAdapter {
    async read(_filename: string): Promise<string | undefined> {
        // pass — implement android reading and error translation here.
        return undefined;
    }

    async write(_filename: string, _contents: string): Promise<void> {
        // pass — implement android writing and error translation here.
    }
}
