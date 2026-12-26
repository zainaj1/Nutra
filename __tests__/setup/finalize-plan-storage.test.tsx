import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { fileStorage } from '../../src/lib/file-storage';
import FinalizePlan from '../../src/app/(app)/(tabs)/(setup)/user-plan';

const mockPush = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ pace: '1' }), useRouter: () => ({ push: mockPush }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));
jest.mock('../../components/design/glass-surface', () => ({ __esModule: true, default: ({ children }: any) => children }));
jest.mock('../../src/features/setup/domain/user-plan', () => ({ __esModule: true, default: {
    from: () => ({ planCalories: 0, proteinGrams: 0, carbGrams: 0, fatGrams: 0, totalWeeksToReachGoal: 0, get_json: () => ({}) }),
} }));

const originalFetch = globalThis.fetch;
const mockFetch = jest.fn();
beforeEach(() => {
    jest.resetAllMocks();
    globalThis.fetch = mockFetch;
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, getToken: async () => 'token' } as never);
    jest.mocked(fileStorage.write).mockResolvedValue(undefined);
    mockFetch.mockResolvedValue({ ok: true });
});
afterEach(async () => { await cleanup(); globalThis.fetch = originalFetch; });

it('awaits persistence and submission before navigating, blocking repeated presses', async () => {
    let finishSave!: () => void;
    let finishRequest!: (value: { ok: boolean }) => void;
    jest.mocked(fileStorage.write).mockReturnValue(new Promise(resolve => { finishSave = resolve; }));
    mockFetch.mockReturnValue(new Promise(resolve => { finishRequest = resolve; }));
    const screen = await render(<FinalizePlan />);
    await fireEvent.press(screen.getByRole('button', { name: 'Setup my Meals' }));
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Saving...' }));
    expect(fileStorage.write).toHaveBeenCalledTimes(1);
    expect(fileStorage.write).toHaveBeenCalledWith('user-plan.json', expect.any(String));
    await act(async () => { finishSave(); });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    await act(async () => { finishRequest({ ok: true }); });
    expect(mockPush).toHaveBeenCalledWith('/(app)/(tabs)/(setup)/setup-meals');
});

it.each(['storage', 'server'])('shows a retryable error for a %s failure', async failure => {
    if (failure === 'storage') jest.mocked(fileStorage.write).mockRejectedValueOnce(new Error('Quota exceeded'));
    else mockFetch.mockResolvedValueOnce({ ok: false });
    const screen = await render(<FinalizePlan />);
    await fireEvent.press(screen.getByRole('button', { name: 'Setup my Meals' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(mockPush).not.toHaveBeenCalled();
    if (failure === 'storage') expect(mockFetch).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Setup my Meals' }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
});
