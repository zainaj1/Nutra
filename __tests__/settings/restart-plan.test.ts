import { fileStorage } from '../../src/lib/file-storage';
import { startNewPlanIntent } from '../../src/features/plan/api/plan-creation-intent';
import { clearRecipeCards } from '../../src/features/recipes/api/recipe-sync';
import { restartPlan } from '../../src/features/settings/api/restart-plan';

jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));
jest.mock('../../src/features/plan/api/plan-creation-intent', () => ({ startNewPlanIntent: jest.fn() }));
jest.mock('../../src/features/recipes/api/recipe-sync', () => ({ clearRecipeCards: jest.fn() }));
const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();
const getToken = jest.fn();
beforeEach(() => {
    jest.resetAllMocks();
    globalThis.fetch = fetchMock;
    getToken.mockResolvedValue('session-token');
    fetchMock.mockResolvedValue({ ok: true, status: 204 });
    jest.mocked(startNewPlanIntent).mockResolvedValue({ key: 'fresh-key' });
    jest.mocked(fileStorage.write).mockResolvedValue(undefined);
});
afterEach(() => { globalThis.fetch = originalFetch; });

it('sends authenticated DELETE then clears the intent, profile details, and cards', async () => {
    await restartPlan('user-1', getToken);
    expect(getToken).toHaveBeenCalledWith({ skipCache: true });
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/api\/plan_generations$/), expect.objectContaining({ method: 'DELETE' }));
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer session-token');
    expect(startNewPlanIntent).toHaveBeenCalledWith(expect.stringMatching(/\/api\/plan_generations$/), 'user-1');
    expect(fileStorage.write).toHaveBeenCalledWith('user-plan.json', '{}');
    expect(clearRecipeCards).toHaveBeenCalledWith('user-1');
});

it.each([401, 403, 500])('preserves local state when DELETE fails with %s', async status => {
    fetchMock.mockResolvedValue({ ok: false, status });
    await expect(restartPlan('user-1', getToken)).rejects.toThrow();
    expect(startNewPlanIntent).not.toHaveBeenCalled();
    expect(fileStorage.write).not.toHaveBeenCalled();
    expect(clearRecipeCards).not.toHaveBeenCalled();
});

it('does not clear local state on network or authentication failures', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Offline'));
    await expect(restartPlan('user-1', getToken)).rejects.toThrow('Offline');
    getToken.mockResolvedValueOnce(null);
    await expect(restartPlan('user-1', getToken)).rejects.toThrow('session has expired');
    expect(fileStorage.write).not.toHaveBeenCalled();
    expect(clearRecipeCards).not.toHaveBeenCalled();
});

it('waits for server success and coalesces duplicate requests', async () => {
    let finish!: (value: { ok: boolean; status: number }) => void;
    fetchMock.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const first = restartPlan('user-1', getToken);
    const second = restartPlan('user-1', getToken);
    expect(second).toBe(first);
    expect(fileStorage.write).not.toHaveBeenCalled();
    finish({ ok: true, status: 204 });
    await first;
    expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('reports partial success when local cleanup fails and permits retry', async () => {
    jest.mocked(fileStorage.write).mockRejectedValueOnce(new Error('Quota exceeded'));
    await expect(restartPlan('user-1', getToken)).rejects.toThrow('server plan was removed, but local cleanup failed');
    expect(clearRecipeCards).toHaveBeenCalledWith('user-1');
    await expect(restartPlan('user-1', getToken)).resolves.toBeUndefined();
});
