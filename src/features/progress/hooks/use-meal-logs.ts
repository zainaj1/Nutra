import type { CalendarDay } from '@/src/lib/calendar-day';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getKnownLogs, refreshMealLogs, subscribeToMealLogs } from '../api/meal-log-store';
import type { MealLog } from '../types';

export type MealLogsState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; logs: readonly MealLog[] };

/** The logs of consecutive days. They refresh on each visit, and follow a meal logged on any page at once. */
export function useMealLogs(days: CalendarDay[]) {
    const { getToken, userId } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const readKnown = () => getKnownLogs(userId ?? '');
    const { logs, loadedDays } = useSyncExternalStore(subscribeToMealLogs, readKnown, readKnown);
    const [error, setError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    // The array is new on every render; its text changes only with the days.
    const dayList = days.join(',');

    useFocusEffect(useCallback(() => {
        if (!userId) return;
        let active = true;
        setError(null);
        refreshMealLogs(userId, tokenRef.current, dayList.split(',')).catch(reason => {
            if (active) setError(describeError(reason));
        });
        return () => { active = false; };
    // Changing attempt starts a new request when the user retries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, dayList, attempt]));

    return { state: describeState(), retry: () => setAttempt(value => value + 1) };

    function describeState(): MealLogsState {
        // Days that are already known stay on screen when a refresh fails.
        if (days.every(day => loadedDays.has(day))) return { kind: 'ready', logs };
        return error ? { kind: 'error', message: error } : { kind: 'loading' };
    }
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Could not load your logged meals. Please try again.';
}
