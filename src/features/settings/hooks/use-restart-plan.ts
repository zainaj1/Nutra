import { useAuth } from '@clerk/expo';
import { useNavigation } from 'expo-router';
import type { NavigationProp } from 'expo-router/react-navigation';
import { useState } from 'react';
import { restartPlan } from '../api/restart-plan';
import { type RunningActionRef, useIsActiveRef } from './running-action';

export function useRestartPlan(runningActionRef: RunningActionRef) {
    const { isSignedIn, userId, getToken } = useAuth();
    const navigation = useNavigation<NavigationProp<{ home: undefined }>>();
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
            // Reset the tab navigator, discarding nested setup stacks and all old params.
            navigation.reset({ index: 0, routes: [{ name: 'home' }] });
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
