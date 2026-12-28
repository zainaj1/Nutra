import type { Plan } from '../types';

export function isPlanComplete(plan: Plan): boolean {
    if (plan.status) return plan.status === 'COMPLETED';
    return plan.accepted_recipe_count >= plan.required_recipe_count;
}

/** Whether the user must still choose a recipe, for an empty place or instead of one they accepted. */
export function needsRecipe(plan: Plan): boolean {
    return plan.status === 'IN_REVIEW' ? Boolean(plan.replacing_recipe_id) : !isPlanComplete(plan);
}
