import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import RecipeDetails from '../../src/app/(app)/recipes/[planId]/[recipeId]';
import Progress from '../../src/app/(app)/progress';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { fixDate } from '../../test-support/fix-date';

const mockPush = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('expo-router', () => ({
    useLocalSearchParams: jest.fn(), useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true }),
    useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

const nutrition = { protein: 42, fat: 12, carbohydrates: 38, calories: 500 };
const recipe = {
    recipe_id: 'r1', meal_slot: 'lunch', name: 'Rice bowl', serving_size: 2, image: '', ingridents: [], instructions: [{ step: 1, description: 'Cook the rice.' }],
    nutritionPerServing: nutrition, cookingDetails: { cookTime: '30 min', difficulty: 2 },
};
const meals = [12, 13, 14, 15].map(date => ({
    occurrence_id: `2026-01-${date}_lunch`, day: `2026-01-${date}`, meal: 'lunch', recipe_id: 'r1', cooking_date: '2026-01-12',
}));
const logOf = (occurrenceId: string) => ({
    generation_id: 'plan-1', occurrence_id: occurrenceId, day: occurrenceId.slice(0, 10), meal: 'lunch', recipe_name: 'Rice bowl', nutrition,
});
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;

/** A small stand-in for the server's logs. */
let saved: Map<string, ReturnType<typeof logOf>>;
let targets: Response;
/** When set, answers instead of the next save or undo. */
let nextChange: Promise<Response> | null;
let user = 0;

beforeEach(() => {
    jest.clearAllMocks();
    fixDate('2026-01-14T12:00');
    saved = new Map();
    targets = response({ protien: 150, fats: 60, carbs: 215 });
    nextChange = null;
    // The app keeps logs in memory by user, so each test needs a new one.
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: `page-user-${++user}`, isLoaded: true, isSignedIn: true } as never);
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url, options) => {
        if (url.endsWith('/user_macros')) return targets;
        if (url.includes('/meal_logs')) return response([...saved.values()]);
        if (url.endsWith('/log')) {
            const reply = nextChange;
            nextChange = null;
            if (reply) return reply;
            const id = url.split('/').at(-2) ?? '';
            if (options?.method === 'DELETE') { saved.delete(id); return response(null, 204); }
            saved.set(id, logOf(id));
            return response(logOf(id));
        }
        return response(url.endsWith('/occurrences') ? meals : [recipe]);
    });
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

const changesSent = () => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith('/log'))
    .map(([, url, options]) => `${options?.method} ${url.split('/').at(-2)}`);

async function openRecipe(meal?: string) {
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: 'plan-1', recipeId: 'r1', ...(meal && { meal }) });
    const screen = await render(<RecipeDetails />);
    await waitFor(() => expect(screen.getByText('Rice bowl')).toBeTruthy());
    return screen;
}

async function openProgress(day?: string) {
    jest.mocked(useLocalSearchParams).mockReturnValue(day ? { day } : {});
    const screen = await render(<Progress />);
    await waitFor(() => expect(screen.getByText('Mon')).toBeTruthy());
    return screen;
}

