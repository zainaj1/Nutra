import type { FoodPreferences } from '../types';
import { findFoodListError, formatFoodList, parseFoodList } from './food-list';

/** The form's answers. Lists stay as typed until they are saved. */
export type PreferencesDraft = { allergies: string[]; diets: string[]; excluded: string; liked: string; cuisines: string };

export function toDraft(preferences: FoodPreferences): PreferencesDraft {
    return {
        allergies: preferences.allergies,
        diets: preferences.diets,
        excluded: formatFoodList(preferences.excludedIngredients),
        liked: formatFoodList(preferences.likedIngredients),
        cuisines: formatFoodList(preferences.favouriteCuisines),
    };
}

export function toPreferences(draft: PreferencesDraft): FoodPreferences {
    return {
        allergies: draft.allergies,
        diets: draft.diets,
        excludedIngredients: parseFoodList(draft.excluded),
        likedIngredients: parseFoodList(draft.liked),
        favouriteCuisines: parseFoodList(draft.cuisines),
    };
}

export function canSaveDraft({ excluded, liked, cuisines }: PreferencesDraft): boolean {
    return [excluded, liked, cuisines].every(text => findFoodListError(text) === null);
}

export function toggled(ids: string[], id: string): string[] {
    return ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id];
}
