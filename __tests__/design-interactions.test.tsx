import { endCurrentPlan } from '../src/features/settings/api/end-current-plan';
import { restartPlan } from '../src/features/settings/api/restart-plan';
import { syncRecipes } from '../src/features/recipes/api/recipe-sync';
import { useAuth, useClerk, useUser } from '@clerk/expo';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native/pure';
import React from 'react';
import SetupMeals from '../src/app/(app)/(tabs)/(setup)/setup-meals';
import Settings from '../src/app/(app)/settings';
import { fixDate } from '../test-support/fix-date';

jest.mock('../src/features/settings/api/restart-plan', () => ({ restartPlan: jest.fn() }));
jest.mock('../src/features/settings/api/end-current-plan', () => ({ endCurrentPlan: jest.fn() }));
const mockReset = jest.fn();
jest.mock('../src/features/recipes/api/recipe-sync', () => ({ syncRecipes: jest.fn() }));
const mockNavigate = jest.fn();
const mockReplace = jest.fn();
jest.mock('@clerk/expo', () => ({ useAuth: jest.fn(), useClerk: jest.fn(), useUser: jest.fn() }));
jest.mock('expo-router', () => ({
    Link: ({ href, children }: any) => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const React = require('react');
        return React.cloneElement(children, { onPress: () => mockNavigate(href) });
    },
    useRouter: () => ({ replace: mockReplace }),
    useLocalSearchParams: () => ({}),
    useFocusEffect: jest.fn(),
    useNavigation: () => ({ reset: mockReset, getState: () => ({ key: 'stack' }) }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaProvider: ({ children }: any) => children, SafeAreaView: ({ children }: any) => children }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));

beforeEach(() => {
    fixDate('2026-01-12T09:00');
    jest.clearAllMocks();
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true } as never);
    jest.mocked(useUser).mockReturnValue({ user: { username: 'alex', primaryEmailAddress: { emailAddress: 'alex@example.com' } } } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn().mockResolvedValue(undefined) } as never);
});
afterEach(async () => { await cleanup(); jest.useRealTimers(); });

it('requires a cooking day and meal, then passes the selected requirements to recipe selection', async () => {
    const screen = await render(<SetupMeals />);
    const next = () => screen.getByRole('button', { name: 'Find my recipes' });
    expect(next().props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Monday, January 12' }));
    expect(next().props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'dinner' }));
    await fireEvent.press(screen.getByRole('button', { name: 'More people' }));
    expect(next().props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(next());
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/(app)/(tabs)/(setup)/select-meals', params: { cookDayCount: 1, cookingDates: '2026-01-12', people: 2, meals: 'dinner', mealsPerDay: 3 } });
    await fireEvent.press(screen.getByRole('button', { name: 'Monday, January 12' }));
    expect(next().props.accessibilityState.disabled).toBe(true);
});

it('keeps the people stepper within the existing supported range', async () => {
    const screen = await render(<SetupMeals />);
    expect(screen.getByRole('button', { name: 'Fewer people' }).props.accessibilityState.disabled).toBe(true);
    for (let i = 0; i < 4; i++) await fireEvent.press(screen.getByRole('button', { name: 'More people' }));
    expect(screen.getByRole('button', { name: 'More people' }).props.accessibilityState.disabled).toBe(true);
    expect(screen.getByText('5')).toBeTruthy();
});

it('signs out from the redesigned settings page and returns to the root', async () => {
    const screen = await render(<Settings />);
    expect(screen.getByText('alex')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel signing out' }));
    expect(useClerk().signOut).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm signing out' }));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(useClerk().signOut).toHaveBeenCalledTimes(1);
});

it('shows a recoverable sign-out error without navigating away', async () => {
    jest.mocked(useClerk).mockReturnValue({ signOut: jest.fn().mockRejectedValue(new Error('Offline')) } as never);
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm signing out' }));
    await waitFor(() => expect(screen.getByText('Could not sign out. Please try again.')).toBeTruthy());
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm signing out' }).props.accessibilityState.disabled).toBe(false);
});


it('syncs recipes manually from Settings and reports an empty result', async () => {
    const getToken = jest.fn();
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken } as never);
    jest.mocked(syncRecipes).mockResolvedValue({ recipes: [], meals: [], planSetup: false, generationId: null });
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sync recipes' }));
    await waitFor(() => expect(screen.getByText('No recipes found. Today now shows how to start a plan.')).toBeTruthy());
    expect(syncRecipes).toHaveBeenCalledWith('user-1', getToken);
});

it('shows a retryable sync failure in Settings', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(syncRecipes).mockRejectedValueOnce(new Error('Offline'));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sync recipes' }));
    await waitFor(() => expect(screen.getByText(/Could not sync recipes/)).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Sync recipes' }).props.accessibilityState.disabled).toBe(false);
});


