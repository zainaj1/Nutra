import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { formatNumber } from '../domain/format-recipe';
import { describeSharing } from '../domain/shared-ingredients';
import type { Recipe } from '../types';

type Ingredient = Recipe['ingridents'][number];

export type IngredientActions = {
    onEditServings: () => void;
    canSwap: (ingredientName: string) => boolean;
    onSwap: (ingredientName: string) => void;
};

type RecipeIngredientsProps = { recipe: Recipe; otherRecipes: Recipe[]; actions: IngredientActions };

export function RecipeIngredients({ recipe, otherRecipes, actions }: RecipeIngredientsProps) {
    const { ingridents: ingredients, serving_size: servings, substitutions = [] } = recipe;
    if (ingredients.length === 0) return <Text className="py-4 text-supporting text-studio-muted">No ingredients provided.</Text>;
    return (
        <View>
            {/* Quantities are for the batch, nutrition is for one serving, so say which is which. */}
            <View className="flex-row items-center justify-between gap-3">
                <Text accessibilityLiveRegion="polite" className="flex-1 py-2 text-supporting text-studio-muted">
                    {servings === 1 ? 'Quantities for 1 serving' : `Quantities for all ${servings} servings`}
                </Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Edit servings" onPress={actions.onEditServings}
                    className="flex-row items-center gap-1.5 min-h-[44px]">
                    <Ionicons name="pencil-outline" size={18} color={colors.link} />
                    <Text className="text-supporting font-semibold text-studio-link">Edit servings</Text>
                </TouchableOpacity>
            </View>
            {ingredients.map((ingredient, index) => (
                <IngredientRow key={`${ingredient.name}-${index}`} ingredient={ingredient} sharing={describeSharing(ingredient.name, otherRecipes)}
                    originalName={substitutions.find(({ position }) => position === index)?.original.name}
                    onSwap={actions.canSwap(ingredient.name) ? () => actions.onSwap(ingredient.name) : undefined} />
            ))}
        </View>
    );
}

type IngredientRowProps = {
    ingredient: Ingredient;
    sharing: string | null;
    /** What the user replaced with this ingredient. */
    originalName?: string;
    /** Left out when nothing can replace it. */
    onSwap?: () => void;
};

function IngredientRow({ ingredient, sharing, originalName, onSwap }: IngredientRowProps) {
    const { calories, protein, carbohydrates, fat } = ingredient.nutritionPerServing;
    return (
        <View className="border-b border-studio-border py-4 gap-1">
            <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-label font-semibold text-studio-main">{ingredient.name}</Text>
                <Text className="flex-shrink text-supporting text-studio-muted">{formatNumber(ingredient.quantity)} {ingredient.unit ?? 'count'}</Text>
                {onSwap && (
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Swap ${ingredient.name}`} onPress={onSwap}
                        className="min-h-[44px] -my-3 pl-2 justify-center">
                        <Text className="text-supporting font-semibold text-studio-link">Swap</Text>
                    </TouchableOpacity>
                )}
            </View>
            {originalName && <Text className="text-supporting text-studio-muted">Instead of {originalName}</Text>}
            {sharing && <Text className="text-supporting text-studio-muted">{sharing}</Text>}
            <Text className="text-caption text-studio-muted">
                Per serving: {calories == null ? '—' : formatNumber(calories)} kcal · {formatNumber(protein)}g protein · {formatNumber(carbohydrates)}g carbs · {formatNumber(fat)}g fat
            </Text>
        </View>
    );
}
