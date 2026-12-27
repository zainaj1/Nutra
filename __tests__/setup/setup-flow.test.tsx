import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native/pure';
import SetupMeals from '../../src/app/(app)/(tabs)/(setup)/setup-meals';
import UserGoals from '../../src/app/(app)/(tabs)/(setup)/user-goals';
import UserMetrics from '../../src/app/(app)/(tabs)/(setup)/user-metrics';
import FinalizePlan from '../../src/app/(app)/(tabs)/(setup)/user-plan';
import { useFinalizePlan } from '../../src/features/setup/hooks/use-finalize-plan';
import { fileStorage } from '../../src/lib/file-storage';
import { fixDate } from '../../test-support/fix-date';

const mockNavigate = jest.fn();
const mockDismissTo = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));
jest.mock('expo-router', () => ({
    Link: ({ href, children }: any) => require('react').cloneElement(children, { onPress: () => mockNavigate(href) }),
    useLocalSearchParams: () => mockParams,
    useRouter: () => ({ push: mockNavigate, dismissTo: mockDismissTo }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));

const originalFetch = globalThis.fetch;
beforeEach(() => {
    fixDate('2026-01-12T09:00');
    jest.clearAllMocks();
    mockParams = {};
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, getToken: async () => 'token' } as never);
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); globalThis.fetch = originalFetch; });

it('passes body metrics on to goals', async () => {
    const screen = await render(<UserMetrics />);
    await fireEvent.press(screen.getByRole('button', { name: 'Female' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Active' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(mockNavigate).toHaveBeenCalledWith({
        pathname: '/(app)/(tabs)/(setup)/user-goals',
        params: { activityLevel: 'MODERATELY_ACTIVE', weight: 160, height: 71, gender: 'FEMALE', age: 25 },
    });
});

const metrics = { activityLevel: 'MODERATELY_ACTIVE', weight: '160', height: '71', gender: 'FEMALE', age: '25' };

it('passes metrics and goals on to the plan', async () => {
    mockParams = metrics;
    const screen = await render(<UserGoals />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(mockNavigate).toHaveBeenCalledWith({
        pathname: '/(app)/(tabs)/(setup)/user-plan',
        params: {
            activityLevel: 'MODERATELY_ACTIVE', gender: 'FEMALE', height: 71, age: 25,
            isWeightLoss: 'true', 'goal-weight': '150', weight: '160', pace: 1,
        },
    });
});

it('saves the calculated targets locally and sends them with the backend spellings', async () => {
    mockParams = { ...metrics, 'goal-weight': '150', pace: '1' };
    const fetchMock = jest.fn().mockResolvedValue({ ok: true });
    globalThis.fetch = fetchMock;
    const screen = await render(<FinalizePlan />);
    expect(screen.getByText('~10 weeks to goal')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Setup my Meals' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());

    const [filename, contents] = jest.mocked(fileStorage.write).mock.calls[0];
    const saved = JSON.parse(contents);
    expect(filename).toBe('user-plan.json');
    expect(saved.user).toEqual({ activityLevel: 'MODERATELY_ACTIVE', gender: 'FEMALE', height: 71, age: 25, weight: 160 });
    expect(saved.goal).toEqual({ goalWeight: 150, pace: 1 });
    // BMR 1567.24, times 1.5, minus 500 kcal a day.
    expect(saved.plan.planCalories).toBeCloseTo(1850.86);
    expect(Object.keys(saved.plan)).toEqual(['planCalories', 'proteinGrams', 'fatGrams', 'carbGrams', 'totalWeeksToReachGoal']);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/user_macros$/);
    expect(options.method).toBe('POST');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer token');
    expect(JSON.parse(options.body)).toEqual({ protien: 139, fats: 51, carbs: 208 });
});

it('saves maintenance targets without a countdown', async () => {
    mockParams = { ...metrics, 'goal-weight': '160', pace: '1' };
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true });
    const screen = await render(<FinalizePlan />);
    expect(screen.getByText('Maintain your weight')).toBeTruthy();
    expect(screen.queryByText(/weeks to goal/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Setup my Meals' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    const { plan } = JSON.parse(jest.mocked(fileStorage.write).mock.calls[0][1]);
    expect(plan.planCalories).toBeCloseTo(2350.86);
    expect(plan.totalWeeksToReachGoal).toBe(0);
});

it.each([
    ['a minor', { age: '17' }, 'Targets are for adults'],
    ['a low goal weight', { 'goal-weight': '110' }, 'Choose a different goal'],
    ['too few calories', { activityLevel: 'SEDENTARY', pace: '2' }, 'This target is too low'],
    ['an out-of-range weight', { 'goal-weight': '20' }, 'Check your weights'],
    ['missing details', { height: '' }, 'Some details are missing'],
])('offers no targets or save button on a direct plan link for %s', async (_label, answers, title) => {
    mockParams = { ...metrics, 'goal-weight': '150', pace: '1', ...answers };
    const screen = await render(<FinalizePlan />);
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.queryByText('kcal per day')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Setup my Meals' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Change my answers' }));
    expect(mockDismissTo).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/user-metrics');
});

