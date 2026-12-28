import type { Recipe } from '../types';

/** Names with the same key are one item on the grocery list. The server groups them the same way. */
export function ingredientKey(name: string): string {
    return name.trim().split(/\s+/).join(' ').toLowerCase();
}

/** "Shared with 1 other recipe", or null when no other recipe uses the ingredient. */
export function describeSharing(ingredientName: string, otherRecipes: Recipe[]): string | null {
    const key = ingredientKey(ingredientName);
    const count = otherRecipes.filter(recipe => recipe.ingridents.some(({ name }) => ingredientKey(name) === key)).length;
    if (count === 0) return null;
    return `Shared with ${count} other ${count === 1 ? 'recipe' : 'recipes'}`;
}
