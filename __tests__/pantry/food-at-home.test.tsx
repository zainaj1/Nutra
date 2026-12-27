import { useAuth, useClerk, useUser } from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import Home from '../../src/app/(app)/(tabs)/home';
import Groceries from '../../src/app/(app)/(tabs)/plan';
import { describeFreshness, findUseSoon, parseAmount, recipesUsing } from '../../src/features/pantry/domain/food-at-home';
import type { StockItem } from '../../src/features/pantry/types';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { fixDate } from '../../test-support/fix-date';

const mockPush = jest.fn();
let mockIds = 0;
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => `new-${++mockIds}` }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(), useRouter: () => ({ push: mockPush, replace: jest.fn() }),
    useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children,
}));

const TODAY = '2026-01-13';
const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: 500 };
const recipe = (id: string, name: string, food: string) => ({
    recipe_id: id, meal_slot: 'lunch_1', name, serving_size: 2, image: '', instructions: [], nutritionPerServing: macros,
    ingridents: [{ name: food, quantity: 200, unit: 'g', nutritionPerServing: macros }], cookingDetails: { cookTime: '30 min', difficulty: 2 },
});
const recipes = [recipe('r1', 'Salad', 'Cucumber'), recipe('r2', 'Cold soup', 'cucumber'), recipe('r3', 'Rice bowl', 'Rice')];
const meals = recipes.map(({ recipe_id }, index) => {
    const day = ['2026-01-13', '2026-01-16', '2026-01-13'][index];
    return { occurrence_id: `${day}_${recipe_id}`, day, meal: 'lunch', recipe_id, cooking_date: day };
});
const food = (changes: Partial<StockItem> = {}): StockItem => ({
    id: 's1', name: 'Cucumber', unit: 'g', quantity: 150, remaining: 150, use_by: '2026-01-14', bought_for: null, ...changes,
});
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;

/** The server's food at home and list. */
let stock: StockItem[];
let purchased: string[];
let failNext: Response | Error | null;
let stockStatus: number;

/** Works out the list as the server does, for one food of each kind. */
const listItems = () => [['cucumber', 'Cucumber', 400], ['rice', 'Rice', 200]].map(([id, name, quantity]) => {
    const atHome = stock.filter(item => item.name === name && !item.bought_for).reduce((sum, item) => sum + item.remaining, 0);
    return {
        id, name, quantity, unit: 'g', aisle: 'produce', recipe_ids: ['r1'], at_home: Math.min(atHome, Number(quantity)),
        purchased: purchased.includes(String(id)),
    };
});

beforeEach(() => {
    jest.clearAllMocks();
    fixDate(`${TODAY}T09:00`);
    [stock, purchased, failNext, stockStatus] = [[], [], null, 200];
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn() } as never);
    jest.mocked(useUser).mockReturnValue({ user: {} } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'plan-1' });
    jest.mocked(authenticatedFetch).mockImplementation(async (_token, url, options) => {
        if (url.endsWith('/recipies')) return response(recipes);
        if (url.endsWith('/occurrences')) return response(meals);
        if (url.includes('/pantry_items')) return response({ items: listItems() });
        if (url.endsWith('/purchase')) {
            const id = url.split('/').at(-2)!;
            const isBought = JSON.parse(String(options?.body)).purchased;
            purchased = isBought ? [...purchased, id] : purchased.filter(item => item !== id);
            if (!isBought) stock = stock.filter(item => item.bought_for?.item_id !== id);
            return response(listItems().find(item => item.id === id));
        }
        if (!url.includes('/stock')) return response(null);
        if (url.includes('/stock?')) return response(stock, stockStatus);
        const id = url.split('/').at(-1)!.split('?')[0];
        stock = stock.filter(item => item.id !== id);
        if (options?.method === 'PUT') {
            const entry = JSON.parse(String(options.body));
            stock = [...stock, { ...entry, id, remaining: entry.quantity }];
        }
        const failure = failNext;
        failNext = null;
        if (failure instanceof Error) throw failure;
        return failure ?? response(options?.method === 'PUT' ? stock.at(-1) : null, options?.method === 'PUT' ? 200 : 204);
    });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

