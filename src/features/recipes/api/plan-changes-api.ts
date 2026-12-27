import { PlanRequestError } from '@/src/features/plan';
import { apiUrl, readApiError } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';
import { isRecipe, type Recipe } from '../types';

/** A change to a locked plan. The server first describes what it would do, and saves it once the user confirms. */
export type PlanChange = { kind: 'servings'; recipe_id: string; servings: number };

export type GroceryChange = {
    id: string;
    name: string;
    unit: string;
    before: number;
    after: number;
    /** The user bought this, but now needs more of it. */
    needs_more: boolean;
};

export type PlanChangePreview = {
    /** Names the plan the preview describes, so the server can refuse to change a newer one. */
    revision: string | null;
    recipes: { recipe_id: string; servings_after: number; servings_needed: number }[];
    groceries: GroceryChange[];
};

const FAILURE_TEXT = 'Could not work out this change. Please try again.';

/** Ask what a change would do. This saves nothing. */
export async function previewPlanChange(
    getToken: GetToken, planId: string, change: PlanChange, signal?: AbortSignal,
): Promise<PlanChangePreview> {
    const preview = await send(getToken, `${changesUrl(planId)}/preview`, change, FAILURE_TEXT, signal);
    if (!isPreview(preview)) throw new Error(FAILURE_TEXT);
    return preview;
}

/** Save the change that a preview described. Returns the changed recipes. */
export async function confirmPlanChange(
    getToken: GetToken, planId: string, change: PlanChange, revision: string | null,
): Promise<Recipe[]> {
    const failureText = 'Could not save this change. Please try again.';
    const recipes = await send(getToken, changesUrl(planId), { ...change, revision }, failureText);
    if (!Array.isArray(recipes) || !recipes.every(isRecipe)) throw new Error(failureText);
    return recipes;
}

const changesUrl = (planId: string) => apiUrl(`/plan_generations/${encodeURIComponent(planId)}/changes`);

async function send(getToken: GetToken, url: string, body: object, fallback: string, signal?: AbortSignal): Promise<unknown> {
    const response = await authenticatedFetch(getToken, url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
    });
    if (response.status === 401) throw new SessionExpiredError();
    if (response.ok) return response.json();
    const { code, message } = await readApiError(response, { fallback, serverError: fallback });
    throw new PlanRequestError(message, response.status, code);
}

function isPreview(value: unknown): value is PlanChangePreview {
    return isObject(value) && (value.revision === null || typeof value.revision === 'string')
        && Array.isArray(value.recipes) && value.recipes.every(item => isObject(item) && typeof item.recipe_id === 'string'
            && isNonnegativeNumber(item.servings_after) && isNonnegativeNumber(item.servings_needed))
        && Array.isArray(value.groceries) && value.groceries.every(item => isObject(item) && typeof item.id === 'string'
            && typeof item.name === 'string' && typeof item.unit === 'string' && isNonnegativeNumber(item.before)
            && isNonnegativeNumber(item.after) && typeof item.needs_more === 'boolean');
}
