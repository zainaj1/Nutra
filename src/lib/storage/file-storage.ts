import type { StorageAdapter } from './storage-adapter';
import { StorageError } from './storage-adapter';

/** Central place for future retry, fallback, and operation-order policies. */
export class FileStorage {
    constructor(private readonly adapter: StorageAdapter) {}

    /** Missing files return undefined. Other failures reject with StorageError. */
    async read(filename: string): Promise<string | undefined> {
        try {
            return await this.adapter.read(filename);
        } catch (error) {
            throw this.normalizeError(error, 'read');
        }
    }

    /** Failures propagate to the caller; retries are not implemented yet. */
    async write(filename: string, contents: string): Promise<void> {
        try {
            await this.adapter.write(filename, contents);
        } catch (error) {
            throw this.normalizeError(error, 'write');
        }
    }

    private normalizeError(error: unknown, operation: 'read' | 'write'): StorageError {
        // Preserve adapter classifications and the original diagnostic information.
        if (error instanceof StorageError) return error;
        return new StorageError('unknown', `Failed to ${operation} file`, error);
    }
}
