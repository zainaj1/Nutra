import { useAuth, useUser } from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import Home from '../../src/app/(app)/(tabs)/home';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { fixDate } from '../../test-support/fix-date';

const mockPush = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(), useRouter: () => ({ push: mockPush }),
    useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children,
}));

const macros = { protein: 42, fat: 12, carbohydrates: 38, calories: 500 };
const recipes = ['Rice bowl', 'Bean stew', 'Lentil soup', 'Baked salmon'].map((name, index) => ({
    recipe_id: `r${index + 1}`, meal_slot: `${index % 2 ? 'dinner' : 'lunch'}_${index < 2 ? 1 : 2}`, name, serving_size: 2, image: '',
    ingridents: [], instructions: [], nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
}));
/** Cooked on Monday the 12th for three days, and on Thursday the 15th for four. */
const plannedMeals = () => [12, 13, 14, 15, 16, 17, 18].flatMap(date => ['lunch', 'dinner'].map((meal, index) => ({
    occurrence_id: `2026-01-${date}_${meal}`, day: `2026-01-${date}`, meal,
    recipe_id: recipes[index + (date < 15 ? 0 : 2)].recipe_id, cooking_date: date < 15 ? '2026-01-12' : '2026-01-15',
})));
const tradePreview = {
    revision: 'rev-1', recipes: [], groceries: [],
    meals: [
        { occurrence_id: '2026-01-13_lunch', day: '2026-01-13', meal: 'lunch', name_before: 'Rice bowl', name_after: 'Bean stew' },
        { occurrence_id: '2026-01-14_dinner', day: '2026-01-14', meal: 'dinner', name_before: 'Bean stew', name_after: 'Rice bowl' },
    ],
    days: [
        { day: '2026-01-13', calories_before: 950, calories_after: 1160, protein_before: 60, protein_after: 60 },
        { day: '2026-01-14', calories_before: 950, calories_after: 740, protein_before: 60, protein_after: 40 },
    ],
};
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;

let meals: ReturnType<typeof plannedMeals>;
let logs: unknown[];
let logsStatus: number;
/** Answers the confirmation. */
let confirmTrade: () => Response;
let user = 0;

/** What the server does when it saves the trade of Tuesday lunch and Wednesday dinner. */
function saveTrade() {
    const [lunch, dinner] = ['2026-01-13_lunch', '2026-01-14_dinner'].map(id => meals.find(meal => meal.occurrence_id === id)!);
    [lunch.recipe_id, dinner.recipe_id] = [dinner.recipe_id, lunch.recipe_id];
}

beforeEach(() => {
    jest.clearAllMocks();
    fixDate('2026-01-13T09:00');
    meals = plannedMeals();
    logs = [];
    logsStatus = 200;
    confirmTrade = () => { saveTrade(); return response([]); };
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: `trade-user-${++user}`, isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: {} } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.includes('/active_plan_generation')) return response({ generation_id: 'plan-1' });
        if (url.endsWith('/user_macros')) return response({ protien: 150, fats: 60, carbs: 215 });
        if (url.includes('/meal_logs')) return response(logs, logsStatus);
        if (url.endsWith('/changes/preview')) return response(tradePreview);
        if (url.endsWith('/changes')) return confirmTrade();
        return response(url.endsWith('/occurrences') ? structuredClone(meals) : recipes);
    });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

const changesSent = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/changes'))
    .map(([, , options]) => JSON.parse(String(options?.body)));

async function openHome() {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Meal plan')).toBeTruthy());
    return screen;
}
type Screen = Awaited<ReturnType<typeof openHome>>;
const press = async (screen: Screen, name: string) => {
    await waitFor(() => expect(screen.getByRole('button', { name }).props.accessibilityState?.disabled).not.toBe(true));
    await fireEvent.press(screen.getByRole('button', { name }));
};
const swapChoices = (screen: Screen) => screen.queryAllByRole('button', { name: /^Swap with/ }).map(item => item.props.accessibilityLabel);

it('offers other recipes of the same cooking day that are still to come', async () => {
    const screen = await openHome();
    await press(screen, 'Swap lunch: Rice bowl');
    // Monday is over, and Thursday's meals are not cooked yet.
    expect(swapChoices(screen)).toEqual(['Swap with Tuesday dinner: Bean stew', 'Swap with Wednesday dinner: Bean stew']);
});

