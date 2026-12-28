const CALORIES_PER_GRAM = { protein: 4, carbohydrates: 4, fat: 9 };

type Grams = { protein: number; carbohydrates: number; fat: number };

export function caloriesIn({ protein, carbohydrates, fat }: Grams): number {
    return protein * CALORIES_PER_GRAM.protein + carbohydrates * CALORIES_PER_GRAM.carbohydrates + fat * CALORIES_PER_GRAM.fat;
}

/** The grams of one nutrient that supply these calories. */
export function gramsFor(nutrient: keyof Grams, calories: number): number {
    return calories / CALORIES_PER_GRAM[nutrient];
}
