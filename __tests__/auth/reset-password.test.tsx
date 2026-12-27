import * as Clerk from '@clerk/expo';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native/pure';
import { mockRouter } from '../../jest.setup';
import ResetPassword from '../../src/app/(app)/(auth)/reset-password';

jest.mock('@clerk/expo', () => ({
    useAuth: jest.fn(), useClerk: jest.fn(), useSession: jest.fn(), useSignIn: jest.fn(), useSignUp: jest.fn(),
}));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: jest.fn() }));
jest.mock('expo-router', () => ({ useRouter: () => require('../../jest.setup').mockRouter }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

const refusal = (code: string, message: string, paramName?: string) => ({ errors: [{ code, message, meta: { paramName } }] });
const accept = () => jest.fn().mockResolvedValue({ error: null });

function mockSignIn() {
    const signIn = {
        status: 'needs_identifier',
        identifier: 'sam@example.com',
        create: accept(),
        reset: accept(),
        finalize: jest.fn(async ({ navigate }: any) => {
            await navigate({ session: {}, decorateUrl: (url: string) => url });
            return { error: null };
        }),
        mfa: { sendEmailCode: accept(), verifyEmailCode: accept() },
        resetPasswordEmailCode: { sendCode: accept(), verifyCode: accept(), submitPassword: accept() },
    };
    signIn.resetPasswordEmailCode.verifyCode.mockImplementation(async () => { signIn.status = 'needs_new_password'; return { error: null }; });
    signIn.resetPasswordEmailCode.submitPassword.mockImplementation(async () => { signIn.status = 'complete'; return { error: null }; });
    jest.mocked(Clerk.useSignIn).mockReturnValue({ signIn } as never);
    return signIn;
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
async function requestCode() {
    await fireEvent.changeText(screen.getByLabelText('Email'), ' sam@example.com ');
    await press('Send reset code');
}
async function enterCode() {
    await fireEvent.changeText(screen.getByLabelText('Verification code'), '123456');
    await press('Verify');
}
async function enterPasswords(password: string, confirmation = password) {
    await fireEvent.changeText(screen.getByLabelText('New password'), password);
    await fireEvent.changeText(screen.getByLabelText('Confirm password'), confirmation);
    await press('Save password');
}

let signIn: ReturnType<typeof mockSignIn>;
beforeEach(async () => {
    jest.clearAllMocks();
    signIn = mockSignIn();
    await render(<ResetPassword />);
});
afterEach(async () => { await cleanup(); });

it('resets the password of an existing account, then opens the app', async () => {
    await requestCode();
    expect(signIn.create).toHaveBeenCalledWith({ identifier: 'sam@example.com' });
    await enterCode();
    expect(signIn.resetPasswordEmailCode.verifyCode).toHaveBeenCalledWith({ code: '123456' });
    await enterPasswords('new-password');

    expect(signIn.resetPasswordEmailCode.submitPassword).toHaveBeenCalledWith({ password: 'new-password', signOutOfOtherSessions: true });
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/'));
    // Recovery never touches sign-up, so it cannot create an account.
    expect(Clerk.useSignUp).not.toHaveBeenCalled();
});

it('sends one email when the button is tapped twice', async () => {
    let answer = (_result: object) => {};
    signIn.create.mockReturnValue(new Promise(resolve => { answer = resolve; }));
    await requestCode();
    await press('Send reset code');
    await act(async () => { answer({ error: null }); });

    expect(signIn.create).toHaveBeenCalledTimes(1);
    expect(signIn.resetPasswordEmailCode.sendCode).toHaveBeenCalledTimes(1);
});

it('shows an unknown email under its field and sends nothing', async () => {
    signIn.create.mockResolvedValue({ error: refusal('form_identifier_not_found', 'We could not find that account.', 'identifier') });
    await requestCode();

    expect(screen.getByText('We could not find that account.')).toBeTruthy();
    expect(signIn.resetPasswordEmailCode.sendCode).not.toHaveBeenCalled();
});

it.each([
    ['the email could not be sent', new Error('Failed to fetch'), /could not reach the sign-in service/],
    ['the account has no password to reset', { code: 'factor_not_found', message: 'raw' }, /sign in with Google/],
])('stays on the email step when %s', async (_name, error, message) => {
    signIn.resetPasswordEmailCode.sendCode.mockResolvedValue({ error });
    await requestCode();

    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByLabelText('Email').props.value).toBe(' sam@example.com ');
});

it.each([
    ['wrong', refusal('form_code_incorrect', 'Incorrect code', 'code'), 'Incorrect code'],
    ['expired', refusal('verification_expired', 'raw'), 'That code has expired. Ask for a new one.'],
])('stays on the code step when the code is %s', async (_name, error, message) => {
    signIn.resetPasswordEmailCode.verifyCode.mockResolvedValue({ error });
    await requestCode();
    await enterCode();

    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByLabelText('Verification code').props.value).toBe('123456');
    expect(screen.queryByLabelText('New password')).toBeNull();
});

it('makes the user wait before another code', async () => {
    jest.useFakeTimers();
    try {
        await requestCode();
        expect(screen.getByText('New code in 0:30')).toBeTruthy();
        await press('I need a new code');
        expect(signIn.resetPasswordEmailCode.sendCode).toHaveBeenCalledTimes(1);

        await act(async () => { jest.advanceTimersByTime(30_000); });
        await press('I need a new code');
        expect(signIn.resetPasswordEmailCode.sendCode).toHaveBeenCalledTimes(2);
        expect(signIn.create).toHaveBeenCalledTimes(1);
    } finally {
        await cleanup();
        jest.useRealTimers();
    }
});

it('keeps mismatched passwords editable and sends nothing until they match', async () => {
    await requestCode();
    await enterCode();
    await enterPasswords('new-password', 'new-passwrod');

    expect(screen.getByText('The passwords do not match.')).toBeTruthy();
    expect(screen.getByLabelText('New password').props.value).toBe('new-password');
    expect(signIn.resetPasswordEmailCode.submitPassword).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'new-password');
    expect(screen.queryByText('The passwords do not match.')).toBeNull();
    await press('Save password');
    expect(signIn.resetPasswordEmailCode.submitPassword).toHaveBeenCalledTimes(1);
});

