import { calculateUserMacros } from './calculate-user-macros';
import { calculateUserPlan } from './calculate-user-plan';
import type { User, UserGoal } from './user';

export type UserPlan = {
    planCalories: number;
    proteinGrams: number;
    fatGrams: number;
    carbGrams: number;
    totalWeeksToReachGoal: number;
};

export function createUserPlan(user: User, goal: UserGoal): UserPlan {
    const { planCalories } = calculateUserPlan(user, goal);
    return {
        planCalories,
        ...calculateUserMacros(planCalories),
        totalWeeksToReachGoal: Math.abs(user.weight - goal.goalWeight) / goal.pace,
    };
}

/** The spelling of `protien` matches the API contract. */
export function toUserMacrosRequest(plan: UserPlan) {
    return {
        protien: Math.round(plan.proteinGrams),
        fats: Math.round(plan.fatGrams),
        carbs: Math.round(plan.carbGrams),
    };
}
