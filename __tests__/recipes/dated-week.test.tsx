import { useAuth, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import { AppState } from 'react-native';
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
const recipe = (id: string, slot: string, name: string) => ({
    recipe_id: id, meal_slot: slot, name, serving_size: 2, image: '', ingridents: [], instructions: [],
    nutritionPerServing: macros, cookingDetails: { cookTime: '30 min', difficulty: 2 },
});
const recipes = [
    recipe('r1', 'lunch_1', 'Rice bowl'), recipe('r2', 'dinner_1', 'Bean stew'),
    recipe('r3', 'lunch_2', 'Lentil soup'), recipe('r4', 'dinner_2', 'Baked salmon'),
];
/** Cooked on Monday the 12th for three days, and on Thursday the 15th for four. */
const meals = [12, 13, 14, 15, 16, 17, 18].flatMap(date => ['lunch', 'dinner'].map((meal, index) => ({
    occurrence_id: `2026-01-${date}_${meal}`, day: `2026-01-${date}`, meal,
    recipe_id: recipes[index + (date < 15 ? 0 : 2)].recipe_id, cooking_date: date < 15 ? '2026-01-12' : '2026-01-15',
})));
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
let occurrences: Response;
let logs: unknown[];
let user = 0;

beforeEach(() => {
    jest.clearAllMocks();
    fixDate('2026-01-13T09:00');
    occurrences = response(meals);
    logs = [];
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: `week-user-${++user}`, isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: {} } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        if (url.includes('/active_plan_generation')) return response({ generation_id: 'plan-1' });
        if (url.endsWith('/user_macros')) return response({ protien: 150, fats: 60, carbs: 215 });
        if (url.includes('/meal_logs')) return response(logs);
        return url.endsWith('/occurrences') ? occurrences : response(recipes);
    });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

async function openHome() {
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Meal plan')).toBeTruthy());
    return screen;
}

it('opens on today with the next meal, and shows another day’s meals when it is chosen', async () => {
    const screen = await openHome();
    expect(screen.getByRole('button', { name: 'Tuesday, January 13' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('Up next')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Lunch: Rice bowl' })).toBeTruthy();
    expect(screen.getByText('Dinner · 30 min · 500 kcal')).toBeTruthy();
    expect(screen.getByText('Cooked on Monday')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Thursday, January 15, cooking day' }));
    expect(screen.getByRole('button', { name: 'Lunch: Lentil soup' })).toBeTruthy();
    expect(screen.getByText('Cooking day')).toBeTruthy();
    expect(screen.queryByText('Up next')).toBeNull();
    expect(screen.queryByText('Rice bowl')).toBeNull();
});

it.each([
    ['2026-01-13T14:59', 'Lunch: Rice bowl'],
    ['2026-01-13T15:00', 'Dinner: Bean stew'],
])('picks the next meal by the time of day: %s', async (now, name) => {
    fixDate(now);
    expect((await openHome()).getByRole('button', { name })).toBeTruthy();
});

it('has no next meal once the day’s meals are over', async () => {
    fixDate('2026-01-13T22:00');
    const screen = await openHome();
    expect(screen.queryByText('Up next')).toBeNull();
    expect(screen.getByText('Bean stew')).toBeTruthy();
});

it('opens a plan that starts later on its first day', async () => {
    fixDate('2026-01-10T09:00');
    const screen = await openHome();
    expect(screen.getByRole('button', { name: 'Monday, January 12, cooking day' }).props.accessibilityState.selected).toBe(true);
});

it('moves to the new day when the app reopens after midnight', async () => {
    const screen = await openHome();
    fixDate('2026-01-14T08:00');
    // The Jest preset replaces AppState with a mock.
    await act(async () => { jest.mocked(AppState.addEventListener).mock.calls.forEach(([, listener]) => listener('active')); });
    await waitFor(() => expect(
        screen.getByRole('button', { name: 'Wednesday, January 14' }).props.accessibilityState.selected,
    ).toBe(true));
    expect(authenticatedFetch).toHaveBeenCalledWith(expect.anything(), expect.stringContaining('today=2026-01-14'), expect.anything());
});

it('leaves a linked plan for the active one once its week is over', async () => {
    fixDate('2026-01-19T09:00');
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'old-plan' });
    await render(<Home />);
    await waitFor(() => expect(authenticatedFetch).toHaveBeenCalledWith(
        expect.anything(), expect.stringContaining('/active_plan_generation?today=2026-01-19'), expect.anything(),
    ));
});

it.each([
    ['a plan without dates', response([])],
    ['a server without dated plans', response({ reason: 'Not Found' }, 404)],
])('lists every recipe for %s', async (_label, reply) => {
    occurrences = reply;
    const screen = await openHome();
    for (const { name } of recipes) expect(screen.getByText(name)).toBeTruthy();
    expect(screen.queryByText('Up next')).toBeNull();
});

it('refuses an unreadable week instead of guessing the days', async () => {
    occurrences = response([{ ...meals[0], day: 'Monday' }]);
    const screen = await render(<Home />);
    await waitFor(() => expect(screen.getByText('Recipes unavailable')).toBeTruthy());
});

it('counts today’s logged meals, moves on to the next one, and opens the week', async () => {
    logs = [{ ...meals[2], generation_id: 'plan-1', recipe_name: 'Rice bowl', nutrition: macros }];
    const screen = await openHome();
    await waitFor(() => expect(screen.getByText('Lunch · Logged')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Dinner: Bean stew' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^500 of 2,000 calories/ }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/progress', params: { day: '2026-01-13' } });
});

it('opens the meal of the chosen day, so that day gets the log', async () => {
    const screen = await openHome();
    await fireEvent.press(screen.getByRole('button', { name: 'Wednesday, January 14' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Lunch: Rice bowl' }));
    expect(mockPush).toHaveBeenCalledWith({
        pathname: '/(app)/recipes/[planId]/[recipeId]', params: { planId: 'plan-1', recipeId: 'r1', meal: '2026-01-14_lunch' },
    });
});

it('does not count a meal of another plan as this plan’s', async () => {
    logs = [{ ...meals[2], generation_id: 'old-plan', recipe_name: 'Pasta', nutrition: macros }];
    const screen = await openHome();
    await waitFor(() => expect(screen.getByRole('button', { name: /^500 of 2,000 calories/ })).toBeTruthy());
    expect(screen.queryByText('Lunch · Logged')).toBeNull();
});
