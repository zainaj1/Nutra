import type { GroceryItem } from '../types';
import { describeAmount } from './food-at-home';
import { formatQuantity, groceryQuantity } from './grocery-quantity';

/** What is left to buy after food at home. */
const amountToBuy = ({ quantity, at_home: atHome = 0 }: GroceryItem) => Math.max(0, quantity - atHome);

/** Whether food at home is enough, so there is nothing to buy. */
export const isCovered = (item: GroceryItem) => Boolean(item.at_home) && amountToBuy(item) === 0;

export const needsBuying = (item: GroceryItem) => !item.purchased && !isCovered(item);

export const countToBuy = (items: GroceryItem[]) => items.filter(needsBuying).length;

/** What is left of a list, for the link to it. */
export function describeToBuy(toBuy: number): string {
    if (toBuy === 0) return 'Nothing left to buy';
    return `${toBuy} ${toBuy === 1 ? 'item' : 'items'} to buy`;
}

/** The number to start from when the user says how much they bought. */
export const describeToBuyAmount = (item: GroceryItem) => formatQuantity(amountToBuy(item));

/** "About 2 medium tomatoes · 100 g at home · 2 recipes". Most items are for one recipe, which goes without saying. */
export function describeItem(item: GroceryItem): string {
    const recipes = item.recipe_ids.length > 1 ? [`${item.recipe_ids.length} recipes`] : [];
    if (isCovered(item)) return ['At home', groceryQuantity(item).label, ...recipes].join(' · ');
    const atHome = item.at_home ? [`${describeAmount(item.at_home, item.unit)} at home`] : [];
    return [groceryQuantity({ ...item, quantity: amountToBuy(item) }).label, ...atHome, ...recipes].join(' · ');
}
