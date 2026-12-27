import { useAuth, useClerk, useUser } from '@clerk/expo';
import { router } from 'expo-router';
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import Layout from '../../src/app/(app)/_layout';
import AccountSettings from '../../src/app/(app)/settings/account';
import PasswordSettings from '../../src/app/(app)/settings/password';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useSession: () => ({ session: null }), useUser: jest.fn() }));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const routes = {
    '(app)/_layout': Layout,
    '(app)/settings': () => <Text>settings</Text>,
    '(app)/(auth)/welcome': () => <Text>welcome</Text>,
    '(app)/settings/account': AccountSettings,
    '(app)/settings/password': PasswordSettings,
};
const refusal = (code: string, message: string, paramName?: string) => ({ errors: [{ code, message, meta: { paramName } }] });
const button = (name: string) => screen.getByRole('button', { name });
const press = async (name: string) => { await act(async () => { fireEvent.press(button(name)); }); };
const type = async (label: string, text: string) => { await act(async () => { fireEvent.changeText(screen.getByLabelText(label), text); }); };

const emailAddress = (address: string, status: 'verified' | 'unverified') => {
    const email = {
        id: `id-${address}`, emailAddress: address, verification: { status },
        prepareVerification: jest.fn().mockResolvedValue({}),
        attemptVerification: jest.fn(),
    };
    email.attemptVerification.mockResolvedValue({ ...email, verification: { status: 'verified' } });
    return email;
};
function mockUser() {
    const current = emailAddress('sam@example.com', 'verified');
    const added = emailAddress('new@example.com', 'unverified');
    return {
        firstName: 'Sam', passwordEnabled: true, primaryEmailAddress: current, emailAddresses: [current], added,
        update: jest.fn().mockResolvedValue({}), createEmailAddress: jest.fn().mockResolvedValue(added), updatePassword: jest.fn().mockResolvedValue({}),
    };
}
let user: ReturnType<typeof mockUser>;

async function open(page = 'account') {
    await renderRouter(routes, { initialUrl: '/settings' });
    await act(async () => { router.push(`/settings/${page}` as '/settings/account'); });
}

beforeEach(() => {
    user = mockUser();
    jest.mocked(useAuth).mockReturnValue({ getToken: jest.fn(), userId: 'user-1', isLoaded: true, isSignedIn: true } as never);
    jest.mocked(useUser).mockImplementation(() => ({ user }) as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn() } as never);
});
afterEach(async () => { await cleanup(); });

