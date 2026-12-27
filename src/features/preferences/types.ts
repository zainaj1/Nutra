import { isObject } from '@/src/lib/type-guards';

/** Allergies and diets are IDs; see `food-options.ts`. The other lists are names as the user typed them. */
export type FoodPreferences = {
    allergies: string[];
    diets: string[];
    excludedIngredients: string[];
    likedIngredients: string[];
    favouriteCuisines: string[];
};

export type FoodPreferencesResponse = {
    allergies: string[];
    diets: string[];
    excluded_ingredients: string[];
    liked_ingredients: string[];
    favourite_cuisines: string[];
};

export function isFoodPreferencesResponse(value: unknown): value is FoodPreferencesResponse {
    return isObject(value) && [
        value.allergies, value.diets, value.excluded_ingredients, value.liked_ingredients, value.favourite_cuisines,
    ].every(isTextList);
}

function isTextList(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(item => typeof item === 'string');
}
