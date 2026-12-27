import { loadHomeRecipes } from '../../src/features/recipes/api/recipes-api';
import { clearRecipeCards, subscribeToRecipeSync, syncRecipes } from '../../src/features/recipes/api/recipe-sync';

jest.mock('../../src/features/recipes/api/recipes-api', () => ({ loadHomeRecipes: jest.fn() }));
const empty = { recipes: [], meals: [], generationId: null, planSetup: false };
beforeEach(() => jest.resetAllMocks());

it('publishes the current backend result only to the matching account', async () => {
    jest.mocked(loadHomeRecipes).mockResolvedValue(empty);
    const current = jest.fn();
    const other = jest.fn();
    const stop = subscribeToRecipeSync('a', current);
    const stopOther = subscribeToRecipeSync('b', other);
    const token = jest.fn();
    try {
        await syncRecipes('a', token);
        expect(loadHomeRecipes).toHaveBeenCalledWith(token);
        expect(current).toHaveBeenCalledWith(empty);
        expect(other).not.toHaveBeenCalled();
    } finally { stop(); stopOther(); }
});

it('shares an in-flight sync and does not publish errors; a later retry works', async () => {
    let reject!: (error: Error) => void;
    jest.mocked(loadHomeRecipes).mockReturnValueOnce(new Promise((_resolve, fail) => { reject = fail; }));
    const listener = jest.fn();
    const stop = subscribeToRecipeSync('a', listener);
    try {
        const first = syncRecipes('a', jest.fn());
        expect(syncRecipes('a', jest.fn())).toBe(first);
        reject(new Error('Offline'));
        await expect(first).rejects.toThrow('Offline');
        expect(listener).not.toHaveBeenCalled();
        jest.mocked(loadHomeRecipes).mockResolvedValue(empty);
        await syncRecipes('a', jest.fn());
        expect(listener).toHaveBeenCalledTimes(1);
    } finally { stop(); }
});


it('clearing cards invalidates a late sync response', async () => {
    let finish!: (value: Awaited<ReturnType<typeof loadHomeRecipes>>) => void;
    jest.mocked(loadHomeRecipes).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const listener = jest.fn();
    const stop = subscribeToRecipeSync('reset-user', listener);
    try {
        const request = syncRecipes('reset-user', jest.fn());
        clearRecipeCards('reset-user');
        expect(listener).toHaveBeenCalledWith(empty);
        finish({ recipes: [], meals: [], planSetup: true, generationId: 'deleted-plan' });
        await request;
        expect(listener).toHaveBeenCalledTimes(1);
    } finally { stop(); }
});
