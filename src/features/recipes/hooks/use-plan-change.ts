import { PlanRequestError } from '@/src/features/plan';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { confirmPlanChange, previewPlanChange, type PlanChange, type PlanChangePreview } from '../api/plan-changes-api';
import type { Recipe } from '../types';

export type PreviewState =
    /** The user has not chosen a change. */
    | { kind: 'unchanged' }
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; preview: PlanChangePreview };

/** What a sheet that changes the plan tells its page. */
export type PlanChangeCallbacks = {
    onChanged: (recipes: Recipe[]) => void;
    /** The plan is no longer the one on screen. */
    onOutdated: () => void;
};

type PlanChangeOptions = PlanChangeCallbacks & {
    planId: string;
    /** Null until the user chooses one. Another object starts another preview, so keep it between renders. */
    change: PlanChange | null;
};

export type PlanChangeProgress = {
    state: PreviewState;
    isSaving: boolean;
    saveError: string | null;
    confirm: () => Promise<void>;
    retry: () => void;
};

/** Ask the server what a change would do, and save exactly that once the user confirms. */
export function usePlanChange({ planId, change, onChanged, onOutdated }: PlanChangeOptions): PlanChangeProgress {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState<{ change: PlanChange; attempt: number; state: PreviewState } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [failure, setFailure] = useState<{ change: PlanChange; message: string } | null>(null);
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(false);

    useEffect(() => {
        if (!change) return;
        let active = true;
        const controller = new AbortController();
        const show = (state: PreviewState) => { if (active) setLoaded({ change, attempt, state }); };
        previewPlanChange(tokenRef.current, planId, change, controller.signal)
            .then(preview => show({ kind: 'ready', preview }), error => show({ kind: 'error', message: describeError(error) }));
        return () => { active = false; controller.abort(); };
    }, [planId, change, attempt]);

    function currentState(): PreviewState {
        if (!change) return { kind: 'unchanged' };
        // The preview of another change must never be confirmed.
        return loaded?.change === change && loaded.attempt === attempt ? loaded.state : { kind: 'loading' };
    }
    const state = currentState();

    async function confirm() {
        if (!change || state.kind !== 'ready' || inFlight.current) return;
        inFlight.current = true;
        setIsSaving(true);
        setFailure(null);
        try {
            onChanged(await confirmPlanChange(tokenRef.current, planId, change, state.preview.revision));
        } catch (error) {
            setFailure({ change, message: describeError(error) });
            // Even a failed reply may follow a saved change, so look at the plan again before another try.
            onOutdated();
            setAttempt(value => value + 1);
        } finally {
            inFlight.current = false;
            setIsSaving(false);
        }
    }

    return {
        state, isSaving, confirm,
        // Choosing something else leaves the failure behind, but a change that turned out to be saved does not.
        saveError: failure && (!change || isSameChange(failure.change, change)) ? failure.message : null,
        retry: () => setAttempt(value => value + 1),
    };
}

/** The same choice can be another object after the plan loaded again. */
function isSameChange(one: PlanChange, other: PlanChange): boolean {
    return JSON.stringify(one) === JSON.stringify(other);
}

function describeError(error: unknown): string {
    if (error instanceof PlanRequestError && error.code === 'plan_changed') {
        return 'Your plan changed in the meantime. Check the new amounts and try again.';
    }
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
