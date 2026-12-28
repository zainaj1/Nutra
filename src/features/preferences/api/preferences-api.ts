import { apiUrl } from '@/src/lib/api-client';
import { toCalendarDay } from '@/src/lib/calendar-day';
import { isObject } from '@/src/lib/type-guards';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isFoodPreferencesResponse, type FoodPreferences, type FoodPreferencesResponse } from '../types';

/** Return the user's food preferences. The lists are empty until they save some. */
export async function loadFoodPreferences(getToken: GetToken, signal?: AbortSignal): Promise<FoodPreferences> {
    const response = await authenticatedFetch(getToken, apiUrl('/preferences'), { signal });
    requireOk(response, 'Could not load your food preferences. Please try again.');
    const saved: unknown = await response.json();
    // Never guess: saving empty lists over real ones would remove someone's allergies.
    if (!isFoodPreferencesResponse(saved)) throw new Error('Could not read your food preferences. Please try again.');
    return {
        allergies: saved.allergies,
        diets: saved.diets,
        excludedIngredients: saved.excluded_ingredients,
        likedIngredients: saved.liked_ingredients,
        favouriteCuisines: saved.favourite_cuisines,
    };
}

/** Name the planned recipes that these preferences would rule out. Saves nothing. */
export async function loadConflictingRecipes(
    getToken: GetToken, { allergies, diets, excludedIngredients }: FoodPreferences
): Promise<string[]> {
    const url = apiUrl(`/plan_generations/restriction_conflicts?today=${toCalendarDay(new Date())}`);
    const response = await authenticatedFetch(getToken, url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allergies, diets, excluded_ingredients: excludedIngredients }),
    });
    const message = 'Could not check your planned meals. Please try again.';
    requireOk(response, message);
    const conflicts: unknown = await response.json();
    if (!Array.isArray(conflicts)) throw new Error(message);
    const names = conflicts.map(conflict => {
        // Skipping one that cannot be read would hide a meal the user should not eat.
        if (!isObject(conflict) || typeof conflict.recipe_name !== 'string') throw new Error(message);
        return conflict.recipe_name;
    });
    return [...new Set(names)];
}

/** Replace every food preference. */
export async function saveFoodPreferences(getToken: GetToken, preferences: FoodPreferences): Promise<void> {
    const body: FoodPreferencesResponse = {
        allergies: preferences.allergies,
        diets: preferences.diets,
        excluded_ingredients: preferences.excludedIngredients,
        liked_ingredients: preferences.likedIngredients,
        favourite_cuisines: preferences.favouriteCuisines,
    };
    const response = await authenticatedFetch(getToken, apiUrl('/preferences'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    requireOk(response, 'Could not save your food preferences. Please try again.');
}

function requireOk(response: Response, failureText: string): void {
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error(failureText);
}
