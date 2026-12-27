import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import RecipeRoute from '../../src/app/(app)/recipes/[planId]/[recipeId]';
import { getRememberedPlan } from '../../src/features/recipes/api/recipe-cache';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(), useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: async () => undefined, write: async () => undefined } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: 500 };
const recipeFor = (servings: number) => ({
    recipe_id: 'r1', meal_slot: 'lunch', name: 'Rice bowl', serving_size: servings, image: '',
    ingridents: [{ name: 'Rice', quantity: 100 * servings, unit: 'g', nutritionPerServing: macros }],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
    instructions: [{ step: 1, description: 'Cook 200 g of rice.' }],
    original_servings: servings === 2 ? null : 2,
});
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;

type Change = { kind: string; recipe_id: string; servings: number };
type Confirmation = { change: Change; revision: string | null };
/** A small stand-in for the server's plan. */
let saved: { servings: number; revision: string };
/** When set, answers instead of the next preview or confirmation. */
let nextReply: { path: 'preview' | 'changes'; reply: () => Promise<Response> } | null;
let userId = '';
let user = 0;

beforeEach(() => {
    jest.clearAllMocks();
    saved = { servings: 2, revision: 'rev-1' };
    nextReply = null;
    userId = `servings-user-${++user}`;
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId, isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: 'plan-1', recipeId: 'r1' });
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url, options) => {
        const path = url.split('/').at(-1);
        if (path === 'preview' || path === 'changes') {
            const planned = nextReply;
            if (planned?.path === path) { nextReply = null; return planned.reply(); }
            return path === 'preview' ? preview(sent<Change>(options)) : confirm(sent<Confirmation>(options));
        }
        if (path === 'substitutes') return response([]);
        if (url.includes('/active_plan_generation')) return response({ generation_id: 'plan-1' });
        return response(path === 'occurrences' ? [] : [recipeFor(saved.servings)]);
    });
});
afterEach(cleanup);

const sent = <Body,>(options?: RequestInit): Body => JSON.parse(String(options?.body));
function preview({ servings }: Change): Response {
    return response({
        revision: saved.revision,
        recipes: [{
            recipe_id: 'r1', name: 'Rice bowl', servings_after: servings, servings_needed: 2, calories_before: 500, calories_after: 500, swaps: [],
        }],
        meals: [], days: [], groceries: [{
            id: 'rice', name: 'Rice', unit: 'g', before: 100 * saved.servings, after: 100 * servings, bought: servings > 3, needs_more: servings > 3,
        }],
    });
}
function confirm({ change: { servings }, revision }: Confirmation): Response {
    if (revision !== saved.revision) return response({ error: 'plan_changed', reason: 'Changed.' }, 409);
    saved = { servings, revision: `${saved.revision}+` };
    return response([recipeFor(servings)]);
}
const confirmations = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/changes'))
    .map(([, , options]) => sent<Confirmation>(options));

