import { apiUrl, readApiError } from '@/src/lib/api-client';
import { authenticatedFetch, type GetToken } from '@/src/lib/authenticated-fetch';
import { PLAN_ERROR_MESSAGES } from '../domain/plan-error-messages';
import { describeMoment } from '../domain/usage-limits';
import { isCandidate, isPlan, type Candidate, type Plan } from '../types';
import { toCalendarDay } from '@/src/lib/calendar-day';
import type { PlanRequirements } from './plan-creation-intent';

/** The server refused a request. `message` can be shown to the user; branch on `code` and `status`. */
export class PlanRequestError extends Error {
    constructor(message: string, readonly status: number, readonly code?: string) {
        super(message);
        this.name = 'PlanRequestError';
    }
}

const planUrl = (planId: string) => apiUrl(`/plan_generations/${encodeURIComponent(planId)}`);

/** `failureText` is shown when the server gives no usable explanation. */
export async function loadPlan(getToken: GetToken, planId: string, failureText: string): Promise<Plan> {
    const response = await authenticatedFetch(getToken, planUrl(planId));
    await requireOk(response, failureText);
    return readPlan(response);
}

/** Repeating a request with the same key returns the plan it already created. */
export async function createPlan(getToken: GetToken, requirements: PlanRequirements, idempotencyKey: string): Promise<Plan> {
    const response = await authenticatedFetch(getToken, apiUrl('/plan_generations'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ ...requirements, without_targets: undefined }),
    });
    await requireOk(response, 'Could not create your meal plan.');
    return readPlan(response);
}

/** Return the plan's active recipe, or have the server create one if it has none. */
export async function requestCandidate(getToken: GetToken, planId: string): Promise<Candidate> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/candidates`, { method: 'POST' });
    await requireOk(response, 'Could not load your recipe.');
    return readCandidate(response);
}

/** End a completed plan before its week is over. Ending it again changes nothing. */
export async function endPlan(getToken: GetToken, planId: string): Promise<void> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/end`, { method: 'POST' });
    await requireOk(response, 'Could not end your plan. Please try again.');
}

export type Decision = 'accept' | 'reject';

/** Accept or skip a recipe. Returns the next one, or null when it is not ready or the plan is complete. */
export async function decideCandidate(
    getToken: GetToken, planId: string, recipeId: string, decision: Decision,
): Promise<Candidate | null> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/candidates/${decision}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Without the ID, a retry could decide on a newer recipe the user has not seen.
        // A server that knows `review` waits for the user to lock the plan after the last recipe.
        body: JSON.stringify({ recipe_id: recipeId, ...(decision === 'accept' && { review: true }) }),
    });
    await requireOk(response, `Could not ${decision} this recipe. Please try again.`);
    // The decision is saved from here on, so an unreadable reply must not look like a failure.
    const next: unknown = await response.json().catch(() => null);
    // The server returns the accepted recipe itself when the next one is unavailable.
    return isCandidate(next) && next.status !== 'ACCEPTED' ? next : null;
}

/** Offer the last decided recipe again. Repeating this returns the same recipe. */
export function undoDecision(getToken: GetToken, planId: string, recipeId: string): Promise<Candidate> {
    return offerInstead(getToken, `${planUrl(planId)}/undo`, recipeId, 'Could not undo your last choice. Please try again.');
}

/** Offer another recipe for an accepted one's place. The plan keeps the old one until the user accepts another. */
export function requestReplacement(getToken: GetToken, planId: string, recipeId: string): Promise<Candidate> {
    return offerInstead(getToken, `${planUrl(planId)}/replacement`, recipeId, 'Could not find another recipe. Please try again.');
}

export async function cancelReplacement(getToken: GetToken, planId: string): Promise<void> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/replacement`, { method: 'DELETE' });
    await requireOk(response, 'Could not keep your recipe. Please try again.');
}

/** Finish a reviewed plan and make its grocery list. Locking it again changes nothing. */
export async function lockPlan(getToken: GetToken, planId: string): Promise<Plan> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/lock`, { method: 'POST' });
    await requireOk(response, 'Could not lock your plan. Please try again.');
    return readPlan(response);
}

/** Return a locked plan to review, without its grocery list. */
export async function unlockPlan(getToken: GetToken, planId: string): Promise<Plan> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/unlock`, { method: 'POST' });
    await requireOk(response, 'Could not unlock your plan. Please try again.');
    return readPlan(response);
}

/** Return the plan for a later week, locked or still being chosen, or null without one. */
export async function loadNextPlan(getToken: GetToken): Promise<Plan | null> {
    const url = apiUrl(`/plan_generations/next_plan_generation?today=${toCalendarDay(new Date())}`);
    const response = await authenticatedFetch(getToken, url);
    await requireOk(response, 'Could not load your next plan.');
    const plan: unknown = await response.json();
    return isPlan(plan) ? plan : null;
}

async function offerInstead(getToken: GetToken, url: string, recipeId: string, failureText: string): Promise<Candidate> {
    const response = await authenticatedFetch(getToken, url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipe_id: recipeId }),
    });
    await requireOk(response, failureText);
    return readCandidate(response);
}

async function readCandidate(response: Response): Promise<Candidate> {
    const candidate: unknown = await response.json();
    if (!isCandidate(candidate)) throw new Error('The server did not return a valid recipe.');
    return candidate;
}

async function readPlan(response: Response): Promise<Plan> {
    const plan: unknown = await response.json();
    if (!isPlan(plan)) throw new Error('The server did not return a valid meal plan.');
    return plan;
}

async function requireOk(response: Response, fallback: string): Promise<void> {
    if (response.ok) return;
    const { code, message, availableAt } = await readApiError(response, {
        fallback,
        serverError: 'The recipe service is temporarily unavailable. Please try again shortly.',
        byCode: PLAN_ERROR_MESSAGES,
    });
    const explanation = availableAt ? `${message} You can try again after ${describeMoment(availableAt)}.` : message;
    throw new PlanRequestError(explanation, response.status, code);
}
