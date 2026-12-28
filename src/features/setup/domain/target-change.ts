import type { DailyTargets } from '@/src/lib/daily-targets';
import { toUserMacrosRequest, type UserPlan } from './user-plan';

export type TargetChange = { label: string; unit: string; before: number; after: number };

/** What a new plan does to the targets already saved, or null when it leaves them as they are. */
export function compareTargets(saved: DailyTargets, plan: UserPlan): TargetChange[] | null {
    // Only grams are saved, so they decide whether anything changes.
    const { protien, carbs, fats } = toUserMacrosRequest(plan);
    if (saved.protein === protien && saved.carbohydrates === carbs && saved.fat === fats) return null;
    return [
        { label: 'Calories', unit: 'kcal', before: saved.calories, after: plan.planCalories },
        { label: 'Protein', unit: 'g', before: saved.protein, after: protien },
        { label: 'Carbs', unit: 'g', before: saved.carbohydrates, after: carbs },
        { label: 'Fat', unit: 'g', before: saved.fat, after: fats },
    ];
}
