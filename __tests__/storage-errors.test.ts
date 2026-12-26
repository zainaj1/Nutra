import { classifyStorageFailure } from '../src/lib/storage/storage-errors';

describe('storage error classification regressions', () => {
    it('trusts a native error code over words in a filename', () => {
        expect(classifyStorageFailure({ code: 'ENOENT', message: 'No such file: permission.json' })).toBe('missing');
        expect(classifyStorageFailure({ code: 'ENOSPC', message: 'Cannot write permission.json' })).toBe('storage-full');
    });

    it('recognizes the iOS localized full-disk diagnostic', () => {
        expect(classifyStorageFailure({ message: 'The file couldn’t be saved because there isn’t enough space.' })).toBe('storage-full');
    });

    it('does not infer a failure type from an unrecognized error code containing another code', () => {
        expect(classifyStorageFailure({ code: 'CUSTOM_ENOENT_WRAPPER' })).toBe('unknown');
    });
});

it.each(['permission denied.json', 'does not exist.json', 'ENOENT.json'])('ignores diagnostic words in filename %s', filename => {
    expect(classifyStorageFailure({ message: `Failed to decode ${filename}` }, filename)).toBe('unknown');
    expect(classifyStorageFailure({ message: `Failed to decode ${encodeURIComponent(filename)}` }, filename)).toBe('unknown');
});
