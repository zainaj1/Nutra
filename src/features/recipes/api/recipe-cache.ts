import type { HomeRecipes, Recipe } from '../types';

/** Each user's last loaded plan, so a recipe opens at once from a list that already shows it. */
const lastPlans = new Map<string, HomeRecipes>();

export function rememberRecipes(userId: string, plan: HomeRecipes): void {
    lastPlans.set(userId, plan);
}

/** Put changed recipes in the place of the old ones. */
export function withChangedRecipes(recipes: Recipe[], changed: Recipe[]): Recipe[] {
    return recipes.map(recipe => changed.find(item => item.recipe_id === recipe.recipe_id) ?? recipe);
}

export function forgetRecipes(userId: string): void {
    lastPlans.delete(userId);
}

export function getRememberedPlan(userId: string, planId: string): HomeRecipes | undefined {
    const plan = lastPlans.get(userId);
    return plan?.generationId === planId ? plan : undefined;
}