it('disables sync while pending and ignores completion after an account change', async () => {
    let finish!: (value: Awaited<ReturnType<typeof syncRecipes>>) => void;
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(syncRecipes).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sync recipes' }));
    expect(screen.getByRole('button', { name: 'Sync recipes' }).props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Sync recipes' }));
    expect(syncRecipes).toHaveBeenCalledTimes(1);
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-2', getToken: jest.fn() } as never);
    await screen.rerender(<Settings />);
    await act(async () => { finish({ recipes: [], meals: [], planSetup: false, generationId: null }); });
    expect(screen.queryByText('No recipes found. Today now shows how to start a plan.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Sync recipes' }).props.accessibilityState.disabled).toBe(false);
});


it('requires confirmation and allows cancelling without deleting a plan', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Restart plan' }));
    expect(screen.getByText(/remove all your current plan details/)).toBeTruthy();
    expect(restartPlan).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel restart' }));
    expect(screen.queryByRole('button', { name: 'Confirm restart' })).toBeNull();
    expect(restartPlan).not.toHaveBeenCalled();
    expect(mockReset).not.toHaveBeenCalled();
});

it('waits for confirmed deletion then resets navigation to Today without old setup params', async () => {
    let finish!: () => void;
    const getToken = jest.fn();
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken } as never);
    jest.mocked(restartPlan).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Restart plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm restart' }));
    expect(mockReset).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm restart' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm restart' }));
    expect(restartPlan).toHaveBeenCalledTimes(1);
    expect(restartPlan).toHaveBeenCalledWith('user-1', getToken);
    await act(async () => { finish(); });
    expect(mockReset).toHaveBeenCalledWith({ key: 'stack', index: 0, routes: [{ key: expect.any(String), name: '(tabs)' }] });
});

it('keeps confirmation open with a retryable error when restart fails', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(restartPlan).mockRejectedValueOnce(new Error('Could not restart your plan. Please try again.'));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Restart plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm restart' }));
    await waitFor(() => expect(screen.getByText('Could not restart your plan. Please try again.')).toBeTruthy());
    expect(mockReset).not.toHaveBeenCalled();
    jest.mocked(restartPlan).mockResolvedValueOnce(undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm restart' }));
    await waitFor(() => expect(mockReset).toHaveBeenCalledTimes(1));
});

const isDisabled = (screen: Awaited<ReturnType<typeof render>>, name: string) =>
    screen.getByRole('button', { name }).props.accessibilityState.disabled;

it('blocks a restart during a sync, but still lets the user sign out', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(syncRecipes).mockReturnValueOnce(new Promise(() => {}));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sync recipes' }));
    expect(isDisabled(screen, 'Restart plan')).toBe(true);
    expect(isDisabled(screen, 'Sign out')).toBe(false);
});

it('blocks a sync and signing out during a restart', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(restartPlan).mockReturnValueOnce(new Promise(() => {}));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Restart plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm restart' }));
    expect(isDisabled(screen, 'Sync recipes')).toBe(true);
    expect(isDisabled(screen, 'Sign out')).toBe(true);
    expect(isDisabled(screen, 'Cancel restart')).toBe(true);
});

it('blocks a sync and a restart while signing out', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(useClerk).mockReturnValue({ signOut: () => new Promise(() => {}) } as never);
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
    // Not awaited: the old handler returns the sign-out promise, which never settles here.
    void fireEvent.press(screen.getByRole('button', { name: 'Confirm signing out' }));
    await waitFor(() => expect(isDisabled(screen, 'Sync recipes')).toBe(true));
    expect(isDisabled(screen, 'Restart plan')).toBe(true);
});

it('ends the plan only after confirmation, then returns to Today', async () => {
    const getToken = jest.fn();
    let finish!: () => void;
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken } as never);
    jest.mocked(endCurrentPlan).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'End current plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel ending plan' }));
    expect(endCurrentPlan).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'End current plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm ending plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm ending plan' }));
    expect(endCurrentPlan).toHaveBeenCalledTimes(1);
    expect(endCurrentPlan).toHaveBeenCalledWith('user-1', getToken);
    for (const name of ['Sync recipes', 'Restart plan', 'Sign out']) expect(isDisabled(screen, name)).toBe(true);
    expect(mockReset).not.toHaveBeenCalled();
    await act(async () => { finish(); });
    expect(mockReset).toHaveBeenCalledWith({ key: 'stack', index: 0, routes: [{ key: expect.any(String), name: '(tabs)' }] });
    expect(restartPlan).not.toHaveBeenCalled();
});

it('explains why a plan could not be ended', async () => {
    jest.mocked(useAuth).mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user-1', getToken: jest.fn() } as never);
    jest.mocked(endCurrentPlan).mockRejectedValueOnce(new Error('You have no current plan to end.'));
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByRole('button', { name: 'End current plan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm ending plan' }));
    await waitFor(() => expect(screen.getByText('You have no current plan to end.')).toBeTruthy());
    expect(mockReset).not.toHaveBeenCalled();
});
