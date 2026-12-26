import { loadActivePlanId } from '@/src/features/plan';
import { SessionExpiredError } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPantry, type PantryResult } from '../api/pantry-api';

export type GroceriesState =
    | PantryResult
    | { kind: 'loading' }
    | { kind: 'no-plan' }
    | { kind: 'error'; message: string; expired: boolean };

/**
 * Load the groceries of a plan, or of the user's active plan when no ID is given.
 * Remount with a `key` when the user or plan changes, to discard the previous results.
 */
export function useGroceries(planId?: string) {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<GroceriesState>({ kind: 'loading' });
    const [activePlanId, setActivePlanId] = useState(planId);

    useFocusEffect(useCallback(() => {
        let active = true;
        const controller = new AbortController();
        setState({ kind: 'loading' });
        setActivePlanId(planId);
        async function loadGroceries(): Promise<GroceriesState> {
            // Opening the tab directly uses the current plan, refreshed on focus.
            const selectedPlanId = planId || await loadActivePlanId(tokenRef.current, controller.signal);
            if (!selectedPlanId) return { kind: 'no-plan' };
            if (!active) return { kind: 'loading' };
            setActivePlanId(selectedPlanId);
            return loadPantry(tokenRef.current, selectedPlanId, controller.signal);
        }
        // No persisted failure cache: returning after recipe completion fetches anew.
        void loadGroceries().then(result => {
            if (active) setState(result);
        }, error => {
            if (active) setState(describeFailure(error));
        });
        return () => { active = false; controller.abort(); };
    // Changing attempt intentionally starts a fresh request on explicit retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [planId, attempt]));

    return { state, activePlanId, retry: () => setAttempt(value => value + 1) };
}

function describeFailure(error: unknown): GroceriesState {
    if (error instanceof SessionExpiredError) return { kind: 'error', expired: true, message: error.message };
    return { kind: 'error', expired: false, message: 'Could not load your groceries. Check your connection and try again.' };
}
