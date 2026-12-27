import { loadActivePlan, parsePlanId } from '@/src/features/plan';
import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isRecipe, type HomeRecipes } from '../types';

/** Load the recipes of a plan, or of the user's active plan when no ID is given. */
export async function loadHomeRecipes(getToken: GetToken, requestedPlanId?: string): Promise<HomeRecipes> {
    const notSetup: HomeRecipes = { planSetup: false, recipes: [], generationId: null };
    let generationId = parsePlanId(requestedPlanId);
    if (!generationId) {
        const activePlan = await loadActivePlan(getToken);
        if (!activePlan) return notSetup;
        if (activePlan.isUnfinished) return { ...notSetup, unfinishedPlanId: activePlan.id };
        generationId = activePlan.id;
    }

    const response = await authenticatedFetch(getToken,
        apiUrl(`/plan_generations/${encodeURIComponent(generationId)}/recipies`));
    if (response.status === 404) {
        const error = await response.json().catch(() => null);
        // The plan may have been removed between active-plan lookup and recipe fetch.
        if ((error?.detail ?? error?.reason) === 'Plan generation not found') return notSetup;
    }
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not load your recipes. Please try again.');
    const data: unknown = response.status === 204 ? null : await response.json();
    if (data === null) return notSetup;
    if (!Array.isArray(data) || !data.every(isRecipe)) {
        throw new Error('The recipe service returned an unexpected response. Please try again.');
    }
    if (data.length === 0) return notSetup;
    return { planSetup: true, recipes: data, generationId };
}
