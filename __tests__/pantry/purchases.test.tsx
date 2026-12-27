import { useAuth, useClerk } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import Groceries from '../../src/app/(app)/(tabs)/plan';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';

const mockPush = jest.fn();
let mockFocused = true;
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn() }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(),
    useRouter: () => ({ push: mockPush, replace: jest.fn() }),
    useFocusEffect: (callback: () => void) => {
        const React = require('react');
        React.useEffect(() => mockFocused ? callback() : undefined, [callback, mockFocused]);
    },
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: 446 };
const recipe = (recipe_id: string, name: string) => ({
    recipe_id, name, meal_slot: 'lunch', serving_size: 2, image: '', ingridents: [], instructions: [],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
});
const startingItems = () => [
    { id: 'onion', name: 'Red onion', quantity: 1, unit: 'count', aisle: 'produce', recipe_ids: ['r1', 'r3'], purchased: false },
    { id: 'rice', name: 'Rice', quantity: 200, unit: 'g', aisle: 'pantry', recipe_ids: ['r1'], purchased: false },
    { id: 'salt', name: 'Salt', quantity: 5, unit: 'g', aisle: 'pantry', recipe_ids: ['r2'], purchased: true },
];
/** The server's copy of the list. */
let items: ReturnType<typeof startingItems>;
/** Replaces the server's answer to a purchase. */
let answerPurchase: (() => Promise<Response>) | undefined;
type Screen = Awaited<ReturnType<typeof render>>;

const calls = (part: string) => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.includes(part));
const purchaseBodies = () => calls('/purchase').map(([, , options]) => options?.body);

beforeEach(() => {
    jest.clearAllMocks();
    mockFocused = true;
    items = startingItems();
    answerPurchase = undefined;
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn() } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'plan/1' });
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url, options) => {
        if (url.endsWith('/recipies')) return response([recipe('r1', 'Rice bowl'), recipe('r2', 'Soup'), recipe('r3', 'Salad')]);
        if (url.endsWith('/occurrences') || url.includes('/stock?')) return response([]);
        if (!url.endsWith('/purchase')) return response({ generation_id: 'pantry', items });
        if (answerPurchase) return answerPurchase();
        const { purchased } = JSON.parse(String(options?.body));
        items = items.map(item => url.includes(`/grocery_list/${item.id}/`) ? { ...item, purchased } : item);
        return response(items.find(item => url.includes(`/grocery_list/${item.id}/`)));
    });
});
afterEach(async () => { await cleanup(); });

async function openList() {
    const screen = await render(<Groceries />);
    await waitFor(() => expect(screen.getByText('Red onion')).toBeTruthy());
    return screen;
}
const checkbox = (screen: Screen, name: RegExp) => screen.getByRole('checkbox', { name });
const isChecked = (screen: Screen, name: RegExp) => checkbox(screen, name).props.accessibilityState.checked;
async function leaveAndReturn(screen: Screen) {
    mockFocused = false;
    await screen.rerender(<Groceries />);
    mockFocused = true;
    await screen.rerender(<Groceries />);
}

it('shows items by aisle, with counts and shared recipes', async () => {
    const screen = await openList();
    expect(screen.getAllByRole('header').slice(1).map(header => header.props.children)).toEqual(['Produce', 'Pantry']);
    expect(screen.getByText('2 to buy')).toBeTruthy();
    expect(screen.getByText('1 red onion · 2 recipes')).toBeTruthy();
    expect(checkbox(screen, /^Red onion, 1 red onion · 2 recipes$/)).toBeTruthy();
    expect([isChecked(screen, /^Red onion/), isChecked(screen, /^Salt/)]).toEqual([false, true]);
});

it('ticks an item at once, saves it, and can take it back', async () => {
    let finish!: () => void;
    const screen = await openList();
    answerPurchase = () => new Promise(resolve => { finish = () => resolve(response({ ...items[0], purchased: true })); });

    await fireEvent.press(checkbox(screen, /^Red onion/));
    expect(isChecked(screen, /^Red onion/)).toBe(true);
    expect(screen.getByText('1 to buy')).toBeTruthy();
    expect(calls('/purchase')[0][1]).toMatch(/\/plan_generations\/plan%2F1\/grocery_list\/onion\/purchase$/);
    await act(async () => { finish(); });
    expect(isChecked(screen, /^Red onion/)).toBe(true);

    answerPurchase = undefined;
    await fireEvent.press(checkbox(screen, /^Red onion/));
    await waitFor(() => expect(screen.getByText('2 to buy')).toBeTruthy());
    expect(purchaseBodies()).toEqual(['{"purchased":true}', '{"purchased":false}']);
});

