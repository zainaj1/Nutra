import { startNewPlanIntent } from '@/src/features/plan';
import { apiUrl } from '@/src/lib/api-client';
import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';

/** Save a new plan request, then call its `onStarted`. Repeated presses are ignored while saving. */
export function useStartPlan() {
    const { userId } = useAuth();
    const [startError, setStartError] = useState<string | null>(null);
    const isStarting = useRef(false);

    async function startPlan(onStarted: () => void) {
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
