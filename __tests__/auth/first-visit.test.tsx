import { useAuth } from '@clerk/expo';
import { cleanup, render } from '@testing-library/react-native/pure';
import Index from '../../src/app/(app)/(tabs)/index';
import Welcome from '../../src/app/(app)/(auth)/welcome';

const mockRedirect = jest.fn();
const mockLink = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn() }));
jest.mock('expo-router', () => {
    return {
        Redirect: ({ href }: any) => { mockRedirect(href); return null; },
        Link: ({ href, children }: any) => { mockLink(href); return children; },
    };
});
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));
jest.mock('../../src/features/auth', () => ({ AuthPage: ({ children }: any) => children }));

const signIn = (isSignedIn: boolean) => jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn } as never);
beforeEach(() => { jest.clearAllMocks(); });
afterEach(async () => { await cleanup(); });

it('offers registration and sign-in', async () => {
    const screen = await render(<Welcome />);
    expect(screen.getByRole('button', { name: 'Create account' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeTruthy();
    expect(mockLink.mock.calls.flat()).toEqual(['/sign-up', '/sign-in']);
});

it.each([[true, '/home'], [false, '/welcome']])('opens the right first page when signed in is %s', async (isSignedIn, href) => {
    signIn(isSignedIn);
    await render(<Index />);
    expect(mockRedirect).toHaveBeenCalledWith(href);
});
