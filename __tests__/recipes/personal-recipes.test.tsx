import { useAuth, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react-native/pure';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import Layout from '../../src/app/(app)/_layout';
import Tabs from '../../src/app/(app)/(tabs)/_layout';
import Recipes from '../../src/app/(app)/(tabs)/recipes';
import NewRecipe from '../../src/app/(app)/recipes/new';
import PersonalRecipe from '../../src/app/(app)/recipes/personal/[recipeId]';
import { checkRecipe } from '../../src/features/recipes/domain/recipe-form';
import type { PersonalRecipe as SavedRecipe } from '../../src/features/recipes/types';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useSession: () => ({ session: null }), useUser: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
let mockIds = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `new-${++mockIds}` }));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const page = (name: string) => function Page() { return <Text>{name}</Text>; };
const routes = {
    '(app)/_layout': Layout,
    '(app)/(tabs)/_layout': Tabs,
    '(app)/(tabs)/index': page('index'),
    '(app)/(tabs)/home': page('home'),
    '(app)/(tabs)/recipes': Recipes,
    '(app)/(tabs)/(setup)/_layout': Slot,
    '(app)/(tabs)/(setup)/plan-review': page('plan review'),
    '(app)/(tabs)/(setup)/select-meals': page('choosing'),
    '(app)/(tabs)/plan': page('groceries'),
    '(app)/recipes/new': NewRecipe,
    '(app)/recipes/personal/[recipeId]': PersonalRecipe,
};
const couscous: SavedRecipe = { id: 'c1', name: 'Lemon couscous', servings: 2, ingredients: ['200 g couscous'], instructions: ['Boil the water.', 'Add the couscous.'] };
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;

/** The server's own recipes, the state of its plan, and the answers it gives instead of the next saves. */
let saved: SavedRecipe[];
let planStatus: string | null;
let refusals: (Response | Error)[];
let isListDown: boolean;

const changes = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, , options]) => options?.method);
const press = async (name: string) => { await act(async () => { fireEvent.press(screen.getByRole('button', { name })); }); };
const type = async (label: string, text: string) => { await act(async () => { fireEvent.changeText(screen.getByLabelText(label), text); }); };
const open = async (initialUrl: string) => { await renderRouter(routes, { initialUrl }); await act(async () => {}); };

async function fillIn() {
    await type('Recipe name', ' Tomato soup ');
    await type('Ingredients', '- 400 g tomatoes\n\n1.5 cups stock');
    await type('Instructions', '1. Chop the tomatoes.\n2) Boil for 10 minutes.');
}

beforeEach(() => {
    jest.clearAllMocks();
    [saved, planStatus, refusals, isListDown] = [[couscous], null, [], false];
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: null } as never);
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url, options) => {
        const id = url.split('/recipes/')[1];
        if (options?.method === 'PUT') {
            const refusal = refusals.shift();
            if (refusal instanceof Error) throw refusal;
            if (refusal) return refusal;
            saved = [{ id, ...JSON.parse(String(options.body)) }, ...saved.filter(recipe => recipe.id !== id)];
            return response(saved[0]);
        }
        if (options?.method === 'DELETE') {
            saved = saved.filter(recipe => recipe.id !== id);
            return response(null, 204);
        }
        if (url.endsWith('/recipes')) return isListDown ? response({}, 503) : response(saved);
        return planStatus ? response({ generation_id: 'p1', status: planStatus, accepted_recipe_count: 1, required_recipe_count: 1 }) : response({}, 404);
    });
});
afterEach(async () => { await cleanup(); });

it('saves one recipe on a double press and shows it in the library', async () => {
    await open('/recipes');
    await press('Create recipe');
    expect(screen).toHavePathname('/recipes/new');
    await fillIn();
    const save = screen.getByRole('button', { name: 'Save recipe' });
    await act(async () => { fireEvent.press(save); fireEvent.press(save); });
    await waitFor(() => expect(screen).toHavePathname('/recipes'));
    expect(changes()).toHaveLength(1);
    expect(saved[0]).toMatchObject({
        name: 'Tomato soup', servings: 2, ingredients: ['400 g tomatoes', '1.5 cups stock'], instructions: ['Chop the tomatoes.', 'Boil for 10 minutes.'],
    });
    await waitFor(() => expect(screen.getByRole('button', { name: 'View recipe: Tomato soup' })).toBeTruthy());
    expect(screen.getByRole('button', { name: 'View recipe: Lemon couscous' })).toBeTruthy();
});

