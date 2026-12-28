import { fileStorage, StorageError } from '../../src/lib/file-storage';
import { getPlanIntent, replacePlanIntent, saveIntentPlan, startNewPlanIntent } from '../../src/features/plan/api/plan-creation-intent';

jest.mock('../../src/lib/file-storage', () => ({
    fileStorage: { read: jest.fn(), write: jest.fn() },
    StorageError: jest.requireActual('../../src/lib/storage/storage-adapter').StorageError,
}));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => `key-${Math.random()}`) }));

const files = new Map<string, string>();
const base = 'https://example.test/api/plan_generations';
const user = 'user-1';
const filename = `plan-intent-${encodeURIComponent(user)}-${encodeURIComponent(base)}.json`;
const requirements = { cook_days: 3, number_of_people: 2, meals: ['dinner'] };

beforeEach(() => {
    jest.resetAllMocks();
    files.clear();
    jest.mocked(fileStorage.read).mockImplementation(async name => files.get(name));
    jest.mocked(fileStorage.write).mockImplementation(async (name, text) => { files.set(name, text); });
    jest.requireMock('expo-crypto').randomUUID.mockImplementation(() => `key-${Math.random()}`);
});

it('concurrent readers persist one key and all reuse it', async () => {
    const intents = await Promise.all(Array.from({ length: 5 }, () => getPlanIntent(base, user, requirements)));
    expect(new Set(intents.map(intent => intent.key)).size).toBe(1);
    expect(fileStorage.write).toHaveBeenCalledTimes(1);
    expect(JSON.parse(files.get(filename)!)).toEqual(intents[0]);
});

it('does not resolve an intent until its key has been persisted', async () => {
    let finish!: () => void;
    jest.mocked(fileStorage.write).mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
    const completed = jest.fn();
    const pending = getPlanIntent(base, user, requirements).then(completed);
    for (let tick = 0; tick < 10 && !finish; tick++) await Promise.resolve();
    expect(finish).toBeDefined();
    expect(completed).not.toHaveBeenCalled();
    finish();
    await pending;
    expect(completed).toHaveBeenCalledTimes(1);
});

it('does not let a late response overwrite a deliberately new intent', async () => {
    const old = await getPlanIntent(base, user, requirements);
    const replacement = startNewPlanIntent(base, user);
    const lateResponse = saveIntentPlan(base, user, old, 'old-plan');
    const next = await replacement;
    await lateResponse;
    expect(JSON.parse(files.get(filename)!)).toEqual(next);
    expect(next.key).not.toBe(old.key);
});

it('does not recreate a removed intent from a late response', async () => {
    const old = await getPlanIntent(base, user, requirements);
    files.clear();
    await saveIntentPlan(base, user, old, 'old-plan');
    expect(files.size).toBe(0);
});

it.each(['not json', 'null', '{}', '{"key":" "}', '{"key":"ok","planId":42}', '{"key":"ok","requirements":{}}'])('rejects corrupt data without silently replacing its key: %s', async contents => {
    files.set(filename, contents);
    await expect(getPlanIntent(base, user, requirements)).rejects.toThrow('Please start a new plan');
    expect(fileStorage.write).not.toHaveBeenCalled();
});

it('preserves permission failures and permits a later retry', async () => {
    const error = new StorageError('permission-denied', 'Cannot read');
    jest.mocked(fileStorage.read).mockRejectedValueOnce(error);
    await expect(getPlanIntent(base, user, requirements)).rejects.toBe(error);
    expect(fileStorage.write).not.toHaveBeenCalled();
    await expect(getPlanIntent(base, user, requirements)).resolves.toHaveProperty('key');
});

it('propagates asynchronous save failures and retains the previous key for retry', async () => {
    const intent = await getPlanIntent(base, user, requirements);
    const error = new StorageError('storage-full', 'Cannot save');
    jest.mocked(fileStorage.write).mockRejectedValueOnce(error);
    await expect(saveIntentPlan(base, user, intent, 'plan-1')).rejects.toBe(error);
    expect((await getPlanIntent(base, user, requirements)).key).toBe(intent.key);
    await saveIntentPlan(base, user, intent, 'plan-1');
    expect((await getPlanIntent(base, user, requirements)).planId).toBe('plan-1');
});

it('replaces a finished request once, and never a newer one', async () => {
    const finished = await getPlanIntent(base, user, requirements);
    const replacement = await replacePlanIntent(base, user, finished.key, requirements);
    expect(replacement).toEqual({ key: expect.any(String), requirements });
    expect(replacement.key).not.toBe(finished.key);
    expect(await replacePlanIntent(base, user, finished.key, requirements)).toEqual(replacement);

    const otherRequirements = { ...requirements, cook_days: 7 };
    await expect(replacePlanIntent(base, user, finished.key, otherRequirements)).rejects.toThrow(/Start a new plan/);
    expect(JSON.parse(files.get(filename)!)).toEqual(replacement);
});
