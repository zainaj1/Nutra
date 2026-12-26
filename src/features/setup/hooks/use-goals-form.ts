import { useState } from 'react';
import { GOAL_DEFAULTS } from '../domain/setup-limits';

export function useGoalsForm(currentWeight: string) {
    const [weight, setWeight] = useState(currentWeight);
    const [goalWeight, setGoalWeight] = useState(GOAL_DEFAULTS.goalWeight);
    const [pace, setPace] = useState(GOAL_DEFAULTS.pace);

    return {
        weight, setWeight,
        goalWeight, setGoalWeight,
        pace, setPace,
        isWeightLoss: parseFloat(goalWeight) < parseFloat(weight),
        canContinue: goalWeight !== '',
    };
}
