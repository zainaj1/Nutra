import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import PlanReviewPage from '../../src/app/(app)/(tabs)/(setup)/plan-review';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { fileStorage } from '../../src/lib/file-storage';
import { fixDate } from '../../test-support/fix-date';

const mockPush = jest.fn();
const mockLink = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('expo-router', () => ({
    Link: ({ href, children }: any) => require('react').cloneElement(children, { onPress: () => mockLink(href) }),
    useLocalSearchParams: jest.fn(), useRouter: () => ({ push: mockPush }),
    useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { read: jest.fn(), write: jest.fn(async () => undefined) } }));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: 500 };
const recipe = (id: string, slot: string, name: string, ingredients: string[]) => ({
    recipe_id: id, meal_slot: slot, name, serving_size: 2, image: '', instructions: [], nutritionPerServing: macros,
    ingridents: ingredients.map(item => ({ name: item, quantity: 1, unit: 'g', nutritionPerServing: macros })),
    cookingDetails: { cookTime: '30 min', difficulty: 2 },
});
const recipes = [recipe('r1', 'dinner_1', 'Rice bowl', ['Rice', 'Red  onion']), recipe('r2', 'dinner_2', 'Bean stew', ['Beans', 'red onion'])];
const meals = [19, 20, 21, 22, 23, 24, 25].map(date => ({
    occurrence_id: `2026-01-${date}_dinner`, day: `2026-01-${date}`, meal: 'dinner', recipe_id: date < 22 ? 'r1' : 'r2',
    cooking_date: date < 22 ? '2026-01-19' : '2026-01-22',
}));
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const inReview = {
    generation_id: 'p1', status: 'IN_REVIEW', accepted_recipe_count: 2, required_recipe_count: 2,
    requirements: { number_of_people: 2 }, undoable_recipe_id: 'r2',
};
const locked = { ...inReview, status: 'COMPLETED', undoable_recipe_id: null };
let plan: object;
/** The replies to lock, unlock and undo. */
let reply: () => Promise<Response>;

beforeEach(() => {
    jest.clearAllMocks();
    fixDate('2026-01-14T09:00');
    plan = inReview;
    reply = async () => response(locked);
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'p1' });
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url, options) => {
        if (options?.method === 'POST') return reply();
        if (url.endsWith('/recipies')) return response(recipes);
        return response(url.endsWith('/occurrences') ? meals : plan);
    });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

const sent = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, , options]) => options?.method === 'POST')
    .map(([, url]) => url.split('/').at(-1));

async function open() {
    const screen = await render(<PlanReviewPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'View recipe: Rice bowl' })).toBeTruthy());
    return screen;
}

it('shows the week, the recipes, when to cook them and what the list combines', async () => {
    const screen = await open();
    expect(screen.getByText('Review your prep')).toBeTruthy();
    expect(screen.getByText('Jan 19 – Jan 25 · 2 people · 2 recipes')).toBeTruthy();
    expect(screen.getByText('Mon, Jan 19')).toBeTruthy();
    expect(screen.getByText('Thu, Jan 22')).toBeTruthy();
    expect(screen.getByText('Your list combines 3 ingredients. More than one recipe uses Red onion.')).toBeTruthy();
});

it('locks once for a double press, then shows the locked week and forgets the draft', async () => {
    let finish = (_reply: Response) => {};
    reply = () => new Promise(resolve => { finish = resolve; });
    const screen = await open();
    const { onClick } = screen.getByRole('button', { name: 'Lock plan' }).props;
    await act(async () => { onClick({}); onClick({}); });
    expect(screen.getByRole('button', { name: 'Locking...' }).props.accessibilityState.disabled).toBe(true);
    await act(async () => { finish(response(locked)); });

    expect(sent()).toEqual(['lock']);
    expect(screen.getByText('Next week')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Change Rice bowl' })).toBeNull();
    expect(fileStorage.write).toHaveBeenCalledWith('prep-draft-user-1.json', '{}');
    await fireEvent.press(screen.getByRole('button', { name: 'View grocery list' }));
    expect(mockLink).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/plan', params: { generationId: 'p1' } });
});

it.each([
    ['a refusal', async () => response({ error: 'plan_restricted', reason: 'Change Rice bowl before you lock it.' }, 409), 'Change Rice bowl before you lock it.'],
    ['a lost connection', async () => { throw new TypeError('Network request failed'); }, 'Could not connect. Check your connection and try again.'],
])('stays editable after %s', async (_label, failure, message) => {
    reply = failure as () => Promise<Response>;
    const screen = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Lock plan' }));
    await waitFor(() => expect(screen.getByText(message)).toBeTruthy());
    expect(sent()).toEqual(['lock']);
    expect(fileStorage.write).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Change Rice bowl' }));
    expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: 'p1', replace: 'r1' },
    });
});

it('undoes the last recipe and returns to choosing', async () => {
    reply = async () => response(recipes[1]);
    const screen = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Undo last recipe' }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: 'p1' },
    }));
    expect(sent()).toEqual(['undo']);
});

it('unlocks only after asking', async () => {
    plan = locked;
    reply = async () => response({ ...inReview, undoable_recipe_id: null });
    const screen = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Unlock to make changes' }));
    expect(sent()).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm unlock' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Lock plan' })).toBeTruthy());
    expect(sent()).toEqual(['unlock']);
});

it('sends a plan that still needs recipes back to choosing', async () => {
    plan = { ...inReview, status: 'IN_PROGRESS', required_recipe_count: 4 };
    const screen = await open();
    expect(screen.queryByRole('button', { name: 'Lock plan' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change Rice bowl' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue choosing' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { generationId: 'p1' } });
});
