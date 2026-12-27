import { useClerk } from '@clerk/expo';
import { useState } from 'react';
import type { RunningActionRef } from './running-action';

/** Ask before signing out, then do it once. */
export function useSignOut(runningActionRef: RunningActionRef, onSignedOut: () => void) {
    const { signOut } = useClerk();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function leave() {
        const isChangingPlan = runningActionRef.current === 'end' || runningActionRef.current === 'restart';
        if (isRunning || isChangingPlan) return;
        setIsRunning(true);
        setError(null);
        try {
            await signOut();
            onSignedOut();
        } catch {
            setError('Could not sign out. Please try again.');
            setIsRunning(false);
        }
    }

    return {
        isConfirming, isRunning, error,
        ask: () => { setError(null); setIsConfirming(true); },
        cancel: () => { if (!isRunning) setIsConfirming(false); },
        confirm: () => { void leave(); },
    };
}
