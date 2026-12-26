import { useAuth } from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import SetupMeals from '../../src/app/(app)/(tabs)/(setup)/setup-meals';
import UserGoals from '../../src/app/(app)/(tabs)/(setup)/user-goals';
import UserMetrics from '../../src/app/(app)/(tabs)/(setup)/user-metrics';
import FinalizePlan from '../../src/app/(app)/(tabs)/(setup)/user-plan';
import { fileStorage } from '../../src/lib/file-storage';

const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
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
    jest.clearAllMocks();
    mockParams = {};
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, getToken: async () => 'token' } as never);
});
afterEach(async () => { await cleanup(); globalThis.fetch = originalFetch; });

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

it('describes the chosen days and meals in calendar order and passes them on', async () => {
    const screen = await render(<SetupMeals />);
    for (const name of ['Wednesday', 'Monday', 'Sunday', 'dinner', 'breakfast', 'Sunday']) {
        await fireEvent.press(screen.getByRole('button', { name }));
    }
    expect(screen.getByText('2 cooking days · M, W')).toBeTruthy();
    expect(screen.getByText('2 days of breakfast, dinner for 1. Your week is taking shape.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Find my recipes' }));
    expect(mockNavigate).toHaveBeenCalledWith({
        pathname: '/(app)/(tabs)/(setup)/select-meals', params: { cookDayCount: 2, people: 1, meals: 'dinnerbreakfast' },
    });
});
