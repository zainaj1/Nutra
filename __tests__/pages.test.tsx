/// <reference types="jest" />

import * as Clerk from '@clerk/expo';
import { useSignInWithGoogle } from '@clerk/expo/google';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import { Platform } from 'react-native';

import { mockRouter } from '../jest.setup';
import SignIn from '../src/app/(app)/(auth)/sign-in';
import SignUp from '../src/app/(app)/(auth)/sign-up';
import UserGoals from '../src/app/(app)/(tabs)/(setup)/user-goals';
import UserMetrics from '../src/app/(app)/(tabs)/(setup)/user-metrics';
import Home from '../src/app/(app)/(tabs)/home';
import Plan from '../src/app/(app)/(tabs)/plan';
import Settings from '../src/app/(app)/settings';
import { GoogleSignInButton } from '../src/features/auth/components/google-sign-in-button';
import { authenticatedFetch } from '../src/lib/authenticated-fetch';

let mockParams: Record<string, string> = {};
jest.mock('@clerk/expo', () => ({
  useAuth: jest.fn(),
  useClerk: jest.fn(),
  useSignIn: jest.fn(),
  useSignUp: jest.fn(),
  useUser: jest.fn(),
}));
jest.mock('@clerk/expo/google', () => ({ useSignInWithGoogle: jest.fn() }));
jest.mock('expo-router', () => ({
  Link: ({ children }: any) => children,
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ reset: jest.fn() }),
  useRouter: () => require('../jest.setup').mockRouter,
}));
jest.mock('@expo/vector-icons', () => {
  const { Text } = require('react-native');
  return { Ionicons: ({ name }: { name: string }) => <Text>{name}</Text> };
});
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: any) => children,
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('../src/lib/authenticated-fetch', () => ({
  ...jest.requireActual('../src/lib/authenticated-fetch'),
  authenticatedFetch: jest.fn(),
}));

const getToken = jest.fn();
const loadedAuth = { isLoaded: true, isSignedIn: true, userId: 'user-1', getToken };

