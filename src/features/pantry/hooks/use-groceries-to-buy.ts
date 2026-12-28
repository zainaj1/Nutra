import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPantry } from '../api/pantry-api';
import { countToBuy, describeToBuy } from '../domain/describe-groceries';

/** Say what is left to buy for a plan, as of the last visit to the page. Undefined while unknown. */
export function useGroceriesToBuy(planId: string | null): string | undefined {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [known, setKnown] = useState<{ planId: string; toBuy: number }>();

    useFocusEffect(useCallback(() => {
        if (!planId) return;
        const controller = new AbortController();
        loadPantry(tokenRef.current, planId, controller.signal).then(result => {
            if (!controller.signal.aborted && result.kind === 'ready') setKnown({ planId, toBuy: countToBuy(result.items) });
        }, () => { /* Only a hint beside the link to the list, which explains its own failures. */ });
        return () => controller.abort();
    }, [planId]));

    return known && known.planId === planId ? describeToBuy(known.toBuy) : undefined;
}
