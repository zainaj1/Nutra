import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadCheckedSteps, saveCheckedSteps } from '../api/checked-steps';

export type CookingSteps = {
    /** Positions of the checked steps, counted from 0. */
    checkedSteps: number[];
    /** False until the saved steps are known. Checking a step sooner would replace them. */
    isRestored: boolean;
    toggleStep: (position: number) => void;
};

/**
 * The checked steps of one recipe, kept on the device so the user can resume cooking later.
 * Remount with a `key` when the user, plan or recipe changes.
 */
export function useCookingSteps(planId: string, recipeId: string, stepCount: number): CookingSteps {
    const { userId } = useAuth();
    const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
    const [isRestored, setIsRestored] = useState(false);
    // Two quick presses can land before React renders, so the second must see the first.
    const latestSteps = useRef<number[]>([]);

    useEffect(() => {
        if (!userId) return;
        let active = true;
        void loadCheckedSteps({ userId, planId, recipeId }).then(saved => {
            if (!active) return;
            latestSteps.current = saved.filter(position => position < stepCount);
            setCheckedSteps(latestSteps.current);
            setIsRestored(true);
        });
        return () => { active = false; };
    }, [userId, planId, recipeId, stepCount]);

    function toggleStep(position: number) {
        if (!userId || !isRestored) return;
        const steps = latestSteps.current;
        latestSteps.current = steps.includes(position) ? steps.filter(step => step !== position) : [...steps, position];
        setCheckedSteps(latestSteps.current);
        void saveCheckedSteps({ userId, planId, recipeId }, latestSteps.current);
    }

    return { checkedSteps, isRestored, toggleStep };
}
