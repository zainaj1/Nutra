import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isObject } from '@/src/lib/type-guards';
import { parsePlanId } from '../domain/plan-id';

/** Return the ID of the signed-in user's current plan, or null when they have none. */
export async function loadActivePlanId(getToken: GetToken, signal?: AbortSignal): Promise<string | null> {
    const response = await authenticatedFetch(getToken, apiUrl('/plan_generations/active_plan_generation'), { signal });
    if (response.status === 401) throw new SessionExpiredError();
    // This endpoint uses 404 to mean the user has no active plan.
    if (response.status === 404 || response.status === 204) return null;
    if (!response.ok) throw new Error('Could not load your meal plan. Please reload the app to try again.');
    const plan: unknown = await response.json();
    return isObject(plan) ? parsePlanId(plan.generation_id) : null;
}
