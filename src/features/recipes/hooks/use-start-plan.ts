import { apiUrl } from '@/src/lib/api-client';
import { startNewPlanIntent } from '@/src/lib/plan-creation-intent';
import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';

/** Save a new plan request, then call `onStarted`. Repeated presses are ignored while saving. */
export function useStartPlan(onStarted: () => void) {
    const { userId } = useAuth();
    const [startError, setStartError] = useState<string | null>(null);
    const isStarting = useRef(false);

    async function startPlan() {
        if (!userId || isStarting.current) return;
        isStarting.current = true;
        try {
            await startNewPlanIntent(apiUrl('/plan_generations'), userId);
            setStartError(null);
            onStarted();
        } catch {
            setStartError('Could not save your new plan request. Check device or browser storage and try again.');
        } finally {
            isStarting.current = false;
        }
    }

    return { startPlan, startError };
}
