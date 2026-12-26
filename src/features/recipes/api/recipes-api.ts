import { loadActivePlanId, parsePlanId } from '@/src/features/plan';
import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';

export type Macros = {
    protein: number;
    fat: number;
    carbohydrates: number;
    calories?: number | null;
};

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

function isMacros(value: unknown): value is Macros {
    return isObject(value) && isNonnegativeNumber(value.protein) && isNonnegativeNumber(value.fat)
        && isNonnegativeNumber(value.carbohydrates)
        && (value.calories == null || isNonnegativeNumber(value.calories));
}

function isRecipe(value: unknown): value is Recipe {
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

export async function loadHomeRecipes(getToken: GetToken, requestedPlanId?: string) {
    const notSetup = { planSetup: false, recipes: [] as Recipe[], generationId: null as string | null };
    const generationId = parsePlanId(requestedPlanId) ?? await loadActivePlanId(getToken);
    if (!generationId) return notSetup;

    const response = await authenticatedFetch(getToken,
        apiUrl(`/plan_generations/${encodeURIComponent(generationId)}/recipies`));
    if (response.status === 404) {
        const error = await response.json().catch(() => null);
        // The plan may have been removed between active-plan lookup and recipe fetch.
        if ((error?.detail ?? error?.reason) === 'Plan generation not found') return notSetup;
    }
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not load your recipes. Please reload the app to try again.');
    const data: unknown = response.status === 204 ? null : await response.json();
    if (data === null) return notSetup;
    if (!Array.isArray(data) || !data.every(isRecipe)) {
        throw new Error('The recipe service returned an unexpected response. Please reload the app to try again.');
    }
    if (data.length === 0) return notSetup;
    return { planSetup: true, recipes: data, generationId };
}
