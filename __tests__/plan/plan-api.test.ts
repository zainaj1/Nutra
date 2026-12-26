import { decideCandidate, loadPlan, PlanRequestError, requestCandidate } from '../../src/features/plan/api/plan-api';
import { isPlanComplete } from '../../src/features/plan/domain/is-plan-complete';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const plan = { generation_id: 'plan-1', status: 'IN_PROGRESS' as const, accepted_recipe_count: 0, required_recipe_count: 3 };
const candidate = {
    recipe_id: 'r1', name: 'Rice bowl', cookingDetails: { cookTime: '20 min', difficulty: 1 },
    nutritionPerServing: { protein: 1, fat: 1, carbohydrates: 1 },
};
const getToken = jest.fn();
const respondWith = (body: unknown, status = 200) => jest.mocked(authenticatedFetch)
    .mockResolvedValueOnce({ ok: status < 400, status, json: async () => body } as Response);

it.each([null, {}, { ...plan, generation_id: '' }, { ...plan, accepted_recipe_count: '0' }])('rejects an unusable plan: %j', async body => {
    respondWith(body);
    await expect(loadPlan(getToken, 'plan-1', 'Failed')).rejects.toThrow('did not return a valid meal plan');
});

it('accepts a plan with fields the app does not know', async () => {
    respondWith({ ...plan, requirements: {}, added_later: true });
    await expect(loadPlan(getToken, 'plan-1', 'Failed')).resolves.toMatchObject(plan);
});

it('reports the status, code and readable message of a refused request', async () => {
    respondWith({ error: 'no_active_candidate', reason: 'Internal wording' }, 409);
    const failure = await decideCandidate(getToken, 'plan-1', 'r1', 'accept').catch(error => error);
    expect(failure).toBeInstanceOf(PlanRequestError);
    expect(failure).toMatchObject({ status: 409, code: 'no_active_candidate', message: 'That recipe is no longer available. Your accepted recipes are saved.' });
});

it.each([null, { ...candidate, nutritionPerServing: {} }, { ...candidate, recipe_id: undefined }])('rejects an unusable recipe: %j', async body => {
    respondWith(body);
    await expect(requestCandidate(getToken, 'plan-1')).rejects.toThrow('did not return a valid recipe');
});

it.each([
    ['the next recipe', candidate, candidate],
    ['nothing when the accepted recipe comes back', { ...candidate, status: 'ACCEPTED' }, null],
    ['nothing when the reply is unusable', {}, null],
])('returns %s after a decision', async (_label, body, expected) => {
    respondWith(body);
    await expect(decideCandidate(getToken, 'plan-1', 'r1', 'reject')).resolves.toEqual(expected);
});

it('does not report a saved decision as failed when its reply cannot be read', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce({ ok: true, status: 201, json: async () => { throw new SyntaxError('cut off'); } } as unknown as Response);
    await expect(decideCandidate(getToken, 'plan-1', 'r1', 'accept')).resolves.toBeNull();
});

it('trusts the plan status over the counts', () => {
    expect(isPlanComplete({ ...plan, accepted_recipe_count: 3 })).toBe(false);
    expect(isPlanComplete({ ...plan, status: 'COMPLETED' })).toBe(true);
    expect(isPlanComplete({ ...plan, status: undefined, accepted_recipe_count: 3 })).toBe(true);
});