it('writes nothing when asked to save a blocked plan', async () => {
    const fetchMock = jest.fn();
    globalThis.fetch = fetchMock;
    const onSaved = jest.fn();
    const { result } = await renderHook(() => useFinalizePlan(onSaved));
    await act(async () => {
        result.current.finalizePlan(
            { activityLevel: 'SEDENTARY', gender: 'OTHER', height: 71, age: 17, weight: 160 },
            { goalWeight: 150, pace: 1 },
        );
    });
    expect(fileStorage.write).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
});

it('checks goals as they are typed, before they are saved in the box', async () => {
    mockParams = metrics;
    const screen = await render(<UserGoals />);
    const isContinueDisabled = () => screen.getByRole('button', { name: 'Continue' }).props.accessibilityState.disabled;
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Goal Weight' }));

    await fireEvent.changeText(screen.getByDisplayValue('150'), '500');
    expect(screen.getByText('Check your weights')).toBeTruthy();
    expect(isContinueDisabled()).toBe(true);

    await fireEvent.changeText(screen.getByDisplayValue('500'), '110');
    expect(screen.getByText('Choose a different goal')).toBeTruthy();
    expect(screen.queryByText('Expected Pace:')).toBeNull();
    expect(isContinueDisabled()).toBe(true);

    await fireEvent.changeText(screen.getByDisplayValue('110'), '160');
    expect(screen.getByText('Maintain your weight')).toBeTruthy();
    expect(screen.queryByText('Pace')).toBeNull();
    expect(screen.queryByText('Expected Pace:')).toBeNull();
    expect(screen.queryByText('Choose a different goal')).toBeNull();
    expect(isContinueDisabled()).toBe(false);
});

it('describes the chosen dates and meals in calendar order and passes them on', async () => {
    const screen = await render(<SetupMeals />);
    const days = ['Wednesday, January 14', 'Monday, January 12', 'Sunday, January 18', 'dinner', 'breakfast', 'Sunday, January 18'];
    for (const name of days) await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByText('Cooking on Mon, Jan 12 · Wed, Jan 14')).toBeTruthy();
    expect(screen.getByText('Every breakfast, dinner for 1, from Monday, January 12 to Sunday, January 18.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Find my recipes' }));
    expect(mockNavigate).toHaveBeenCalledWith({
        pathname: '/(app)/(tabs)/(setup)/select-meals',
        params: { cookDayCount: 2, cookingDates: '2026-01-12,2026-01-14', people: 1, meals: 'dinnerbreakfast', mealsPerDay: 3 },
    });
});

it('offers only days that are still to come, and starts again when the week changes', async () => {
    fixDate('2026-01-16T09:00');
    const screen = await render(<SetupMeals />);
    const day = (name: string) => screen.getByRole('button', { name });
    expect(day('Thursday, January 15').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(day('dinner'));
    await fireEvent.press(day('Friday, January 16'));
    // A plan covers seven days from the first cooking day.
    expect(screen.getByText('Every dinner for 1, from Friday, January 16 to Thursday, January 22.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Next week' }));
    expect(day('Find my recipes').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(day('Monday, January 19'));
    expect(screen.getByText('Every dinner for 1, from Monday, January 19 to Sunday, January 25.')).toBeTruthy();
});
