import { apiUrl } from '@/src/lib/api-client';
import type { GetToken } from '@/src/lib/authenticated-fetch';
import type { Plan } from '../types';
import { createPlan, loadPlan, PlanRequestError } from './plan-api';
import { getPlanIntent, saveIntentPlan, type PlanRequirements } from './plan-creation-intent';

// Share the entire lookup/create operation across mounts, including slow saved-plan lookups.
const pendingPlans = new Map<string, Promise<Plan>>();

/** Resume the plan these requirements already created, or create it. Creates one plan however often it is called. */
export async function loadOrCreatePlan(getToken: GetToken, userId: string, requirements: PlanRequirements): Promise<Plan> {
    const baseUrl = apiUrl('/plan_generations');
    const intent = await getPlanIntent(baseUrl, userId, requirements);
    const key = JSON.stringify([baseUrl, userId, intent.key]);
    const existing = pendingPlans.get(key);
    if (existing) return existing;

    const pending = (async () => {
        const savedPlan = intent.planId ? await loadSavedPlan(getToken, intent.planId) : null;
        if (savedPlan) return savedPlan;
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
