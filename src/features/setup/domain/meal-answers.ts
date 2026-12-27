import { MEAL_OPTIONS } from './meal-options';
import { MEALS_PER_DAY_LIMITS, PEOPLE_LIMITS } from './setup-limits';

/** `meals` are the ones Nutra plans; `mealsPerDay` counts every meal eaten. */
export type MealAnswers = { people: number; meals: string[]; mealsPerDay: number };

export function isMealAnswers(value: Record<string, unknown>): value is MealAnswers {
    return Array.isArray(value.meals) && value.meals.every(meal => MEAL_OPTIONS.some(option => option.name === meal))
        && isWithin(value.people, PEOPLE_LIMITS) && isWithin(value.mealsPerDay, MEALS_PER_DAY_LIMITS);
}

export function describeMealAnswers({ people, mealsPerDay }: MealAnswers): string {
    return `${mealsPerDay} ${mealsPerDay === 1 ? 'meal' : 'meals'} per day · ${people} ${people === 1 ? 'person' : 'people'}`;
}

function isWithin(value: unknown, { min, max }: { min: number; max: number }): boolean {
    return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}
