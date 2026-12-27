import { loadPlanRecipes, type Recipe } from '@/src/features/recipes';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';

export type LinkedRecipesState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; recipes: Recipe[] };

/** Load the recipes that need a grocery item, in the plan's order. */
export function useLinkedRecipes(planId: string, recipeIds: string[]) {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<LinkedRecipesState>({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        loadPlanRecipes(tokenRef.current, planId).then(({ recipes }) => {
            if (active) setState({ kind: 'ready', recipes });
        }, () => {
            if (active) setState({ kind: 'error' });
        });
        return () => { active = false; };
    }, [planId, attempt]);

    return {
        state: state.kind === 'ready' ? { ...state, recipes: state.recipes.filter(recipe => recipeIds.includes(recipe.recipe_id)) } : state,
        retry: () => { setState({ kind: 'loading' }); setAttempt(value => value + 1); },
    };
}
