import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { findRememberedRecipe, rememberRecipes } from '../api/recipe-cache';
import { loadHomeRecipes } from '../api/recipes-api';
import type { Recipe } from '../types';

export type RecipeState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    /** The plan or the recipe no longer exists. */
    | { kind: 'missing' }
    | { kind: 'ready'; recipe: Recipe };

/** Find one recipe of a plan. Remount with a `key` when the user, plan or recipe changes. */
export function useRecipe(planId: string, recipeId: string) {
    const { getToken, userId } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<RecipeState>(() => {
        const recipe = userId ? findRememberedRecipe(userId, planId, recipeId) : undefined;
        return recipe ? { kind: 'ready', recipe } : { kind: 'loading' };
    });
    const isLoading = state.kind === 'loading';

    useEffect(() => {
        if (!userId || !isLoading) return;
        let active = true;
        loadHomeRecipes(tokenRef.current, planId).then(plan => {
            if (!active) return;
            rememberRecipes(userId, plan);
            const recipe = plan.recipes.find(item => item.recipe_id === recipeId);
            setState(recipe ? { kind: 'ready', recipe } : { kind: 'missing' });
        }, error => {
            if (active) setState({ kind: 'error', message: describeError(error) });
        });
        return () => { active = false; };
    }, [userId, planId, recipeId, isLoading]);

    // Returning to "loading" starts a new request.
    return { state, retry: () => setState({ kind: 'loading' }) };
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Could not load this recipe. Please try again.';
}
