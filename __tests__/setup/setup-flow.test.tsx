import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native/pure';
import SetupMeals from '../../src/app/(app)/(tabs)/(setup)/setup-meals';
import UserGoals from '../../src/app/(app)/(tabs)/(setup)/user-goals';
import UserMetrics from '../../src/app/(app)/(tabs)/(setup)/user-metrics';
import { useFinalizePlan } from '../../src/features/setup/hooks/use-finalize-plan';
import { fileStorage } from '../../src/lib/file-storage';
import { fixDate } from '../../test-support/fix-date';

const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: () => ({ user: {} }) }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));
jest.mock('expo-router', () => ({
    Link: ({ href, children }: any) => require('react').cloneElement(children, { onPress: () => mockNavigate(href) }),
    useLocalSearchParams: () => mockParams,
    useRouter: () => ({ push: mockNavigate }),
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

const nextStep = { pathname: '/(app)/(tabs)/(setup)/food-preferences', params: {} };
const useTargets = { name: 'Use these targets' };
/** Answers the read of the saved targets, then every save. */
function mockSavedTargets(saved: object) {
    const fetchMock = jest.fn().mockImplementation(async (_url: string, options?: RequestInit) => (
        options?.method === 'POST' ? { ok: true } : { ok: true, json: async () => saved }
    ));
    globalThis.fetch = fetchMock;
    const saves = () => fetchMock.mock.calls.filter(([, options]) => options?.method === 'POST');
    return { fetchMock, saves };
}

it('saves the calculated targets locally and sends them with the backend spellings', async () => {
    mockParams = metrics;
    const { saves } = mockSavedTargets({});
    const screen = await render(<UserGoals />);
    expect(screen.getByText('≈ 10 weeks')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', useTargets));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(nextStep));

    const [filename, contents] = jest.mocked(fileStorage.write).mock.calls[0];
    const saved = JSON.parse(contents);
    expect(filename).toBe('user-plan.json');
    expect(saved.user).toEqual({ activityLevel: 'MODERATELY_ACTIVE', gender: 'FEMALE', height: 71, age: 25, weight: 160 });
    expect(saved.goal).toEqual({ goalWeight: 150, pace: 1 });
    // BMR 1567.24, times 1.5, minus 500 kcal a day.
    expect(saved.plan.planCalories).toBeCloseTo(1850.86);
    expect(Object.keys(saved.plan)).toEqual(['planCalories', 'proteinGrams', 'fatGrams', 'carbGrams', 'totalWeeksToReachGoal']);

    const [url, options] = saves()[0];
    expect(url).toMatch(/\/api\/user_macros$/);
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer token');
    expect(JSON.parse(options.body)).toEqual({ protien: 139, fats: 51, carbs: 208 });
});

it('saves maintenance targets without a countdown', async () => {
    mockParams = { ...metrics, weight: '150' };
    mockSavedTargets({});
    const screen = await render(<UserGoals />);
    expect(screen.getByText('Maintain your weight')).toBeTruthy();
    expect(screen.queryByText(/≈/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', useTargets));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    const { plan } = JSON.parse(jest.mocked(fileStorage.write).mock.calls[0][1]);
    expect(plan.planCalories).toBeCloseTo(2282.82);
    expect(plan.totalWeeksToReachGoal).toBe(0);
});

it.each([
    ['a minor', { age: '17' }, 'Targets are for adults'],
    ['a low current weight', { weight: '110' }, 'Speak with a clinician first'],
    ['an out-of-range weight', { weight: '20' }, 'Check your weights'],
    ['missing details', { height: '' }, 'Some details are missing'],
])('offers no targets on a direct link for %s', async (_label, answers, title) => {
    mockParams = { ...metrics, ...answers };
    const screen = await render(<UserGoals />);
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.queryByText('Daily estimate')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Calculation' })).toBeNull();
    expect(screen.getByRole('button', useTargets).props.accessibilityState.disabled).toBe(true);
    // The guidance stays available.
    expect(screen.getByRole('button', { name: 'Health ranges' })).toBeTruthy();
});

describe('when targets are already saved', () => {
    const saved = { protien: 140, fats: 60, carbs: 225 };
    beforeEach(() => { mockParams = metrics; });

    it('shows both and replaces them only after a confirmation', async () => {
        const { saves } = mockSavedTargets(saved);
        const screen = await render(<UserGoals />);
        await fireEvent.press(screen.getByRole('button', useTargets));

        await waitFor(() => expect(screen.getByText('Review targets')).toBeTruthy());
        for (const row of ['2,000 → 1,851 kcal', '140 → 139 g', '225 → 208 g', '60 → 51 g']) expect(screen.getByText(row)).toBeTruthy();
        expect(saves()).toHaveLength(0);
        expect(fileStorage.write).not.toHaveBeenCalled();

        await fireEvent.press(screen.getByRole('button', { name: 'Save targets' }));
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(nextStep));
        expect(saves()).toHaveLength(1);
    });

    it('keeps them, and the answers, when the review is cancelled', async () => {
        const { saves } = mockSavedTargets(saved);
        const screen = await render(<UserGoals />);
        await fireEvent.press(screen.getByRole('button', { name: 'Edit Goal Weight' }));
        await fireEvent.changeText(screen.getByDisplayValue('150'), '145');
        await fireEvent.press(screen.getByRole('button', useTargets));
        await waitFor(() => expect(screen.getByText('Review targets')).toBeTruthy());

        await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));

        expect(screen.queryByText('Review targets')).toBeNull();
        expect(screen.getByDisplayValue('145')).toBeTruthy();
        expect(saves()).toHaveLength(0);
        expect(fileStorage.write).not.toHaveBeenCalled();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('does not ask when nothing changes', async () => {
        mockSavedTargets({ protien: 139, fats: 51, carbs: 208 });
        const screen = await render(<UserGoals />);
        await fireEvent.press(screen.getByRole('button', useTargets));
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(nextStep));
        expect(screen.queryByText('Review targets')).toBeNull();
    });

    it('keeps the review open when saving fails, and can try again', async () => {
        const { fetchMock } = mockSavedTargets(saved);
        const screen = await render(<UserGoals />);
        await fireEvent.press(screen.getByRole('button', useTargets));
        await waitFor(() => expect(screen.getByText('Review targets')).toBeTruthy());
        fetchMock.mockResolvedValueOnce({ ok: false });

        await fireEvent.press(screen.getByRole('button', { name: 'Save targets' }));
        await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
        expect(mockNavigate).not.toHaveBeenCalled();
        await fireEvent.press(screen.getByRole('button', { name: 'Save targets' }));
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
    });

    it('saves nothing when the saved targets cannot be read', async () => {
        const { fetchMock, saves } = mockSavedTargets(saved);
        fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });
        const screen = await render(<UserGoals />);
        await fireEvent.press(screen.getByRole('button', useTargets));
        await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
        expect(saves()).toHaveLength(0);
        expect(fileStorage.write).not.toHaveBeenCalled();
    });
});

describe('the default answers', () => {
    const defaults = { activityLevel: 'SEDENTARY', weight: '160', height: '71', gender: 'OTHER', age: '25' };
    beforeEach(() => { mockParams = defaults; });

    it('show the estimate and how it is made', async () => {
        const screen = await render(<UserGoals />);
        for (const text of ['105 g', '158 g', '39 g', '≈ 10 weeks', 'Steady loss']) expect(screen.getByText(text)).toBeTruthy();

        await fireEvent.press(screen.getByRole('button', { name: 'Calculation' }));
        for (const text of ['1,733 kcal', '× 1.1', '1,907 kcal', '−500 kcal']) expect(screen.getByText(text)).toBeTruthy();
        expect(screen.getByText(/uses the \+5 adjustment, the same as Male/)).toBeTruthy();
    });

    it('become a gain with its own advice for a higher goal', async () => {
        const screen = await render(<UserGoals />);
        await fireEvent.press(screen.getByRole('button', { name: 'Edit Goal Weight' }));
        await fireEvent.changeText(screen.getByDisplayValue('150'), '170');
        expect(screen.getByText(/2,407/)).toBeTruthy();
        expect(screen.getByText('≈ 10 weeks')).toBeTruthy();
        expect(screen.getByText('Steady gain')).toBeTruthy();
        expect(screen.getByText(/A steady surplus/)).toBeTruthy();
    });

    it.each([['Compare paces', 'Compare paces'], ['Calculation', 'How we estimate'], ['Health ranges', 'Health ranges']])(
        'survive opening and closing %s', async (button, title) => {
            const screen = await render(<UserGoals />);
            await fireEvent.press(screen.getByRole('button', { name: 'Edit Goal Weight' }));
            await fireEvent.changeText(screen.getByDisplayValue('150'), '148');
            await fireEvent.press(screen.getByRole('button', { name: button }));
            expect(screen.getByRole('header', { name: title })).toBeTruthy();
            await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
            expect(screen.queryByRole('header', { name: title })).toBeNull();
            expect(screen.getByDisplayValue('148')).toBeTruthy();
        });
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
    const isUseDisabled = () => screen.getByRole('button', useTargets).props.accessibilityState.disabled;
    await fireEvent.press(screen.getByRole('button', { name: 'Edit Goal Weight' }));

    await fireEvent.changeText(screen.getByDisplayValue('150'), '500');
    expect(screen.getByText('Check your weights')).toBeTruthy();
    expect(isUseDisabled()).toBe(true);

    await fireEvent.changeText(screen.getByDisplayValue('500'), '110');
    expect(screen.getByText('Choose a different goal')).toBeTruthy();
    expect(screen.queryByText('Compare paces')).toBeNull();
    expect(isUseDisabled()).toBe(true);

    await fireEvent.changeText(screen.getByDisplayValue('110'), '160');
    expect(screen.getByText('Maintain your weight')).toBeTruthy();
    expect(screen.queryByText('Pace')).toBeNull();
    expect(screen.queryByText('Compare paces')).toBeNull();
    expect(screen.queryByText('Choose a different goal')).toBeNull();
    expect(isUseDisabled()).toBe(false);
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
