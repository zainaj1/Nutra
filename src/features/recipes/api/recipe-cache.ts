import type { HomeRecipes, Recipe } from '../types';

/** Each user's last loaded plan, so a recipe opens at once from a list that already shows it. */
const lastPlans = new Map<string, HomeRecipes>();

export function rememberRecipes(userId: string, plan: HomeRecipes): void {
    lastPlans.set(userId, plan);
}

export function forgetRecipes(userId: string): void {
    lastPlans.delete(userId);
}

export function findRememberedRecipe(userId: string, planId: string, recipeId: string): Recipe | undefined {
    const plan = lastPlans.get(userId);
    return plan?.generationId === planId ? plan.recipes.find(recipe => recipe.recipe_id === recipeId) : undefined;
}
