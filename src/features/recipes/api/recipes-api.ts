import { loadActivePlan, parsePlanId } from '@/src/features/plan';
import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { toCalendarDay } from '@/src/lib/calendar-day';
import { isMealOccurrence, isWeekOver } from '../domain/dated-week';
import { isRecipe, type HomeRecipes, type MealOccurrence, type Recipe } from '../types';

/** A new object each time: recipe-sync notices an update because it is another object. */
const noPlan = (): HomeRecipes => ({ planSetup: false, recipes: [], meals: [], generationId: null });

/** Load the requested plan while its week lasts and, after that or without one, the user's active plan. */
export async function loadHomeRecipes(getToken: GetToken, requestedPlanId?: string): Promise<HomeRecipes> {
    const planId = parsePlanId(requestedPlanId);
    if (planId) {
        const requested = await loadPlanRecipes(getToken, planId);
        if (!isWeekOver(requested.meals, toCalendarDay(new Date()))) return requested;
    }
    const activePlan = await loadActivePlan(getToken);
    if (!activePlan) return noPlan();
    if (activePlan.isInReview) return { ...noPlan(), unfinishedPlanId: activePlan.id, isUnfinishedPlanInReview: true };
    if (activePlan.isUnfinished) return { ...noPlan(), unfinishedPlanId: activePlan.id };
    return loadPlanRecipes(getToken, activePlan.id);
}

/** Load a plan's accepted recipes and the days they are eaten. */
export async function loadPlanRecipes(getToken: GetToken, planId: string): Promise<HomeRecipes> {
    const [recipes, meals] = await Promise.all([loadRecipes(getToken, planId), loadMeals(getToken, planId)]);
    return recipes.length > 0 ? { planSetup: true, recipes, meals, generationId: planId } : noPlan();
}

const planUrl = (planId: string) => apiUrl(`/plan_generations/${encodeURIComponent(planId)}`);

async function loadRecipes(getToken: GetToken, planId: string): Promise<Recipe[]> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/recipies`);
    if (response.status === 404) {
        const error = await response.json().catch(() => null);
        // The plan may have been removed between active-plan lookup and recipe fetch.
        if ((error?.detail ?? error?.reason) === 'Plan generation not found') return [];
    }
    return readList(response, isRecipe);
}

async function loadMeals(getToken: GetToken, planId: string): Promise<MealOccurrence[]> {
    const response = await authenticatedFetch(getToken, `${planUrl(planId)}/occurrences`);
    // The plan was removed, or the server is older than dated plans. The recipes decide what to show.
    if (response.status === 404) return [];
    return readList(response, isMealOccurrence);
}

async function readList<Item>(response: Response, isItem: (value: unknown) => value is Item): Promise<Item[]> {
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not load your recipes. Please try again.');
    const data: unknown = response.status === 204 ? null : await response.json();
    if (data === null) return [];
    if (!Array.isArray(data) || !data.every(isItem)) {
        throw new Error('The recipe service returned an unexpected response. Please try again.');
    }
    return data;
}
