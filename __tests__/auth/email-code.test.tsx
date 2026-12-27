/// <reference types="jest" />

import * as Clerk from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';

import { StrictMode } from 'react';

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
  return { error: null };
});

function mockSignIn(overrides: object) {
  const signIn = {
    status: 'needs_identifier',
    supportedSecondFactors: [{ strategy: 'email_code' }],
    password: jest.fn().mockResolvedValue({ error: null }),
    finalize: finalizeWith({}),
    reset: jest.fn(),
    mfa: { sendEmailCode: jest.fn().mockResolvedValue({ error: null }), verifyEmailCode: jest.fn().mockResolvedValue({ error: null }) },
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
    emailAddress: 'sam@example.com',
    password: jest.fn().mockResolvedValue({ error: null }),
    reset: jest.fn(),
    verifications: {
      sendEmailCode: jest.fn().mockResolvedValue({ error: null }),
      verifyEmailCode: jest.fn().mockResolvedValue({ error: null }),
    },
    ...overrides,
  };
  jest.mocked(Clerk.useSignUp).mockReturnValue({ signUp, errors: { fields: {} }, fetchStatus: 'idle' } as never);
  return signUp;
}

const refusal = (code: string, message: string, paramName?: string) => ({ errors: [{ code, message, meta: { paramName } }] });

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

  it.each(['needs_client_trust', 'needs_second_factor'])('emails one code when the page opens with %s', async (status) => {
    const signIn = mockSignIn({ status });
    const screen = await render(<StrictMode><SignIn /></StrictMode>);
    await screen.rerender(<StrictMode><SignIn /></StrictMode>);

    expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/We sent a code/)).toBeTruthy();
  });

  it('emails a code after the password step asks for one', async () => {
    const signIn = mockSignIn({});
    signIn.password.mockImplementation(async () => { signIn.status = 'needs_second_factor'; return { error: null }; });
    const screen = await render(<SignIn />);
    await fireEvent.press(screen.getByText('Sign In'));
    expect(signIn.mfa.sendEmailCode).not.toHaveBeenCalled();

    // Clerk re-renders the page when the status changes.
    await screen.rerender(<SignIn key="after-password" />);

    expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(1);
  });

  it('counts down before another code can be requested', async () => {
    jest.useFakeTimers();
    try {
      const signIn = mockSignIn({ status: 'needs_client_trust' });
      const { getByRole, getByText } = await render(<SignIn />);
      const resend = () => getByRole('button', { name: 'I need a new code' });

      expect(getByText('New code in 0:30')).toBeTruthy();
      await fireEvent.press(resend());
      expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(1);

      await act(async () => { jest.advanceTimersByTime(21_000); });
      expect(getByText('New code in 0:09')).toBeTruthy();
      await act(async () => { jest.advanceTimersByTime(9_000); });

      await fireEvent.press(resend());
      expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(2);
      expect(getByText('New code in 0:30')).toBeTruthy();
    } finally {
      await cleanup();
      jest.useRealTimers();
    }
  });

  it('says when the code could not be sent and lets the user ask again at once', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust' });
    signIn.mfa.sendEmailCode.mockResolvedValueOnce({ error: { message: 'Too many requests' } });
    const { getByRole, getByText } = await render(<SignIn />);
    expect(getByText(/could not send a code/)).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'I need a new code' }));

    expect(signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(2);
    expect(getByText(/We sent a code/)).toBeTruthy();
  });

  it('checks the emailed code, then goes home', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust' });
    signIn.mfa.verifyEmailCode.mockImplementation(async () => { signIn.status = 'complete'; return { error: null }; });
    const { getByPlaceholderText, getByText } = await render(<SignIn />);

    await fireEvent.changeText(getByPlaceholderText('Enter your verification code'), '123456');
    await fireEvent.press(getByText('Verify'));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/'));
    expect(signIn.mfa.verifyEmailCode).toHaveBeenCalledWith({ code: '123456' });
  });

  it('does not finish with a wrong code, and can start over', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust' });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Verify'));
    await fireEvent.press(getByText('Start over'));

    expect(signIn.finalize).not.toHaveBeenCalled();
    expect(signIn.reset).toHaveBeenCalledTimes(1);
  });

  it('does not navigate while Clerk still has a task for the user', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust', finalize: finalizeWith({ currentTask: { key: 'reset-password' } }) });
    signIn.mfa.verifyEmailCode.mockImplementation(async () => { signIn.status = 'complete'; return { error: null }; });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Verify'));

    await waitFor(() => expect(signIn.finalize).toHaveBeenCalled());
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('checks the sign-up code, then goes home', async () => {
    const signUp = mockSignUp();
    signUp.verifications.verifyEmailCode.mockImplementation(async () => { signUp.status = 'complete'; return { error: null }; });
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

  it('shows a refused password under its field', async () => {
    mockSignIn({ password: jest.fn().mockResolvedValue({ error: refusal('form_password_incorrect', 'Password is incorrect.', 'password') }) });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Sign In'));

    expect(getByText('Password is incorrect.')).toBeTruthy();
  });

  it.each([
    ['a lost connection', new Error('Failed to fetch'), /could not reach the sign-in service/],
    ['a limit', refusal('too_many_requests', 'Rate limited'), /Too many tries/],
    ['a problem with no field', refusal('user_locked', 'Your account is locked.'), /Your account is locked/],
  ])('shows %s, which belongs to no field', async (_name, error, message) => {
    mockSignIn({ password: jest.fn().mockResolvedValue({ error }) });
    const { getByText } = await render(<SignIn />);

    await fireEvent.press(getByText('Sign In'));

    expect(getByText(message)).toBeTruthy();
  });

  it('signs in once when the button is tapped twice', async () => {
    let answer = (_result: object) => {};
    const signIn = mockSignIn({ password: jest.fn(() => new Promise(resolve => { answer = resolve; })) });
    const { getByRole } = await render(<SignIn />);
    const button = getByRole('button', { name: 'Sign In' });

    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(getByRole('button', { name: 'Sign In', busy: true })).toBeTruthy();
    await act(async () => { answer({ error: null }); });

    expect(signIn.password).toHaveBeenCalledTimes(1);
  });

  it('shows a wrong code under its field and keeps what was typed', async () => {
    const signIn = mockSignIn({ status: 'needs_client_trust' });
    signIn.mfa.verifyEmailCode.mockResolvedValue({ error: refusal('form_code_incorrect', 'Incorrect code', 'code') });
    const { getByLabelText, getByText } = await render(<SignIn />);

    await fireEvent.changeText(getByLabelText('Verification code'), '000000');
    await fireEvent.press(getByText('Verify'));

    expect(getByText('Incorrect code')).toBeTruthy();
    expect(getByLabelText('Verification code').props.value).toBe('000000');
  });
});

describe('signing up', () => {
  const editing = { unverifiedFields: [] as string[], missingFields: ['password'] };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(Clerk.useAuth).mockReturnValue({ isLoaded: true, isSignedIn: false } as never);
  });
  afterEach(async () => { await cleanup(); });

  async function fillAndSubmit(screen: Awaited<ReturnType<typeof render>>) {
    await fireEvent.changeText(screen.getByLabelText('Username'), 'sam');
    await fireEvent.changeText(screen.getByLabelText('Email'), 'sam@example.com');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'a-password');
    await fireEvent.press(screen.getByRole('button', { name: 'Create Account' }));
  }

  it.each([
    ['username', 'That username is taken.'],
    ['email_address', 'That email address is taken.'],
  ])('shows a refused %s once and sends no code', async (field, message) => {
    const signUp = mockSignUp({ ...editing, password: jest.fn().mockResolvedValue({ error: refusal('form_identifier_exists', message, field) }) });
    const screen = await render(<SignUp />);

    await fillAndSubmit(screen);

    expect(screen.getAllByText(message)).toHaveLength(1);
    expect(signUp.verifications.sendEmailCode).not.toHaveBeenCalled();
  });

  it('does not open the email keyboard for the username', async () => {
    mockSignUp(editing);
    const screen = await render(<SignUp />);
    expect(screen.getByLabelText('Username').props.keyboardType).toBeUndefined();
  });

  it('sends one code per submission and makes the user wait for the next', async () => {
    const signUp = mockSignUp(editing);
    signUp.password.mockImplementation(async () => {
      Object.assign(signUp, { unverifiedFields: ['email_address'], missingFields: [] });
      return { error: null };
    });
    const screen = await render(<SignUp />);

    await fillAndSubmit(screen);
    expect(screen.getByText(/We sent a code to sam@example.com/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'I need a new code' }));

    expect(signUp.verifications.sendEmailCode).toHaveBeenCalledTimes(1);
  });

  it('says when the code could not be sent', async () => {
    const signUp = mockSignUp();
    signUp.verifications.sendEmailCode.mockResolvedValue({ error: { message: 'No' } });
    const { getByRole, getByText } = await render(<SignUp />);

    await fireEvent.press(getByRole('button', { name: 'I need a new code' }));

    expect(getByText(/could not send a code/)).toBeTruthy();
  });

  it('returns to the filled-in form to correct the email', async () => {
    const signUp = mockSignUp(editing);
    signUp.password.mockImplementation(async () => {
      Object.assign(signUp, { unverifiedFields: ['email_address'], missingFields: [] });
      return { error: null };
    });
    signUp.reset.mockImplementation(async () => { Object.assign(signUp, editing); return { error: null }; });
    const screen = await render(<SignUp />);
    await fillAndSubmit(screen);
    await fireEvent.changeText(screen.getByLabelText('Verification code'), '1');

    await fireEvent.press(screen.getByRole('button', { name: 'Use a different email' }));

    expect(screen.getByLabelText('Email').props.value).toBe('sam@example.com');
    expect(screen.getByLabelText('Username').props.value).toBe('sam');
  });
});
