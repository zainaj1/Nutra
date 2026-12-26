import type { Plan } from '../types';

export function isPlanComplete(plan: Plan): boolean {
    if (plan.status) return plan.status === 'COMPLETED';
    return plan.accepted_recipe_count >= plan.required_recipe_count;
}
