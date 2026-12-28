import type { PersonalRecipe } from '../types';

/** The text in each field of the form. Ingredients and instructions have one item per line. */
export type RecipeFormText = { name: string; servings: string; ingredients: string; instructions: string };
export type RecipeFormErrors = Partial<Record<keyof RecipeFormText, string>>;
export type CheckedRecipe = { entry: Omit<PersonalRecipe, 'id'> } | { errors: RecipeFormErrors };

// The backend refuses anything beyond these limits.
export const MAX_NAME_LENGTH = 120;
const MAX_SERVINGS = 100;
const MAX_LINES = 100;
const MAX_LINE_LENGTH = 2000;

const BULLET = /^[-*•]\s+/;
// The page numbers the steps itself. "1.5 cups" has no space after the point, so it stays.
const STEP_NUMBER = /^\d+[.)]\s+/;

/** Turn the text into a recipe, or say what is wrong with each field. */
export function checkRecipe(text: RecipeFormText): CheckedRecipe {
    const name = text.name.trim();
    const servings = parseServings(text.servings);
    const ingredients = readLines(text.ingredients, BULLET);
    const instructions = readLines(text.instructions, BULLET, STEP_NUMBER);
    const errors: RecipeFormErrors = {
        ...(!name && { name: 'Enter a name for your recipe.' }),
        ...(servings === null && { servings: `Enter a whole number from 1 to ${MAX_SERVINGS}.` }),
        ...describeLines('ingredients', ingredients, 'Enter at least one ingredient.'),
        ...describeLines('instructions', instructions, 'Enter at least one step.'),
    };
    if (servings === null || Object.keys(errors).length > 0) return { errors };
    return { entry: { name, servings, ingredients, instructions } };
}

function parseServings(text: string): number | null {
    const servings = /^\d+$/.test(text.trim()) ? Number(text) : 0;
    return servings >= 1 && servings <= MAX_SERVINGS ? servings : null;
}

function readLines(text: string, ...prefixes: RegExp[]): string[] {
    return text.split('\n')
        .map(line => prefixes.reduce((rest, prefix) => rest.replace(prefix, ''), line.trim()).trim())
        .filter(Boolean);
}

function describeLines(field: 'ingredients' | 'instructions', lines: string[], missingText: string): RecipeFormErrors {
    if (lines.length === 0) return { [field]: missingText };
    if (lines.length > MAX_LINES) return { [field]: `Use at most ${MAX_LINES} lines.` };
    if (lines.some(line => line.length > MAX_LINE_LENGTH)) return { [field]: `Keep each line under ${MAX_LINE_LENGTH} characters.` };
    return {};
}
