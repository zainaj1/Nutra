import { useAuth, useClerk, useUser } from '@clerk/expo';
import { Slot } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { useState } from 'react';
import { Text, TextInput } from 'react-native';
import Layout from '../src/app/(app)/_layout';
import Tabs from '../src/app/(app)/(tabs)/_layout';
import Home from '../src/app/(app)/(tabs)/home';
import Recipes from '../src/app/(app)/(tabs)/recipes';
import Recipe from '../src/app/(app)/recipes/[planId]/[recipeId]';
import Settings from '../src/app/(app)/settings';
import { forgetRecipes } from '../src/features/recipes/api/recipe-cache';
import { endCurrentPlan } from '../src/features/settings/api/end-current-plan';
import { authenticatedFetch } from '../src/lib/authenticated-fetch';

// Uses the real router: these tests are about which pages stay mounted.
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useSession: () => ({ session: null }), useUser: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../src/features/settings/api/end-current-plan', () => ({ endCurrentPlan: jest.fn() }));
jest.mock('../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: 446 };
const recipe = {
    recipe_id: 'r1', meal_slot: 'lunch', name: 'Rice bowl', serving_size: 2, image: '',
    ingridents: [{ name: 'Rice', quantity: 200, unit: 'g', nutritionPerServing: macros }],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
    instructions: [{ step: 1, description: 'Cook the rice.' }],
};
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const page = (name: string) => function Page() { return <Text>{name}</Text>; };
const routes = {
    '(app)/_layout': Layout,
    '(app)/(tabs)/_layout': Tabs,
    '(app)/(tabs)/index': page('index'),
    '(app)/(tabs)/home': Home,
    '(app)/(tabs)/recipes': Recipes,
    '(app)/(tabs)/(setup)/_layout': Slot,
    '(app)/(tabs)/(setup)/user-metrics': function Prep() { const [weight, setWeight] = useState(''); return <TextInput accessibilityLabel="Weight" value={weight} onChangeText={setWeight} />; },
    '(app)/(tabs)/plan': page('groceries'),
    '(app)/pantry': page('pantry'),
    '(app)/recipes/[planId]/[recipeId]': Recipe,
    '(app)/settings': Settings,
};
const getToken = jest.fn();
const requests = () => jest.mocked(authenticatedFetch).mock.calls.map(([, url]) => url);
const press = async (role: string, name: string) => { await act(async () => { fireEvent.press(screen.getByRole(role as 'button', { name })); }); };
async function open(initialUrl: string) {
    await renderRouter(routes, { initialUrl });
    await act(async () => {});
}

beforeEach(() => {
    jest.clearAllMocks();
    forgetRecipes('user-1');
    jest.mocked(useAuth).mockReturnValue({ getToken, userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: { firstName: 'Sam' } } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn() } as never);
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url) =>
        response(url.includes('/active_plan_generation') ? { generation_id: 'p1' } : url.endsWith('/occurrences') ? [] : [recipe]));
});
afterEach(async () => { await cleanup(); });

it('returns from Settings to the same recipe, still on its steps, and then to Today', async () => {
    await open('/home');
    await press('button', 'View recipe: Rice bowl');
    expect(screen).toHavePathname('/recipes/p1/r1');
    // The list already had this recipe, so only its substitutes are loaded after Today's other requests.
    expect(requests()).toHaveLength(7);
    expect(requests().slice(3)).toEqual([
        expect.stringContaining('/pantry_items'), expect.stringContaining('/stock?'), expect.stringContaining('/next_plan_generation'), expect.stringMatching(/\/p1\/substitutes$/),
    ]);
    await press('tab', 'Steps, 0 of 1 done');
    await press('button', 'Settings');
    expect(screen).toHavePathname('/settings');
    await press('button', 'Go back');
    expect(screen).toHavePathname('/recipes/p1/r1');
    expect(screen.getByText('Cook the rice.')).toBeTruthy();
    await press('button', 'Go back');
    expect(screen).toHavePathname('/home');
});

it('opens a recipe from a link and goes back to Today', async () => {
    await open('/recipes/p1/r1');
    await waitFor(() => expect(screen.getByText('Rice bowl')).toBeTruthy());
    expect(requests()).toEqual([
        expect.stringMatching(/\/plan_generations\/p1\/recipies$/), expect.stringMatching(/\/plan_generations\/p1\/occurrences$/),
        expect.stringMatching(/\/plan_generations\/p1\/substitutes$/),
    ]);
    await press('button', 'Go back');
    expect(screen).toHavePathname('/home');
});

it('explains a recipe that is no longer in the plan, and retries a failed load', async () => {
    await open('/recipes/p1/gone');
    await waitFor(() => expect(screen.getByText('Recipe not found')).toBeTruthy());
    await cleanup();
    forgetRecipes('user-1');
    jest.mocked(authenticatedFetch).mockResolvedValueOnce(response({}, 503));
    await open('/recipes/p1/r1');
    await waitFor(() => expect(screen.getByText('Recipe unavailable')).toBeTruthy());
    await press('button', 'Retry');
    await waitFor(() => expect(screen.getByText('Rice bowl')).toBeTruthy());
});

it('starts again on Today, without old setup answers, after ending the plan', async () => {
    jest.mocked(endCurrentPlan).mockResolvedValue(undefined);
    await open('/user-metrics');
    await act(async () => { fireEvent.changeText(screen.getByLabelText('Weight'), '150'); });
    const { router } = jest.requireActual<typeof import('expo-router')>('expo-router');
    await act(async () => { router.push('/settings'); });
    await press('button', 'End current plan');
    await press('button', 'Confirm ending plan');
    await waitFor(() => expect(screen).toHavePathname('/home'));
    expect(router.canGoBack()).toBe(false);
    await act(async () => { router.push('/user-metrics'); });
    expect(screen.getByLabelText('Weight').props.value).toBeFalsy();
});
