import { PlanRequestError } from '@/src/features/plan';
import { apiUrl, readApiError } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isCalendarDay, type CalendarDay } from '@/src/lib/calendar-day';
import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';
import { isRecipe, type MealOccurrence, type Recipe } from '../types';

/** Lets two meals, named by their occurrence IDs, change places. */
export type TradeChange = { kind: 'trade'; first: string; second: string };

/** A change to a locked plan. The server first describes what it would do, and saves it once the user confirms. */
export type PlanChange =
    | { kind: 'servings'; recipe_id: string; servings: number }
    /** Replaces the ingredient in every recipe that uses it. */
    | { kind: 'substitute'; ingredient: string; substitute: string }
    | TradeChange;

export type IngredientSwap = {
    name_before: string;
    quantity_before: number;
    unit_before: string;
    name_after: string;
    quantity_after: number;
    unit_after: string;
};

/** `is_original` marks what the recipes were written with. Amounts are for the whole plan. */
export type SubstituteOption = IngredientSwap & { is_original: boolean };

export type IngredientSubstitutes = { ingredient: string; options: SubstituteOption[] };

export type RecipeChange = {
    recipe_id: string;
    name: string;
    servings_after: number;
    servings_needed: number;
    calories_before: number;
    calories_after: number;
    swaps: IngredientSwap[];
};

export type GroceryChange = {
    id: string;
    name: string;
    unit: string;
    before: number;
    after: number;
    bought: boolean;
    /** The user bought this, but now needs more of it. */
    needs_more: boolean;
};

export type MealChange = Pick<MealOccurrence, 'occurrence_id' | 'day' | 'meal'> & { name_before: string; name_after: string };

/** What one person eats from the plan on a day. */
export type DayChange = {
    day: CalendarDay;
    calories_before: number;
    calories_after: number;
    protein_before: number;
    protein_after: number;
};

export type PlanChangePreview = {
    /** Names the plan the preview describes, so the server can refuse to change a newer one. */
    revision: string | null;
    recipes: RecipeChange[];
    groceries: GroceryChange[];
    /** Both are empty unless meals change places. */
    meals: MealChange[];
    days: DayChange[];
};

const FAILURE_TEXT = 'Could not work out this change. Please try again.';

/** List what can replace each ingredient of a locked plan, without the foods the user avoids. */
export async function loadSubstitutes(getToken: GetToken, planId: string, signal?: AbortSignal): Promise<IngredientSubstitutes[]> {
    const url = apiUrl(`/plan_generations/${encodeURIComponent(planId)}/substitutes`);
    const response = await authenticatedFetch(getToken, url, { signal });
    if (response.status === 401) throw new SessionExpiredError();
    const substitutes: unknown = response.ok ? await response.json() : null;
    if (!Array.isArray(substitutes) || !substitutes.every(isIngredientSubstitutes)) {
        throw new Error('Could not load the substitutes. Please try again.');
    }
    return substitutes;
}

/** Ask what a change would do. This saves nothing. */
export async function previewPlanChange(
    getToken: GetToken, planId: string, change: PlanChange, signal?: AbortSignal,
): Promise<PlanChangePreview> {
    const preview = await send(getToken, `${changesUrl(planId)}/preview`, change, FAILURE_TEXT, signal);
    if (!isPreview(preview)) throw new Error(FAILURE_TEXT);
    return preview;
}

/** Save the change that a preview described. Returns the changed recipes, which are none when meals change places. */
export async function confirmPlanChange(
    getToken: GetToken, planId: string, change: PlanChange, revision: string | null,
): Promise<Recipe[]> {
    const failureText = 'Could not save this change. Please try again.';
    const recipes = await send(getToken, changesUrl(planId), { change, revision }, failureText);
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
        && Array.isArray(value.recipes) && value.recipes.every(isRecipeChange)
        && Array.isArray(value.meals) && value.meals.every(isMealChange) && Array.isArray(value.days) && value.days.every(isDayChange)
        && Array.isArray(value.groceries) && value.groceries.every(item => isObject(item) && typeof item.id === 'string'
            && typeof item.name === 'string' && typeof item.unit === 'string' && isNonnegativeNumber(item.before)
            && isNonnegativeNumber(item.after) && typeof item.bought === 'boolean' && typeof item.needs_more === 'boolean');
}

function isMealChange(value: unknown): value is MealChange {
    return isObject(value) && isCalendarDay(value.day)
        && [value.occurrence_id, value.meal, value.name_before, value.name_after].every(text => typeof text === 'string');
}

function isDayChange(value: unknown): value is DayChange {
    return isObject(value) && isCalendarDay(value.day)
        && [value.calories_before, value.calories_after, value.protein_before, value.protein_after].every(isNonnegativeNumber);
}

function isRecipeChange(value: unknown): value is RecipeChange {
    return isObject(value) && typeof value.recipe_id === 'string' && typeof value.name === 'string'
        && [value.servings_after, value.servings_needed, value.calories_before, value.calories_after].every(isNonnegativeNumber)
        && Array.isArray(value.swaps) && value.swaps.every(isIngredientSwap);
}

function isIngredientSubstitutes(value: unknown): value is IngredientSubstitutes {
    return isObject(value) && typeof value.ingredient === 'string' && Array.isArray(value.options)
        && value.options.every(option => isIngredientSwap(option) && 'is_original' in option && typeof option.is_original === 'boolean');
}

function isIngredientSwap(value: unknown): value is IngredientSwap {
    return isObject(value) && isNonnegativeNumber(value.quantity_before) && isNonnegativeNumber(value.quantity_after)
        && [value.name_before, value.unit_before, value.name_after, value.unit_after].every(text => typeof text === 'string');
}
