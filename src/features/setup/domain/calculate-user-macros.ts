import { gramsFor } from '@/src/lib/energy';

export const CALORIE_SHARE = { protein: 0.3, carbs: 0.45, fat: 0.25 };

export function calculateUserMacros(planCalories: number) {
    return {
        proteinGrams: gramsFor('protein', planCalories * CALORIE_SHARE.protein),
        fatGrams: gramsFor('fat', planCalories * CALORIE_SHARE.fat),
        carbGrams: gramsFor('carbohydrates', planCalories * CALORIE_SHARE.carbs),
    };
}
