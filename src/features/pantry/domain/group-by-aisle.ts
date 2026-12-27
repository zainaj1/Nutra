import type { GroceryItem } from '../types';
import { needsBuying } from './describe-groceries';

export type GroceryFilter = 'all' | 'to-buy' | 'bought';
export type AisleGroup = { title: string; items: GroceryItem[] };

/** In the order of a walk through a shop. */
const AISLE_TITLES = new Map([
    ['produce', 'Produce'], ['bakery', 'Bakery'], ['protein', 'Protein'], ['dairy', 'Dairy and eggs'], ['pantry', 'Pantry'], ['frozen', 'Frozen'],
]);
/** For foods the server could not place, and for aisles that a newer server may add. */
const OTHER_TITLE = 'Other';

export function filterGroceries(items: GroceryItem[], filter: GroceryFilter): GroceryItem[] {
    // Food that is at home already is neither, so only the full list shows it.
    if (filter === 'to-buy') return items.filter(needsBuying);
    return filter === 'bought' ? items.filter(item => item.purchased) : items;
}

export function groupByAisle(items: GroceryItem[]): AisleGroup[] {
    return [...AISLE_TITLES.values(), OTHER_TITLE]
        .map(title => ({ title, items: items.filter(item => (AISLE_TITLES.get(item.aisle) ?? OTHER_TITLE) === title) }))
        .filter(group => group.items.length > 0);
}
