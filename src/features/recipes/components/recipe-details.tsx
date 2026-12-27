import { SegmentedControl } from '@/components/design/segmented-control';
import { Text, View } from 'react-native';
import { mealLabel } from '../domain/format-recipe';
import type { CookingSteps } from '../hooks/use-cooking-steps';
import type { Recipe } from '../types';
import { NutritionRow } from './nutrition-row';
import { RecipeImage } from './recipe-image';
import { RecipeIngredients } from './recipe-ingredients';
import { RecipeSteps } from './recipe-steps';

export type RecipeSection = 'ingredients' | 'steps';

type RecipeDetailsProps = {
    recipe: Recipe;
    otherRecipes: Recipe[];
    cooking: CookingSteps;
    section: RecipeSection;
    onEditServings: () => void;
    onSelectSection: (section: RecipeSection) => void;
    /** Says how far down the page the sections start. */
    onSectionLayout: (top: number) => void;
};

export function RecipeDetails({
    recipe, otherRecipes, cooking, section, onEditServings, onSelectSection, onSectionLayout,
}: RecipeDetailsProps) {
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
            <View className="mt-5 mb-3" onLayout={({ nativeEvent }) => onSectionLayout(nativeEvent.layout.y)}>
                <SegmentedControl selected={section} onSelect={onSelectSection}
                    options={[{ value: 'ingredients', label: 'Ingredients' }, describeStepsTab(cooking.checkedSteps.length, recipe.instructions.length)]} />
            </View>
            {section === 'ingredients'
                ? <RecipeIngredients ingredients={recipe.ingridents} otherRecipes={otherRecipes} servings={recipe.serving_size}
                    onEditServings={onEditServings} />
                : <RecipeSteps recipe={recipe} cooking={cooking} />}
        </View>
    );
}

function describeStepsTab(done: number, total: number) {
    if (total === 0) return { value: 'steps' as const, label: 'Steps' };
    return { value: 'steps' as const, label: `Steps · ${done}/${total}`, accessibilityLabel: `Steps, ${done} of ${total} done` };
}
