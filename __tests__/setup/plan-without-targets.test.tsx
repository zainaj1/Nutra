import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import SetupMeals from '../../src/app/(app)/(tabs)/(setup)/setup-meals';
import UserGoals from '../../src/app/(app)/(tabs)/(setup)/user-goals';
import UserMetrics from '../../src/app/(app)/(tabs)/(setup)/user-metrics';
import FinalizePlan from '../../src/app/(app)/(tabs)/(setup)/user-plan';
import { METRICS_DEFAULTS } from '../../src/features/setup/domain/setup-limits';
import { fileStorage } from '../../src/lib/file-storage';
import { AppState } from 'react-native';
import { fixDate } from '../../test-support/fix-date';

const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));
jest.mock('expo-router', () => ({
    Link: ({ href, children }: any) => require('react').cloneElement(children, { onPress: () => mockNavigate(href) }),
    useLocalSearchParams: () => mockParams,
    useRouter: () => ({ push: mockNavigate, dismissTo: jest.fn() }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));

const metrics = { activityLevel: 'MODERATELY_ACTIVE', weight: '160', height: '71', gender: 'FEMALE', age: '25' };
const nextStep = { pathname: '/(app)/(tabs)/(setup)/food-preferences', params: { targets: 'off' } };
const originalFetch = globalThis.fetch;
const mockFetch = jest.fn();
beforeEach(() => {
    fixDate('2026-01-12T09:00');
    jest.resetAllMocks();
    // The Jest preset's mock was reset too.
    jest.mocked(AppState.addEventListener).mockReturnValue({ remove: jest.fn() } as never);
    mockParams = {};
    globalThis.fetch = mockFetch;
    mockFetch.mockResolvedValue({ ok: true });
    jest.mocked(fileStorage.write).mockResolvedValue(undefined);
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, getToken: async () => 'token' } as never);
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); jest.restoreAllMocks(); globalThis.fetch = originalFetch; });

it.each([
    ['body metrics', UserMetrics, {}],
    ['goals', UserGoals, metrics],
    ['a blocked plan', FinalizePlan, { ...metrics, 'goal-weight': '110', pace: '1' }],
])('turns targets off from %s, then goes on to food preferences', async (_label, Screen, params) => {
    mockParams = params as Record<string, string>;
    const screen = await render(<Screen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Plan meals without targets' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(nextStep));
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toMatch(/\/api\/user_macros\/off$/);
    expect(options.method).toBe('PUT');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(jest.mocked(fileStorage.write).mock.calls).toEqual([['user-plan.json', '{}']]);
});

it.each([['17', true], ['18', false]])('at age %s, offers only planning without targets: %s', async (age, isUnderage) => {
    // The native wheel cannot be turned in a test, so the form starts at the age under test.
    jest.replaceProperty(METRICS_DEFAULTS, 'age', age);
    const screen = await render(<UserMetrics />);
    expect(screen.queryByText('Targets are for adults') !== null).toBe(isUnderage);
    expect(screen.queryByRole('button', { name: 'Continue' }) === null).toBe(isUnderage);
    if (!isUnderage) return;
    await fireEvent.press(screen.getByRole('button', { name: 'Continue without targets' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(nextStep));
});

it('stays on the page when turning targets off fails, and can be tried again', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    const screen = await render(<UserMetrics />);
    await fireEvent.press(screen.getByRole('button', { name: 'Plan meals without targets' }));
    await waitFor(() => expect(screen.getByText(/Could not save your plan/)).toBeTruthy());
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(fileStorage.write).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Plan meals without targets' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Could not save your plan/)).toBeNull();
});

it('ignores repeated presses and blocks Continue while saving', async () => {
    let finishRequest!: (value: { ok: boolean }) => void;
    mockFetch.mockReturnValue(new Promise(resolve => { finishRequest = resolve; }));
    const screen = await render(<UserMetrics />);
    await fireEvent.press(screen.getByRole('button', { name: 'Plan meals without targets' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Saving...' }));
    expect(screen.getByRole('button', { name: 'Continue' }).props.accessibilityState.disabled).toBe(true);
    await act(async () => { finishRequest({ ok: true }); });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
});

it('keeps the meals eaten in a day between the meals planned and four', async () => {
    mockParams = { targets: 'off' };
    const screen = await render(<SetupMeals />);
    const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
    const isDisabled = (name: string) => screen.getByRole('button', { name }).props.accessibilityState.disabled;
    await press('Monday, January 12');
    await press('dinner');
    expect(screen.getByText('We’ll leave room for the 2 other meals you make yourself.')).toBeTruthy();

    await press('Fewer meals');
    expect(screen.getByText('We’ll leave room for the other meal you make yourself.')).toBeTruthy();
    await press('Fewer meals');
    expect(screen.getByText('The meals we plan are sized to cover your whole day.')).toBeTruthy();
    expect(isDisabled('Fewer meals')).toBe(true);

    // Planning a second meal raises the count, because it cannot be lower.
    await press('lunch');
    await press('Find my recipes');
    expect(mockNavigate).toHaveBeenLastCalledWith({
        pathname: '/(app)/(tabs)/(setup)/select-meals',
        params: { cookDayCount: 1, cookingDates: '2026-01-12', people: 1, meals: 'dinnerlunch', mealsPerDay: 2, targets: 'off' },
    });
    await press('More meals');
    await press('More meals');
    expect(isDisabled('More meals')).toBe(true);
});
