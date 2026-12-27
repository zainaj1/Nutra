import { useClerk } from '@clerk/expo';
import { useState } from 'react';
import type { RunningActionRef } from './running-action';

export function useSignOut(runningActionRef: RunningActionRef, onSignedOut: () => void) {
    const { signOut } = useClerk();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState<string | null>(null);

    async function leave() {
        const isChangingPlan = runningActionRef.current === 'end' || runningActionRef.current === 'restart';
        if (isSigningOut || isChangingPlan) return;
        setIsSigningOut(true);
        setSignOutError(null);
        try {
            await signOut();
            onSignedOut();
        } catch {
            setSignOutError('Could not sign out. Please try again.');
            setIsSigningOut(false);
        }
    }

    return { isSigningOut, signOutError, signOut: () => { void leave(); } };
}
