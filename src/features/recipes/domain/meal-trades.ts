import type { CalendarDay } from '@/src/lib/calendar-day';
import type { MealOccurrence } from '../types';
import type { PlannedMeal } from './dated-week';

/**
 * The meals that can change places with this one. They come from the same cooking day, because a meal
 * cannot be eaten before it is cooked.
 */
export function findTrades(meal: PlannedMeal, week: PlannedMeal[], today: CalendarDay, isLogged: (meal: PlannedMeal) => boolean): PlannedMeal[] {
    const canMove = (item: PlannedMeal) => item.occurrence.day >= today && !isLogged(item);
    if (!canMove(meal)) return [];
    return week.filter(other => canMove(other) && other.recipe.recipe_id !== meal.recipe.recipe_id
        && other.occurrence.cooking_date === meal.occurrence.cooking_date);
}

/** Exchange the recipes of two meals. */
export function withTradedMeals(meals: MealOccurrence[], firstId: string, secondId: string): MealOccurrence[] {
    const recipeOf = (id: string) => meals.find(meal => meal.occurrence_id === id)?.recipe_id;
    const traded = new Map([[firstId, recipeOf(secondId)], [secondId, recipeOf(firstId)]]);
    return meals.map(meal => ({ ...meal, recipe_id: traded.get(meal.occurrence_id) ?? meal.recipe_id }));
}
