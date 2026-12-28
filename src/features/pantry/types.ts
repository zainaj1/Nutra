import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';
import { isCalendarDay, type CalendarDay } from '@/src/lib/calendar-day';
import type { GroceryAmount } from './domain/grocery-quantity';

export type GroceryItem = GroceryAmount & {
    /** Stays the same when the plan is unlocked, changed and locked again. */
    id: string;
    /** The server's name for a part of the shop. See `group-by-aisle.ts`. */
    aisle: string;
    recipe_ids: string[];
    /** The part of `quantity` that food at home covers. Older servers leave it out. */
    at_home?: number;
    purchased: boolean;
};

export function isGroceryItem(value: unknown): value is GroceryItem {
    return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.unit === 'string'
        && isNonnegativeNumber(value.quantity) && typeof value.aisle === 'string' && typeof value.purchased === 'boolean'
        && (value.at_home === undefined || isNonnegativeNumber(value.at_home))
        && Array.isArray(value.recipe_ids) && value.recipe_ids.every(id => typeof id === 'string');
}

/** Food at home, as the user enters it. */
export type StockEntry = GroceryAmount & {
    /** Made by the app, so that sending an entry again does not add it twice. */
    id: string;
    use_by: CalendarDay | null;
    /** The grocery it was bought for. That plan uses it first. */
    bought_for: { plan_id: string; item_id: string } | null;
};

/** `remaining` is what earlier cooking days have not used of `quantity`. */
export type StockItem = StockEntry & { remaining: number };

export function isStockItem(value: unknown): value is StockItem {
    return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.unit === 'string'
        && isNonnegativeNumber(value.quantity) && isNonnegativeNumber(value.remaining)
        && (value.use_by === null || isCalendarDay(value.use_by))
        && (value.bought_for === null || (isObject(value.bought_for) && typeof value.bought_for.plan_id === 'string'
            && typeof value.bought_for.item_id === 'string'));
}
