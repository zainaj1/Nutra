import { authenticatedFetch } from './authenticated-fetch';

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

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isNonnegativeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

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

function validGenerationId(value: unknown): string | null {
    if (typeof value !== 'string' || !value.trim()
        || ['null', 'undefined', 'none'].includes(value.trim().toLowerCase())) return null;
    return value.trim();
}

export async function loadHomeRecipes(getToken: Parameters<typeof authenticatedFetch>[0], requestedPlanId?: string) {
    const notSetup = { planSetup: false, recipes: [] as Recipe[], generationId: null as string | null };
    const baseUrl = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations`;
    let generationId = validGenerationId(requestedPlanId);

    if (!generationId) {
        const activePlanResponse = await authenticatedFetch(getToken, `${baseUrl}/active_plan_generation`);
        // This endpoint uses 404 to mean the signed-in user has no active plan.
        if (activePlanResponse.status === 404) return notSetup;
        if (!activePlanResponse.ok) {
            throw new Error(activePlanResponse.status === 401
                ? 'Your session has expired. Please sign in again.'
                : 'Could not load your meal plan. Please reload the app to try again.');
        }
        const activePlan: unknown = activePlanResponse.status === 204 ? null : await activePlanResponse.json();
        generationId = isObject(activePlan) ? validGenerationId(activePlan.generation_id) : null;
        if (!generationId) return notSetup;
    }

    const response = await authenticatedFetch(getToken,
        `${baseUrl}/${encodeURIComponent(generationId)}/recipies`);
    if (response.status === 404) {
        const error = await response.json().catch(() => null);
        // The plan may have been removed between active-plan lookup and recipe fetch.
        if ((error?.detail ?? error?.reason) === 'Plan generation not found') return notSetup;
    }
    if (!response.ok) {
        throw new Error(response.status === 401
            ? 'Your session has expired. Please sign in again.'
            : 'Could not load your recipes. Please reload the app to try again.');
    }
    const data: unknown = response.status === 204 ? null : await response.json();
    if (data === null) return notSetup;
    if (!Array.isArray(data) || !data.every(isRecipe)) {
        throw new Error('The recipe service returned an unexpected response. Please reload the app to try again.');
    }
    if (data.length === 0) return notSetup;
    return { planSetup: true, recipes: data, generationId };
}
