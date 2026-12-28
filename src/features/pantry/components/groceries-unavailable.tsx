import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import type { GroceriesState } from '../hooks/use-groceries';

type UnavailableState = Extract<GroceriesState, { kind: 'missing-plan' | 'missing-pantry' | 'error' }>;

type GroceriesUnavailableProps = {
    state: UnavailableState;
    onRetry: () => void;
    /** End the expired session; a rejection lets the user try again. */
    onSignInAgain: () => Promise<void>;
};

export function GroceriesUnavailable({ state, onRetry, onSignInAgain }: GroceriesUnavailableProps) {
    const [signingOut, setSigningOut] = useState(false);
    const [signOutFailed, setSignOutFailed] = useState(false);
    const { title, message } = explain(state);
    const isSessionExpired = state.kind === 'error' && state.expired;

    async function signInAgain() {
        setSigningOut(true);
        try {
            await onSignInAgain();
        } catch {
            setSignOutFailed(true);
        } finally {
            setSigningOut(false);
        }
    }

    return (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" className="bg-white rounded-3xl border border-studio-border p-6">
            <Text className="text-lg font-semibold text-studio-main mb-3">{title}</Text>
            <Text className="text-studio-muted leading-6">
                {signOutFailed ? 'Could not end your session. Please try signing in again.' : message}
            </Text>
            {state.kind !== 'missing-plan' && (
                <TouchableOpacity
                    accessibilityRole="button"
                    disabled={signingOut}
                    accessibilityState={{ disabled: signingOut }}
                    className="self-start mt-5 rounded-2xl bg-studio-primary px-6 py-4"
                    onPress={isSessionExpired ? signInAgain : onRetry}
                >
                    <Text className="text-white font-semibold">{isSessionExpired ? 'Sign in again' : 'Retry'}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

function explain(state: UnavailableState): { title: string; message: string } {
    if (state.kind === 'error') return { title: 'Groceries unavailable', message: state.message };
    if (state.kind === 'missing-plan') {
        return { title: 'This plan is unavailable', message: 'The plan could not be found or is no longer available.' };
    }
    if (state.status === 'IN_REVIEW') {
        return { title: 'Grocery list not ready yet', message: 'We make your list when you lock your plan. Go back to your plan to review and lock it.' };
    }
    return {
        title: 'Grocery list not available',
        message: state.status === 'IN_PROGRESS'
            ? 'Groceries become available after completing recipe selection. Return to your plan to finish choosing recipes.'
            : 'Your grocery list is not available right now. Please try again.',
    };
}
