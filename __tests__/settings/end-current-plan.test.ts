import { startNewPlanIntent } from '../../src/features/plan/api/plan-creation-intent';
import { clearRecipeCards } from '../../src/features/recipes/api/recipe-sync';
import { endCurrentPlan } from '../../src/features/settings/api/end-current-plan';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('../../src/features/plan/api/plan-creation-intent', () => ({ startNewPlanIntent: jest.fn() }));
jest.mock('../../src/features/recipes/api/recipe-sync', () => ({ clearRecipeCards: jest.fn() }));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const getToken = jest.fn();
const response = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body }) as Response;
const activePlan = (status: string) => response(200, { generation_id: 'plan/1', status });

beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(startNewPlanIntent).mockResolvedValue({ key: 'fresh-key' });
});

it('ends the active plan, then clears Home and the saved request', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(activePlan('COMPLETED')).mockResolvedValueOnce(response(204));
    await endCurrentPlan('user-1', getToken);
    expect(authenticatedFetch).toHaveBeenLastCalledWith(
        getToken, expect.stringMatching(/\/plan_generations\/plan%2F1\/end$/), { method: 'POST' },
    );
    expect(clearRecipeCards).toHaveBeenCalledWith('user-1');
    expect(startNewPlanIntent).toHaveBeenCalledWith(expect.stringMatching(/\/plan_generations$/), 'user-1');
});

it.each([['no plan', response(404)], ['an unfinished plan', activePlan('IN_PROGRESS')]])('ends nothing with %s', async (_label, active) => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(active);
    await expect(endCurrentPlan('user-1', getToken)).rejects.toThrow('You have no current plan to end.');
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
    expect(clearRecipeCards).not.toHaveBeenCalled();
});

it('keeps the plan on Home when the server cannot end it', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(activePlan('COMPLETED')).mockResolvedValueOnce(response(503));
    await expect(endCurrentPlan('user-1', getToken)).rejects.toThrow();
    expect(clearRecipeCards).not.toHaveBeenCalled();
    expect(startNewPlanIntent).not.toHaveBeenCalled();
});

it('still succeeds when the saved request cannot be reset', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(activePlan('COMPLETED')).mockResolvedValueOnce(response(204));
    jest.mocked(startNewPlanIntent).mockRejectedValueOnce(new Error('Storage full'));
    await expect(endCurrentPlan('user-1', getToken)).resolves.toBeUndefined();
});
