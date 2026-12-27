import { ingredientKey, type MealOccurrence, type Recipe } from '@/src/features/recipes';
import { daysBetween, type CalendarDay } from '@/src/lib/calendar-day';
import type { GroceryItem, StockItem } from '../types';
import { formatQuantity } from './grocery-quantity';

/** Food with this many days left or fewer is worth a reminder. */
const USE_SOON_DAYS = 3;
const COUNT_UNIT = 'count';

/** The food at home that can stand in for a grocery. */
export function stockOf(item: Pick<GroceryItem, 'name' | 'unit'>, stock: StockItem[]): StockItem[] {
    return stock.filter(food => ingredientKey(food.name) === ingredientKey(item.name) && food.unit === item.unit);
}

/** "400 g" or "2 pcs" */
export function describeAmount(quantity: number, unit: string): string {
    if (unit !== COUNT_UNIT) return `${formatQuantity(quantity)} ${unit}`;
    return `${formatQuantity(quantity)} ${quantity === 1 ? 'pc' : 'pcs'}`;
}

export const isPastDate = ({ use_by: useBy }: StockItem, today: CalendarDay) => useBy !== null && useBy < today;

/** "1 day left". Food without a date says so, because the app never guesses one. */
export function describeFreshness({ use_by: useBy }: StockItem, today: CalendarDay): string {
    if (useBy === null) return 'No date';
    const daysLeft = daysBetween(today, useBy);
    if (daysLeft < 0) return 'Past its date';
    if (daysLeft === 0) return 'Use today';
    return `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;
}

/** Food whose date is near or has passed, the most urgent first. */
export function findUseSoon(stock: StockItem[], today: CalendarDay): StockItem[] {
    const daysLeft = (food: StockItem) => food.use_by === null ? Infinity : daysBetween(today, food.use_by);
    return stock.filter(food => daysLeft(food) <= USE_SOON_DAYS).sort((first, second) => daysLeft(first) - daysLeft(second));
}

/** "Cucumber · 1 day left" or "3 foods to check" */
export function describeUseSoon(foods: StockItem[], today: CalendarDay): string {
    return foods.length === 1 ? `${foods[0].name} · ${describeFreshness(foods[0], today)}` : `${foods.length} foods to check`;
}

/** The recipes still to cook that use a food while it is good. A plan without dates does not say when it cooks. */
export function recipesUsing(food: StockItem, recipes: Recipe[], meals: MealOccurrence[], today: CalendarDay): Recipe[] {
    if (isPastDate(food, today)) return [];
    const isInTime = (recipe: Recipe) => meals.length === 0 || meals.some(meal => meal.recipe_id === recipe.recipe_id
        && meal.cooking_date >= today && (food.use_by === null || meal.cooking_date <= food.use_by));
    return recipes.filter(recipe => isInTime(recipe)
        && recipe.ingridents.some(({ name }) => ingredientKey(name) === ingredientKey(food.name)));
}

const MAX_AMOUNT = 1_000_000;

/** Read a typed amount, with a point or a comma. Null if it is not one the server accepts. */
export function parseAmount(text: string): number | null {
    const amount = Number(text.trim().replace(',', '.'));
    return amount > 0 && amount <= MAX_AMOUNT ? amount : null;
}
