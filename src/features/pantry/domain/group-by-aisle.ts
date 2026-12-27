import type { GroceryItem } from '../types';

export type GroceryFilter = 'all' | 'to-buy' | 'bought';
export type AisleGroup = { title: string; items: GroceryItem[] };

/** In the order of a walk through a shop. */
const AISLE_TITLES = new Map([
    ['produce', 'Produce'], ['bakery', 'Bakery'], ['protein', 'Protein'], ['dairy', 'Dairy and eggs'], ['pantry', 'Pantry'], ['frozen', 'Frozen'],
]);
/** For foods the server could not place, and for aisles that a newer server may add. */
const OTHER_TITLE = 'Other';

export function filterGroceries(items: GroceryItem[], filter: GroceryFilter): GroceryItem[] {
    return filter === 'all' ? items : items.filter(item => item.purchased === (filter === 'bought'));
}

export function groupByAisle(items: GroceryItem[]): AisleGroup[] {
    return [...AISLE_TITLES.values(), OTHER_TITLE]
        .map(title => ({ title, items: items.filter(item => (AISLE_TITLES.get(item.aisle) ?? OTHER_TITLE) === title) }))
        .filter(group => group.items.length > 0);
}
