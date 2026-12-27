import { useAuth } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { fileStorage } from '../../src/lib/file-storage';
import UserGoals from '../../src/app/(app)/(tabs)/(setup)/user-goals';

const mockPush = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: () => ({ user: {} }) }));
jest.mock('../../src/lib/file-storage', () => ({ fileStorage: { write: jest.fn() } }));
const mockParams = {
    activityLevel: 'MODERATELY_ACTIVE', weight: '160', height: '71', gender: 'FEMALE', age: '25',
};
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams, useRouter: () => ({ push: mockPush }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));
jest.mock('../../components/design/glass-surface', () => ({ __esModule: true, default: ({ children }: any) => children }));

const originalFetch = globalThis.fetch;
const mockFetch = jest.fn();
/** Nothing saved yet, so there is nothing to confirm. */
const noTargets = { ok: true, json: async () => ({}) };
beforeEach(() => {
    jest.resetAllMocks();
    globalThis.fetch = mockFetch;
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, getToken: async () => 'token' } as never);
    jest.mocked(fileStorage.write).mockResolvedValue(undefined);
    mockFetch.mockResolvedValue({ ok: true }).mockResolvedValueOnce(noTargets);
});
afterEach(async () => { await cleanup(); globalThis.fetch = originalFetch; });

it('awaits persistence and submission before navigating, blocking repeated presses', async () => {
    let finishSave!: () => void;
    let finishRequest!: (value: { ok: boolean }) => void;
    jest.mocked(fileStorage.write).mockReturnValue(new Promise(resolve => { finishSave = resolve; }));
    mockFetch.mockReset().mockResolvedValueOnce(noTargets).mockReturnValue(new Promise(resolve => { finishRequest = resolve; }));
    const screen = await render(<UserGoals />);
    await fireEvent.press(screen.getByRole('button', { name: 'Use these targets' }));
    expect(mockPush).not.toHaveBeenCalled();
    // Only the saved targets were read.
    expect(mockFetch).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Saving...' }));
    expect(fileStorage.write).toHaveBeenCalledTimes(1);
    expect(fileStorage.write).toHaveBeenCalledWith('user-plan.json', expect.any(String));
    await act(async () => { finishSave(); });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockPush).not.toHaveBeenCalled();
    await act(async () => { finishRequest({ ok: true }); });
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/food-preferences', params: {} });
});

it.each(['storage', 'server'])('shows a retryable error for a %s failure', async failure => {
    if (failure === 'storage') jest.mocked(fileStorage.write).mockRejectedValueOnce(new Error('Quota exceeded'));
    else mockFetch.mockResolvedValueOnce({ ok: false });
    const screen = await render(<UserGoals />);
    await fireEvent.press(screen.getByRole('button', { name: 'Use these targets' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(mockPush).not.toHaveBeenCalled();
    if (failure === 'storage') expect(mockFetch).toHaveBeenCalledTimes(1);
    mockFetch.mockResolvedValueOnce(noTargets);
    await fireEvent.press(screen.getByRole('button', { name: 'Use these targets' }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
});