it('neither moves nor offers a logged meal', async () => {
    logs = [{ ...meals[3], generation_id: 'plan-1', recipe_name: 'Bean stew', nutrition: macros }];
    const screen = await openHome();
    await press(screen, 'Swap lunch: Rice bowl');
    expect(swapChoices(screen)).toEqual(['Swap with Wednesday dinner: Bean stew']);
    await press(screen, 'Close');
    expect(screen.queryByRole('button', { name: 'Swap dinner: Bean stew' })).toBeNull();
});

it('offers no swap for past days, or while the logs are unknown', async () => {
    const screen = await openHome();
    await press(screen, 'Monday, January 12, cooking day');
    expect(screen.queryByText('Swap')).toBeNull();
    await cleanup();

    logsStatus = 503;
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: `trade-user-${++user}`, isLoaded: true, isSignedIn: true } as never);
    expect((await openHome()).queryByText('Swap')).toBeNull();
});

it('shows both meals and days, and cancelling saves nothing', async () => {
    const screen = await openHome();
    await press(screen, 'Swap lunch: Rice bowl');
    await press(screen, 'Swap with Wednesday dinner: Bean stew');
    await waitFor(() => expect(screen.getByText('Tuesday lunch\nInstead of Rice bowl')).toBeTruthy());
    for (const text of ['Wednesday dinner\nInstead of Bean stew', '950 → 1,160 kcal\n60 g protein', '950 → 740 kcal\n60 → 40 g protein']) {
        expect(screen.getByText(text)).toBeTruthy();
    }
    await press(screen, 'Cancel');
    expect(screen.getByRole('button', { name: 'Swap lunch: Rice bowl' })).toBeTruthy();
    expect(changesSent()).toEqual([]);
});

it('swaps, and opens the right meal when a day has one recipe twice', async () => {
    const screen = await openHome();
    await press(screen, 'Swap lunch: Rice bowl');
    await press(screen, 'Swap with Wednesday dinner: Bean stew');
    await press(screen, 'Swap meals');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Swap lunch: Bean stew' })).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Swap dinner: Bean stew' })).toBeTruthy();
    expect(screen.queryByText('Planned each day')).toBeNull();
    expect(changesSent()).toEqual([{
        change: { kind: 'trade', first: '2026-01-13_lunch', second: '2026-01-14_dinner' }, revision: 'rev-1',
    }]);
    await fireEvent.press(screen.getAllByRole('button', { name: 'View recipe: Bean stew' })[1]);
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({
        params: { planId: 'plan-1', recipeId: 'r2', meal: '2026-01-13_dinner' },
    }));
    await press(screen, 'Wednesday, January 14');
    expect(screen.getByRole('button', { name: 'Swap dinner: Rice bowl' })).toBeTruthy();
});

it('returns to the choice with the saved meals when the reply was lost, so a second press cannot undo the swap', async () => {
    confirmTrade = () => { saveTrade(); throw new TypeError('Network request failed'); };
    const screen = await openHome();
    await press(screen, 'Swap lunch: Rice bowl');
    await press(screen, 'Swap with Wednesday dinner: Bean stew');
    await press(screen, 'Swap meals');

    await waitFor(() => expect(screen.getByText('Could not connect. Check your connection and try again.')).toBeTruthy());
    await waitFor(() => expect(screen.getByText('Swap Bean stew')).toBeTruthy());
    expect(swapChoices(screen)).toEqual(['Swap with Wednesday lunch: Rice bowl', 'Swap with Wednesday dinner: Rice bowl']);
    expect(changesSent()).toHaveLength(1);
});

it('explains when the meals can no longer change places', async () => {
    const reason = 'These meals can no longer change places. Choose another meal.';
    confirmTrade = () => response({ error: 'meal_trade_unavailable', reason }, 409);
    const screen = await openHome();
    await press(screen, 'Swap lunch: Rice bowl');
    await press(screen, 'Swap with Wednesday dinner: Bean stew');
    await press(screen, 'Swap meals');
    await waitFor(() => expect(screen.getByText(reason)).toBeTruthy());
    expect(swapChoices(screen)).toHaveLength(2);
});
