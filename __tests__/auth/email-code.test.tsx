/// <reference types="jest" />

import * as Clerk from '@clerk/expo';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';

import { mockRouter } from '../../jest.setup';
import SignIn from '../../src/app/(app)/(auth)/sign-in';
import SignUp from '../../src/app/(app)/(auth)/sign-up';

jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useSignIn: jest.fn(), useSignUp: jest.fn() }));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: () => ({ startGoogleAuthenticationFlow: jest.fn() }) }));
jest.mock('expo-router', () => ({
  Link: ({ children }: any) => children,
  useRouter: () => require('../../jest.setup').mockRouter,
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

/** Clerk calls `navigate` once the session is active; a pending task means the user is not finished yet. */
const finalizeWith = (session: object) => jest.fn(async ({ navigate }: any) => {
  await navigate({ session, decorateUrl: (url: string) => url });
});

function mockSignIn(overrides: object) {
  const signIn = {
    status: 'needs_identifier',
    supportedSecondFactors: [{ strategy: 'email_code' }],
    password: jest.fn().mockResolvedValue({ error: null }),
    finalize: finalizeWith({}),
    reset: jest.fn(),
    mfa: { sendEmailCode: jest.fn(), verifyEmailCode: jest.fn() },
    ...overrides,
  };
  jest.mocked(Clerk.useSignIn).mockReturnValue({ signIn, errors: { fields: {} }, fetchStatus: 'idle' } as never);
  return signIn;
}

function mockSignUp(overrides: object = {}) {
  const signUp = {
    status: 'missing_requirements',
    unverifiedFields: ['email_address'],
    missingFields: [],
    finalize: finalizeWith({}),
    verifications: { sendEmailCode: jest.fn(), verifyEmailCode: jest.fn() },
    ...overrides,
  };
  jest.mocked(Clerk.useSignUp).mockReturnValue({ signUp, errors: { fields: {} }, fetchStatus: 'idle' } as never);
  return signUp;
}

describe('signing in', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(Clerk.useAuth).mockReturnValue({ isLoaded: true, isSignedIn: false } as never);
  });
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('goes home when the password is enough', async () => {
    const signIn = mockSignIn({});
    signIn.password.mockImplementation(async () => { signIn.status = 'complete'; return { error: null }; });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Sign In'));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/'));
  });

  it('stays on the page when the password is refused', async () => {
    const signIn = mockSignIn({ password: jest.fn().mockResolvedValue({ error: { message: 'Wrong password' } }) });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Sign In'));

    await waitFor(() => expect(signIn.password).toHaveBeenCalled());
    expect(signIn.finalize).not.toHaveBeenCalled();
  });

  it('emails a code when the device is new', async () => {
    const signIn = mockSignIn({});
    signIn.password.mockImplementation(async () => { signIn.status = 'needs_client_trust'; return { error: null }; });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Sign In'));

    await waitFor(() => expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(1));
  });

  it('checks the emailed code, then goes home', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust' });
    signIn.mfa.verifyEmailCode.mockImplementation(async () => { signIn.status = 'complete'; });
    const { getByPlaceholderText, getByText } = await render(<SignIn />);

    await fireEvent.changeText(getByPlaceholderText('Enter your verification code'), '123456');
    await fireEvent.press(getByText('Verify'));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/'));
    expect(signIn.mfa.verifyEmailCode).toHaveBeenCalledWith({ code: '123456' });
  });

  it('does not finish with a wrong code, and can resend or start over', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust' });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Verify'));
    await fireEvent.press(getByText('I need a new code'));
    await fireEvent.press(getByText('Start over'));

    expect(signIn.finalize).not.toHaveBeenCalled();
    expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(1);
    expect(signIn.reset).toHaveBeenCalledTimes(1);
  });

  it('does not navigate while Clerk still has a task for the user', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust', finalize: finalizeWith({ currentTask: { key: 'reset-password' } }) });
    signIn.mfa.verifyEmailCode.mockImplementation(async () => { signIn.status = 'complete'; });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Verify'));

    await waitFor(() => expect(signIn.finalize).toHaveBeenCalled());
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('checks the sign-up code, then goes home', async () => {
    const signUp = mockSignUp();
    signUp.verifications.verifyEmailCode.mockImplementation(async () => { signUp.status = 'complete'; });
    const { getByPlaceholderText, getByText } = await render(<SignUp />);

    await fireEvent.changeText(getByPlaceholderText(/Enter your verification code/), '123456');
    await fireEvent.press(getByText('Verify'));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/'));
    expect(signUp.verifications.verifyEmailCode).toHaveBeenCalledWith({ code: '123456' });
  });

  it('does not finish sign-up with a wrong code, and can resend', async () => {
    const signUp = mockSignUp();
    const { getByText } = await render(<SignUp />);

    await fireEvent.press(getByText('Verify'));
    await fireEvent.press(getByText('I need a new code'));

    expect(signUp.finalize).not.toHaveBeenCalled();
    expect(signUp.verifications.sendEmailCode).toHaveBeenCalledTimes(1);
  });
});
