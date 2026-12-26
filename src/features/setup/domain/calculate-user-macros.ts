const CALORIE_SHARE = { protein: 0.3, fat: 0.25, carbs: 0.45 };
const CALORIES_PER_GRAM = { protein: 4, fat: 9, carbs: 4 };

export function calculateUserMacros(planCalories: number) {
    return {
        proteinGrams: planCalories * CALORIE_SHARE.protein / CALORIES_PER_GRAM.protein,
        fatGrams: planCalories * CALORIE_SHARE.fat / CALORIES_PER_GRAM.fat,
        carbGrams: planCalories * CALORIE_SHARE.carbs / CALORIES_PER_GRAM.carbs,
    };
}
