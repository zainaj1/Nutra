import { loadActivePlan, loadActivePlanId, parsePlanId } from '../../src/features/plan';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const respondWith = (status: number, body: unknown = {}) => jest.mocked(authenticatedFetch)
    .mockResolvedValueOnce({ ok: status < 400, status, json: async () => body } as Response);

it('returns the trimmed ID of the active plan', async () => {
    respondWith(200, { generation_id: ' plan-1 ' });
    await expect(loadActivePlanId(jest.fn())).resolves.toBe('plan-1');
});

it.each([[404, {}], [204, undefined], [200, null], [200, {}]])('treats status %s with body %j as no plan', async (status, body) => {
    respondWith(status, body);
    await expect(loadActivePlanId(jest.fn())).resolves.toBeNull();
});

it('reports expired sessions and failures separately from having no plan', async () => {
    respondWith(401);
    await expect(loadActivePlanId(jest.fn())).rejects.toThrow('session has expired');
    respondWith(500);
    await expect(loadActivePlanId(jest.fn())).rejects.toThrow('Could not load your meal plan');
});

it.each([undefined, 5, '', '  ', 'null', 'Undefined', 'NONE'])('rejects %j as a plan ID', value => {
    expect(parsePlanId(value)).toBeNull();
});

it.each([['IN_PROGRESS', true], ['COMPLETED', false], [undefined, false]])('reads status %s as unfinished: %s', async (status, isUnfinished) => {
    respondWith(200, { generation_id: 'plan-1', status });
    await expect(loadActivePlan(jest.fn())).resolves.toEqual({ id: 'plan-1', isUnfinished });
});

it('tells a plan that waits to be locked from one that still needs recipes', async () => {
    respondWith(200, { generation_id: 'plan-1', status: 'IN_REVIEW' });
    await expect(loadActivePlan(jest.fn())).resolves.toEqual({ id: 'plan-1', isUnfinished: true, isInReview: true });
});