it('sends one request for repeated taps on the same item', async () => {
    let finish!: () => void;
    const screen = await openList();
    answerPurchase = () => new Promise(resolve => { finish = () => resolve(response({ ...items[0], purchased: true })); });
    await fireEvent.press(checkbox(screen, /^Red onion/));
    await fireEvent.press(checkbox(screen, /^Red onion/));
    await act(async () => { finish(); });
    expect(purchaseBodies()).toEqual(['{"purchased":true}']);
    expect(isChecked(screen, /^Red onion/)).toBe(true);
});

it('restores the tick and the count after a failure, and offers to try again', async () => {
    const screen = await openList();
    answerPurchase = async () => { throw new TypeError('Network request failed'); };
    await fireEvent.press(checkbox(screen, /^Red onion/));
    await waitFor(() => expect(screen.getByText(/Could not save your change to Red onion/)).toBeTruthy());
    expect(isChecked(screen, /^Red onion/)).toBe(false);
    expect(screen.getByText('2 to buy')).toBeTruthy();

    await fireEvent.press(checkbox(screen, /^Rice/));
    await waitFor(() => expect(screen.getByText(/your change to 2 items/)).toBeTruthy());
    answerPurchase = undefined;
    await fireEvent.press(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getByText('0 to buy')).toBeTruthy());
    expect(screen.queryByText('Not saved')).toBeNull();
});

it('loads the list again when an item is no longer on it', async () => {
    const screen = await openList();
    answerPurchase = async () => { items = items.slice(1); return response({ error: 'grocery_item_not_found' }, 404); };
    await fireEvent.press(checkbox(screen, /^Red onion/));
    await waitFor(() => expect(screen.queryByText('Red onion')).toBeNull());
    expect(screen.getByText('Rice')).toBeTruthy();
});

it('asks the user to sign in again when the session has expired', async () => {
    const screen = await openList();
    answerPurchase = async () => response({}, 401);
    await fireEvent.press(checkbox(screen, /^Red onion/));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in again' })).toBeTruthy());
});

it('filters the list and removes an item once it no longer matches', async () => {
    const screen = await openList();
    await fireEvent.press(screen.getByRole('tab', { name: 'Bought' }));
    expect([screen.queryByText('Red onion'), screen.queryByText('Salt')]).toEqual([null, expect.anything()]);
    await fireEvent.press(checkbox(screen, /^Salt/));
    expect(screen.getByText('Nothing bought yet.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'To buy' }));
    await waitFor(() => expect(screen.getByText('Salt')).toBeTruthy());
});

it('opens a linked recipe, and keeps the filter when the user returns', async () => {
    const screen = await openList();
    await fireEvent.press(screen.getByRole('tab', { name: 'To buy' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Details of Red onion' }));
    await waitFor(() => expect(screen.getByText('Salad')).toBeTruthy());
    expect(screen.queryByText('Soup')).toBeNull();
    expect(screen.getByText('1 red onion for this plan')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'View recipe: Salad' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId: 'plan/1', recipeId: 'r3' } });
    expect(screen.queryByText('Linked recipes')).toBeNull();

    await leaveAndReturn(screen);
    // Not replaced by the loading view, which would lose the user's place.
    expect(screen.queryByText('Loading your groceries...')).toBeNull();
    expect(screen.getByRole('tab', { name: 'To buy' }).props.accessibilityState.selected).toBe(true);
    await waitFor(() => expect(calls('/pantry_items')).toHaveLength(2));
});

it('keeps the list when it cannot be refreshed, and says so', async () => {
    const screen = await openList();
    const answer = jest.mocked(authenticatedFetch).getMockImplementation()!;
    jest.mocked(authenticatedFetch).mockRejectedValue(new TypeError('Network request failed'));
    await leaveAndReturn(screen);
    await waitFor(() => expect(screen.getByText('This list may be out of date.')).toBeTruthy());
    expect(screen.getByText('Red onion')).toBeTruthy();
    jest.mocked(authenticatedFetch).mockImplementation(answer);
    await fireEvent.press(screen.getByText('Refresh'));
    await waitFor(() => expect(screen.queryByText('This list may be out of date.')).toBeNull());
});

it('does not lose a tick to a refresh that started before it', async () => {
    const screen = await openList();
    const answer = jest.mocked(authenticatedFetch).getMockImplementation()!;
    let finishRefresh!: () => void;
    const oldItems = items;
    jest.mocked(authenticatedFetch).mockImplementation(async (token, url, options) => url.includes('/pantry_items')
        ? new Promise(resolve => { finishRefresh = () => resolve(response({ items: oldItems })); }) : answer(token, url, options));
    await leaveAndReturn(screen);
    jest.mocked(authenticatedFetch).mockImplementation(answer);

    await fireEvent.press(checkbox(screen, /^Red onion/));
    await waitFor(() => expect(calls('/purchase')).toHaveLength(1));
    await act(async () => { finishRefresh(); });
    await waitFor(() => expect(calls('/pantry_items')).toHaveLength(3));
    expect(isChecked(screen, /^Red onion/)).toBe(true);
});
