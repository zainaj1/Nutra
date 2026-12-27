import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadDailyTargets } from '../api/daily-targets-api';
import type { Nutrition } from '../domain/daily-totals';

export type DailyTargetsState =
    | { kind: 'loading' }
    | { kind: 'error' }
    /** `targets` is null when the user plans without any. */
    | { kind: 'ready'; targets: Nutrition | null };

/** Load the targets on every visit: the user may have changed them since. */
export function useDailyTargets() {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<DailyTargetsState>({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useFocusEffect(useCallback(() => {
        let active = true;
        loadDailyTargets(tokenRef.current).then(targets => {
            if (active) setState({ kind: 'ready', targets });
        }, () => {
            if (active) setState(current => current.kind === 'ready' ? current : { kind: 'error' });
        });
        return () => { active = false; };
    // Changing attempt starts a new request when the user retries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt]));

    function retry() {
        setState({ kind: 'loading' });
        setAttempt(value => value + 1);
    }

    return { state, retry };
}