it('shows why Clerk refused the password', async () => {
    signIn.resetPasswordEmailCode.submitPassword.mockResolvedValue({ error: refusal('form_password_length_too_short', 'Use 8 characters or more.', 'password') });
    await requestCode();
    await enterCode();
    await enterPasswords('short');

    expect(screen.getByText('Use 8 characters or more.')).toBeTruthy();
    expect(signIn.finalize).not.toHaveBeenCalled();
});

it('does not save the password twice when only opening the session failed', async () => {
    signIn.finalize.mockResolvedValueOnce({ error: new Error('Failed to fetch') } as never);
    await requestCode();
    await enterCode();
    await enterPasswords('new-password');
    await press('Save password');

    expect(signIn.resetPasswordEmailCode.submitPassword).toHaveBeenCalledTimes(1);
    expect(signIn.finalize).toHaveBeenCalledTimes(2);
});

it('asks for the second step when the account has one', async () => {
    signIn.resetPasswordEmailCode.submitPassword.mockImplementation(async () => { signIn.status = 'needs_second_factor'; return { error: null }; });
    await requestCode();
    await enterCode();
    await enterPasswords('new-password');
    // Clerk draws the page again when the status changes.
    await screen.rerender(<ResetPassword />);

    await waitFor(() => expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(1));
    expect(signIn.finalize).not.toHaveBeenCalled();
});

it('can change the email, and can go back to sign-in from any step', async () => {
    await requestCode();
    await press('Use a different email');
    expect(screen.getByLabelText('Email')).toBeTruthy();

    await press('Back to sign in');
    expect(signIn.reset).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/sign-in');
});
