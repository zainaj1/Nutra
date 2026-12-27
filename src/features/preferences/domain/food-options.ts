export type FoodOption = { id: string; label: string };

/** The allergens the backend can check. IDs are part of its contract. */
export const ALLERGENS: readonly FoodOption[] = [
    { id: 'peanuts', label: 'Peanuts' },
    { id: 'tree_nuts', label: 'Tree nuts' },
    { id: 'milk', label: 'Milk' },
    { id: 'eggs', label: 'Eggs' },
    { id: 'fish', label: 'Fish' },
    { id: 'shellfish', label: 'Shellfish' },
    { id: 'wheat_gluten', label: 'Wheat and gluten' },
    { id: 'soy', label: 'Soy' },
    { id: 'sesame', label: 'Sesame' },
    { id: 'mustard', label: 'Mustard' },
];

export const HALAL_DIET = 'halal';

export const DIETS: readonly FoodOption[] = [
    { id: 'vegetarian', label: 'Vegetarian' },
    { id: 'vegan', label: 'Vegan' },
    { id: 'pescatarian', label: 'Pescatarian' },
    { id: HALAL_DIET, label: 'Halal' },
];
