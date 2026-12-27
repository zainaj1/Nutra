import { useState } from 'react';
import type { Units } from '@/src/lib/units';
import { formatWeight, toPounds, WEIGHT_FORMS } from '../domain/body-units';
import { isMaintenanceGoal } from '../domain/calculate-user-plan';
import { assessPlan } from '../domain/plan-eligibility';
import { DEFAULT_PACE } from '../domain/setup-limits';
import { parseWeight } from '../domain/setup-params';
import type { User, UserGoal } from '../domain/user';

/**
 * `metrics` are the answers from the previous step. The current weight can still be edited here.
 * Remount with a `key` when the units change: the weights are text in the units on screen.
 */
export function useGoalsForm(metrics: User, units: Units) {
    const [weight, setWeight] = useState(Number.isNaN(metrics.weight) ? '' : formatWeight(metrics.weight, units));
    const [goalWeight, setGoalWeight] = useState(String(WEIGHT_FORMS[units].defaultGoal));
    const [pace, setPace] = useState(DEFAULT_PACE);

    const user: User = { ...metrics, weight: toPounds(parseWeight(weight), units) };
    const goal: UserGoal = { goalWeight: toPounds(parseWeight(goalWeight), units), pace };

    return {
        weight, setWeight,
        goalWeight, setGoalWeight,
        pace, setPace,
        user, goal,
        isMaintenance: isMaintenanceGoal(user, goal),
        assessment: assessPlan(user, goal),
    };
}
