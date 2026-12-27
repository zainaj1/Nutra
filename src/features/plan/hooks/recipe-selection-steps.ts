import { apiUrl } from '@/src/lib/api-client';
import { SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { loadOrCreatePlan } from '../api/load-or-create-plan';
import {
    cancelReplacement, decideCandidate, loadPlan, PlanRequestError, requestCandidate, requestReplacement, undoDecision, type Decision,
} from '../api/plan-api';
import { NewPlanRequiredError, startNewPlanIntent, type PlanRequirements } from '../api/plan-creation-intent';
import { needsRecipe } from '../domain/is-plan-complete';
import { isUsageLimit } from '../domain/usage-limits';
import type { Candidate, Plan } from '../types';

const REFRESH_FAILED = 'Could not refresh your plan. Please try again.';

type Recovery = 'retry' | 'start-new' | 'edit-preferences';

export type RecipeSelectionState =
    | { kind: 'loading'; plan?: Plan }
    /** `error` explains why the last accept, skip or undo failed. */
    | { kind: 'choosing'; plan: Plan; recipe: Candidate; error?: string }
    | { kind: 'updating'; plan: Plan; title?: string }
    /** There is no recipe to show; the user must ask for one, or first change what they avoid. */
    | { kind: 'needs-recipe'; plan: Plan; error: string; noRecipeFits?: boolean }
    /** A choice was saved, but the updated plan could not be loaded. */
    | { kind: 'needs-refresh'; plan: Plan; nextRecipe: Candidate | null; error: string }
    /** Every recipe is chosen. The plan is locked, or waits for review. */
    | { kind: 'complete'; plan: Plan }
    /** The plan could not be opened. Without `recovery` there is nothing the user can do here. */
    | { kind: 'failed'; plan?: Plan; error: string; recovery?: Recovery };

export type RecipeSelectionOptions = {
    /** Resume this plan. Without it, the plan for `requirements` is resumed or created. */
    planId?: string;
    /** Choose another recipe for this one's place in a plan under review. */
    replaceRecipeId?: string;
    requirements: PlanRequirements;
};

// Each step below ends in the next state to show, and handles its own failures.

type OpenPlanOptions = RecipeSelectionOptions & { getToken: GetToken; userId: string };

export async function openPlan(
    { getToken, userId, planId, replaceRecipeId, requirements }: OpenPlanOptions, onPlanLoaded: (plan: Plan) => void,
): Promise<RecipeSelectionState> {
    let plan: Plan;
    try {
        // Direct links resume this exact plan without creating a new intent.
        plan = planId
            ? await loadPlan(getToken, planId, 'This plan is unavailable.')
            : await loadOrCreatePlan(getToken, userId, requirements);
    } catch (error) {
        return { kind: 'failed', error: describeError(error, 'Could not load your recipes.'), recovery: findRecovery(error) };
    }
    if (plan.status === 'CANCELLED') return { kind: 'failed', plan, error: 'This plan has been cancelled.' };
    onPlanLoaded(plan);
    // A link that was already used names a recipe that is gone, or a plan that is locked again.
    if (replaceRecipeId && plan.status === 'IN_REVIEW') return offerReplacement(getToken, plan, replaceRecipeId);
    return offerRecipe(getToken, plan);
}

/** Forget the saved request, which belongs to another plan, and create a plan from the current answers. */
export async function openNewPlan(options: OpenPlanOptions, onPlanLoaded: (plan: Plan) => void): Promise<RecipeSelectionState> {
    try {
        await startNewPlanIntent(apiUrl('/plan_generations'), options.userId);
    } catch (error) {
        return { kind: 'failed', error: describeError(error, 'Could not save your new plan request.'), recovery: 'start-new' };
    }
    return openPlan(options, onPlanLoaded);
}

function findRecovery(error: unknown): Recovery | undefined {
    if (error instanceof NewPlanRequiredError) return 'start-new';
    if (error instanceof PlanRequestError) {
        if (error.code === 'idempotency_key_conflict') return 'start-new';
        if (isNoRecipeFits(error)) return 'edit-preferences';
        if (error.status === 404) return undefined;
    }
    return 'retry';
}

function isNoRecipeFits(error: unknown): boolean {
    return error instanceof PlanRequestError && error.code === 'no_recipe_fits_preferences';
}

function withoutRecipe(plan: Plan, error: unknown): RecipeSelectionState {
    return { kind: 'needs-recipe', plan, error: describeError(error, 'Could not load your recipe.'), noRecipeFits: isNoRecipeFits(error) };
}

async function offerRecipe(getToken: GetToken, plan: Plan): Promise<RecipeSelectionState> {
    if (!needsRecipe(plan)) return { kind: 'complete', plan };
    try {
        return { kind: 'choosing', plan, recipe: await requestCandidate(getToken, plan.generation_id) };
    } catch (error) {
        return withoutRecipe(plan, error);
    }
}

async function offerReplacement(getToken: GetToken, plan: Plan, recipeId: string): Promise<RecipeSelectionState> {
    const replacing: Plan = { ...plan, replacing_recipe_id: recipeId, undoable_recipe_id: null };
    try {
        const recipe = await requestReplacement(getToken, plan.generation_id, recipeId);
        // Replacing used a skip. Without the new count, the server still refuses one too many.
        const updated = await loadPlan(getToken, plan.generation_id, REFRESH_FAILED).catch(() => null);
        return { kind: 'choosing', plan: { ...replacing, skip_allowance: updated?.skip_allowance }, recipe };
    } catch (error) {
        if (error instanceof PlanRequestError && error.code === 'recipe_not_in_plan') return offerRecipe(getToken, plan);
        return withoutRecipe(replacing, error);
    }
}

export async function reloadAndOfferRecipe(getToken: GetToken, plan: Plan): Promise<RecipeSelectionState> {
    try {
        // An earlier choice may have been saved without the app hearing back.
        return await offerRecipe(getToken, await loadPlan(getToken, plan.generation_id, REFRESH_FAILED));
    } catch (error) {
        return withoutRecipe(plan, error);
    }
}

export async function saveDecision(
    getToken: GetToken, plan: Plan, recipe: Candidate, decision: Decision,
): Promise<RecipeSelectionState> {
    let nextRecipe: Candidate | null;
    try {
        nextRecipe = await decideCandidate(getToken, plan.generation_id, recipe.recipe_id, decision);
    } catch (error) {
        if (error instanceof PlanRequestError) {
            // An earlier attempt finished the plan but its reply was lost.
            if (error.code === 'plan_completed') return refreshPlan(getToken, plan, null);
            if (isUsageLimit(error.code)) return explainLimit(getToken, plan, error);
            if (isRecipeGone(error, decision)) return withoutRecipe(plan, error);
        }
        const isExplained = error instanceof PlanRequestError || error instanceof SessionExpiredError || error instanceof TypeError;
        const fallback = 'Could not update your recipe. Please try again.';
        return { kind: 'choosing', plan, recipe, error: isExplained ? describeError(error, fallback) : fallback };
    }
    // The decision succeeded. Never offer the old recipe again.
    return refreshPlan(getToken, plan, nextRecipe);
}

/** A limit can be reached before or after a skip was saved, so ask the server which recipe is offered now. */
async function explainLimit(getToken: GetToken, plan: Plan, limit: PlanRequestError): Promise<RecipeSelectionState> {
    const current = await reloadAndOfferRecipe(getToken, plan);
    return current.kind === 'choosing' ? { ...current, error: limit.message } : current;
}

type OfferState = Extract<RecipeSelectionState, { kind: 'choosing' | 'needs-recipe' }>;

/** Bring back the last accepted or skipped recipe. A failure leaves everything as it was. */
export async function undoLastDecision(getToken: GetToken, state: OfferState, recipeId: string): Promise<RecipeSelectionState> {
    try {
        return await refreshPlan(getToken, state.plan, await undoDecision(getToken, state.plan.generation_id, recipeId));
    } catch (error) {
        return { ...state, error: describeError(error, 'Could not undo your last choice. Please try again.') };
    }
}

/** Stop looking for a replacement. */
export async function keepReplacedRecipe(getToken: GetToken, state: OfferState): Promise<RecipeSelectionState> {
    try {
        await cancelReplacement(getToken, state.plan.generation_id);
        return { kind: 'complete', plan: { ...state.plan, replacing_recipe_id: null } };
    } catch (error) {
        return { ...state, error: describeError(error, 'Could not keep your recipe. Please try again.') };
    }
}

const RECIPE_GONE_CODES = new Set([
    'no_active_candidate', 'generation_in_progress', 'candidate_restricted', 'no_recipe_fits_preferences',
]);

function isRecipeGone({ code, status }: PlanRequestError, decision: Decision): boolean {
    if (code && RECIPE_GONE_CODES.has(code)) return true;
    // A rejection is saved before its replacement is generated, so the
    // old recipe may already be gone when the server fails.
    return decision === 'reject' && status >= 500;
}

export async function refreshPlan(getToken: GetToken, plan: Plan, nextRecipe: Candidate | null): Promise<RecipeSelectionState> {
    let updatedPlan: Plan;
    try {
        updatedPlan = await loadPlan(getToken, plan.generation_id, REFRESH_FAILED);
    } catch (error) {
        const message = error instanceof SessionExpiredError
            ? error.message
            : 'Your recipe was updated, but we could not load your plan. Refresh to continue.';
        return { kind: 'needs-refresh', plan, nextRecipe, error: message };
    }
    if (!needsRecipe(updatedPlan)) return { kind: 'complete', plan: updatedPlan };
    if (nextRecipe) return { kind: 'choosing', plan: updatedPlan, recipe: nextRecipe };
    return { kind: 'needs-recipe', plan: updatedPlan, error: 'Your choice was saved, but the next recipe isn’t ready yet.' };
}

function describeError(error: unknown, fallback: string): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect to the recipe service. Check your connection and try again.';
    return error instanceof Error ? error.message : fallback;
}
