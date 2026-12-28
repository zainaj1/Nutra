import { useAuth, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native/pure';
import { useLocalSearchParams } from 'expo-router';
import { Linking } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import SelectMeals from '../../src/app/(app)/(tabs)/(setup)/select-meals';
import PrivacySettingsPage from '../../src/app/(app)/settings/privacy';
import { AI_PERMISSION_VERSION, allowsAi } from '../../src/features/privacy/domain/ai-permission';
import { authenticatedFetch } from '../../src/lib/authenticated-fetch';
import { userWhoAllowsAi } from '../../test-support/ai-permission';

const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(), push: jest.fn(), dismissTo: jest.fn() };
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({ useLocalSearchParams: jest.fn(), useFocusEffect: jest.fn(), useRouter: () => mockRouter }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
    SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children,
}));
jest.mock('../../src/lib/authenticated-fetch', () => ({
    ...jest.requireActual('../../src/lib/authenticated-fetch'), authenticatedFetch: jest.fn(),
}));

const QUESTION = 'Can we use AI for your recipes?';
let updateMetadata: jest.Mock;
const signInWith = (unsafeMetadata: object) => {
    jest.mocked(useUser).mockReturnValue({ user: { unsafeMetadata, updateMetadata } } as never);
};
const press = async (name: string) => { await act(async () => { fireEvent.press(screen.getByRole('button', { name })); }); };
/** A new element each time, or React would skip rendering it again. */
const recipesPage = () => <GestureHandlerRootView><SelectMeals /></GestureHandlerRootView>;

beforeEach(() => {
    jest.clearAllMocks();
    updateMetadata = jest.fn().mockResolvedValue({});
    mockRouter.canGoBack.mockReturnValue(true);
    jest.mocked(useLocalSearchParams).mockReturnValue({ generationId: 'plan_1' });
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user_1', isLoaded: true, isSignedIn: true } as never);
    // Never answers: these tests are about whether anything is asked at all.
    jest.mocked(authenticatedFetch).mockReturnValue(new Promise(() => {}));
    signInWith({ units: 'metric' });
});
afterEach(cleanup);

describe('before recipes are made', () => {
    it('asks first, and sends nothing until the user agrees', async () => {
        await render(recipesPage());
        expect(screen.getByText(QUESTION)).toBeTruthy();
        expect(authenticatedFetch).not.toHaveBeenCalled();

        await press('Allow and continue');
        expect(updateMetadata).toHaveBeenCalledWith({
            unsafeMetadata: { aiPermission: { version: AI_PERMISSION_VERSION, allowedAt: expect.any(String) } },
        });
        // Clerk then gives the page the changed user.
        signInWith(userWhoAllowsAi.user.unsafeMetadata);
        await screen.rerender(recipesPage());
        expect(screen.queryByText(QUESTION)).toBeNull();
        await waitFor(() => expect(authenticatedFetch).toHaveBeenCalled());
    });

    it('waits for the account instead of asking someone who already agreed', async () => {
        jest.mocked(useUser).mockReturnValue({ user: undefined } as never);
        await render(recipesPage());
        expect(screen.queryByText(QUESTION)).toBeNull();
        expect(authenticatedFetch).not.toHaveBeenCalled();
    });

    it.each([[true, 'back'], [false, 'replace']] as const)('leaves without saving on "Not now" (can go back: %s)', async (canGoBack, method) => {
        mockRouter.canGoBack.mockReturnValue(canGoBack);
        await render(recipesPage());
        await press('Not now');
        expect(mockRouter[method]).toHaveBeenCalledTimes(1);
        expect(updateMetadata).not.toHaveBeenCalled();
        expect(authenticatedFetch).not.toHaveBeenCalled();
    });

    it('keeps asking when the answer could not be saved', async () => {
        updateMetadata.mockRejectedValue(new Error('offline'));
        await render(recipesPage());
        await press('Allow and continue');
        expect(screen.getByText('Could not save your choice. Check your connection and try again.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Allow and continue' }).props.accessibilityState.disabled).toBe(false);
        expect(authenticatedFetch).not.toHaveBeenCalled();
    });

    it('opens the privacy policy', async () => {
        const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
        await render(recipesPage());
        fireEvent.press(screen.getByRole('link', { name: 'Privacy Policy' }));
        expect(openURL).toHaveBeenCalledWith('https://nutra.nz/privacy');
    });
});

describe('in Settings', () => {
    it('withdraws the permission', async () => {
        signInWith(userWhoAllowsAi.user.unsafeMetadata);
        await render(<PrivacySettingsPage />);
        expect(screen.getByText('AI recipes are on')).toBeTruthy();
        await press('Stop using AI');
        expect(updateMetadata).toHaveBeenCalledWith({ unsafeMetadata: { aiPermission: null } });
    });

    it('gives it again', async () => {
        await render(<PrivacySettingsPage />);
        expect(screen.getByText('AI recipes are off')).toBeTruthy();
        await press('Allow AI recipes');
        expect(updateMetadata).toHaveBeenCalledTimes(1);
    });
});

it.each([undefined, null, true, {}, { version: AI_PERMISSION_VERSION - 1 }, { version: String(AI_PERMISSION_VERSION) }])(
    'does not read %j as permission', saved => { expect(allowsAi(saved)).toBe(false); },
);
