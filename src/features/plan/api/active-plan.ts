import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { toCalendarDay } from '@/src/lib/calendar-day';
import { isObject } from '@/src/lib/type-guards';
import { parsePlanId } from '../domain/plan-id';

export type ActivePlan = {
    id: string;
    /** True while recipes are still being chosen: there is no plan for this week yet. */
    isUnfinished: boolean;
    /** Every recipe is chosen, and the plan only needs to be locked. */
    isInReview?: true;
};

/** Return this week's plan or, without one, the plan the user was still choosing. Null when they have neither. */
export async function loadActivePlan(getToken: GetToken, signal?: AbortSignal): Promise<ActivePlan | null> {
    // The server cannot know which day it is where the user is.
    const today = toCalendarDay(new Date());
    const response = await authenticatedFetch(getToken, apiUrl(`/plan_generations/active_plan_generation?today=${today}`), { signal });
    if (response.status === 401) throw new SessionExpiredError();
    // This endpoint uses 404 to mean the user has no active plan.
    if (response.status === 404 || response.status === 204) return null;
    if (!response.ok) throw new Error('Could not load your meal plan. Please try again.');
    const plan: unknown = await response.json();
    const id = isObject(plan) ? parsePlanId(plan.generation_id) : null;
    if (!id || !isObject(plan)) return null;
    if (plan.status === 'IN_REVIEW') return { id, isUnfinished: true, isInReview: true };
    return { id, isUnfinished: plan.status === 'IN_PROGRESS' };
}

export async function loadActivePlanId(getToken: GetToken, signal?: AbortSignal): Promise<string | null> {
    return (await loadActivePlan(getToken, signal))?.id ?? null;
}