type Screen = Awaited<ReturnType<typeof render>>;
const sent = (method: string) => jest.mocked(authenticatedFetch).mock.calls
    .filter(([, url, options]) => url.includes('/stock/') && options?.method === method)
    .map(([, url, options]) => ({ url, body: options?.body ? JSON.parse(String(options.body)) : null }));
const press = async (screen: Screen, name: string) => {
    await waitFor(() => expect(screen.getByRole('button', { name }).props.accessibilityState?.disabled).not.toBe(true));
    await fireEvent.press(screen.getByRole('button', { name }));
};

async function openGroceries() {
    const screen = await render(<Groceries />);
    await waitFor(() => expect(screen.getByText('Cucumber')).toBeTruthy());
    return screen;
}

describe('groceries', () => {
    it('asks only for the rest, and for nothing when there is enough at home', async () => {
        stock = [food(), food({ id: 's2', name: 'Rice', remaining: 900, use_by: null })];
        const screen = await openGroceries();
        expect(screen.getByRole('checkbox', { name: 'Cucumber, About 1 medium cucumber · 150 g at home' })).toBeTruthy();
        expect(screen.queryByRole('checkbox', { name: /^Rice/ })).toBeNull();
        expect(screen.getByLabelText('Rice, At home · 200 g')).toBeTruthy();
        expect(screen.getByLabelText('1 to buy, 0 of 1 bought')).toBeTruthy();
        await waitFor(() => expect(screen.getByText('At home · 1 day left')).toBeTruthy());

        await fireEvent.press(screen.getByRole('tab', { name: 'To buy' }));
        expect(screen.queryByText('Rice')).toBeNull();
    });

    it('never shows a date for food that is not at home', async () => {
        const screen = await openGroceries();
        expect(screen.queryByText(/day.? left|No date|Use today/)).toBeNull();
        expect(screen.queryByText('Food at home')).toBeNull();
    });

    it('adds food at home without a date', async () => {
        const screen = await openGroceries();
        await press(screen, 'Details of Cucumber');
        await press(screen, 'Add food at home');
        expect(screen.getByRole('button', { name: 'Save' }).props.accessibilityState.disabled).toBe(true);
        await fireEvent.changeText(screen.getByLabelText('How much do you have?'), '150,5');
        await press(screen, 'Save');
        await waitFor(() => expect(screen.getByText('150.5 g · No date')).toBeTruthy());
        expect(sent('PUT').map(({ body }) => body)).toEqual([
            { name: 'Cucumber', unit: 'g', quantity: 150.5, use_by: null, bought_for: null },
        ]);
        await waitFor(() => expect(screen.getByText(/150.5 g at home/)).toBeTruthy());
    });

    it('offers to add a date to what was just bought, and links it to the purchase', async () => {
        const screen = await openGroceries();
        expect(screen.queryByText('Add date')).toBeNull();
        await fireEvent.press(screen.getByRole('checkbox', { name: /^Cucumber/ }));
        await press(screen, 'Add a date for Cucumber');
        expect(screen.getByLabelText('How much did you buy?').props.value).toBe('400');
        await press(screen, 'Thursday, January 15');
        await press(screen, 'Save');
        await waitFor(() => expect(screen.getByText('400 g · 2 days left')).toBeTruthy());
        expect(sent('PUT')[0].body).toEqual({
            name: 'Cucumber', unit: 'g', quantity: 400, use_by: '2026-01-15', bought_for: { plan_id: 'plan-1', item_id: 'cucumber' },
        });
        // More of it is other food, not the same purchase again.
        expect(screen.getByText('Add food at home')).toBeTruthy();
        await press(screen, 'Close');

        await fireEvent.press(screen.getByRole('checkbox', { name: /^Cucumber/ }));
        await waitFor(() => expect(screen.queryByText('Food at home')).toBeNull());
    });

    it('sends the same entry again after a lost reply, so it is not added twice', async () => {
        const screen = await openGroceries();
        await press(screen, 'Details of Rice');
        await press(screen, 'Add food at home');
        await fireEvent.changeText(screen.getByLabelText('How much do you have?'), '50');
        failNext = new TypeError('Network request failed');
        await press(screen, 'Save');
        await waitFor(() => expect(screen.getByText('Could not connect. Check your connection and try again.')).toBeTruthy());
        await press(screen, 'Save');
        await waitFor(() => expect(sent('PUT')).toHaveLength(2));
        expect(sent('PUT')[0].url).toBe(sent('PUT')[1].url);
        await waitFor(() => expect(screen.queryByLabelText('How much do you have?')).toBeNull());
        expect(stock).toHaveLength(1);
    });

    it('lists all food at home, even without a grocery for it, and removes it', async () => {
        stock = [food({ name: 'Leek', use_by: '2026-01-12' })];
        const screen = await openGroceries();
        await waitFor(() => expect(screen.getByText('1 entry')).toBeTruthy());
        await fireEvent.press(screen.getByText('Food at home'));
        expect(screen.getByText('150 g · Past its date')).toBeTruthy();
        await press(screen, 'Remove Leek from home');
        await waitFor(() => expect(screen.queryByText('Leek')).toBeNull());
        expect(sent('DELETE')).toHaveLength(1);
    });

    it('keeps the list usable when the food at home cannot be loaded', async () => {
        stockStatus = 503;
        const screen = await openGroceries();
        await press(screen, 'Details of Cucumber');
        await waitFor(() => expect(screen.getByText('Could not load your food at home.')).toBeTruthy());
        stockStatus = 200;
        stock = [food()];
        await press(screen, 'Retry');
        await waitFor(() => expect(screen.getByText('150 g · 1 day left')).toBeTruthy());
    });
});

