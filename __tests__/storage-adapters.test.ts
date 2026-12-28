import { Directory, File, Paths } from 'expo-file-system';

import { AndroidStorage } from '../src/lib/storage/android-storage';
import { IOSStorage } from '../src/lib/storage/ios-storage';
import { WebStorage } from '../src/lib/storage/web-storage';

jest.mock('expo-file-system', () => ({ Directory: jest.fn(), File: jest.fn(), Paths: { document: 'file:///documents/' } }));

const mockFile = jest.mocked(File);
const text = jest.fn();
const write = jest.fn();

beforeEach(() => {
    jest.resetAllMocks();
    mockFile.mockImplementation(() => ({ text, write }) as unknown as File);
});

describe.each([['iOS', IOSStorage], ['Android', AndroidStorage]] as const)('%s storage', (_, Constructor) => {
    it('reads Unicode and empty contents from the document directory', async () => {
        const storage = new Constructor();
        text.mockResolvedValueOnce('🥕 café').mockResolvedValueOnce('');
        await expect(storage.read('plan.json')).resolves.toBe('🥕 café');
        await expect(storage.read('empty.txt')).resolves.toBe('');
        expect(mockFile).toHaveBeenNthCalledWith(1, Paths.document, 'plan.json');
        expect(mockFile).toHaveBeenNthCalledWith(2, Paths.document, 'empty.txt');
    });

    it('creates or replaces contents and awaits completion', async () => {
        let finish!: () => void;
        write.mockReturnValue(new Promise<void>(resolve => { finish = resolve; }));
        const completed = jest.fn();
        const pending = new Constructor().write('plan.json', '🥕').then(completed);
        await Promise.resolve();
        expect(completed).not.toHaveBeenCalled();
        expect(write).toHaveBeenCalledWith('🥕');
        expect(mockFile).toHaveBeenCalledWith(Paths.document, 'plan.json');
        finish();
        await pending;
        expect(completed).toHaveBeenCalledTimes(1);
    });

    it.each([
        { code: 'ENOENT' },
        { message: 'The file “plan.json” couldn’t be opened because it doesn’t exist.' },
        { message: 'java.io.FileNotFoundException: open failed: ENOENT (No such file or directory)' },
    ])('returns undefined only for a missing file (%j)', async error => {
        text.mockRejectedValue(error);
        await expect(new Constructor().read('plan.json')).resolves.toBeUndefined();
    });

    it.each([
        [{ code: 'ERR_MISSING_PERMISSION' }, 'permission-denied'],
        [{ message: 'FileNotFoundException: EACCES (Permission denied)' }, 'permission-denied'],
        [{ code: 'ENOSPC' }, 'storage-full'],
        [{ code: 'ERR_INVALID_TYPE_FILE' }, 'conflict'],
        [{ code: 'ENAMETOOLONG' }, 'invalid-path'],
        [{ code: 'ENODEV' }, 'unavailable'],
        [new Error('Unexpected native failure'), 'unknown'],
    ])('classifies read and write failures (%j)', async (error, code) => {
        text.mockRejectedValue(error);
        write.mockRejectedValue(error);
        const storage = new Constructor();
        await expect(storage.read('plan.json')).rejects.toMatchObject({ code, originalError: error });
        await expect(storage.write('plan.json', '{}')).rejects.toMatchObject({ code, originalError: error });
    });

    it('does not swallow a missing directory during a write', async () => {
        write.mockRejectedValue({ code: 'ENOENT' });
        await expect(new Constructor().write('plan.json', '{}')).rejects.toMatchObject({ code: 'unavailable' });
    });

    it('deletes only the files that match, and no folders', async () => {
        const entry = (name: string) => ({ name, delete: jest.fn() });
        const fileNamed = (name: string) => Object.assign(Object.create(File.prototype), entry(name));
        const [mine, other, folder] = [fileNamed('draft-user_1.json'), fileNamed('draft-user_2.json'), entry('user_1')];
        jest.mocked(Directory).mockImplementation(() => ({ list: () => [mine, other, folder] }) as unknown as Directory);
        await new Constructor().deleteMatching(name => name.includes('user_1'));
        expect([mine, other, folder].map(item => item.delete.mock.calls.length)).toEqual([1, 0, 0]);
    });

    it('translates constructor errors', async () => {
        mockFile.mockImplementation(() => { throw { code: 'ERR_INVALID_TYPE_FILE' }; });
        await expect(new Constructor().read('folder')).rejects.toMatchObject({ code: 'conflict' });
    });
});

