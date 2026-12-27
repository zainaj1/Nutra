import { apiUrl, readApiError } from '@/src/lib/api-client';
import { authenticatedFetch, type GetToken } from '@/src/lib/authenticated-fetch';
import { PLAN_ERROR_MESSAGES } from '../domain/plan-error-messages';
import { isCandidate, isPlan, type Candidate, type Plan } from '../types';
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
    const candidate: unknown = await response.json();
    if (!isCandidate(candidate)) throw new Error('The server did not return a valid recipe.');
    return candidate;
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
        // Without this, a retry could decide on a newer recipe the user has not seen.
        body: JSON.stringify({ recipe_id: recipeId }),
    });
    await requireOk(response, `Could not ${decision} this recipe. Please try again.`);
    // The decision is saved from here on, so an unreadable reply must not look like a failure.
    const next: unknown = await response.json().catch(() => null);
    // The server returns the accepted recipe itself when the next one is unavailable.
    return isCandidate(next) && next.status !== 'ACCEPTED' ? next : null;
}

async function readPlan(response: Response): Promise<Plan> {
    const plan: unknown = await response.json();
    if (!isPlan(plan)) throw new Error('The server did not return a valid meal plan.');
    return plan;
}

async function requireOk(response: Response, fallback: string): Promise<void> {
    if (response.ok) return;
    const { code, message } = await readApiError(response, {
        fallback,
        serverError: 'The recipe service is temporarily unavailable. Please try again shortly.',
        byCode: PLAN_ERROR_MESSAGES,
    });
    throw new PlanRequestError(message, response.status, code);
}
