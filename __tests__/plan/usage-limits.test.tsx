import { useAuth } from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { act } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { authenticatedFetch } from '@/src/lib/authenticated-fetch';
import { describeMoment, describeSkipsLeft } from '../../src/features/plan/domain/usage-limits';
import { isPlan } from '../../src/features/plan/types';
import SelectMeals from '../../src/app/(app)/(tabs)/(setup)/select-meals';

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock('@clerk/expo', () => ({
    useAuth: jest.fn(), useUser: () => jest.requireActual('../../test-support/ai-permission').userWhoAllowsAi,
}));
jest.mock('expo-router', () => ({ useLocalSearchParams: jest.fn(), useFocusEffect: jest.fn(), useRouter: () => mockRouter }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children,
}));
jest.mock('@/src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('@/src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const MORE_AT = '2026-01-12T09:30:00+00:00';
const SWIPE_MS = 420;
const plan = { generation_id: 'plan_1', accepted_recipe_count: 1, required_recipe_count: 6, status: 'IN_PROGRESS' as const };
const withSkips = (left: number) => ({ ...plan, skip_allowance: { left, more_at: left ? null : MORE_AT } });
const recipe = {
    recipe_id: 'recipe_1', name: 'Chicken', cookingDetails: { cookTime: '30 min', difficulty: 1 },
    nutritionPerServing: { calories: 400, carbohydrates: 30, fat: 10, protein: 30 },
};
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data }) as Response;
const limit = (error: string, reason: string) => response({ error, reason, available_at: MORE_AT }, 429);

type Answers = Record<string, () => Response>;

/** Answer each request by the end of its path; the plan answers the rest. */
function serve(answers: Answers) {
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => {
        const path = Object.keys(answers).find(ending => url.endsWith(ending));
        return path ? answers[path]() : answers.plan();
    });
}

const requestsTo = (ending: string) => jest.mocked(authenticatedFetch).mock.calls.filter(([, url]) => url.endsWith(ending));

async function openPage() {
    return render(<SelectMeals />, { wrapper: GestureHandlerRootView });
}

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user_1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'plan_1' });
});
afterEach(async () => { await cleanup(); });

it.each([
    [10, undefined], [4, undefined], [3, '3 skips left'], [1, '1 skip left'],
    [0, `No skips left. You can skip again after ${describeMoment(MORE_AT)}.`],
])('describes %s skips left', (left, text) => {
    expect(describeSkipsLeft(withSkips(left))).toBe(text);
});

it('names the day and time in the time zone of the user', () => {
    const local = new Date(MORE_AT);
    expect(describeMoment(MORE_AT)).toContain(`Jan ${local.getDate()}`);
    expect(describeMoment(MORE_AT)).toMatch(/:30/);
});

it('accepts plans from servers that do not count skips, but no unreadable count', () => {
    expect(isPlan(plan)).toBe(true);
    expect(isPlan(withSkips(0))).toBe(true);
    expect(isPlan({ ...plan, skip_allowance: { left: 0, more_at: 'soon' } })).toBe(false);
});

it('warns when few skips are left', async () => {
    serve({ '/candidates': () => response(recipe), plan: () => response(withSkips(2)) });
    const screen = await openPage();
    await waitFor(() => expect(screen.getByText('2 skips left')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Reject recipe' }).props.accessibilityState?.disabled).toBeFalsy();
});

it('offers only accepting when no skips are left', async () => {
    serve({ '/candidates': () => response(recipe), plan: () => response(withSkips(0)) });
    const screen = await openPage();
    await waitFor(() => expect(screen.getByText(/^No skips left/)).toBeTruthy());
    expect(screen.queryByText('← Swipe left to skip')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Reject recipe' }));
    const drag = { translationX: -200, translationY: 0 };
    await act(async () => {
        const controller = createGestureController(getByGestureTestId('recipe-swipe') as never);
        controller.begin();
        controller.activate(drag as never);
        controller.update(drag as never);
        controller.end(drag as never);
        await new Promise(resolve => setTimeout(resolve, SWIPE_MS));
    });
    expect(requestsTo('/reject')).toHaveLength(0);
    expect(screen.getByText('Chicken')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Accept recipe' }));
    expect(requestsTo('/accept')).toHaveLength(1);
});

it('keeps the recipe and updates the count when another device used the last skip', async () => {
    let left = 1;
    serve({
        '/reject': () => { left = 0; return limit('skip_limit_reached', 'You have no skips left for now.'); },
        '/candidates': () => response(recipe),
        plan: () => response(withSkips(left)),
    });
    const screen = await openPage();
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Reject recipe' })));
    await waitFor(() => expect(
        screen.getByText(`You have no skips left for now. You can try again after ${describeMoment(MORE_AT)}.`),
    ).toBeTruthy());
    expect(screen.getByText('Chicken')).toBeTruthy();
    expect(screen.getByText(/^No skips left/)).toBeTruthy();
    expect(screen.getByText('Your recipe is still here. You can still accept it.')).toBeTruthy();
});

it('does not show a skipped recipe again when the limit stops the next one', async () => {
    let isSkipped = false;
    const daily = () => limit('daily_limit_reached', 'Nutra has made all the new recipes it can today.');
    serve({
        '/reject': () => { isSkipped = true; return daily(); },
        '/candidates': () => isSkipped ? daily() : response(recipe),
        plan: () => response(withSkips(5)),
    });
    const screen = await openPage();
    await fireEvent.press(await waitFor(() => screen.getByRole('button', { name: 'Reject recipe' })));
    await waitFor(() => expect(screen.getByText(/all the new recipes it can today/)).toBeTruthy());
    expect(screen.queryByText('Chicken')).toBeNull();
});

it('shows the skips left after a replacement used one', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'plan_1', replace: 'old' });
    let left = 3;
    serve({
        '/replacement': () => { left -= 1; return response(recipe); },
        plan: () => response({ ...withSkips(left), status: 'IN_REVIEW', accepted_recipe_count: 6 }),
    });
    const screen = await openPage();
    await waitFor(() => expect(screen.getByText('2 skips left')).toBeTruthy());
    expect(screen.getByText('Choose another recipe')).toBeTruthy();
});

it('says when a new plan can be made, and sends nothing by itself', async () => {
    serve({ plan: () => limit('recipe_limit_reached', 'You don\'t have enough new recipes left for this.') });
    const screen = await openPage();
    await waitFor(() => expect(
        screen.getByText(`You don't have enough new recipes left for this. You can try again after ${describeMoment(MORE_AT)}.`),
    ).toBeTruthy());
    expect(authenticatedFetch).toHaveBeenCalledTimes(1);
});
