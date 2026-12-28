import { useRef, useState } from 'react';

/**
 * Runs one request at a time and keeps the problem it ended with. The action returns the error, as Clerk does, or throws it.
 * Clerk's own `errors` are not used: they outlive the page, so a wrong password would also show on the reset page.
 */
export function usePendingAction() {
    // State updates too late to stop a second tap in the same moment.
    const isRunningRef = useRef(false);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);

    async function run(action: () => Promise<unknown>) {
        if (isRunningRef.current) return;
        isRunningRef.current = true;
        setIsBusy(true);
        setError(null);
        try {
            setError(await action());
        } catch (thrown) {
            setError(thrown);
        } finally {
            isRunningRef.current = false;
            setIsBusy(false);
        }
    }

    return {
        isBusy, error,
        run: (action: () => Promise<unknown>) => { void run(action); },
        clearError: () => { setError(null); },
    };
}
