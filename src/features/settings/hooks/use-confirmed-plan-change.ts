import type { GetToken } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useState } from 'react';
import { type PlanChange, type RunningActionRef, useIsActiveRef } from './running-action';

type ConfirmedPlanChangeOptions = {
    name: PlanChange;
    runningActionRef: RunningActionRef;
    changePlan: (userId: string, getToken: GetToken) => Promise<void>;
    onChanged: () => void;
};

/** Ask before ending or restarting the plan, then run the change once. */
export function useConfirmedPlanChange({ name, runningActionRef, changePlan, onChanged }: ConfirmedPlanChangeOptions) {
    const { isSignedIn, userId, getToken } = useAuth();
    const isActiveRef = useIsActiveRef();
    const [isConfirming, setIsConfirming] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function ask() {
        setError(null);
        setIsConfirming(true);
    }

    function cancel() {
        if (runningActionRef.current !== name) setIsConfirming(false);
    }

    async function run() {
        if (!isConfirming || !userId || !isSignedIn || runningActionRef.current) return;
        runningActionRef.current = name;
        setIsRunning(true);
        setError(null);
        try {
            await changePlan(userId, getToken);
            if (!isActiveRef.current) return;
            setIsConfirming(false);
            onChanged();
        } catch (failure) {
            if (isActiveRef.current) setError(failure instanceof Error ? failure.message : `Could not ${name} your plan. Please try again.`);
        } finally {
            if (isActiveRef.current) {
                runningActionRef.current = null;
                setIsRunning(false);
            }
        }
    }

    return { isConfirming, isRunning, error, ask, cancel, confirm: () => { void run(); } };
}
