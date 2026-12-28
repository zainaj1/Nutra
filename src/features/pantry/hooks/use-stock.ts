import { useToday } from '@/src/lib/use-today';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteStock, loadStock, saveStock } from '../api/stock-api';
import type { StockEntry, StockItem } from '../types';

export type Stock = ReturnType<typeof useStock>;

type StockOptions = {
    /** Set while the page has nothing to compare the food with, so it is not loaded yet. */
    isPaused?: boolean;
    /** Runs after the user adds or removes food. */
    onChanged?: () => void;
};

/** The user's food at home, loaded again on each visit. */
export function useStock({ isPaused = false, onChanged }: StockOptions = {}) {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const today = useToday();
    const [items, setItems] = useState<StockItem[]>([]);
    const [isUnavailable, setIsUnavailable] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(false);

    // A reply sent before the user's own change is replaced, because each change loads the food again.
    useFocusEffect(useCallback(() => {
        if (isPaused) return;
        const controller = new AbortController();
        loadStock(tokenRef.current, today, controller.signal).then(loaded => {
            if (controller.signal.aborted) return;
            setItems(loaded);
            setIsUnavailable(false);
        }, () => {
            if (!controller.signal.aborted) setIsUnavailable(true);
        });
        return () => controller.abort();
    // Changing attempt starts a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [today, attempt, isPaused]));

    const refresh = () => setAttempt(value => value + 1);

    /** Returns whether it worked. */
    async function change(send: () => Promise<unknown>): Promise<boolean> {
        if (inFlight.current) return false;
        inFlight.current = true;
        setIsSaving(true);
        setError(null);
        try {
            await send();
            onChanged?.();
            return true;
        } catch (reason) {
            setError(describeError(reason));
            return false;
        } finally {
            inFlight.current = false;
            setIsSaving(false);
            // Even a failed reply may follow a saved change.
            refresh();
        }
    }

    return {
        items, today, isUnavailable, isSaving, error, refresh,
        save: (entry: StockEntry) => change(() => saveStock(tokenRef.current, entry, today)),
        remove: (id: string) => change(() => deleteStock(tokenRef.current, id, today)),
        clearError: () => setError(null),
    };
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
