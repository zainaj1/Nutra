import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { getRememberedPlan, rememberRecipes } from '../api/recipe-cache';
import { loadPlanRecipes } from '../api/recipes-api';
import type { HomeRecipes, MealOccurrence, Recipe } from '../types';

export type RecipeState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    /** The plan or the recipe no longer exists. */
    | { kind: 'missing' }
    /** `meals` are the days this recipe is eaten. */
    | { kind: 'ready'; recipe: Recipe; meals: MealOccurrence[] };

/** Find one recipe of a plan. Remount with a `key` when the user, plan or recipe changes. */
export function useRecipe(planId: string, recipeId: string) {
    const { getToken, userId } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<RecipeState>(() => {
        const plan = userId ? getRememberedPlan(userId, planId) : undefined;
        const found = plan && findRecipe(plan, recipeId);
        return found?.kind === 'ready' ? found : { kind: 'loading' };
    });
    const isLoading = state.kind === 'loading';

    useEffect(() => {
        if (!userId || !isLoading) return;
        let active = true;
        loadPlanRecipes(tokenRef.current, planId).then(plan => {
            if (!active) return;
            rememberRecipes(userId, plan);
            setState(findRecipe(plan, recipeId));
        }, error => {
            if (active) setState({ kind: 'error', message: describeError(error) });
        });
        return () => { active = false; };
    }, [userId, planId, recipeId, isLoading]);

    // Returning to "loading" starts a new request.
    return { state, retry: () => setState({ kind: 'loading' }) };
}

function findRecipe(plan: HomeRecipes, recipeId: string): RecipeState {
    const recipe = plan.recipes.find(item => item.recipe_id === recipeId);
    return recipe
        ? { kind: 'ready', recipe, meals: plan.meals.filter(meal => meal.recipe_id === recipeId) }
        : { kind: 'missing' };
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Could not load this recipe. Please try again.';
}
