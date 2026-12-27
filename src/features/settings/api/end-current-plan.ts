import { endPlan, loadActivePlan, startNewPlanIntent } from '@/src/features/plan';
import { clearRecipeCards } from '@/src/features/recipes';
import { apiUrl } from '@/src/lib/api-client';
import type { GetToken } from '@/src/lib/authenticated-fetch';

/** End this week's plan so the user can start another. Unlike a restart, the server keeps its recipes. */
export async function endCurrentPlan(userId: string, getToken: GetToken): Promise<void> {
    const plan = await loadActivePlan(getToken);
    if (!plan || plan.isUnfinished) throw new Error('You have no current plan to end.');
    await endPlan(getToken, plan.id);
    clearRecipeCards(userId);
    // The plan has ended even if this fails, and a new plan can still be started from Home.
    await startNewPlanIntent(apiUrl('/plan_generations'), userId).catch(() => undefined);
}
