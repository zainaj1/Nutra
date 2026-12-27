import type { Macros } from '@/src/features/plan';
import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';
import { withCalories, type Nutrition } from '../domain/daily-totals';

/** Load the user's daily targets, or null when they plan without any. */
export async function loadDailyTargets(getToken: GetToken): Promise<Nutrition | null> {
    const response = await authenticatedFetch(getToken, apiUrl('/user_macros'));
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not load your targets. Please try again.');
    const body: unknown = await response.json();
    if (isObject(body) && Object.keys(body).length === 0) return null;
    // These spellings match the API contract.
    if (isObject(body) && isNonnegativeNumber(body.protien) && isNonnegativeNumber(body.fats) && isNonnegativeNumber(body.carbs)) {
        const targets: Macros = { protein: body.protien, fat: body.fats, carbohydrates: body.carbs };
        return withCalories(targets);
    }
    throw new Error('Could not read your targets. Please try again.');
}
