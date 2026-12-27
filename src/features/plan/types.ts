import { isMoment, isNonnegativeNumber, isObject } from '@/src/lib/type-guards';

export type Macros = {
    protein: number;
    fat: number;
    carbohydrates: number;
    calories?: number | null;
};

export function isMacros(value: unknown): value is Macros {
    return isObject(value) && isNonnegativeNumber(value.protein) && isNonnegativeNumber(value.fat)
        && isNonnegativeNumber(value.carbohydrates)
        && (value.calories == null || isNonnegativeNumber(value.calories));
}

export type SkipAllowance = { left: number; more_at: string | null };

function isSkipAllowance(value: unknown): value is SkipAllowance {
    return isObject(value) && isNonnegativeNumber(value.left) && (value.more_at === null || isMoment(value.more_at));
}

export type Plan = {
    generation_id: string;
    /** In review, every recipe is chosen and the plan waits to be locked. A completed plan is locked. */
    status?: 'IN_PROGRESS' | 'IN_REVIEW' | 'COMPLETED' | 'CANCELLED';
    accepted_recipe_count: number;
    required_recipe_count: number;
    /** Not checked by `isPlan`: older servers and plans have no dates. */
    requirements?: { cooking_dates?: unknown; number_of_people?: unknown };
    /** The recipe of the last choice, while that can still be undone. */
    undoable_recipe_id?: string | null;
    /** The accepted recipe that the offered one would replace. */
    replacing_recipe_id?: string | null;
    /** How many more recipes the user may skip or replace, and when they get another if there are none left. */
    skip_allowance?: SkipAllowance | null;
};

/** A recipe offered for the plan, waiting for the user to accept or skip it. */
export type Candidate = {
    recipe_id: string;
    name: string;
    status?: 'IN_PROGRESS' | 'ACCEPTED' | 'REJECTED';
    meal_slot?: string;
    image?: string;
    /** True when the recipe is above the planned macros. */
    over?: boolean;
    cookingDetails: { cookTime: string; difficulty: number };
    nutritionPerServing: Macros;
};

// These check only what the app relies on, so the backend can add or change other fields.
export function isPlan(value: unknown): value is Plan {
    return isObject(value) && typeof value.generation_id === 'string' && value.generation_id !== ''
        && isNonnegativeNumber(value.accepted_recipe_count) && isNonnegativeNumber(value.required_recipe_count)
        && (value.skip_allowance == null || isSkipAllowance(value.skip_allowance));
}

export function isCandidate(value: unknown): value is Candidate {
    return isObject(value) && typeof value.recipe_id === 'string' && value.recipe_id !== ''
        && typeof value.name === 'string' && isMacros(value.nutritionPerServing)
        && isObject(value.cookingDetails) && typeof value.cookingDetails.cookTime === 'string'
        && isNonnegativeNumber(value.cookingDetails.difficulty);
}