it('keeps the text and sends nothing while a field is wrong', async () => {
    await open('/recipes/new');
    await type('Servings', '0');
    await type('Ingredients', '400 g tomatoes');
    await press('Save recipe');
    for (const message of ['Enter a name for your recipe.', 'Enter a whole number from 1 to 100.', 'Enter at least one step.']) {
        expect(screen.getByText(message)).toBeTruthy();
    }
    expect(screen.queryByText('Enter at least one ingredient.')).toBeNull();
    expect(screen.getByLabelText('Servings').props.value).toBe('0');
    expect(screen.getByLabelText('Ingredients').props.value).toBe('400 g tomatoes');
    expect(changes()).toHaveLength(0);
});

it('keeps the text after a failed save and tries again with the same ID', async () => {
    refusals = [new TypeError('Network request failed'), response({}, 503)];
    await open('/recipes/new');
    await fillIn();
    await press('Save recipe');
    expect(screen.getByText('Could not connect. Check your connection and try again.')).toBeTruthy();
    await press('Save recipe');
    expect(screen.getByText(/Your text is still here/)).toBeTruthy();
    expect(screen.getByLabelText('Recipe name').props.value).toBe(' Tomato soup ');
    await press('Save recipe');
    await waitFor(() => expect(screen).toHavePathname('/recipes'));
    expect(new Set(changes().map(([, url]) => url)).size).toBe(1);
    expect(saved).toHaveLength(2);
});

it('opens a recipe, checks a step, and deletes it only after a question', async () => {
    await open('/recipes');
    await press('View recipe: Lemon couscous');
    await waitFor(() => expect(screen.getByText('200 g couscous')).toBeTruthy());
    const step = () => screen.getByRole('checkbox', { name: 'Step 1: Boil the water.' });
    await act(async () => { fireEvent.press(step()); });
    expect(step().props.accessibilityState.checked).toBe(true);
    await press('Delete recipe');
    await press('Cancel deleting recipe');
    expect(changes()).toHaveLength(0);
    await press('Delete recipe');
    await press('Confirm deleting recipe');
    await waitFor(() => expect(screen).toHavePathname('/recipes'));
    await waitFor(() => expect(screen.getByText(/Recipes you create are kept here/)).toBeTruthy());
});

it('says when a recipe is gone, and retries a list that did not load', async () => {
    await open('/recipes/personal/gone');
    await waitFor(() => expect(screen.getByText('Recipe not found')).toBeTruthy());
    await cleanup();
    isListDown = true;
    await open('/recipes');
    await waitFor(() => expect(screen.getByText('Could not load your own recipes. Please try again.')).toBeTruthy());
    isListDown = false;
    await press('Try again');
    await waitFor(() => expect(screen.getByRole('button', { name: 'View recipe: Lemon couscous' })).toBeTruthy());
});

it.each([
    ['IN_REVIEW', 'Plan not locked', '/plan-review'],
    ['IN_PROGRESS', 'Plan not finished', '/select-meals'],
])('opens a plan that is %s and comes back to Recipes', async (status, title, pathname) => {
    planStatus = status;
    await open('/recipes');
    await waitFor(() => expect(screen.getByText(title)).toBeTruthy());
    await act(async () => { fireEvent.press(screen.getByText(title)); });
    expect(screen).toHavePathname(pathname);
    const { router } = jest.requireActual<typeof import('expo-router')>('expo-router');
    await act(async () => { router.back(); });
    expect(screen).toHavePathname('/recipes');
});

it('shows no plan state without a plan', async () => {
    await open('/recipes');
    await waitFor(() => expect(screen.getByText('No recipes this week')).toBeTruthy());
    expect(screen.queryByText('Weekly plan')).toBeNull();
});

it.each(['', '1.5', '-1', '101', 'two'])('refuses %p servings', servings => {
    expect(checkRecipe({ name: 'Soup', servings, ingredients: 'Water', instructions: 'Boil.' })).toEqual({ errors: { servings: expect.any(String) } });
});

it('refuses more or longer lines than the server takes', () => {
    const errors = checkRecipe({ name: 'Soup', servings: '2', ingredients: 'Salt\n'.repeat(101), instructions: 'x'.repeat(2001) });
    expect(errors).toEqual({ errors: { ingredients: 'Use at most 100 lines.', instructions: 'Keep each line under 2000 characters.' } });
});
