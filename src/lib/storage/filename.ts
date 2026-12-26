import { StorageError } from './storage-adapter';

/** This API accepts a single filename, not paths or external URIs. */
export function validateFilename(filename: string): void {
    if (typeof filename !== 'string' || !filename.trim() || filename === '.' || filename === '..'
        || /[/\\:?\u0000-\u001f\u007f]/.test(filename)) {
        throw new StorageError('invalid-path', 'Expected a filename without directories or URI syntax');
    }
}
