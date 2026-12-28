import { useAuth, useClerk } from '@clerk/expo';
import { useRef, useState } from 'react';
import { deleteAccount, deleteLocalData } from '../api/delete-account';

const OFFLINE = 'Could not connect. Check your connection and try again.';

/** Ask before deleting the account, then do it once and sign out. */
export function useDeleteAccount(onDeleted: () => void) {
    const { getToken, userId } = useAuth();
    const { signOut, setActive } = useClerk();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // A second press can arrive before the button is drawn as disabled.
    const isRunningRef = useRef(false);

    async function run() {
        if (isRunningRef.current || !userId) return;
        isRunningRef.current = true;
        setIsRunning(true);
        setError(null);
        try {
            await deleteAccount(getToken);
            // The account is gone from here on, so nothing below may look like a failed deletion.
            await deleteLocalData(userId).catch(() => undefined);
            // Clerk may refuse to end the session of a deleted account. Then the app only forgets it.
            await signOut().catch(() => setActive({ session: null })).catch(() => undefined);
            onDeleted();
        } catch (failure) {
            setError(describeFailure(failure));
        } finally {
            isRunningRef.current = false;
            setIsRunning(false);
        }
    }

    return {
        isConfirming, isRunning, error,
        ask: () => { setError(null); setIsConfirming(true); },
        cancel: () => { if (!isRunningRef.current) setIsConfirming(false); },
        confirm: () => { void run(); },
    };
}

function describeFailure(failure: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (failure instanceof TypeError) return OFFLINE;
    return failure instanceof Error ? failure.message : 'Could not delete your account. Please try again.';
}
