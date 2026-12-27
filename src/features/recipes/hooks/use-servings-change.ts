import { PlanRequestError } from '@/src/features/plan';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { confirmPlanChange, previewPlanChange, type PlanChangePreview } from '../api/plan-changes-api';
import type { Recipe } from '../types';

/** The largest batch the server accepts. */
export const SERVINGS_LIMITS = { min: 1, max: 70 };

type PreviewState =
    /** The user has not chosen another number of servings. */
    | { kind: 'unchanged' }
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; preview: PlanChangePreview };

type ServingsChangeOptions = {
    planId: string;
    recipe: Recipe;
    onChanged: (recipes: Recipe[]) => void;
    /** The plan is no longer the one on screen. */
    onOutdated: () => void;
};

/** Choose how many servings to cook, see what that changes, and then save it. */
export function useServingsChange({ planId, recipe, onChanged, onOutdated }: ServingsChangeOptions) {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const recipeId = recipe.recipe_id;
    const [servings, setServings] = useState(recipe.serving_size);
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState<{ request: string; state: PreviewState } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(false);
    const isUnchanged = servings === recipe.serving_size;
    const request = `${servings}/${attempt}`;

    useEffect(() => {
        if (isUnchanged) return;
        let active = true;
        const controller = new AbortController();
        const show = (state: PreviewState) => { if (active) setLoaded({ request, state }); };
        previewPlanChange(tokenRef.current, planId, { kind: 'servings', recipe_id: recipeId, servings }, controller.signal)
            .then(preview => show({ kind: 'ready', preview }), error => show({ kind: 'error', message: describeError(error) }));
        return () => { active = false; controller.abort(); };
    }, [planId, recipeId, servings, isUnchanged, request]);

    function currentState(): PreviewState {
        if (isUnchanged) return { kind: 'unchanged' };
        // A preview for another number of servings must never be confirmed.
        return loaded?.request === request ? loaded.state : { kind: 'loading' };
    }
    const state = currentState();

    function choose(next: number) {
        if (inFlight.current) return;
        setSaveError(null);
        setServings(Math.min(SERVINGS_LIMITS.max, Math.max(SERVINGS_LIMITS.min, next)));
    }

    async function confirm() {
        if (state.kind !== 'ready' || inFlight.current) return;
        inFlight.current = true;
        setIsSaving(true);
        setSaveError(null);
        try {
            const change = { kind: 'servings', recipe_id: recipeId, servings } as const;
            onChanged(await confirmPlanChange(tokenRef.current, planId, change, state.preview.revision));
        } catch (error) {
            setSaveError(describeError(error));
            // Even a failed reply may follow a saved change, so look at the plan again before another try.
            onOutdated();
            setAttempt(value => value + 1);
        } finally {
            inFlight.current = false;
            setIsSaving(false);
        }
    }

    return {
        servings, state, isSaving, saveError, confirm,
        add: () => choose(servings + 1),
        remove: () => choose(servings - 1),
        retry: () => setAttempt(value => value + 1),
    };
}

function describeError(error: unknown): string {
    if (error instanceof PlanRequestError && error.code === 'plan_changed') {
        return 'Your plan changed in the meantime. Check the new amounts and try again.';
    }
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