describe('app pages', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    jest.mocked(Clerk.useAuth).mockReturnValue(loadedAuth as never);
    jest.mocked(Clerk.useClerk).mockReturnValue({ signOut: jest.fn() } as never);
    jest.mocked(Clerk.useUser).mockReturnValue({ user: null } as never);
    jest.mocked(useSignInWithGoogle).mockReturnValue({ startGoogleAuthenticationFlow: jest.fn() } as never);
    // The signed-in user has no active plan.
    jest.mocked(authenticatedFetch).mockImplementation(async (_getToken, url) => (url.endsWith('/user_macros/status')
      ? { ok: true, status: 200, json: async () => ({ targets: 'not_chosen' }) }
      : { ok: false, status: 404 }) as Response);
  });

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it('renders the home and plan tab pages after auth loads', async () => {
    const home = await render(<Home />);
    const plan = await render(<Plan />);

    await waitFor(() => expect(home.getByRole('button', { name: 'Create my plan' })).toBeTruthy());
    await waitFor(() => expect(plan.getByText('No meal plan yet')).toBeTruthy());
  });

  it('signs out from settings and returns to the root route', async () => {
    const signOut = jest.fn().mockResolvedValue(undefined);
    jest.mocked(Clerk.useClerk).mockReturnValue({ signOut } as never);

    const { getByRole } = await render(<Settings />);

    await fireEvent.press(getByRole('button', { name: 'Sign out' }));
    await fireEvent.press(getByRole('button', { name: 'Confirm signing out' }));

    await waitFor(() => {
      expect(signOut).toHaveBeenCalledTimes(1);
      expect(mockRouter.replace).toHaveBeenCalledWith('/');
    });
  });

  it('starts user metrics with a default activity and lets it change', async () => {
    const { getByRole } = await render(<UserMetrics />);
    const state = (name: string) => getByRole('button', { name }).props.accessibilityState;

    expect(state('Sedentary')).toMatchObject({ selected: true });
    expect(state('Continue')).toMatchObject({ disabled: false });

    await fireEvent.press(getByRole('button', { name: 'Very Active' }));

    expect(state('Sedentary')).toMatchObject({ selected: false });
    expect(state('Very Active')).toMatchObject({ selected: true });
  });

  it('shows goal pace direction and keeps an empty goal from continuing', async () => {
    mockParams = { activityLevel: 'MODERATELY_ACTIVE', weight: '160', height: '71', gender: 'FEMALE', age: '25' };
    const { getByDisplayValue, getByRole, getByText } = await render(<UserGoals />);
    const buttonState = () => getByRole('button', { name: 'Use these targets' }).props.accessibilityState;

    expect(getByText('1.0 lb/week')).toBeTruthy();
    expect(getByText('Steady loss')).toBeTruthy();
    expect(buttonState()).toMatchObject({ disabled: false });

    await fireEvent.press(getByRole('button', { name: 'Edit Goal Weight' }));
    await fireEvent.changeText(getByDisplayValue('150'), '');
    expect(buttonState()).toMatchObject({ disabled: true });

    await fireEvent.changeText(getByDisplayValue(''), '170');
    expect(getByText('Steady gain')).toBeTruthy();
    expect(buttonState()).toMatchObject({ disabled: false });
  });

  it('submits sign-in credentials to Clerk', async () => {
    const password = jest.fn().mockResolvedValue({ error: null });
    jest.mocked(Clerk.useSignIn).mockReturnValue({
      signIn: {
        status: 'needs_identifier',
        password,
        finalize: jest.fn(),
        mfa: {
          sendEmailCode: jest.fn(),
          verifyEmailCode: jest.fn(),
        },
        reset: jest.fn(),
        supportedSecondFactors: [],
      },
      errors: { fields: {} },
      fetchStatus: 'idle',
    } as never);

    const { getByPlaceholderText, getByText } = await render(<SignIn />);

    await fireEvent.changeText(getByPlaceholderText('Enter email'), 'zain@example.com');
    await fireEvent.changeText(getByPlaceholderText('Enter password'), 'secret123');
    await fireEvent.press(getByText('Sign In'));

    await waitFor(() => {
      expect(password).toHaveBeenCalledWith({
        emailAddress: 'zain@example.com',
        password: 'secret123',
      });
    });
  });

  it('submits sign-up details and requests email verification', async () => {
    const sendEmailCode = jest.fn().mockResolvedValue({ error: null });
    const signUp = {
      status: 'missing_requirements',
      // Clerk then has every field, and only the email address is left to confirm.
      password: jest.fn(async () => {
        Object.assign(signUp, { unverifiedFields: ['email_address'], missingFields: [] });
        return { error: null };
      }),
      finalize: jest.fn(),
      verifications: { sendEmailCode, verifyEmailCode: jest.fn() },
      unverifiedFields: [] as string[],
      missingFields: ['email_address'],
    };
    jest.mocked(Clerk.useAuth).mockReturnValue({ isLoaded: true, isSignedIn: false } as never);
    jest.mocked(Clerk.useSignUp).mockReturnValue({
      signUp,
      errors: { fields: {} },
      fetchStatus: 'idle',
    } as never);

    const { getByPlaceholderText, getByText } = await render(<SignUp />);

    await fireEvent.changeText(getByPlaceholderText('Create a username'), 'zain');
    await fireEvent.changeText(getByPlaceholderText('Enter your email'), 'zain@example.com');
    await fireEvent.changeText(getByPlaceholderText('Create a password'), 'secret123');
    await fireEvent.press(getByText('Create Account'));

    await waitFor(() => {
      expect(signUp.password).toHaveBeenCalledWith({
        username: 'zain',
        emailAddress: 'zain@example.com',
        password: 'secret123',
      });
      expect(sendEmailCode).toHaveBeenCalledTimes(1);
    });
  });

  it('activates a Google session and navigates home', async () => {
    const setActive = jest.fn().mockResolvedValue(undefined);
    const startGoogleAuthenticationFlow = jest.fn().mockResolvedValue({
      createdSessionId: 'session_123',
      setActive,
    });
    jest.mocked(useSignInWithGoogle).mockReturnValue({
      startGoogleAuthenticationFlow,
    } as never);
    jest.replaceProperty(Platform, 'OS', 'ios');

    const { getByText } = await render(<GoogleSignInButton />);

    await fireEvent.press(getByText(/Sign in with Google/));

    await waitFor(() => {
      expect(setActive).toHaveBeenCalledWith({ session: 'session_123' });
      expect(mockRouter.replace).toHaveBeenCalledWith('/');
    });
  });
});
