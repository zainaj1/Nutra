import { syncRecipes } from '../../src/features/recipes/api/recipe-sync';
import { useAuth, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import React, { Activity } from 'react';
import Home from '../../src/app/(app)/(tabs)/home';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { startNewPlanIntent } from '../../src/features/plan/api/plan-creation-intent';
import { type Recipe } from '../../src/features/recipes';

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockFocus: { effect?: () => void } = {};
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(),
    useRouter: () => ({ replace: mockReplace, push: mockPush }),
    useFocusEffect: (effect: () => void) => {
        mockFocus.effect = effect;
        require('react').useEffect(effect, [effect]);
    },
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('../../src/features/plan/api/plan-creation-intent', () => ({ startNewPlanIntent: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children,
    SafeAreaView: ({ children }: any) => children,
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));

const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: null };
const recipe: Recipe = {
    recipe_id: 'recipe-1', meal_slot: 'lunch', name: 'Chicken quinoa bowl', serving_size: 2,
    ingridents: [{ name: 'Chicken breast', quantity: 200, unit: 'g', nutritionPerServing: macros }],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
    instructions: [{ step: 1, description: 'Cook the chicken.' }], image: '',
};
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const getToken = jest.fn();

const isMeals = (url: string) => url.endsWith('/occurrences');
const isStatus = (url: string) => url.endsWith('/user_macros/status');
/** Requests for the plan on screen, without the ones for the targets, the groceries and next week's plan. */
const planRequests = () => jest.mocked(authenticatedFetch).mock.calls
    .filter(([, url]) => !isStatus(url) && !url.includes('/next_plan_generation') && !url.includes('/pantry_items') && !url.includes('/stock?'));
let targets: string;
/** Answer every plan request the same way. */
function answerPlans(data: unknown, status = 200) {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) =>
        isStatus(url) ? response({ targets }) : response(isMeals(url) && status < 400 ? [] : data, status));
}

beforeEach(() => {
    jest.clearAllMocks();
    targets = 'on';
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: { username: 'alex' } } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => (
        url.includes('/active_plan_generation')
            ? response({ generation_id: 'generation/1' })
            : response(isMeals(url) ? [] : [recipe])
    ));
});
afterEach(async () => { await cleanup(); });

it('loads recipes for the active backend plan when Home has no generationId', async () => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenNthCalledWith(1, getToken, expect.stringMatching(/\/plan_generations\/active_plan_generation\?today=\d{4}-\d{2}-\d{2}$/), { signal: undefined });
    expect(authenticatedFetch).toHaveBeenNthCalledWith(2, getToken, expect.stringMatching(/\/plan_generations\/generation%2F1\/recipies$/));

    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('Lunch · 30 min')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: `View recipe: ${recipe.name}` }));
    expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId: 'generation/1', recipeId: 'recipe-1' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'View groceries' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/plan', params: { generationId: 'generation/1' } });
});

it('shows setup when the active-plan endpoint returns 404', async () => {
    answerPlans({ detail: 'No active plan generation found' }, 404);
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy());
    expect(planRequests()).toHaveLength(1);
});

it('shows setup when the active-plan response does not contain a usable generation_id', async () => {
    answerPlans({ generation_id: '  ' });
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy());
    expect(planRequests()).toHaveLength(1);
});

it('uses a generationId from the route without looking up the active plan', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'linked-plan' });
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    expect(planRequests()).toHaveLength(2);
    expect(authenticatedFetch).toHaveBeenCalledWith(getToken, expect.stringMatching(/\/plan_generations\/linked-plan\/recipies$/));
});

it('surfaces a failure from the active-plan lookup', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ detail: 'Unavailable' }, 500));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Recipes unavailable')).toBeTruthy());
    expect(screen.getByText(/Could not load your meal plan/)).toBeTruthy();
});

