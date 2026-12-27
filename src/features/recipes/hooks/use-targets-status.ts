import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadTargetsStatus, type TargetsStatus } from '../api/targets-status-api';

export type TargetsStatusState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; status: TargetsStatus };

/** Load the status on every visit: the user may have finished setup since, while Home stayed mounted. */
export function useTargetsStatus() {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<TargetsStatusState>({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useFocusEffect(useCallback(() => {
        let active = true;
        const controller = new AbortController();
        loadTargetsStatus(tokenRef.current, controller.signal).then(status => {
            if (active) setState({ kind: 'ready', status });
        }, error => {
            // A failed update must not replace a page that already works.
            if (active) setState(current => current.kind === 'ready' ? current : { kind: 'error', message: describeError(error) });
        });
        return () => { active = false; controller.abort(); };
    // Changing attempt starts a new request when the user retries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt]));

    function retry() {
        setState({ kind: 'loading' });
        setAttempt(value => value + 1);
    }

    return { state, retry };
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Could not load your account. Please try again.';
}
