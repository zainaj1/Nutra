import type { Recipe } from '@/src/features/recipes';

export type GrocerySummary = {
    ingredientCount: number;
    /** Ingredients that more than one recipe uses, most used first. */
    shared: string[];
};

/** Preview the grocery list, which the server makes when the plan is locked. It groups names the same way. */
export function summariseGroceries(recipes: Recipe[]): GrocerySummary {
    const uses = new Map<string, { name: string; recipeIds: Set<string> }>();
    for (const recipe of recipes) {
        for (const { name } of recipe.ingridents) {
            const shownName = name.trim().split(/\s+/).join(' ');
            const key = shownName.toLowerCase();
            const use = uses.get(key) ?? { name: shownName, recipeIds: new Set<string>() };
            use.recipeIds.add(recipe.recipe_id);
            uses.set(key, use);
        }
    }
    const shared = [...uses.values()].filter(use => use.recipeIds.size > 1).sort((a, b) => b.recipeIds.size - a.recipeIds.size);
    return { ingredientCount: uses.size, shared: shared.map(use => use.name) };
}

const SHOWN_SHARED_INGREDIENTS = 3;

export function describeGroceries({ ingredientCount, shared }: GrocerySummary): string {
    const total = `Your list combines ${ingredientCount} ${ingredientCount === 1 ? 'ingredient' : 'ingredients'}.`;
    if (shared.length === 0) return total;
    const names = shared.slice(0, SHOWN_SHARED_INGREDIENTS).join(', ').replace(/, ([^,]*)$/, ' and $1');
    return `${total} ${shared.length > SHOWN_SHARED_INGREDIENTS ? 'More than one recipe uses ingredients such as' : 'More than one recipe uses'} ${names}.`;
}
