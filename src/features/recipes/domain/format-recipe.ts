import type { PersonalRecipe, Recipe } from '../types';

export const formatNumber = (value: number) => Number(value.toFixed(1)).toLocaleString();

/** Turn a backend meal slot such as "late_night-snack" into words. */
export function mealLabel(slot: string): string {
    const words = slot.replace(/[_-]/g, ' ');
    return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/** A no-break space keeps the number and its unit on one line. */
export function describeTimeAndCalories({ cookingDetails, nutritionPerServing }: Recipe): string {
    const { calories } = nutritionPerServing;
    return calories == null ? cookingDetails.cookTime : `${cookingDetails.cookTime} · ${Math.round(calories)}\u00a0kcal`;
}

/** "Lunch · 25 min · 446 kcal". A recipe's own slot also names its cooking batch, as in "lunch_1". */
export function describeMeal(recipe: Recipe, meal: string = recipe.meal_slot): string {
    return `${mealLabel(meal)} · ${describeTimeAndCalories(recipe)}`;
}

/** "Serves 2 · 1 ingredient" */
export function describePersonalRecipe({ servings, ingredients }: PersonalRecipe): string {
    return `Serves ${servings} · ${ingredients.length} ${ingredients.length === 1 ? 'ingredient' : 'ingredients'}`;
}
