import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadSubstitutes, type IngredientSubstitutes } from '../api/plan-changes-api';
import type { Recipe } from '../types';

/**
 * What can replace each ingredient of the plan. Empty until it is known, and when it cannot be loaded: the
 * recipe is complete without it. Loads again when the recipe changes, because that changes the options.
 */
export function useSubstitutes(planId: string, recipe: Recipe): IngredientSubstitutes[] {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [substitutes, setSubstitutes] = useState<IngredientSubstitutes[]>([]);

    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        loadSubstitutes(tokenRef.current, planId, controller.signal).then(
            loaded => { if (active) setSubstitutes(loaded); },
            () => { if (active) setSubstitutes([]); },
        );
        return () => { active = false; controller.abort(); };
    }, [planId, recipe]);

    return substitutes;
}
