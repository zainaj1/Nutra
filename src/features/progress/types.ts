import { isMacros, type Macros } from '@/src/features/plan';
import { isCalendarDay, type CalendarDay } from '@/src/lib/calendar-day';
import { isObject } from '@/src/lib/type-guards';

/** One serving the user ate, with the nutrition the recipe had at that moment. */
export type MealLog = {
    generation_id: string;
    occurrence_id: string;
    day: CalendarDay;
    meal: string;
    recipe_name: string;
    nutrition: Macros;
};

/** A meal that can be logged. */
export type LoggableMeal = Pick<MealLog, 'generation_id' | 'occurrence_id' | 'day'>;

export function isMealLog(value: unknown): value is MealLog {
    return isObject(value) && typeof value.generation_id === 'string' && typeof value.occurrence_id === 'string'
        && isCalendarDay(value.day) && typeof value.meal === 'string' && typeof value.recipe_name === 'string'
        && isMacros(value.nutrition);
}