describe('Account', () => {
    it('saves a new name alone and goes back', async () => {
        await open();
        expect(button('Save changes').props.accessibilityState.disabled).toBe(true);
        await type('First name', ' Alex ');
        await press('Save changes');
        expect(user.update.mock.calls).toEqual([[{ firstName: 'Alex' }]]);
        expect(user.createEmailAddress).not.toHaveBeenCalled();
        expect(screen).toHavePathname('/settings');
    });

    it('uses a new email address only after its code is accepted', async () => {
        await open();
        await type('Email', 'new@example.com');
        await press('Save changes');
        expect(user.createEmailAddress).toHaveBeenCalledWith({ email: 'new@example.com' });
        expect(user.added.prepareVerification).toHaveBeenCalledTimes(1);
        expect(user.update).not.toHaveBeenCalled();

        user.added.attemptVerification.mockRejectedValueOnce(refusal('form_code_incorrect', 'Incorrect code', 'code'));
        await type('Verification code', '000000');
        await press('Verify');
        expect(screen.getByText('Incorrect code')).toBeTruthy();
        expect(user.update).not.toHaveBeenCalled();

        await type('Verification code', ' 424242 ');
        await press('Verify');
        expect(user.added.attemptVerification).toHaveBeenLastCalledWith({ code: '424242' });
        expect(user.update.mock.calls).toEqual([[{ primaryEmailAddressId: 'id-new@example.com' }]]);
        expect(screen).toHavePathname('/settings');
    });

    it('does not use the code twice when only the last step failed', async () => {
        await open();
        await type('Email', 'new@example.com');
        await press('Save changes');
        user.update.mockRejectedValueOnce(new TypeError('offline'));
        await type('Verification code', '424242');
        await press('Verify');
        expect(screen.getByRole('alert')).toBeTruthy();
        await press('Verify');
        expect(user.added.attemptVerification).toHaveBeenCalledTimes(1);
        expect(screen).toHavePathname('/settings');
    });

    it('keeps the old address after leaving the code step, and continues the same new one later', async () => {
        await open();
        await type('Email', 'new@example.com');
        await press('Save changes');
        await press('Use a different email');
        await type('Email', 'NEW@example.com');
        await press('Save changes');
        expect(user.createEmailAddress).toHaveBeenCalledTimes(1);
        expect(user.added.prepareVerification).toHaveBeenCalledTimes(2);
        expect(user.update).not.toHaveBeenCalled();
    });

    it('asks for no code for an address that is already verified', async () => {
        user.emailAddresses.push(emailAddress('old@example.com', 'verified'));
        await open();
        await type('Email', 'old@example.com');
        await press('Save changes');
        expect(user.update.mock.calls).toEqual([[{ primaryEmailAddressId: 'id-old@example.com' }]]);
        expect(screen).toHavePathname('/settings');
    });

    it('shows a refused address under its input and stays on the page', async () => {
        user.createEmailAddress.mockRejectedValue(refusal('form_identifier_exists', 'That email address is taken.', 'email_address'));
        await open();
        await type('Email', 'taken@example.com');
        await press('Save changes');
        expect(screen.getByText('That email address is taken.')).toBeTruthy();
        expect(screen).toHavePathname('/settings/account');
        expect(screen.getByLabelText('Email').props.value).toBe('taken@example.com');
    });

    it('says what to do when Clerk wants a recent sign-in', async () => {
        user.update.mockRejectedValue(refusal('session_reverification_required', 'Reverify'));
        await open();
        await type('First name', 'Alex');
        await press('Save changes');
        expect(screen.getByText(/sign out and log in again/)).toBeTruthy();
    });
});

describe('Password', () => {
    it('asks for the current password and shows when it is wrong', async () => {
        user.updatePassword.mockRejectedValueOnce(refusal('form_password_incorrect', 'Password is incorrect.', 'current_password'));
        await open();
        await press('Change password');
        expect(screen).toHavePathname('/settings/password');
        await type('New password', 'long-new-password');
        await type('Confirm password', 'long-new-password');
        expect(button('Save password').props.accessibilityState.disabled).toBe(true);
        await type('Current password', 'old-password');
        await press('Save password');
        expect(screen.getByText('Password is incorrect.')).toBeTruthy();

        await press('Save password');
        expect(user.updatePassword).toHaveBeenLastCalledWith({
            newPassword: 'long-new-password', currentPassword: 'old-password', signOutOfOtherSessions: true,
        });
        expect(screen).toHavePathname('/settings/account');
    });

    it('sets a first password for someone who joined with Google', async () => {
        user.passwordEnabled = false;
        await open();
        await press('Set a password');
        expect(screen.queryByLabelText('Current password')).toBeNull();
        await type('New password', 'long-new-password');
        await type('Confirm password', 'long-new-password');
        await press('Save password');
        expect(user.updatePassword).toHaveBeenCalledWith({ newPassword: 'long-new-password', signOutOfOtherSessions: true });
    });
});

it.each(['account', 'password'])('keeps signed-out visitors out of %s', async page => {
    jest.mocked(useAuth).mockReturnValue({ userId: null, isLoaded: true, isSignedIn: false } as never);
    await renderRouter(routes, { initialUrl: `/settings/${page}` });
    expect(screen).toHavePathname('/welcome');
});