it('waits for auth before looking up the active plan', async () => {
    jest.mocked(useAuth).mockReturnValue({ getToken, isLoaded: false } as never);
    const screen = await render(<Home />);
    expect(authenticatedFetch).not.toHaveBeenCalled();

    jest.mocked(useAuth).mockReturnValue({ getToken, userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    await screen.rerender(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    expect(planRequests()).toHaveLength(3);
});

it.each([
    ['on', {}],
    ['off', { targets: 'off' }],
])('shows an empty week, not the introduction, to an account with targets %s', async (status, params) => {
    targets = status;
    answerPlans({}, 404);
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Plan your week')).toBeTruthy());
    expect(screen.queryByText('Welcome to Nutra')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'New prep' }));
    expect(startNewPlanIntent).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/food-preferences', params });

    await fireEvent.press(screen.getByRole('button', { name: 'Update my details and goals first' }));
    expect(mockReplace).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/user-metrics');
});

it('introduces the app to a new account, until it has been through setup', async () => {
    targets = 'not_chosen';
    answerPlans({}, 404);
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Welcome to Nutra')).toBeTruthy());
    expect(screen.queryByText('Plan your week')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Create my plan' }));
    expect(startNewPlanIntent).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/user-metrics');

    // Home stays mounted while the user goes through setup in another tab.
    targets = 'on';
    await act(async () => { mockFocus.effect?.(); });
    await waitFor(() => expect(screen.getByText('Plan your week')).toBeTruthy());
});

it.each([
    ['a failed request', async () => response({}, 503)],
    ['an unreadable reply', async () => response({ targets: 'maybe' })],
    ['no connection', async () => { throw new TypeError('Network request failed'); }],
])('offers a retry instead of guessing whether the account is new after %s', async (_label, answerStatus) => {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => isStatus(url) ? answerStatus() : response({}, 404));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Account unavailable')).toBeTruthy());
    expect(screen.queryByText('Welcome to Nutra')).toBeNull();
    expect(screen.queryByText('Plan your week')).toBeNull();
    answerPlans({}, 404);
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByText('Plan your week')).toBeTruthy());
});

it('keeps the empty week when a later status check fails', async () => {
    answerPlans({}, 404);
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Plan your week')).toBeTruthy());
    jest.mocked(authenticatedFetch).mockResolvedValue(response({}, 503));
    await act(async () => { mockFocus.effect?.(); });
    expect(screen.getByText('Plan your week')).toBeTruthy();
});

it('stays on Home when saving a new intent fails asynchronously', async () => {
    answerPlans({}, 404);
    jest.mocked(startNewPlanIntent).mockRejectedValueOnce(new Error('Storage unavailable'));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'New prep' }));
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByText(/Could not save your new plan request/)).toBeTruthy();
    jest.mocked(startNewPlanIntent).mockResolvedValueOnce({ key: 'retry-key' });
    await fireEvent.press(screen.getByRole('button', { name: 'New prep' }));
    expect(mockPush).toHaveBeenCalledTimes(1);
});


it.each(['empty', 'missing', 'updated'])('manual sync replaces local cards with the backend result: %s', async result => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => {
        if (isStatus(url)) return response({ targets });
        if (url.includes('/active_plan_generation')) return response({ generation_id: 'current-plan' }, result === 'missing' ? 404 : 200);
        return response(result === 'empty' || isMeals(url) ? [] : [{ ...recipe, name: 'Updated recipe' }]);
    });
    await act(async () => { await syncRecipes('user-1', getToken); });
    expect(screen.queryByText(recipe.name)).toBeNull();
    if (result === 'updated') expect(screen.getByText('Updated recipe')).toBeTruthy();
    else expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy();
});

it('failed manual sync preserves displayed cards', async () => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    jest.mocked(authenticatedFetch).mockResolvedValue(response({}, 502));
    await act(async () => { await expect(syncRecipes('user-1', getToken)).rejects.toThrow(); });
    expect(screen.getByText(recipe.name)).toBeTruthy();
});

it('an older initial load cannot overwrite a completed manual sync', async () => {
    let finish!: (value: Response) => void;
    jest.mocked(authenticatedFetch).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const screen = await render(<Home />);
    answerPlans({}, 404);
    await act(async () => { await syncRecipes('user-1', getToken); });
    answerPlans([recipe]);
    await act(async () => { finish(response({ generation_id: 'old-plan' })); });
    expect(screen.queryByText(recipe.name)).toBeNull();
    expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy();
});


