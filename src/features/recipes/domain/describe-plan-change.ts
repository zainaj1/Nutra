import { formatDay } from '@/src/lib/calendar-day';
import type { DayChange, GroceryChange, IngredientSwap, PlanChangePreview } from '../api/plan-changes-api';
import type { MealOccurrence } from '../types';
import { formatNumber } from './format-recipe';

const COUNT_UNITS = ['count', 'pcs'];

/** "300 g", "1 pc" or "0.5 pcs" */
export function describeAmount(quantity: number, unit: string): string {
    if (!COUNT_UNITS.includes(unit)) return `${formatNumber(quantity)} ${unit}`;
    return `${formatNumber(quantity)} ${quantity === 1 ? 'pc' : 'pcs'}`;
}

/** "300 g → 450 g". An item that joins or leaves the list says so instead of showing 0. */
export function describeQuantityChange({ before, after, unit }: GroceryChange): string {
    if (before === 0) return `Added, ${describeAmount(after, unit)}`;
    if (after === 0) return 'Removed';
    return `${describeAmount(before, unit)} → ${describeAmount(after, unit)}`;
}

/** "0.5 pcs → 1 pc" */
export function describeSwapAmounts(swap: IngredientSwap): string {
    return `${describeAmount(swap.quantity_before, swap.unit_before)} → ${describeAmount(swap.quantity_after, swap.unit_after)}`;
}

/** Compare the servings with the ones the planned meals use. */
export function describePortions(servings: number, needed: number): string {
    const difference = Math.abs(servings - needed);
    const portions = `${difference} ${difference === 1 ? 'portion' : 'portions'}`;
    if (servings > needed) return `Your planned meals use ${needed}, so you will have ${portions} left over.`;
    if (servings < needed) return `Your planned meals use ${needed}, so you will be ${portions} short.`;
    return 'This is exactly what your planned meals use.';
}

/** "446 → 452 kcal per serving" */
export function describeCalories(before: number, after: number): string {
    const [from, to] = [Math.round(before), Math.round(after)];
    return from === to ? `${to} kcal per serving, no change` : `${from} → ${to} kcal per serving`;
}

/** What the change means for food the user already bought. */
export function describePurchases({ groceries }: PlanChangePreview): string[] {
    const namesOf = (items: GroceryChange[]) => items.map(item => item.name).join(', ');
    const tooLittle = namesOf(groceries.filter(item => item.needs_more));
    const unused = namesOf(groceries.filter(item => item.bought && item.after === 0));
    return [
        ...(tooLittle ? [`You already bought ${tooLittle}, but you will need more. It will return to your list.`] : []),
        ...(unused ? [`You already bought ${unused}. Your plan will no longer use it.`] : []),
    ];
}

/** "Monday lunch" */
export function describeDayMeal({ day, meal }: Pick<MealOccurrence, 'day' | 'meal'>): string {
    return `${formatDay(day, { weekday: 'long' })} ${meal}`;
}

/** "950 → 1,160 kcal" and "60 → 80 g protein", on two lines. */
export function describeDayTotals(change: DayChange): { name: string; totals: string } {
    return {
        name: formatDay(change.day, { weekday: 'long' }),
        totals: `${describeRounded(change.calories_before, change.calories_after)} kcal\n`
            + `${describeRounded(change.protein_before, change.protein_after)} g protein`,
    };
}

function describeRounded(before: number, after: number): string {
    const [from, to] = [before, after].map(value => Math.round(value).toLocaleString());
    return from === to ? to : `${from} → ${to}`;
}

export function describeTrade({ days }: PlanChangePreview): string[] {
    return [
        'Only these two meals change. Every recipe keeps its portions, so your grocery list stays the same.',
        ...(days.length === 1 ? ['Both meals are on one day, so its total stays the same.'] : []),
    ];
}
