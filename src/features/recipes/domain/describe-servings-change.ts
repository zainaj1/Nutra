import type { GroceryChange, PlanChangePreview } from '../api/plan-changes-api';
import { formatNumber } from './format-recipe';

/** "300 g → 450 g" */
export function describeQuantityChange({ before, after, unit }: GroceryChange): string {
    return `${formatNumber(before)} ${unit} → ${formatNumber(after)} ${unit}`;
}

/** Compare the servings with the ones the planned meals use. */
export function describePortions(servings: number, needed: number): string {
    const difference = Math.abs(servings - needed);
    const portions = `${difference} ${difference === 1 ? 'portion' : 'portions'}`;
    if (servings > needed) return `Your planned meals use ${needed}, so you will have ${portions} left over.`;
    if (servings < needed) return `Your planned meals use ${needed}, so you will be ${portions} short.`;
    return 'This is exactly what your planned meals use.';
}

/** Which bought items are no longer enough, or null when all still are. */
export function describeShortages({ groceries }: PlanChangePreview): string | null {
    const names = groceries.filter(item => item.needs_more).map(item => item.name);
    if (names.length === 0) return null;
    return `You already bought ${names.join(', ')}, but you will need more. It will return to your list.`;
}
