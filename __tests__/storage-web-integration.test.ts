import { WebStorage } from '../src/lib/storage/web-storage';

// Create a DOM explicitly: the React Native preset cannot run inside Jest's jsdom environment.
const { JSDOM } = jest.requireActual<{ JSDOM: new (html: string, options: { url: string }) => { window: Window & { close(): void } } }>('jsdom');
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
let browser: { window: Window & { close(): void } };
beforeEach(() => {
    browser = new JSDOM('', { url: 'https://nutra.test' });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: browser.window });
});
afterEach(() => {
    browser.window.close();
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
});

it('round-trips text through the DOM storage implementation across adapter instances', async () => {
    await new WebStorage().write('plan.json', '🥕 café');
    expect(window.localStorage.getItem('nutra:file:plan.json')).toBe('🥕 café');
    await expect(new WebStorage().read('plan.json')).resolves.toBe('🥕 café');
    await new WebStorage().write('plan.json', '');
    await expect(new WebStorage().read('plan.json')).resolves.toBe('');
    await expect(new WebStorage().read('missing.json')).resolves.toBeUndefined();
});

it('reports quota exhaustion and preserves previously stored contents', async () => {
    const storage = new WebStorage();
    await storage.write('plan.json', 'previous contents');
    await expect(storage.write('plan.json', 'x'.repeat(5_000_001))).rejects.toMatchObject({ code: 'storage-full' });
    await expect(storage.read('plan.json')).resolves.toBe('previous contents');
});

it('deletes only the files that match, and nothing of other programs', async () => {
    const storage = new WebStorage();
    for (const name of ['a-user_1.json', 'b-user_1.json', 'c-user_1.json', 'a-user_2.json']) await storage.write(name, '{}');
    window.localStorage.setItem('clerk-user_1', 'kept');
    await storage.deleteMatching(name => name.includes('user_1'));
    expect(Object.keys(window.localStorage).sort()).toEqual(['clerk-user_1', 'nutra:file:a-user_2.json']);
});
