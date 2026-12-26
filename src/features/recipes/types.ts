import { isMacros, type Macros } from '@/src/features/plan';
import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';

export type Recipe = {
    recipe_id: string;
    meal_slot: string;
    name: string;
    serving_size: number;
    // These spellings match the API contract.
    ingridents: { name: string; quantity: number; unit?: string; nutritionPerServing: Macros }[];
    nutritionPerServing: Macros;
    cookingDetails: { cookTime: string; difficulty: number };
    instructions: { step: number; description: string }[];
    image: string;
};

/** The recipes to show on Home. `planSetup` is false when there is no plan with recipes. */
export type HomeRecipes = {
    planSetup: boolean;
    recipes: Recipe[];
    generationId: string | null;
};

export function isRecipe(value: unknown): value is Recipe {
    return isObject(value) && typeof value.recipe_id === 'string' && typeof value.name === 'string'
        && typeof value.meal_slot === 'string' && Number.isInteger(value.serving_size)
        && typeof value.image === 'string' && isMacros(value.nutritionPerServing)
        && isObject(value.cookingDetails) && typeof value.cookingDetails.cookTime === 'string'
        && Number.isInteger(value.cookingDetails.difficulty)
        && Array.isArray(value.ingridents) && value.ingridents.every(item => isObject(item)
            && typeof item.name === 'string' && isNonnegativeNumber(item.quantity)
            && (item.unit === undefined || typeof item.unit === 'string') && isMacros(item.nutritionPerServing))
        && Array.isArray(value.instructions) && value.instructions.every(item => isObject(item)
            && Number.isInteger(item.step) && typeof item.description === 'string');
}
