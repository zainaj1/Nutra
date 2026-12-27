import { StorageError, type StorageErrorCode } from './storage-adapter';

type FailureCode = StorageErrorCode | 'missing';

const platformCodes = new Map<string, FailureCode>([
    ...['EACCES', 'EPERM', 'ERR_MISSING_PERMISSION', 'SecurityError', 'NotAllowedError'].map(code => [code, 'permission-denied'] as const),
    ...['ENOSPC', 'EDQUOT', 'QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'].map(code => [code, 'storage-full'] as const),
    ...['EISDIR', 'EEXIST', 'ENOTDIR', 'ERR_INVALID_TYPE_FILE', 'ERR_INVALID_TYPE_DIRECTORY'].map(code => [code, 'conflict'] as const),
    ...['EINVAL', 'ENAMETOOLONG', 'ERR_INVALID_URI'].map(code => [code, 'invalid-path'] as const),
    ['ENOENT', 'missing'],
    ...['ENODEV', 'ENXIO', 'InvalidStateError'].map(code => [code, 'unavailable'] as const),
]);

/** Prefer exact platform codes; Expo sometimes exposes only a wrapped message. */
export function classifyStorageFailure(error: unknown, filename?: string): FailureCode {
    if (error instanceof StorageError) return error.code;
    if (!error || typeof error !== 'object') return 'unknown';
    const { code, name, message } = error as { code?: unknown; name?: unknown; message?: unknown };
    for (const value of [code, name]) {
        if (typeof value === 'string') {
            const classified = platformCodes.get(value);
            if (classified) return classified;
        }
    }
    let diagnostic = typeof message === 'string' ? message : '';
    // Filenames can themselves contain diagnostic words; do not classify those.
    if (filename) {
        diagnostic = diagnostic.split(filename).join('<file>');
        diagnostic = diagnostic.split(encodeURIComponent(filename)).join('<file>');
    }
    // Android FileNotFoundException may actually mean permission denied.
    if (/\b(EACCES|EPERM)\b|missing permission|permission denied|don[’']t have permission|access denied|not permitted/i.test(diagnostic)) return 'permission-denied';
    if (/\b(ENOSPC|EDQUOT)\b|no space left|disk.*full|not enough space|isn[’']t enough space/i.test(diagnostic)) return 'storage-full';
    if (/\b(EISDIR|EEXIST|ENOTDIR)\b|already exists|is a directory|not a directory/i.test(diagnostic)) return 'conflict';
    if (/\b(EINVAL|ENAMETOOLONG)\b|invalid (path|uri)|name too long/i.test(diagnostic)) return 'invalid-path';
    if (/\bENOENT\b|no such file|does not exist|doesn[’']t exist/i.test(diagnostic)) return 'missing';
    if (/\b(ENODEV|ENXIO)\b|not available|unavailable/i.test(diagnostic)) return 'unavailable';
    return 'unknown';
}

export function storageFailure(error: unknown, operation: 'read' | 'write' | 'delete', filename?: string): StorageError {
    if (error instanceof StorageError) return error;
    const code = classifyStorageFailure(error, filename);
    // A missing target during a write or delete is a failure, never a successful no-op.
    return new StorageError(code === 'missing' ? 'unavailable' : code, `Failed to ${operation} file`, error);
}
