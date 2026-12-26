import { SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadOrCreatePlan } from '../api/load-or-create-plan';
import { decideCandidate, loadPlan, PlanRequestError, requestCandidate, type Decision } from '../api/plan-api';
import type { PlanRequirements } from '../api/plan-creation-intent';
import { isPlanComplete } from '../domain/is-plan-complete';
import type { Candidate, Plan } from '../types';

const REFRESH_FAILED = 'Could not refresh your plan. Please try again.';

export type RecipeSelectionState =
    | { kind: 'loading'; plan?: Plan }
    /** `error` explains why the last accept or skip failed. */
    | { kind: 'choosing'; plan: Plan; recipe: Candidate; error?: string }
    | { kind: 'updating'; plan: Plan }
    /** There is no recipe to show; the user must ask for one. */
    | { kind: 'needs-recipe'; plan: Plan; error: string }
    /** A choice was saved, but the updated plan could not be loaded. */
    | { kind: 'needs-refresh'; plan: Plan; nextRecipe: Candidate | null; error: string }
    | { kind: 'complete'; plan: Plan }
    | { kind: 'failed'; plan?: Plan; error: string };

type RecipeSelectionOptions = {
    /** Resume this plan. Without it, the plan for `requirements` is resumed or created. */
    planId?: string;
    requirements: PlanRequirements;
};

/** Offer a plan's recipes one at a time. Remount with a `key` when the user or plan changes. */
export function useRecipeSelection({ planId, requirements }: RecipeSelectionOptions) {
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

        async function initialize(currentUserId: string) {
            let plan: Plan;
            try {
                // Direct links resume this exact plan without creating a new intent.
                plan = planId
                    ? await loadPlan(getToken, planId, 'This plan is unavailable.')
                    : await loadOrCreatePlan(getToken, currentUserId, requirements);
            } catch (error) {
                setState({ kind: 'failed', error: describeError(error, 'Could not load your recipes.') });
                return;
            }
            if (plan.status === 'CANCELLED') {
                setState({ kind: 'failed', plan, error: 'This plan has been cancelled.' });
                return;
            }
            setState({ kind: 'loading', plan });
            setState(await offerRecipe(getToken, plan));
        }
        void initialize(userId);
    }, [isLoaded, isSignedIn, userId, getToken, planId, requirements]);

    /** Run one request at a time. State updates arrive too late to stop a double press, so a ref guards it. */
    async function update(plan: Plan, work: () => Promise<RecipeSelectionState>) {
        if (requestInFlight.current) return;
        requestInFlight.current = true;
        setState({ kind: 'updating', plan });
        try {
            setState(await work());
        } finally {
            requestInFlight.current = false;
        }
    }

    async function decide(decision: Decision) {
        if (state.kind !== 'choosing') return;
        const { plan, recipe } = state;
        await update(plan, () => saveDecision(getToken, plan, recipe, decision));
    }

    /** Recover from `needs-recipe` or `needs-refresh`. */
    async function recover() {
        if (state.kind === 'needs-recipe') {
            const { plan } = state;
            await update(plan, () => reloadAndOfferRecipe(getToken, plan));
        } else if (state.kind === 'needs-refresh') {
            const { plan, nextRecipe } = state;
            await update(plan, () => refreshPlan(getToken, plan, nextRecipe));
        }
    }

    // Progress and failures are reported through `state`, so callers get nothing to wait for.
    return {
        state,
        accept: () => { void decide('accept'); },
        skip: () => { void decide('reject'); },
        retry: () => { void recover(); },
    };
}

// Each step below ends in the next state to show, and handles its own failures.

async function offerRecipe(getToken: GetToken, plan: Plan): Promise<RecipeSelectionState> {
    if (isPlanComplete(plan)) return { kind: 'complete', plan };
    try {
        return { kind: 'choosing', plan, recipe: await requestCandidate(getToken, plan.generation_id) };
    } catch (error) {
        return { kind: 'needs-recipe', plan, error: describeError(error, 'Could not load your recipe.') };
    }
}

async function reloadAndOfferRecipe(getToken: GetToken, plan: Plan): Promise<RecipeSelectionState> {
    try {
        // An earlier choice may have been saved without the app hearing back.
        return await offerRecipe(getToken, await loadPlan(getToken, plan.generation_id, REFRESH_FAILED));
    } catch (error) {
        return { kind: 'needs-recipe', plan, error: describeError(error, 'Could not load your recipe.') };
    }
}

async function saveDecision(
    getToken: GetToken, plan: Plan, recipe: Candidate, decision: Decision,
): Promise<RecipeSelectionState> {
    let nextRecipe: Candidate | null;
    try {
        nextRecipe = await decideCandidate(getToken, plan.generation_id, recipe.recipe_id, decision);
    } catch (error) {
        if (error instanceof PlanRequestError) {
            // An earlier attempt finished the plan but its reply was lost.
            if (error.code === 'plan_completed') return refreshPlan(getToken, plan, null);
            if (isRecipeGone(error, decision)) return { kind: 'needs-recipe', plan, error: error.message };
        }
        const isExplained = error instanceof PlanRequestError || error instanceof SessionExpiredError || error instanceof TypeError;
        const fallback = 'Could not update your recipe. Please try again.';
        return { kind: 'choosing', plan, recipe, error: isExplained ? describeError(error, fallback) : fallback };
    }
    // The decision succeeded. Never offer the old recipe again.
    return refreshPlan(getToken, plan, nextRecipe);
}

function isRecipeGone({ code, status }: PlanRequestError, decision: Decision): boolean {
    if (code === 'no_active_candidate' || code === 'generation_in_progress') return true;
    // A rejection is saved before its replacement is generated, so the
    // old recipe may already be gone when the server fails.
    return decision === 'reject' && status >= 500;
}

async function refreshPlan(getToken: GetToken, plan: Plan, nextRecipe: Candidate | null): Promise<RecipeSelectionState> {
    let updatedPlan: Plan;
    try {
        updatedPlan = await loadPlan(getToken, plan.generation_id, REFRESH_FAILED);
    } catch (error) {
        const message = error instanceof SessionExpiredError
            ? error.message
            : 'Your recipe was updated, but we could not load your plan. Refresh to continue.';
        return { kind: 'needs-refresh', plan, nextRecipe, error: message };
    }
    if (isPlanComplete(updatedPlan)) return { kind: 'complete', plan: updatedPlan };
    if (nextRecipe) return { kind: 'choosing', plan: updatedPlan, recipe: nextRecipe };
    return { kind: 'needs-recipe', plan: updatedPlan, error: 'Your choice was saved, but the next recipe isn’t ready yet.' };
}

function describeError(error: unknown, fallback: string): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect to the recipe service. Check your connection and try again.';
    return error instanceof Error ? error.message : fallback;
}