describe('the log bar on a recipe', () => {
    it('logs once for a double press, then undoes it', async () => {
        const screen = await openRecipe('2026-01-13_lunch');
        await waitFor(() => expect(screen.getByRole('button', { name: 'Log meal' }).props.accessibilityState.disabled).toBe(false));
        let finish = (_reply: Response) => {};
        nextChange = new Promise(resolve => { finish = resolve; });
        // Both presses land before React can disable the button.
        const { onClick } = screen.getByRole('button', { name: 'Log meal' }).props;
        await act(async () => { onClick({}); onClick({}); });
        await act(async () => { finish(response(logOf('2026-01-13_lunch'))); });
        expect(changesSent()).toEqual(['PUT 2026-01-13_lunch']);
        expect(screen.getByText('Logged for Tuesday, January 13')).toBeTruthy();

        await fireEvent.press(screen.getByRole('button', { name: 'Undo log' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Log meal' })).toBeTruthy());
        expect(changesSent()).toEqual(['PUT 2026-01-13_lunch', 'DELETE 2026-01-13_lunch']);
    });

    it('stays unlogged and says why when saving fails, without trying again', async () => {
        const screen = await openRecipe('2026-01-14_lunch');
        await waitFor(() => expect(screen.getByRole('button', { name: 'Log meal' }).props.accessibilityState.disabled).toBe(false));
        nextChange = Promise.resolve(response({}, 503));
        await fireEvent.press(screen.getByRole('button', { name: 'Log meal' }));
        await waitFor(() => expect(screen.getByText('Could not log this meal. Please try again.').props.accessibilityRole).toBe('alert'));
        expect(screen.getByRole('button', { name: 'Log meal' })).toBeTruthy();
        expect(changesSent()).toHaveLength(1);
    });

    it('does not offer to log a meal of a later day', async () => {
        const screen = await openRecipe('2026-01-15_lunch');
        expect(screen.getByText('You can log this meal on Thursday, January 15.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Log meal' })).toBeNull();
    });

    it('lets the user cook ahead, and does not log a meal when every step is done', async () => {
        const screen = await openRecipe('2026-01-15_lunch');
        await fireEvent.press(screen.getByRole('button', { name: 'Start cooking' }));
        await fireEvent.press(screen.getByRole('checkbox', { name: 'Step 1: Cook the rice.' }));
        await waitFor(() => expect(screen.getByText('All steps done.')).toBeTruthy());
        expect(changesSent()).toEqual([]);
    });

    it('means today’s meal when opened without one, and only offers cooking when today has none', async () => {
        const screen = await openRecipe();
        expect(screen.getByText('Wednesday, January 14')).toBeTruthy();
        await cleanup();
        fixDate('2026-01-20T12:00');
        const later = await openRecipe();
        expect(later.queryByRole('button', { name: 'Log meal' })).toBeNull();
        expect(later.getByRole('button', { name: 'Start cooking' })).toBeTruthy();
    });
});

describe('the progress page', () => {
    beforeEach(() => ['2026-01-12_lunch', '2026-01-13_lunch'].forEach(id => saved.set(id, logOf(id))));

    it('shows each day, saying "No logs" where there are none', async () => {
        const screen = await openProgress('2026-01-13');
        expect(screen.getByRole('button', { name: 'Tuesday, January 13: 500 kcal' }).props.accessibilityState.selected).toBe(true);
        expect(screen.getByRole('button', { name: 'Wednesday, January 14: No logs' })).toBeTruthy();
        expect(screen.queryByText('0 kcal')).toBeNull();
        expect(screen.getByLabelText('500 of 2,000 calories. 42 grams of protein, 38 of carbs, 12 of fat')).toBeTruthy();

        await fireEvent.press(screen.getByRole('button', { name: 'Wednesday, January 14: No logs' }));
        expect(screen.getByLabelText('No meals logged. Target 2,000 calories')).toBeTruthy();
        expect(screen.getByText('No meals logged on this day.')).toBeTruthy();
    });

    it('undoes a meal without touching the other days', async () => {
        const screen = await openProgress('2026-01-13');
        await fireEvent.press(screen.getByRole('button', { name: 'Undo Rice bowl' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Tuesday, January 13: No logs' })).toBeTruthy());
        expect(screen.getByRole('button', { name: 'Monday, January 12: 500 kcal' })).toBeTruthy();
    });

    it('shows what was eaten when the user has no targets', async () => {
        targets = response({});
        const screen = await openProgress('2026-01-13');
        expect(screen.getByLabelText(/^500 calories, no target set/)).toBeTruthy();
        await fireEvent.press(screen.getByText('Edit targets'));
        expect(mockPush).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/user-metrics');
    });

    it('goes back by a week, and never past this one', async () => {
        const screen = await openProgress();
        expect(screen.getByText('This week')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Next week' }).props.accessibilityState.disabled).toBe(true);
        await fireEvent.press(screen.getByRole('button', { name: 'Previous week' }));
        await waitFor(() => expect(screen.getByText('Jan 5 – Jan 11')).toBeTruthy());
        expect(authenticatedFetch).toHaveBeenCalledWith(expect.anything(), expect.stringContaining('start=2026-01-05&end=2026-01-11'));
    });

    it('offers a retry instead of an empty week when loading fails', async () => {
        const working = jest.mocked(authenticatedFetch).getMockImplementation();
        jest.mocked(authenticatedFetch).mockImplementation(async (getToken, url, options) =>
            url.includes('/meal_logs') ? response({}, 503) : working!(getToken, url, options));
        jest.mocked(useLocalSearchParams).mockReturnValue({});
        const screen = await render(<Progress />);
        await waitFor(() => expect(screen.getByText('Progress unavailable')).toBeTruthy());
        expect(screen.queryByText('No logs')).toBeNull();
        jest.mocked(authenticatedFetch).mockImplementation(working);
        await fireEvent.press(screen.getByText('Retry'));
        await waitFor(() => expect(screen.getByText('Mon')).toBeTruthy());
    });
});
