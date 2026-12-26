import { useAuth } from '@clerk/expo';
import { useState } from 'react';
import { restartPlan } from '../api/restart-plan';
import { type RunningActionRef, useIsActiveRef } from './running-action';

export function useRestartPlan(runningActionRef: RunningActionRef, onRestarted: () => void) {
    const { isSignedIn, userId, getToken } = useAuth();
    const isActiveRef = useIsActiveRef();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isRestarting, setIsRestarting] = useState(false);
    const [restartError, setRestartError] = useState<string | null>(null);

    function askToRestart() {
        setRestartError(null);
        setIsConfirming(true);
    }

    function cancelRestart() {
        if (runningActionRef.current !== 'restart') setIsConfirming(false);
    }

    async function restart() {
        if (!isConfirming || !userId || !isSignedIn || runningActionRef.current) return;
        runningActionRef.current = 'restart';
        setIsRestarting(true);
        setRestartError(null);
        try {
            await restartPlan(userId, getToken);
            if (!isActiveRef.current) return;
            setIsConfirming(false);
            onRestarted();
        } catch (error) {
            if (isActiveRef.current) setRestartError(error instanceof Error ? error.message : 'Could not restart your plan. Please try again.');
        } finally {
            if (isActiveRef.current) {
                runningActionRef.current = null;
                setIsRestarting(false);
            }
        }
    }

    return { isConfirming, isRestarting, restartError, askToRestart, cancelRestart, confirmRestart: () => { void restart(); } };
}
