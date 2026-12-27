import { isCalendarDay, type CalendarDay } from '@/src/lib/calendar-day';
import { fileStorage } from '@/src/lib/file-storage';
import { isObject } from '@/src/lib/type-guards';
import { MEAL_OPTIONS } from '../domain/meal-options';
import { MEALS_PER_DAY_LIMITS, PEOPLE_LIMITS } from '../domain/setup-limits';

/** The answers of an unfinished "Make room for good food" page. */
export type PrepDraft = { cookingDates: CalendarDay[]; meals: string[]; people: number; mealsPerDay: number };

const draftFile = (userId: string) => `prep-draft-${encodeURIComponent(userId)}.json`;

/** Return the saved answers, or null without any that can be used. */
export async function loadPrepDraft(userId: string): Promise<PrepDraft | null> {
    try {
        const draft: unknown = JSON.parse(await fileStorage.read(draftFile(userId)) ?? 'null');
        return isPrepDraft(draft) ? draft : null;
    } catch {
        // The user can answer again, so a draft that cannot be read is not worth an error.
        return null;
    }
}

export async function savePrepDraft(userId: string, draft: PrepDraft): Promise<void> {
    await write(userId, JSON.stringify(draft));
}

/** Forget the answers once their plan is locked. */
export async function clearPrepDraft(userId: string): Promise<void> {
    await write(userId, '{}');
}

/** The form still works when its answers cannot be saved. */
async function write(userId: string, contents: string): Promise<void> {
    await fileStorage.write(draftFile(userId), contents).catch(() => undefined);
}

function isPrepDraft(value: unknown): value is PrepDraft {
    return isObject(value) && Array.isArray(value.cookingDates) && value.cookingDates.every(isCalendarDay)
        && Array.isArray(value.meals) && value.meals.every(meal => MEAL_OPTIONS.some(option => option.name === meal))
        && isWithin(value.people, PEOPLE_LIMITS) && isWithin(value.mealsPerDay, MEALS_PER_DAY_LIMITS);
}

function isWithin(value: unknown, { min, max }: { min: number; max: number }): boolean {
    return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}
