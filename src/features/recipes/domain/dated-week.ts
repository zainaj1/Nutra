import { addDays, DAYS_IN_WEEK, isCalendarDay, weekFrom, type CalendarDay } from '@/src/lib/calendar-day';
import { isObject } from '@/src/lib/type-guards';
import type { MealOccurrence, Recipe } from '../types';

/** A meal of one day with the recipe to eat. */
export type PlannedMeal = { occurrence: MealOccurrence; recipe: Recipe };

/** The hour each meal is over. The app does not know when the user eats, so this only decides what "up next" shows. */
const MEAL_END_HOURS: Record<string, number> = { breakfast: 11, lunch: 15, dinner: 21 };
const END_OF_DAY = 24;

export function isMealOccurrence(value: unknown): value is MealOccurrence {
    return isObject(value) && typeof value.occurrence_id === 'string' && isCalendarDay(value.day)
        && typeof value.meal === 'string' && typeof value.recipe_id === 'string' && isCalendarDay(value.cooking_date);
}

/** The seven days a plan covers. Its meals arrive in order, and the first is on the first cooking day. */
export function planDays(meals: MealOccurrence[]): CalendarDay[] {
    return weekFrom(meals[0].day);
}

/** Whether every day of a dated plan has passed. A plan without dates never says so. */
export function isWeekOver(meals: MealOccurrence[], today: CalendarDay): boolean {
    return meals.length > 0 && today > addDays(meals[0].day, DAYS_IN_WEEK - 1);
}

export function mealsOn(day: CalendarDay, meals: MealOccurrence[], recipes: Recipe[]): PlannedMeal[] {
    return meals.filter(occurrence => occurrence.day === day).flatMap(occurrence => {
        const recipe = recipes.find(item => item.recipe_id === occurrence.recipe_id);
        return recipe ? [{ occurrence, recipe }] : [];
    });
}

/** The meal a recipe page is about: the one it was opened for or, from the recipe list, today's. */
export function findPageMeal(meals: MealOccurrence[], occurrenceId: string | undefined, today: CalendarDay): MealOccurrence | undefined {
    return meals.find(meal => meal.occurrence_id === occurrenceId) ?? meals.find(meal => meal.day === today);
}

/** The first of today's meals that is not over by this hour. */
export function findNextMeal(todaysMeals: PlannedMeal[], hour: number): PlannedMeal | undefined {
    return todaysMeals.find(({ occurrence }) => hour < (MEAL_END_HOURS[occurrence.meal] ?? END_OF_DAY));
}
