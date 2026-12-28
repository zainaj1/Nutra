import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { isStockItem, type StockEntry, type StockItem } from '../types';

const stockUrl = (id: string, today: CalendarDay) => apiUrl(`/stock/${encodeURIComponent(id)}?today=${today}`);

/** Load the food at home that is left on this day. */
export async function loadStock(getToken: GetToken, today: CalendarDay, signal?: AbortSignal): Promise<StockItem[]> {
    const response = await authenticatedFetch(getToken, apiUrl(`/stock?today=${today}`), { signal });
    requireOk(response, 'Could not load your food at home. Please try again.');
    const items: unknown = await response.json();
    if (!Array.isArray(items) || !items.every(isStockItem)) throw new Error('Could not read your food at home. Please try again.');
    return items;
}

/** Add food at home. Sending the same entry again changes nothing. */
export async function saveStock(getToken: GetToken, { id, ...entry }: StockEntry, today: CalendarDay): Promise<StockItem> {
    const failureText = 'Could not save this food. Please try again.';
    const response = await authenticatedFetch(getToken, stockUrl(id, today), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry),
    });
    requireOk(response, failureText);
    const item: unknown = await response.json();
    if (!isStockItem(item)) throw new Error(failureText);
    return item;
}

/** Remove food that is used up. It is no problem if it is gone already. */
export async function deleteStock(getToken: GetToken, id: string, today: CalendarDay): Promise<void> {
    requireOk(await authenticatedFetch(getToken, stockUrl(id, today), { method: 'DELETE' }), 'Could not remove this food. Please try again.');
}

function requireOk(response: Response, message: string): void {
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error(message);
}
