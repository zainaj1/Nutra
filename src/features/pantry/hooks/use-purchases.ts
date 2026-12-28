import { SessionExpiredError } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';
import { GroceryItemGoneError, savePurchase } from '../api/pantry-api';
import type { GroceryItem } from '../types';

type PurchasesOptions = {
    planId: string;
    /** The list as the server last sent it. */
    items: GroceryItem[];
    onSaved: (item: GroceryItem) => void;
    /** The list on screen no longer matches the server's. */
    onListChanged: () => void;
    onSessionExpired: () => void;
};

/** What the user wants for each item: bought or not, by item ID. */
type Wishes = ReadonlyMap<string, boolean>;

/** Tick items as bought. A tick shows at once, and is taken back if it could not be saved. */
export function usePurchases({ planId, items, onSaved, onListChanged, onSessionExpired }: PurchasesOptions) {
    const { getToken } = useAuth();
    const [saving, setSaving] = useState<Wishes>(new Map());
    const [failed, setFailed] = useState<Wishes>(new Map());
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(new Set<string>());

    async function save(itemId: string, purchased: boolean) {
        if (inFlight.current.has(itemId)) return;
        inFlight.current.add(itemId);
        setFailed(wishes => without(wishes, itemId));
        setSaving(wishes => new Map(wishes).set(itemId, purchased));
        try {
            onSaved(await savePurchase(getToken, planId, itemId, purchased));
        } catch (error) {
            if (error instanceof SessionExpiredError) onSessionExpired();
            else if (error instanceof GroceryItemGoneError) onListChanged();
            else setFailed(wishes => new Map(wishes).set(itemId, purchased));
        } finally {
            inFlight.current.delete(itemId);
            setSaving(wishes => without(wishes, itemId));
        }
    }

    return {
        items: items.map(item => ({ ...item, purchased: saving.get(item.id) ?? item.purchased })),
        failedItems: items.filter(item => failed.has(item.id)),
        toggle: (item: GroceryItem) => { void save(item.id, !item.purchased); },
        retryFailed: () => failed.forEach((purchased, itemId) => { void save(itemId, purchased); }),
    };
}

function without(wishes: Wishes, itemId: string): Wishes {
    return new Map([...wishes].filter(([id]) => id !== itemId));
}
