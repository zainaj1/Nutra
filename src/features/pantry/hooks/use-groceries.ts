import { loadActivePlanId } from '@/src/features/plan';
import { SessionExpiredError } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPantry, type PantryResult } from '../api/pantry-api';
import type { GroceryItem } from '../types';

export type GroceriesState =
    | Exclude<PantryResult, { kind: 'ready' }>
    /** `isOutdated` is set when the last visit could not load the list again. */
    | { kind: 'ready'; planId: string; items: GroceryItem[]; isOutdated?: boolean }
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
    /** Counts the user's own changes, to notice when a reply was sent before one of them. */
    const changes = useRef(0);

    useFocusEffect(useCallback(() => {
        let active = true;
        const controller = new AbortController();
        // A list on screen stays there while it loads again, so the user keeps their place in it.
        setState(shown => shown.kind === 'ready' ? shown : { kind: 'loading' });
        async function loadGroceries(): Promise<GroceriesState> {
            // Opening the tab directly uses the current plan, refreshed on focus.
            const selectedPlanId = planId || await loadActivePlanId(tokenRef.current, controller.signal);
            if (!selectedPlanId) return { kind: 'no-plan' };
            if (!active) return { kind: 'loading' };
            setActivePlanId(selectedPlanId);
            const changesBefore = changes.current;
            const result = await loadPantry(tokenRef.current, selectedPlanId, controller.signal);
            // The reply may lack an item bought meanwhile.
            if (active && changes.current !== changesBefore) return loadGroceries();
            return result.kind === 'ready' ? { ...result, planId: selectedPlanId } : result;
        }
        // No persisted failure cache: returning after recipe completion fetches anew.
        void loadGroceries().then(result => {
            if (active) setState(result);
        }, error => {
            if (active) setState(shown => describeFailure(error, shown));
        });
        return () => { active = false; controller.abort(); };
    // Changing attempt intentionally starts a fresh request on explicit retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [planId, attempt]));

    return {
        state,
        activePlanId,
        retry: () => setAttempt(value => value + 1),
        /** Show an item as the server saved it. */
        showSavedItem: (saved: GroceryItem) => {
            changes.current += 1;
            setState(shown => shown.kind === 'ready'
                ? { ...shown, items: shown.items.map(item => item.id === saved.id ? saved : item) } : shown);
        },
        endSession: () => setState(shown => describeFailure(new SessionExpiredError(), shown)),
    };
}

function describeFailure(error: unknown, shown: GroceriesState): GroceriesState {
    if (error instanceof SessionExpiredError) return { kind: 'error', expired: true, message: error.message };
    // Shops often have a poor connection, and an older list is better there than none.
    if (shown.kind === 'ready') return { ...shown, isOutdated: true };
    return { kind: 'error', expired: false, message: 'Could not load your groceries. Check your connection and try again.' };
}