async function openSheet() {
    const screen = await render(<RecipeRoute />);
    await waitFor(() => expect(screen.getByText('Quantities for all 2 servings')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Edit servings' }));
    return screen;
}
type Screen = Awaited<ReturnType<typeof openSheet>>;
const press = (screen: Screen, name: string) => fireEvent.press(screen.getByRole('button', { name }));
const updateButton = (screen: Screen) => screen.getByRole('button', { name: 'Update servings' });
const canUpdate = (screen: Screen) => !updateButton(screen).props.accessibilityState.disabled;

it('previews another number of servings, and cancelling saves nothing', async () => {
    const screen = await openSheet();
    expect(canUpdate(screen)).toBe(false);
    await press(screen, 'More servings');
    await waitFor(() => expect(screen.getByText('200 g → 300 g')).toBeTruthy());
    expect(screen.getByText('Your planned meals use 2, so you will have 1 portion left over.')).toBeTruthy();
    expect(screen.queryByText(/already bought/)).toBeNull();

    await press(screen, 'Cancel');
    expect(screen.queryByText('Servings to cook')).toBeNull();
    expect(screen.getByText('Quantities for all 2 servings')).toBeTruthy();
    expect(confirmations()).toEqual([]);
});

it('warns about too few portions and about bought food that is no longer enough', async () => {
    const screen = await openSheet();
    await press(screen, 'Fewer servings');
    await waitFor(() => expect(screen.getByText('Your planned meals use 2, so you will be 1 portion short.')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Fewer servings' }).props.accessibilityState.disabled).toBe(true);
    for (let presses = 0; presses < 3; presses += 1) await press(screen, 'More servings');
    await waitFor(() => expect(screen.getByText(/^You already bought Rice, but you will need more/)).toBeTruthy());
});

it('saves what was previewed, once, and shows it everywhere', async () => {
    const screen = await openSheet();
    await press(screen, 'More servings');
    await waitFor(() => expect(canUpdate(screen)).toBe(true));
    // Both presses land before React can disable the button.
    const { onClick } = updateButton(screen).props;
    await act(async () => { onClick({}); onClick({}); });

    await waitFor(() => expect(screen.getByText('Quantities for all 3 servings')).toBeTruthy());
    expect(confirmations()).toEqual([{ change: { kind: 'servings', recipe_id: 'r1', servings: 3 }, revision: 'rev-1' }]);
    expect(screen.queryByText('Servings to cook')).toBeNull();
    expect(screen.getByText('300 g')).toBeTruthy();
    expect(getRememberedPlan(userId, 'plan-1')?.recipes[0].serving_size).toBe(3);
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps, 0 of 1 done' }));
    expect(screen.getByText(/^Amounts and times in these steps are for 2 servings/)).toBeTruthy();
});

it('never confirms the preview of another number', async () => {
    const screen = await openSheet();
    await press(screen, 'More servings');
    await waitFor(() => expect(canUpdate(screen)).toBe(true));
    nextReply = { path: 'preview', reply: () => new Promise(() => {}) };
    await press(screen, 'More servings');
    expect(screen.getByLabelText('Working out the change')).toBeTruthy();
    expect(screen.queryByText('200 g → 300 g')).toBeNull();
    expect(canUpdate(screen)).toBe(false);
});

it('asks the user to look again when the plan changed after the preview', async () => {
    const screen = await openSheet();
    await press(screen, 'More servings');
    await waitFor(() => expect(canUpdate(screen)).toBe(true));
    saved = { servings: 5, revision: 'rev-2' };

    await press(screen, 'Update servings');

    await waitFor(() => expect(screen.getByText('500 g → 300 g')).toBeTruthy());
    expect(screen.getByText(/^Your plan changed in the meantime/).props.accessibilityRole).toBe('alert');
    expect(saved.servings).toBe(5);
    await press(screen, 'Update servings');
    await waitFor(() => expect(screen.getByText('Quantities for all 3 servings')).toBeTruthy());
});

it('shows the saved servings when only the reply was lost, without sending the change again', async () => {
    const screen = await openSheet();
    await press(screen, 'More servings');
    await waitFor(() => expect(canUpdate(screen)).toBe(true));
    nextReply = { path: 'changes', reply: async () => { saved = { servings: 3, revision: 'rev-2' }; throw new TypeError('offline'); } };

    await press(screen, 'Update servings');

    await waitFor(() => expect(screen.getByText('Rice bowl now makes 3.')).toBeTruthy());
    expect(screen.getByText('Could not connect. Check your connection and try again.')).toBeTruthy();
    expect(canUpdate(screen)).toBe(false);
    expect(confirmations()).toHaveLength(1);
});

it('offers a retry when the preview fails', async () => {
    const screen = await openSheet();
    nextReply = { path: 'preview', reply: async () => response({}, 503) };
    await press(screen, 'More servings');
    await waitFor(() => expect(screen.getByText('Preview unavailable')).toBeTruthy());
    expect(canUpdate(screen)).toBe(false);
    await press(screen, 'Retry');
    await waitFor(() => expect(canUpdate(screen)).toBe(true));
});
