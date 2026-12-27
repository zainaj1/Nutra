import type { HomeRecipes } from '../types';

/** Each user's last loaded plan, so a recipe opens at once from a list that already shows it. */
const lastPlans = new Map<string, HomeRecipes>();

export function rememberRecipes(userId: string, plan: HomeRecipes): void {
    lastPlans.set(userId, plan);
}

export function forgetRecipes(userId: string): void {
    lastPlans.delete(userId);
}

export function getRememberedPlan(userId: string, planId: string): HomeRecipes | undefined {
    const plan = lastPlans.get(userId);
    return plan?.generationId === planId ? plan : undefined;
}
