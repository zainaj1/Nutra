import { useState } from 'react';
import { isMaintenanceGoal } from '../domain/calculate-user-plan';
import { assessPlan } from '../domain/plan-eligibility';
import { GOAL_DEFAULTS } from '../domain/setup-limits';
import { parseWeight } from '../domain/setup-params';
import type { User, UserGoal } from '../domain/user';

/** `metrics` are the answers from the previous step. The current weight can still be edited here. */
export function useGoalsForm(metrics: User) {
    const [weight, setWeight] = useState(Number.isNaN(metrics.weight) ? '' : String(metrics.weight));
    const [goalWeight, setGoalWeight] = useState(GOAL_DEFAULTS.goalWeight);
    const [pace, setPace] = useState(GOAL_DEFAULTS.pace);

    const user: User = { ...metrics, weight: parseWeight(weight) };
    const goal: UserGoal = { goalWeight: parseWeight(goalWeight), pace };
    const assessment = assessPlan(user, goal);

    return {
        weight, setWeight,
        goalWeight, setGoalWeight,
        pace, setPace,
        isWeightLoss: goal.goalWeight < user.weight,
        isMaintenance: isMaintenanceGoal(user, goal),
        blockReason: assessment.status === 'blocked' ? assessment.reason : null,
    };
}
