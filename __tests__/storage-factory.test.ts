import { Platform } from 'react-native';

import { AndroidStorage } from '../src/lib/storage/android-storage';
import { IOSStorage } from '../src/lib/storage/ios-storage';
import { WebStorage } from '../src/lib/storage/web-storage';
import { createFileStorage, fileStorage, StorageError } from '../src/lib/storage';

// Mock the classes completely: these tests exercise selection, not platform I/O.
jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('../src/lib/storage/ios-storage');
jest.mock('../src/lib/storage/android-storage');
jest.mock('../src/lib/storage/web-storage');

const constructors = [jest.mocked(IOSStorage), jest.mocked(AndroidStorage), jest.mocked(WebStorage)];

beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'ios';
});

afterEach(() => { Platform.OS = 'ios'; });

it.each([
    ['ios', IOSStorage],
    ['android', AndroidStorage],
    ['web', WebStorage],
] as const)('selects only the %s adapter and reuses it across operations', async (platform, Constructor) => {
    const storage = createFileStorage(platform);
    const selected = jest.mocked(Constructor);
    expect(selected).toHaveBeenCalledTimes(1);
    const adapter = selected.mock.instances[0];

    // Changing the platform later must not switch an existing service's adapter.
    Platform.OS = platform === 'web' ? 'ios' : 'web';
    await storage.read('first.json');
    await storage.write('second.json', '{}');
    await storage.read('third.json');

    expect(adapter.read).toHaveBeenNthCalledWith(1, 'first.json');
    expect(adapter.read).toHaveBeenNthCalledWith(2, 'third.json');
    expect(adapter.write).toHaveBeenCalledWith('second.json', '{}');
    expect(selected).toHaveBeenCalledTimes(1);
    for (const other of constructors.filter(candidate => candidate !== selected)) {
        expect(other).not.toHaveBeenCalled();
    }
});

it.each(['ios', 'android', 'web'] as const)('defaults to Platform.OS (%s)', platform => {
    Platform.OS = platform;
    createFileStorage();
    const selected = jest.mocked({ ios: IOSStorage, android: AndroidStorage, web: WebStorage }[platform]);
    expect(selected).toHaveBeenCalledTimes(1);
    for (const other of constructors.filter(candidate => candidate !== selected)) {
        expect(other).not.toHaveBeenCalled();
    }
});

it.each(['windows', 'macos', '', 'unknown'])('rejects unsupported platform %s without creating an adapter', platform => {
    expect(() => createFileStorage(platform)).toThrow(StorageError);
    expect(() => createFileStorage(platform)).toThrow(expect.objectContaining({ code: 'unsupported-platform' }));
    for (const Constructor of constructors) expect(Constructor).not.toHaveBeenCalled();
});

it('shares the same instance through both public entry points', () => {
    const entry = jest.requireActual<typeof import('../src/lib/file-storage')>('../src/lib/file-storage');
    const repeatedImport = jest.requireActual<typeof import('../src/lib/storage')>('../src/lib/storage');
    expect(entry.fileStorage).toBe(fileStorage);
    expect(repeatedImport.fileStorage).toBe(fileStorage);
    for (const Constructor of constructors) expect(Constructor).not.toHaveBeenCalled();
});
