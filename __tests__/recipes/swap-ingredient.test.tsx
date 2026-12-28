import { useAuth } from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import RecipeRoute from '../../src/app/(app)/recipes/[planId]/[recipeId]';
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
const item = (name: string, quantity: number) => ({ name, quantity, unit: 'pcs', nutritionPerServing: macros });
/** Two recipes that share an onion. */
const recipesWith = (isSwapped: boolean) => ['Rice bowl', 'Salmon bowl'].map((name, index) => ({
    recipe_id: `r${index + 1}`, meal_slot: 'lunch', name, serving_size: 2, image: '',
    ingridents: [isSwapped ? item('Shallots', 1) : item('Red onion', 0.5), item('Egg', 2)],
    substitutions: isSwapped ? [{ position: 0, original: item('Red onion', 0.5), servings: 2 }] : [],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
    instructions: [{ step: 1, description: 'Slice the red onion.' }],
}));
const swap = (isBack: boolean, scale: number) => {
    const [onion, shallots] = [0.5 * scale, scale];
    return isBack
        ? { name_before: 'Shallots', quantity_before: shallots, unit_before: 'pcs', name_after: 'Red onion', quantity_after: onion, unit_after: 'pcs' }
        : { name_before: 'Red onion', quantity_before: onion, unit_before: 'pcs', name_after: 'Shallots', quantity_after: shallots, unit_after: 'pcs' };
};
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;

let isSwapped: boolean;
let substitutesReply: (() => Response) | null;
let user = 0;

beforeEach(() => {
    jest.clearAllMocks();
    isSwapped = false;
    substitutesReply = null;
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: `swap-user-${++user}`, isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: 'plan-1', recipeId: 'r1' });
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        switch (url.split('/').at(-1)) {
            case 'substitutes': return substitutesReply?.() ?? response([{
                ingredient: isSwapped ? 'Shallots' : 'red  onion', options: [{ ...swap(isSwapped, 2), is_original: isSwapped }],
            }]);
            case 'preview': return response({
                revision: 'rev-1',
                recipes: recipesWith(isSwapped).map(({ recipe_id, name }) => ({
                    recipe_id, name, servings_after: 2, servings_needed: 2, calories_before: 500, calories_after: 512, swaps: [swap(isSwapped, 1)],
                })),
                meals: [], days: [], groceries: [
                    { id: 'onion', name: 'Red onion', unit: 'count', before: 1, after: 0, bought: true, needs_more: false },
                    { id: 'shallots', name: 'Shallots', unit: 'count', before: 0, after: 2, bought: false, needs_more: false },
                ],
            });
            case 'changes': isSwapped = !isSwapped; return response(recipesWith(isSwapped));
            case 'occurrences': return response([]);
            default: return response(url.includes('/active_plan') ? { generation_id: 'plan-1' } : recipesWith(isSwapped));
        }
    });
});
afterEach(cleanup);

const changesSent = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/changes'))
    .map(([, , options]) => JSON.parse(String(options?.body)));

async function openRecipe() {
    const screen = await render(<RecipeRoute />);
    await waitFor(() => expect(screen.getByText('Rice bowl')).toBeTruthy());
    return screen;
}
type Screen = Awaited<ReturnType<typeof openRecipe>>;
const press = async (screen: Screen, name: string) => {
    await waitFor(() => expect(screen.getByRole('button', { name }).props.accessibilityState?.disabled).not.toBe(true));
    await fireEvent.press(screen.getByRole('button', { name }));
};

it('offers a swap only for ingredients that have a substitute', async () => {
    const screen = await openRecipe();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Swap Red onion' })).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Swap Egg' })).toBeNull();
});

it('shows every recipe and grocery that changes, and cancelling saves nothing', async () => {
    const screen = await openRecipe();
    await press(screen, 'Swap Red onion');
    expect(screen.getByText('Whole plan: 1 pc → 2 pcs')).toBeTruthy();
    await press(screen, 'Swap for Shallots');
    await waitFor(() => expect(screen.getByText('Update both recipes')).toBeTruthy());
    expect(screen.getByText('Salmon bowl')).toBeTruthy();
    expect(screen.getAllByText('0.5 pcs → 1 pc\n500 → 512 kcal per serving')).toHaveLength(2);
    for (const text of ['Removed', 'Added, 2 pcs', 'You already bought Red onion. Your plan will no longer use it.']) {
        expect(screen.getByText(text)).toBeTruthy();
    }
    await press(screen, 'Cancel');
    expect(screen.getByText('Red onion')).toBeTruthy();
    expect(changesSent()).toEqual([]);
});

it('swaps, explains the old steps, and can put the original back', async () => {
    const screen = await openRecipe();
    await press(screen, 'Swap Red onion');
    await press(screen, 'Swap for Shallots');
    await press(screen, 'Update both recipes');

    await waitFor(() => expect(screen.getByText('Instead of Red onion')).toBeTruthy());
    expect(screen.queryByText('Update both recipes')).toBeNull();
    // The other recipe on the page's list changed too.
    expect(screen.getAllByText('Shared with 1 other recipe')).toHaveLength(2);
    await fireEvent.press(screen.getByRole('tab', { name: 'Steps, 0 of 1 done' }));
    expect(screen.getByText(/^Use Shallots where the steps say Red onion/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Ingredients' }));

    await press(screen, 'Swap Shallots');
    expect(screen.getByText('The original: 2 pcs → 1 pc')).toBeTruthy();
    await press(screen, 'Swap for Red onion');
    await press(screen, 'Update both recipes');
    await waitFor(() => expect(screen.queryByText('Instead of Red onion')).toBeNull());
    expect(changesSent().map(({ change }) => change)).toEqual([
        { kind: 'substitute', ingredient: 'red  onion', substitute: 'Shallots' },
        { kind: 'substitute', ingredient: 'Shallots', substitute: 'Red onion' },
    ]);
});

it.each([
    ['an older server', () => response({ detail: 'Not Found' }, 404)],
    ['an unexpected reply', () => response([{ ingredient: 'Red onion', options: [{ name_after: 'Shallots' }] }])],
])('still shows the recipe with %s', async (_name, reply) => {
    substitutesReply = reply;
    const screen = await openRecipe();
    expect(screen.getByText('Red onion')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Swap Red onion' })).toBeNull();
});
