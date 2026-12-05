import { useAuth, useUser } from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import Home from '../src/app/(app)/(tabs)/home';
import { authenticatedFetch } from '../src/lib/authenticated-fetch';
import { startNewPlanIntent } from '../src/lib/plan-creation-intent';
import { type Recipe } from '../src/lib/plan-recipes';

const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({ useLocalSearchParams: jest.fn(), useRouter: () => ({ replace: mockReplace, push: mockPush }) }));
jest.mock('../src/lib/authenticated-fetch', () => ({ authenticatedFetch: jest.fn() }));
jest.mock('../src/lib/plan-creation-intent', () => ({ startNewPlanIntent: jest.fn() }));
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
    expect(authenticatedFetch).toHaveBeenNthCalledWith(1, getToken, expect.stringMatching(/\/plan_generations\/active_plan_generation$/));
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
