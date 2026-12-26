import { useClerk } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { RunningActionRef } from './running-action';

export function useSignOut(runningActionRef: RunningActionRef) {
    const { signOut } = useClerk();
    const router = useRouter();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState<string | null>(null);

    async function leave() {
        if (isSigningOut || runningActionRef.current === 'restart') return;
        setIsSigningOut(true);
        setSignOutError(null);
        try {
            await signOut();
            router.replace('/');
        } catch {
            setSignOutError('Could not sign out. Please try again.');
            setIsSigningOut(false);
        }
    }

    return { isSigningOut, signOutError, signOut: () => { void leave(); } };
}