it.each(['empty', 'updated'])('applies a sync performed while Home effects are disconnected: %s', async result => {
    const screen = await render(<Activity mode="visible"><Home /></Activity>);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    await screen.rerender(<Activity mode="hidden"><Home /></Activity>);
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => isStatus(url) ? response({ targets }) : url.includes('/active_plan_generation')
        ? response({ generation_id: 'current-plan' })
        : response(result === 'empty' || isMeals(url) ? [] : [{ ...recipe, name: 'Updated recipe' }]));
    await act(async () => { await syncRecipes('user-1', getToken); });
    await screen.rerender(<Activity mode="visible"><Home /></Activity>);
    await waitFor(() => expect(screen.queryByText(recipe.name)).toBeNull());
    if (result === 'empty') expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy();
    else expect(screen.getByText('Updated recipe')).toBeTruthy();
});


it.each(['detail', 'reason'])('clears cards when the recipes endpoint confirms a deleted plan (%s)', async field => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => isStatus(url) ? response({ targets }) : url.includes('/active_plan_generation')
        ? response({ generation_id: 'deleted-plan' })
        : response({ [field]: 'Plan generation not found' }, 404));
    await act(async () => { await syncRecipes('user-1', getToken); });
    expect(screen.queryByText(recipe.name)).toBeNull();
    expect(screen.getByRole('button', { name: 'New prep' })).toBeTruthy();
});

it('offers to continue an unfinished plan instead of showing it as this week’s plan', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ generation_id: 'draft/1', status: 'IN_PROGRESS' }));
    const screen = await render(<Home />);
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Continue choosing' })));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: 'draft/1' } });
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('View groceries')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Start a new plan instead' }));
    expect(startNewPlanIntent).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/user-metrics');
});

it('retries a failed load once per tap', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(response({}, 503));
    const screen = await render(<Home />);
    const button = await waitFor(() => screen.getByRole('button', { name: 'Retry' }));
    await act(async () => {
        button.props.onClick?.({ stopPropagation: jest.fn() });
        button.props.onClick?.({ stopPropagation: jest.fn() });
    });
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    // The failed lookup, then one lookup and one request each for recipes and meals.
    expect(planRequests()).toHaveLength(4);
});

it.each([
    [{ status: 'COMPLETED', accepted_recipe_count: 4 }, 'Locked and ready', 'plan-review'],
    [{ status: 'IN_REVIEW', accepted_recipe_count: 4 }, 'Ready to review and lock', 'plan-review'],
    [{ status: 'IN_PROGRESS', accepted_recipe_count: 1 }, '1 of 4 recipes chosen', 'select-meals'],
])('links to next week’s plan: %j', async (progress, description, page) => {
    const next = { generation_id: 'next', required_recipe_count: 4, requirements: { cooking_dates: ['2026-01-19', '2026-01-22'] }, ...progress };
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.includes('/next_plan_generation')) return response(next);
        return response(url.includes('/active_plan_generation') ? { generation_id: 'p1' } : isMeals(url) ? [] : [recipe]);
    });
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(description)).toBeTruthy());
    await fireEvent.press(screen.getByText('Jan 19 – Jan 25'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: `/(app)/(tabs)/(setup)/${page}`, params: { generationId: 'next' } });
});

it('leads to the review when only locking is left', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ generation_id: 'p1', status: 'IN_REVIEW' }));
    const screen = await render(<Home />);
    await fireEvent.press(await waitFor(() => screen.getByText('Review your plan')));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/plan-review', params: { generationId: 'p1' } });
});

it.each([
    [[false, true, false], '2 items to buy'], [[false, true], '1 item to buy'], [[true], 'Nothing left to buy'],
])('says how many groceries are left to buy: %j', async (bought, description) => {
    const items = bought.map((purchased, index) => ({ id: `i${index}`, name: 'Rice', quantity: 1, unit: 'g', aisle: 'pantry', recipe_ids: [], purchased }));
    const answer = jest.mocked(authenticatedFetch).getMockImplementation()!;
    jest.mocked(authenticatedFetch).mockImplementation(async (token, url) => (
        url.includes('/pantry_items') ? response({ items }) : answer(token, url)
    ));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(description)).toBeTruthy());
});

it('keeps the link to the groceries when they cannot be counted', async () => {
    const answer = jest.mocked(authenticatedFetch).getMockImplementation()!;
    jest.mocked(authenticatedFetch).mockImplementation(async (token, url) => (
        url.includes('/pantry_items') ? response({}, 503) : answer(token, url)
    ));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Everything your recipes need')).toBeTruthy());
    expect(screen.queryByRole('alert')).toBeNull();
});
