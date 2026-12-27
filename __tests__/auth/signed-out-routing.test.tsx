import { useAuth, useClerk, useSession } from '@clerk/expo';
import { Slot } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { useState } from 'react';
import { Text } from 'react-native';
import Layout from '../../src/app/(app)/_layout';

// Uses the real router: a mocked Stack cannot show where a failed guard sends the user.
jest.mock('@clerk/expo', () => ({
    useAuth: jest.fn(), useClerk: jest.fn(), useSession: jest.fn(), useSignIn: jest.fn(), useSignUp: jest.fn(),
}));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const page = (name: string) => function Page() { return <Text>{name}</Text>; };
// Alphabetical within a folder, as the app loads them: the router's default page depends on it.
const routes = {
    '(app)/_layout': Layout,
    '(app)/(tabs)/_layout': Slot,
    '(app)/(tabs)/index': page('index'),
    '(app)/(tabs)/home': page('home'),
    '(app)/pantry': page('pantry'),
    '(app)/(auth)/reset-password': page('reset-password'),
    '(app)/(auth)/sign-in': page('sign-in'),
    '(app)/(auth)/sign-up': page('sign-up'),
    '(app)/(auth)/welcome': page('welcome'),
};

function mockSession(isSignedIn: boolean, session: object | null = null) {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn } as never);
    jest.mocked(useSession).mockReturnValue({ session } as never);
}

async function open(initialUrl: string, isSignedIn: boolean, session: object | null = null) {
    mockSession(isSignedIn, session);
    await renderRouter(routes, { initialUrl });
    await act(async () => {});
}

it.each(['/', '/home', '/pantry'])('sends a signed-out user from %s to the welcome page', async url => {
    await open(url, false);
    expect(screen.getByText('welcome')).toBeTruthy();
    expect(screen.queryByText('sign-in')).toBeNull();
});

it('lets a signed-out user open sign-in directly', async () => {
    await open('/sign-in', false);
    expect(screen.getByText('sign-in')).toBeTruthy();
});

it('keeps a signed-in user away from the welcome page', async () => {
    await open('/welcome', true);
    expect(screen.queryByText('welcome')).toBeNull();
});

it.each([false, true])('opens password reset only while signed out (signed in: %s)', async isSignedIn => {
    await open('/reset-password', isSignedIn);
    expect(screen.queryByText('reset-password') === null).toBe(isSignedIn);
});

describe('a session with a task left', () => {
    const updatePassword = jest.fn();
    const setActive = jest.fn();
    const signOut = jest.fn();
    // Clerk counts a session with a task as signed out.
    const openWithTask = (url: string, key: string) =>
        open(url, false, { id: 'session-1', currentTask: { key }, user: { updatePassword } });
    async function fillAndSave(password: string, confirmation = password) {
        await fireEvent.changeText(screen.getByLabelText('New password'), password);
        await fireEvent.changeText(screen.getByLabelText('Confirm password'), confirmation);
        await fireEvent.press(screen.getByRole('button', { name: 'Save password' }));
    }

    beforeEach(() => {
        updatePassword.mockReset().mockResolvedValue({});
        setActive.mockReset().mockResolvedValue(undefined);
        signOut.mockReset().mockResolvedValue(undefined);
        jest.mocked(useClerk).mockReturnValue({ setActive, signOut } as never);
    });

    it.each(['/', '/home', '/sign-in'])('asks for the new password at %s', async url => {
        await openWithTask(url, 'reset-password');
        expect(screen.getByText('Set a password')).toBeTruthy();

        await fillAndSave('new-password');

        expect(updatePassword).toHaveBeenCalledWith({ newPassword: 'new-password', signOutOfOtherSessions: true });
        await waitFor(() => expect(setActive).toHaveBeenCalledWith(expect.objectContaining({ session: 'session-1' })));
    });

    it('shows why a password was refused, and keeps it for editing', async () => {
        await openWithTask('/', 'reset-password');
        updatePassword.mockRejectedValue({ errors: [
            { code: 'form_password_pwned', message: 'Found in a data breach.', meta: { paramName: 'new_password' } },
        ] });

        await fillAndSave('password1');

        expect(await screen.findByText('Found in a data breach.')).toBeTruthy();
        expect(screen.getByLabelText('New password').props.value).toBe('password1');
        expect(setActive).not.toHaveBeenCalled();
    });

    it('does not save the same password twice when only opening the session failed', async () => {
        await openWithTask('/', 'reset-password');
        setActive.mockRejectedValueOnce(new Error('Failed to fetch'));

        await fillAndSave('new-password');
        expect(await screen.findByText(/could not reach the sign-in service/)).toBeTruthy();
        await fireEvent.press(screen.getByRole('button', { name: 'Save password' }));

        await waitFor(() => expect(setActive).toHaveBeenCalledTimes(2));
        expect(updatePassword).toHaveBeenCalledTimes(1);
    });

    it('explains a task the app cannot do, and lets the user sign out', async () => {
        await openWithTask('/', 'setup-mfa');
        expect(screen.getByText('One more step')).toBeTruthy();

        await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));

        expect(signOut).toHaveBeenCalledTimes(1);
    });
});

it('opens the app when the last task is done', async () => {
    // Like Clerk, tells every caller when the session changes.
    let isDone = false;
    const redraws = new Set<(count: number) => void>();
    const pending = { id: 'session-1', currentTask: { key: 'reset-password' }, user: {} };
    jest.mocked(useAuth).mockImplementation((() => ({ isLoaded: true, isSignedIn: isDone })) as never);
    jest.mocked(useSession).mockImplementation((() => {
        const [, redraw] = useState(0);
        redraws.add(redraw);
        return { session: isDone ? { id: 'session-1' } : pending };
    }) as never);
    await renderRouter(routes, { initialUrl: '/sign-in' });
    await act(async () => {});
    expect(screen.getByText('Set a password')).toBeTruthy();

    await act(async () => { isDone = true; redraws.forEach(redraw => redraw(1)); });
    await act(async () => {});

    expect(screen.queryByText('Set a password')).toBeNull();
    expect(screen.queryByText('sign-in')).toBeNull();
    expect(screen.getByText('index')).toBeTruthy();
});
