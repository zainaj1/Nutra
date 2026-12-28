import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isPersonalRecipe, type PersonalRecipe } from '../types';

const recipeUrl = (id: string) => apiUrl(`/recipes/${encodeURIComponent(id)}`);

/** Load the recipes the user wrote, newest first. */
export async function loadPersonalRecipes(getToken: GetToken, signal?: AbortSignal): Promise<PersonalRecipe[]> {
    const response = await authenticatedFetch(getToken, apiUrl('/recipes'), { signal });
    requireOk(response, 'Could not load your own recipes. Please try again.');
    const recipes: unknown = await response.json();
    if (!Array.isArray(recipes) || !recipes.every(isPersonalRecipe)) throw new Error('Could not read your own recipes. Please try again.');
    return recipes;
}

/** Save a recipe. Sending the same one again adds nothing. */
export async function savePersonalRecipe(getToken: GetToken, { id, ...entry }: PersonalRecipe): Promise<void> {
    const response = await authenticatedFetch(getToken, recipeUrl(id), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry),
    });
    requireOk(response, 'Could not save this recipe. Your text is still here, so please try again.');
}

/** Delete a recipe. It is no problem if it is gone already. */
export async function deletePersonalRecipe(getToken: GetToken, id: string): Promise<void> {
    requireOk(await authenticatedFetch(getToken, recipeUrl(id), { method: 'DELETE' }), 'Could not delete this recipe. Please try again.');
}

function requireOk(response: Response, failureText: string) {
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error(failureText);
}