describe('Today', () => {
    async function openHome() {
        const screen = await render(<Home />);
        await waitFor(() => expect(screen.getByText('Kitchen check')).toBeTruthy());
        return screen;
    }

    it('links food to use soon to the recipes that use it in time', async () => {
        stock = [food()];
        const screen = await openHome();
        await waitFor(() => expect(screen.getByText('Cucumber · 1 day left')).toBeTruthy());
        await fireEvent.press(screen.getByText('Use soon'));
        await fireEvent.press(screen.getAllByRole('button', { name: 'View recipe: Salad' }).at(-1)!);
        // The cold soup is cooked after the date.
        expect(screen.queryByRole('button', { name: 'View recipe: Cold soup' })).toBeNull();
        expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId: 'plan-1', recipeId: 'r1' } });
        expect(screen.queryByText('Open grocery list')).toBeNull();
    });

    it('stays quiet without food to use soon', async () => {
        stock = [food({ use_by: '2026-01-30' }), food({ id: 's2', use_by: null })];
        const screen = await openHome();
        await waitFor(() => expect(authenticatedFetch).toHaveBeenCalledWith(expect.anything(), expect.stringContaining('/stock?'), expect.anything()));
        expect(screen.queryByText('Use soon')).toBeNull();
    });
});

describe('rules', () => {
    it.each([
        [null, 'No date'], ['2026-01-12', 'Past its date'], ['2026-01-13', 'Use today'], ['2026-01-14', '1 day left'], ['2026-02-13', '31 days left'],
    ])('describes %s as %s', (useBy, text) => {
        expect(describeFreshness(food({ use_by: useBy }), TODAY)).toBe(text);
    });

    it('counts calendar days across a clock change', () => {
        expect(describeFreshness(food({ use_by: '2026-03-10' }), '2026-03-07')).toBe('3 days left');
    });

    it('puts the most urgent food first', () => {
        const foods = ['2026-01-17', '2026-01-16', '2026-01-10', null].map((useBy, index) => food({ id: String(index), use_by: useBy }));
        expect(findUseSoon(foods, TODAY).map(({ id }) => id)).toEqual(['2', '1']);
    });

    it('suggests no recipe for food past its date', () => {
        expect(recipesUsing(food({ use_by: '2026-01-12' }), recipes, [], TODAY)).toEqual([]);
        expect(recipesUsing(food(), recipes, [], TODAY)).toHaveLength(2);
    });

    it.each([['1.5', 1.5], [' 2,5 ', 2.5], ['', null], ['0', null], ['-1', null], ['two', null], ['1e9', null]])('reads "%s"', (text, amount) => {
        expect(parseAmount(text)).toBe(amount);
    });
});
