import { apiUrl } from '@/src/lib/api-client';
import { isCalendarDay, toCalendarDay } from '@/src/lib/calendar-day';
import type { GetToken } from '@/src/lib/authenticated-fetch';
import { isPlanComplete } from '../domain/is-plan-complete';
import type { Plan } from '../types';
import { loadActivePlanId } from './active-plan';
import { createPlan, loadPlan, PlanRequestError } from './plan-api';
import { getPlanIntent, replacePlanIntent, saveIntentPlan, type PlanRequirements } from './plan-creation-intent';

// Share the entire lookup/create operation across mounts, including slow saved-plan lookups.
const pendingPlans = new Map<string, Promise<Plan>>();

/** Resume the plan these requirements already created, or create it. Creates one plan however often it is called. */
export async function loadOrCreatePlan(getToken: GetToken, userId: string, requirements: PlanRequirements): Promise<Plan> {
    const baseUrl = apiUrl('/plan_generations');
    const savedIntent = await getPlanIntent(baseUrl, userId, requirements);
    const key = JSON.stringify([baseUrl, userId, savedIntent.key]);
    const existing = pendingPlans.get(key);
    if (existing) return existing;

    const pending = (async () => {
        let intent = savedIntent;
        const savedPlan = intent.planId ? await loadSavedPlan(getToken, intent.planId) : null;
        if (savedPlan) {
            if (!await isPlanOver(getToken, savedPlan)) return savedPlan;
            // Its key would return the finished plan again, so next week's plan needs a new one.
            intent = await replacePlanIntent(baseUrl, userId, intent.key, requirements);
        }
        const plan = await createPlan(getToken, requirements, intent.key);
        // Persist before releasing the shared promise, so later mounts resume it.
        await saveIntentPlan(baseUrl, userId, intent, plan.generation_id);
        return plan;
    })();
    pendingPlans.set(key, pending);
    const release = () => { pendingPlans.delete(key); };
    void pending.then(release, release);
    return pending;
}

/** Return null when the saved plan no longer exists. */
async function loadSavedPlan(getToken: GetToken, planId: string): Promise<Plan | null> {
    try {
        return await loadPlan(getToken, planId, 'Could not load your saved plan.');
    } catch (error) {
        if (error instanceof PlanRequestError && error.status === 404) return null;
        throw error;
    }
}

/** True once a completed plan's week has passed, or the user ended or replaced it. The server decides which. */
async function isPlanOver(getToken: GetToken, plan: Plan): Promise<boolean> {
    if (!isPlanComplete(plan)) return false;
    const activeId = await loadActivePlanId(getToken);
    // A finished plan for next week is not active yet while this week's still is.
    const isWaiting = activeId !== null && startsLater(plan);
    return activeId !== plan.generation_id && !isWaiting;
}

function startsLater(plan: Plan): boolean {
    const dates = plan.requirements?.cooking_dates;
    return Array.isArray(dates) && isCalendarDay(dates[0]) && dates[0] > toCalendarDay(new Date());
}
