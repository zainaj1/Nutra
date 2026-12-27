import { isCalendarDay, type CalendarDay } from '@/src/lib/calendar-day';
import { fileStorage } from '@/src/lib/file-storage';
import { isObject } from '@/src/lib/type-guards';
import { isMealAnswers, type MealAnswers } from '../domain/meal-answers';

/** The answers of an unfinished "Make room for good food" page. */
export type PrepDraft = MealAnswers & { cookingDates: CalendarDay[] };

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
    return isObject(value) && Array.isArray(value.cookingDates) && value.cookingDates.every(isCalendarDay) && isMealAnswers(value);
}