describe('web storage', () => {
    const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
    let data: Map<string, string>;
    let browserStorage: { getItem: jest.Mock; setItem: jest.Mock };

    beforeEach(() => {
        data = new Map();
        browserStorage = {
            getItem: jest.fn((key: string) => data.get(key) ?? null),
            setItem: jest.fn((key: string, value: string) => { data.set(key, value); }),
        };
        Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: browserStorage } });
    });

    afterEach(() => {
        if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
        else Reflect.deleteProperty(globalThis, 'window');
    });

    it('persists across instances, replaces contents, and preserves other keys', async () => {
        data.set('unrelated', 'keep');
        await new WebStorage().write('plan.json', '🥕 café');
        await expect(new WebStorage().read('plan.json')).resolves.toBe('🥕 café');
        await new WebStorage().write('plan.json', '');
        await expect(new WebStorage().read('plan.json')).resolves.toBe('');
        await expect(new WebStorage().read('missing.json')).resolves.toBeUndefined();
        expect(data).toEqual(new Map([['unrelated', 'keep'], ['nutra:file:plan.json', '']]));
    });

    it.each([
        ['SecurityError', 'permission-denied'],
        ['NotAllowedError', 'permission-denied'],
        ['QuotaExceededError', 'storage-full'],
        ['InvalidStateError', 'unavailable'],
        ['UnexpectedError', 'unknown'],
    ])('translates %s without swallowing failures', async (name, code) => {
        const error = Object.assign(new Error('Storage failed'), { name });
        browserStorage.getItem.mockImplementation(() => { throw error; });
        browserStorage.setItem.mockImplementation(() => { throw error; });
        await expect(new WebStorage().read('plan.json')).rejects.toMatchObject({ code, originalError: error });
        await expect(new WebStorage().write('plan.json', '{}')).rejects.toMatchObject({ code, originalError: error });
    });

    it('handles security errors from the localStorage getter', async () => {
        Object.defineProperty(window, 'localStorage', { get() { throw { name: 'SecurityError' }; } });
        await expect(new WebStorage().read('plan.json')).rejects.toMatchObject({ code: 'permission-denied' });
        await expect(new WebStorage().write('plan.json', '{}')).rejects.toMatchObject({ code: 'permission-denied' });
    });

    it('can be constructed without a browser but reports unavailable on operations', async () => {
        Reflect.deleteProperty(globalThis, 'window');
        const storage = new WebStorage();
        await expect(storage.read('plan.json')).rejects.toMatchObject({ code: 'unavailable' });
        await expect(storage.write('plan.json', '{}')).rejects.toMatchObject({ code: 'unavailable' });
    });
});

describe.each([IOSStorage, AndroidStorage, WebStorage])('filename validation (%p)', Constructor => {
    it.each(['', ' ', '.', '..', '../plan.json', '/plan.json', 'sub/plan.json', 'sub\\plan.json', 'file:plan', 'bad\0name'])('rejects %j before accessing storage', async filename => {
        const storage = new Constructor();
        await expect(storage.read(filename)).rejects.toMatchObject({ code: 'invalid-path' });
        await expect(storage.write(filename, '{}')).rejects.toMatchObject({ code: 'invalid-path' });
        expect(mockFile).not.toHaveBeenCalled();
    });
});
