import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';
import { logMeal, undoMealLog } from '../api/meal-log-store';
import type { LoggableMeal } from '../types';

/** Log or undo a meal. A press is ignored while an earlier one is still being saved. */
export function useLogActions() {
    const { getToken, userId } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // State updates arrive too late to stop a double press.
    const inFlight = useRef(false);

    async function run(action: typeof logMeal, meal: LoggableMeal) {
        if (!userId || inFlight.current) return;
        inFlight.current = true;
        setIsSaving(true);
        setError(null);
        try {
            await action(userId, getToken, meal);
        } catch (reason) {
            setError(describeError(reason));
        } finally {
            inFlight.current = false;
            setIsSaving(false);
        }
    }

    return {
        isSaving, error,
        log: (meal: LoggableMeal) => { void run(logMeal, meal); },
        undo: (meal: LoggableMeal) => { void run(undoMealLog, meal); },
    };
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Could not save this change. Please try again.';
}
