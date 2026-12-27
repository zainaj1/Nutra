import type { Macros } from '@/src/features/plan';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { caloriesIn } from '@/src/lib/energy';
import type { MealLog } from '../types';

export type Nutrition = Macros & { calories: number };

export function withCalories(macros: Macros): Nutrition {
    return { ...macros, calories: macros.calories ?? caloriesIn(macros) };
}

export function logsOn(day: CalendarDay, logs: readonly MealLog[]): MealLog[] {
    return logs.filter(log => log.day === day);
}

/** Everything logged on a day, or null when nothing was. That is unknown intake, not zero. */
export function totalFor(day: CalendarDay, logs: readonly MealLog[]): Nutrition | null {
    const eaten = logsOn(day, logs).map(log => withCalories(log.nutrition));
    if (eaten.length === 0) return null;
    const sum = (nutrient: keyof Nutrition) => eaten.reduce((total, item) => total + (item[nutrient] ?? 0), 0);
    return { calories: sum('calories'), protein: sum('protein'), carbohydrates: sum('carbohydrates'), fat: sum('fat') };
}

/** How full to draw a bar, from 0 to 1. A total above its target still fills it only once. */
export function shareOf(target: number | undefined, amount: number | undefined): number {
    if (!target || !amount) return 0;
    return Math.min(1, amount / target);
}

export const formatAmount = (value: number) => Math.round(value).toLocaleString('en-US');
