import { apiUrl } from './api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from './authenticated-fetch';
import { caloriesIn } from './energy';
import { isNonnegativeNumber, isObject } from './type-guards';

export type DailyTargets = { calories: number; protein: number; carbohydrates: number; fat: number };

/** Load the user's daily targets, or null when they plan without any or have not chosen yet. */
export async function loadDailyTargets(getToken: GetToken): Promise<DailyTargets | null> {
    const response = await authenticatedFetch(getToken, apiUrl('/user_macros'));
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not load your targets. Please try again.');
    const body: unknown = await response.json();
    if (isObject(body) && Object.keys(body).length === 0) return null;
    // These spellings match the API contract.
    if (isObject(body) && isNonnegativeNumber(body.protien) && isNonnegativeNumber(body.fats) && isNonnegativeNumber(body.carbs)) {
        const grams = { protein: body.protien, carbohydrates: body.carbs, fat: body.fats };
        return { ...grams, calories: caloriesIn(grams) };
    }
    throw new Error('Could not read your targets. Please try again.');
}
