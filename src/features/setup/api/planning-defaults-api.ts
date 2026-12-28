import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isObject } from '@/src/lib/type-guards';
import { isMealAnswers, type MealAnswers } from '../domain/meal-answers';

/** The answers a new plan starts with, or null when the user has saved none. */
export async function loadPlanningDefaults(getToken: GetToken): Promise<MealAnswers | null> {
    const response = await authenticatedFetch(getToken, apiUrl('/planning_defaults'));
    requireOk(response, 'Could not load your planning defaults. Please try again.');
    const saved: unknown = await response.json();
    if (saved === null) return null;
    const answers = isObject(saved)
        ? { people: saved.number_of_people, meals: saved.meals, mealsPerDay: saved.meals_per_day }
        : {};
    if (!isMealAnswers(answers)) throw new Error('Could not read your planning defaults. Please try again.');
    return answers;
}

export async function savePlanningDefaults(getToken: GetToken, { people, meals, mealsPerDay }: MealAnswers): Promise<void> {
    const response = await authenticatedFetch(getToken, apiUrl('/planning_defaults'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number_of_people: people, meals_per_day: mealsPerDay, meals }),
    });
    requireOk(response, 'Could not save your planning defaults. Please try again.');
}

function requireOk(response: Response, message: string): void {
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error(message);
}
