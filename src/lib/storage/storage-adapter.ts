/** Text storage using single filenames, such as 'user-plan.json'; directories and URIs are rejected. */
export interface StorageAdapter {
    /** Return undefined only for a missing file; throw StorageError on failure. */
    read(filename: string): Promise<string | undefined>;
    /** Create or replace a file; throw StorageError on failure. */
    write(filename: string, contents: string): Promise<void>;
    /** Delete every file whose name matches; throw StorageError on failure. */
    deleteMatching(matches: (filename: string) => boolean): Promise<void>;
}

export type StorageErrorCode =
    | 'permission-denied'
    | 'conflict'
    | 'storage-full'
    | 'unavailable'
    | 'invalid-path'
    | 'unsupported-platform'
    | 'unknown';

/** Adapters translate platform errors into these shared categories. */
export class StorageError extends Error {
    constructor(
        public readonly code: StorageErrorCode,
        message: string,
        public readonly originalError?: unknown,
    ) {
        super(message);
        this.name = 'StorageError';
    }
}
