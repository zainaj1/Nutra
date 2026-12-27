import type { GroceryItem } from '../types';
import { groceryQuantity } from './grocery-quantity';

export const countToBuy = (items: GroceryItem[]) => items.filter(item => !item.purchased).length;

/** What is left of a list, for the link to it. */
export function describeToBuy(toBuy: number): string {
    if (toBuy === 0) return 'Everything is bought';
    return `${toBuy} ${toBuy === 1 ? 'item' : 'items'} to buy`;
}

/** "About 2 medium tomatoes · 2 recipes". Most items are for one recipe, which goes without saying. */
export function describeItem(item: GroceryItem): string {
    const { label } = groceryQuantity(item);
    return item.recipe_ids.length > 1 ? `${label} · ${item.recipe_ids.length} recipes` : label;
}
