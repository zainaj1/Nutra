import type { ReviewedChange } from '@/components/design/review-sheet';
import type { FoodPreferences } from '../types';
import { formatFoodList } from './food-list';
import { ALLERGENS, DIETS, type FoodOption } from './food-options';

/** What saving would change, in the order of the form. Empty when nothing would. */
export function comparePreferences(before: FoodPreferences, after: FoodPreferences): ReviewedChange[] {
    const [old, next] = [before, after].map(describeEach);
    return Object.keys(old).filter(label => old[label] !== next[label]).map(label => ({
        label, before: old[label] || 'None', after: next[label] || 'None',
    }));
}

/** The diets and allergies in a few words, for a summary. Empty without any. */
export function describeRestrictions({ diets, allergies }: FoodPreferences): string {
    const allergyCount = `${allergies.length} ${allergies.length === 1 ? 'allergy' : 'allergies'}`;
    return [describeOptions(DIETS, diets), allergies.length > 0 && allergyCount].filter(Boolean).join(' · ');
}

function describeEach(preferences: FoodPreferences): Record<string, string> {
    return {
        Allergies: describeOptions(ALLERGENS, preferences.allergies),
        Diet: describeOptions(DIETS, preferences.diets),
        Excluded: formatFoodList(preferences.excludedIngredients),
        Preferred: formatFoodList(preferences.likedIngredients),
        Cuisines: formatFoodList(preferences.favouriteCuisines),
    };
}

/** In the order of the options, so that choosing one again is not a change. An ID from a newer server is shown as it is. */
function describeOptions(options: readonly FoodOption[], ids: string[]): string {
    const known = options.filter(option => ids.includes(option.id)).map(option => option.label);
    const unknown = ids.filter(id => !options.some(option => option.id === id));
    return formatFoodList([...known, ...unknown]);
}
