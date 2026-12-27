import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import type { Decision } from '../api/plan-api';
import {
    keepReplacedRecipe, openNewPlan, openPlan, refreshPlan, reloadAndOfferRecipe, saveDecision, undoLastDecision,
    type RecipeSelectionOptions, type RecipeSelectionState,
} from './recipe-selection-steps';

/** Offer a plan's recipes one at a time. Remount with a `key` when the user or plan changes. */
export function useRecipeSelection({ planId, replaceRecipeId, requirements }: RecipeSelectionOptions) {
    const { getToken, isLoaded, isSignedIn, userId } = useAuth();
    const [state, setState] = useState<RecipeSelectionState>({ kind: 'loading' });
    const initializationStarted = useRef(false);
    const requestInFlight = useRef(false);

    useEffect(() => {
        if (!isLoaded || !isSignedIn || !userId || initializationStarted.current) return;
        // Reserve synchronously before starting async work. Renders, auth updates,
        // and StrictMode effect replay must not create additional plans.
        // The guard stays set on failure: retrying takes a user action, never a render.
        initializationStarted.current = true;

        void openPlan({ getToken, userId, planId, replaceRecipeId, requirements }, plan => setState({ kind: 'loading', plan })).then(setState);
    }, [isLoaded, isSignedIn, userId, getToken, planId, replaceRecipeId, requirements]);

    /** Run one request at a time. State updates arrive too late to stop a double press, so a ref guards it. */
    async function run(busyState: RecipeSelectionState, work: () => Promise<RecipeSelectionState>) {
        if (requestInFlight.current) return;
        requestInFlight.current = true;
        setState(busyState);
        try {
            setState(await work());
        } finally {
            requestInFlight.current = false;
        }
    }

    async function decide(decision: Decision) {
        if (state.kind !== 'choosing') return;
        const { plan, recipe } = state;
        await run({ kind: 'updating', plan }, () => saveDecision(getToken, plan, recipe, decision));
    }

    async function undo() {
        if (state.kind !== 'choosing' && state.kind !== 'needs-recipe') return;
        const { plan } = state;
        const recipeId = plan.undoable_recipe_id;
        if (!recipeId) return;
        await run({ kind: 'updating', plan, title: 'Bringing back your last recipe...' }, () => undoLastDecision(getToken, state, recipeId));
    }

    async function keepCurrentRecipe() {
        if (state.kind !== 'choosing' && state.kind !== 'needs-recipe') return;
        await run({ kind: 'updating', plan: state.plan, title: 'Keeping your recipe...' }, () => keepReplacedRecipe(getToken, state));
    }

    /** Do what the current state offers: load a recipe, refresh the plan, open it again, or start a new one. */
    async function recover() {
        if (state.kind === 'needs-recipe') {
            const { plan } = state;
            await run({ kind: 'updating', plan }, () => reloadAndOfferRecipe(getToken, plan));
        } else if (state.kind === 'needs-refresh') {
            const { plan, nextRecipe } = state;
            await run({ kind: 'updating', plan }, () => refreshPlan(getToken, plan, nextRecipe));
        } else if (state.kind === 'failed' && state.recovery && userId) {
            const open = state.recovery === 'start-new' ? openNewPlan : openPlan;
            await run({ kind: 'loading' }, () => open(
                { getToken, userId, planId, replaceRecipeId, requirements }, plan => setState({ kind: 'loading', plan }),
            ));
        }
    }

    /** Check the recipe on screen again after the user changed their food preferences. */
    async function recheck() {
        if (state.kind === 'choosing' || state.kind === 'needs-recipe') {
            const { plan } = state;
            await run({ kind: 'updating', plan }, () => reloadAndOfferRecipe(getToken, plan));
        } else if (state.kind === 'failed' && state.recovery === 'edit-preferences' && userId) {
            await run({ kind: 'loading' }, () => openPlan(
                { getToken, userId, planId, replaceRecipeId, requirements }, plan => setState({ kind: 'loading', plan }),
            ));
        }
    }

    // Progress and failures are reported through `state`, so callers get nothing to wait for.
    return {
        state,
        accept: () => { void decide('accept'); },
        skip: () => { void decide('reject'); },
        undo: () => { void undo(); },
        keepCurrentRecipe: () => { void keepCurrentRecipe(); },
        recover: () => { void recover(); },
        recheck: () => { void recheck(); },
    };
}
