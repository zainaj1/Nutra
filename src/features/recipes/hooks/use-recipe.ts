import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { getRememberedPlan, rememberRecipes, withChangedRecipes } from '../api/recipe-cache';
import { publishChangedRecipes } from '../api/recipe-sync';
import { loadPlanRecipes } from '../api/recipes-api';
import type { HomeRecipes, MealOccurrence, Recipe } from '../types';

export type RecipeState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    /** The plan or the recipe no longer exists. */
    | { kind: 'missing' }
    | ReadyRecipe;

/** `meals` are the days this recipe is eaten. `otherRecipes` are the rest of the plan. */
export type ReadyRecipe = { kind: 'ready'; recipe: Recipe; meals: MealOccurrence[]; otherRecipes: Recipe[] };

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

    /** Show recipes that the server has just changed. */
    function showChanged(changed: Recipe[]) {
        setState(shown => shown.kind === 'ready' ? {
            ...shown,
            recipe: withChangedRecipes([shown.recipe], changed)[0],
            otherRecipes: withChangedRecipes(shown.otherRecipes, changed),
        } : shown);
        if (userId) publishChangedRecipes(userId, tokenRef.current, planId, changed);
    }

    /** Load the plan again while this recipe stays on screen. */
    async function refresh() {
        const plan = await loadPlanRecipes(tokenRef.current, planId).catch(() => null);
        if (plan) showChanged(plan.recipes);
    }

    // Returning to "loading" starts a new request.
    return { state, retry: () => setState({ kind: 'loading' }), showChanged, refresh };
}

function findRecipe(plan: HomeRecipes, recipeId: string): RecipeState {
    const recipe = plan.recipes.find(item => item.recipe_id === recipeId);
    if (!recipe) return { kind: 'missing' };
    return {
        kind: 'ready', recipe,
        meals: plan.meals.filter(meal => meal.recipe_id === recipeId),
        otherRecipes: plan.recipes.filter(item => item.recipe_id !== recipeId),
    };
}

function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Could not load this recipe. Please try again.';
}
