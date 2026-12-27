import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';
import type { GroceryAmount } from './domain/grocery-quantity';

export type GroceryItem = GroceryAmount & {
    /** Stays the same when the plan is unlocked, changed and locked again. */
    id: string;
    /** The server's name for a part of the shop. See `group-by-aisle.ts`. */
    aisle: string;
    recipe_ids: string[];
    purchased: boolean;
};

export function isGroceryItem(value: unknown): value is GroceryItem {
    return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.unit === 'string'
        && isNonnegativeNumber(value.quantity) && typeof value.aisle === 'string' && typeof value.purchased === 'boolean'
        && Array.isArray(value.recipe_ids) && value.recipe_ids.every(id => typeof id === 'string');
}
