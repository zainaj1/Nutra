import { loadNextPlan, type Plan } from '@/src/features/plan';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

/** The plan for a later week than the one on screen, checked each time the page is opened. */
export function useNextPlan(currentPlanId: string): Plan | null {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [plan, setPlan] = useState<Plan | null>(null);

    useFocusEffect(useCallback(() => {
        let active = true;
        // Today is complete without this link, so a failure shows nothing.
        loadNextPlan(tokenRef.current).then(next => { if (active) setPlan(next); }, () => undefined);
        return () => { active = false; };
    }, []));

    return plan?.generation_id === currentPlanId ? null : plan;
}
