import { isMacros, type Macros } from '@/src/features/plan';
import type { CalendarDay } from '@/src/lib/calendar-day';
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
    /** How many servings the recipe was written for, if the user has changed them since. */
    original_servings?: number | null;
    /** Ingredients the user replaced, by their place in `ingridents`. The steps still name the originals. */
    substitutions?: { position: number; original: { name: string } }[];
};

/** One meal on one day. Its ID is unique within the plan and stays the same if the recipe changes. */
export type MealOccurrence = {
    occurrence_id: string;
    day: CalendarDay;
    meal: string;
    recipe_id: string;
    cooking_date: CalendarDay;
};

/** The recipes to show on Home. `planSetup` is false when there is no plan with recipes. */
export type HomeRecipes = {
    planSetup: boolean;
    recipes: Recipe[];
    /** Every meal of the week in order. Empty for a plan without dates. */
    meals: MealOccurrence[];
    generationId: string | null;
    /** Set when the user still has recipes to choose, so there is no plan for this week yet. */
    unfinishedPlanId?: string;
    /** Every recipe of the unfinished plan is chosen, and it only needs to be locked. */
    isUnfinishedPlanInReview?: true;
};

/** A recipe the user wrote. Its lines are the user's own words, so its nutrition and exact amounts are not known. */
export type PersonalRecipe = {
    id: string;
    name: string;
    servings: number;
    ingredients: string[];
    instructions: string[];
};

export function isPersonalRecipe(value: unknown): value is PersonalRecipe {
    return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string' && Number.isInteger(value.servings)
        && isTextList(value.ingredients) && isTextList(value.instructions);
}

const isTextList = (value: unknown) => Array.isArray(value) && value.every(item => typeof item === 'string');

export function isRecipe(value: unknown): value is Recipe {
    return isObject(value) && typeof value.recipe_id === 'string' && typeof value.name === 'string'
        && typeof value.meal_slot === 'string' && Number.isInteger(value.serving_size)
        && (value.original_servings == null || Number.isInteger(value.original_servings))
        && (value.substitutions === undefined || (Array.isArray(value.substitutions) && value.substitutions.every(isSubstitution)))
        && typeof value.image === 'string' && isMacros(value.nutritionPerServing)
        && isObject(value.cookingDetails) && typeof value.cookingDetails.cookTime === 'string'
        && Number.isInteger(value.cookingDetails.difficulty)
        && Array.isArray(value.ingridents) && value.ingridents.every(item => isObject(item)
            && typeof item.name === 'string' && isNonnegativeNumber(item.quantity)
            && (item.unit === undefined || typeof item.unit === 'string') && isMacros(item.nutritionPerServing))
        && Array.isArray(value.instructions) && value.instructions.every(item => isObject(item)
            && Number.isInteger(item.step) && typeof item.description === 'string');
}

function isSubstitution(value: unknown): boolean {
    return isObject(value) && Number.isInteger(value.position) && isObject(value.original) && typeof value.original.name === 'string';
}
