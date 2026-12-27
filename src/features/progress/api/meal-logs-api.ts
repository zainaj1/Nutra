import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { isMealLog, type LoggableMeal, type MealLog } from '../types';

const logUrl = ({ generation_id: planId, occurrence_id: occurrenceId }: LoggableMeal) =>
    apiUrl(`/plan_generations/${encodeURIComponent(planId)}/occurrences/${encodeURIComponent(occurrenceId)}/log`);

/** Load the meals logged from the first day to the last, both included. */
export async function loadMealLogs(getToken: GetToken, firstDay: CalendarDay, lastDay: CalendarDay): Promise<MealLog[]> {
    const response = await authenticatedFetch(getToken, apiUrl(`/meal_logs?start=${firstDay}&end=${lastDay}`));
    requireOk(response, 'Could not load your logged meals. Please try again.');
    const logs: unknown = await response.json();
    if (!Array.isArray(logs) || !logs.every(isMealLog)) throw new Error('Could not read your logged meals. Please try again.');
    return logs;
}

/** Log one serving as eaten. Logging the same meal again returns the first log. */
export async function saveMealLog(getToken: GetToken, meal: LoggableMeal): Promise<MealLog> {
    const response = await authenticatedFetch(getToken, logUrl(meal), { method: 'PUT' });
    if (response.status === 404) throw new Error('This meal is no longer in your plan.');
    requireOk(response, 'Could not log this meal. Please try again.');
    const log: unknown = await response.json();
    if (!isMealLog(log)) throw new Error('Could not confirm this log. Please try again.');
    return log;
}

export async function deleteMealLog(getToken: GetToken, meal: LoggableMeal): Promise<void> {
    const response = await authenticatedFetch(getToken, logUrl(meal), { method: 'DELETE' });
    requireOk(response, 'Could not undo this log. Please try again.');
}

function requireOk(response: Response, message: string): void {
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error(message);
}
