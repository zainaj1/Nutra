import { useAuth } from '@clerk/expo';
import { publishTradedMeals, reloadPlan } from '../api/recipe-sync';

/** Keep every page up to date with the meals the user trades. */
export function useTradedMeals(planId: string) {
    const { getToken, userId } = useAuth();
    return {
        showTraded: (firstId: string, secondId: string) => { if (userId) publishTradedMeals(userId, planId, firstId, secondId); },
        reload: () => { if (userId) void reloadPlan(userId, getToken, planId); },
    };
}
