import type { GetToken } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Load a value on every visit to a page: another page may have changed it since. Undefined until it is known.
 * For summaries only, because a failure leaves the last value without saying so.
 */
export function useValueOnVisit<Value>(load: (getToken: GetToken) => Promise<Value>): Value | undefined {
    const { getToken } = useAuth();
    const latestRef = useRef({ load, getToken });
    useEffect(() => { latestRef.current = { load, getToken }; }, [load, getToken]);
    const [value, setValue] = useState<Value>();

    useFocusEffect(useCallback(() => {
        let active = true;
        latestRef.current.load(latestRef.current.getToken).then(loaded => { if (active) setValue(loaded); }, () => undefined);
        return () => { active = false; };
    }, []));
    return value;
}
