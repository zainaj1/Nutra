import { SegmentedControl } from '@/components/design/segmented-control';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { mealLabel } from '../domain/format-recipe';
import type { Recipe } from '../types';
import { NutritionRow } from './nutrition-row';
import { RecipeImage } from './recipe-image';
import { RecipeIngredients } from './recipe-ingredients';
import { RecipeSteps } from './recipe-steps';

type Section = 'ingredients' | 'steps';
const SECTIONS: { value: Section; label: string }[] = [
    { value: 'ingredients', label: 'Ingredients' },
    { value: 'steps', label: 'Steps' },
];

export function RecipeDetails({ recipe }: { recipe: Recipe }) {
    const [section, setSection] = useState<Section>('ingredients');
    const { cookTime, difficulty } = recipe.cookingDetails;
    const facts = [mealLabel(recipe.meal_slot), cookTime, `Serves ${recipe.serving_size}`, `Difficulty ${difficulty}`];
    return (
        <View>
            <RecipeImage recipe={recipe} large />
            <View className="flex-row flex-wrap gap-2 mt-4">
                {facts.map(fact => (
                    <View key={fact} className="rounded-full bg-studio-soft px-3 py-1.5">
                        <Text className="text-caption font-semibold text-studio-primary">{fact}</Text>
                    </View>
                ))}
            </View>
            <Text accessibilityRole="header" className="text-recipe-title font-bold text-studio-main mt-4">{recipe.name}</Text>
            <Text className="text-supporting text-studio-muted mt-1 mb-4">Nutrition per serving</Text>
            <NutritionRow macros={recipe.nutritionPerServing} />
            <View className="mt-5 mb-3"><SegmentedControl options={SECTIONS} selected={section} onSelect={setSection} /></View>
            {section === 'ingredients'
                ? <RecipeIngredients ingredients={recipe.ingridents} servings={recipe.serving_size} />
                : <RecipeSteps instructions={recipe.instructions} />}
        </View>
    );
}
