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
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({ useLocalSearchParams: jest.fn(), useRouter: () => ({ replace: mockReplace, push: mockPush }) }));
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

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: { username: 'alex' } } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => (
        url.endsWith('/active_plan_generation')
            ? response({ generation_id: 'generation/1' })
            : response([recipe])
    ));
});
afterEach(async () => { await cleanup(); });

it('loads recipes for the active backend plan when Home has no generationId', async () => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenNthCalledWith(1, getToken, expect.stringMatching(/\/plan_generations\/active_plan_generation$/), { signal: undefined });
    expect(authenticatedFetch).toHaveBeenNthCalledWith(2, getToken, expect.stringMatching(/\/plan_generations\/generation%2F1\/recipies$/));

    await fireEvent.press(screen.getByRole('button', { name: 'View groceries' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/plan', params: { generationId: 'generation/1' } });
});

it('shows setup when the active-plan endpoint returns 404', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ detail: 'No active plan generation found' }, 404));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
});

it('shows setup when the active-plan response does not contain a usable generation_id', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({ generation_id: '  ' }));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
});

it('uses a generationId from the route without looking up the active plan', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'linked-plan' });
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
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
    expect(authenticatedFetch).toHaveBeenCalledTimes(2);
});

it('starts setup from the no-plan state', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({}, 404));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Create My Plan' }));
    expect(startNewPlanIntent).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/user-metrics');
});

it('stays on Home when saving a new intent fails asynchronously', async () => {
    jest.mocked(authenticatedFetch).mockResolvedValue(response({}, 404));
    jest.mocked(startNewPlanIntent).mockRejectedValueOnce(new Error('Storage unavailable'));
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Create My Plan' }));
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText(/Could not save your new plan request/)).toBeTruthy();
    jest.mocked(startNewPlanIntent).mockResolvedValueOnce({ key: 'retry-key' });
    await fireEvent.press(screen.getByRole('button', { name: 'Create My Plan' }));
    expect(mockReplace).toHaveBeenCalledTimes(1);
});


it.each(['empty', 'missing', 'updated'])('manual sync replaces local cards with the backend result: %s', async result => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => {
        if (url.endsWith('/active_plan_generation')) return response({ generation_id: 'current-plan' }, result === 'missing' ? 404 : 200);
        return response(result === 'empty' ? [] : [{ ...recipe, name: 'Updated recipe' }]);
    });
    await act(async () => { await syncRecipes('user-1', getToken); });
    expect(screen.queryByText(recipe.name)).toBeNull();
    if (result === 'updated') expect(screen.getByText('Updated recipe')).toBeTruthy();
    else expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy();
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
    jest.mocked(authenticatedFetch).mockResolvedValue(response({}, 404));
    await act(async () => { await syncRecipes('user-1', getToken); });
    jest.mocked(authenticatedFetch).mockResolvedValue(response([recipe]));
    await act(async () => { finish(response({ generation_id: 'old-plan' })); });
    expect(screen.queryByText(recipe.name)).toBeNull();
    expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy();
});


it.each(['empty', 'updated'])('applies a sync performed while Home effects are disconnected: %s', async result => {
    const screen = await render(<Activity mode="visible"><Home /></Activity>);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    await screen.rerender(<Activity mode="hidden"><Home /></Activity>);
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => url.endsWith('/active_plan_generation')
        ? response({ generation_id: 'current-plan' })
        : response(result === 'empty' ? [] : [{ ...recipe, name: 'Updated recipe' }]));
    await act(async () => { await syncRecipes('user-1', getToken); });
    await screen.rerender(<Activity mode="visible"><Home /></Activity>);
    await waitFor(() => expect(screen.queryByText(recipe.name)).toBeNull());
    if (result === 'empty') expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy();
    else expect(screen.getByText('Updated recipe')).toBeTruthy();
});


it.each(['detail', 'reason'])('clears cards when the recipes endpoint confirms a deleted plan (%s)', async field => {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText(recipe.name)).toBeTruthy());
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) => url.endsWith('/active_plan_generation')
        ? response({ generation_id: 'deleted-plan' })
        : response({ [field]: 'Plan generation not found' }, 404));
    await act(async () => { await syncRecipes('user-1', getToken); });
    expect(screen.queryByText(recipe.name)).toBeNull();
    expect(screen.getByRole('button', { name: 'Create My Plan' })).toBeTruthy();
});
