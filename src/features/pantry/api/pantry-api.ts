import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isGroceryItem, type GroceryItem } from '../types';

export type PantryResult =
    | { kind: 'ready'; items: GroceryItem[] }
    | { kind: 'missing-plan' }
    | { kind: 'missing-pantry'; status?: 'IN_PROGRESS' | 'IN_REVIEW' | 'COMPLETED' | 'CANCELLED' };

export async function loadPantry(
    getToken: GetToken,
    planId: string,
    signal?: AbortSignal,
): Promise<PantryResult> {
    const id = encodeURIComponent(planId);
    const response = await authenticatedFetch(getToken, apiUrl(`/pantry_items?generation_id=${id}`), { signal });
    if (response.status === 401) throw new SessionExpiredError();
    if (response.status === 404) {
        const error = await response.json().catch(() => null);
        const detail = error?.detail ?? error?.reason;
        if (detail === 'Plan generation not found') return { kind: 'missing-plan' };
        if (detail === 'Pantry not found') {
            const planResponse = await authenticatedFetch(getToken, apiUrl(`/plan_generations/${id}`), { signal });
            if (planResponse.status === 401) throw new SessionExpiredError();
            const plan = await planResponse.json().catch(() => null);
            if (planResponse.status === 404 && (plan?.detail ?? plan?.reason) === 'Plan generation not found') {
                return { kind: 'missing-plan' };
            }
            if (!planResponse.ok) throw new Error('Could not check your plan. Please try again.');
            return { kind: 'missing-pantry', status: plan?.status };
        }
    }
    if (!response.ok) throw new Error('Could not load your groceries. Please try again.');
    const data = await response.json();
    if (!Array.isArray(data?.items) || !data.items.every(isGroceryItem)) throw new Error('The grocery service returned an unexpected response. Please try again.');
    // The response generation_id is a pantry UUID, never a plan routing ID.
    return { kind: 'ready', items: data.items };
}

/** The item is not on the list any more, for example because the plan was changed on another device. */
export class GroceryItemGoneError extends Error {}

/** Mark an item as bought or not. The server gives the same answer when this is repeated. */
export async function savePurchase(getToken: GetToken, planId: string, itemId: string, purchased: boolean): Promise<GroceryItem> {
    const url = apiUrl(`/plan_generations/${encodeURIComponent(planId)}/grocery_list/${encodeURIComponent(itemId)}/purchase`);
    const response = await authenticatedFetch(getToken, url, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ purchased }),
    });
    if (response.status === 401) throw new SessionExpiredError();
    if (response.status === 404) throw new GroceryItemGoneError();
    if (!response.ok) throw new Error('Could not save this item. Please try again.');
    const item: unknown = await response.json();
    if (!isGroceryItem(item)) throw new Error('The grocery service returned an unexpected response. Please try again.');
    return item;
}
