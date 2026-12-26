import { Text, TouchableOpacity, View } from 'react-native';
import type { Recipe } from '../types';
import { RecipeCard } from './recipe-card';

type RecipeListProps = {
    recipes: Recipe[];
    onOpenRecipe: (recipe: Recipe) => void;
    /** Omit to hide the groceries button. */
    onViewGroceries?: () => void;
};

export function RecipeList({ recipes, onOpenRecipe, onViewGroceries }: RecipeListProps) {
    return (
        <View>
            <Text accessibilityRole="header" className="text-2xl font-bold text-studio-textHeading mb-2">Your recipes</Text>
            <Text className="text-gray-500 mb-5">{recipes.length} recipes in your plan · Tap a card to start cooking</Text>
            {onViewGroceries && (
                <TouchableOpacity
                    accessibilityRole="button"
                    className="self-start bg-studio-primary rounded-2xl px-6 py-4 mb-5"
                    onPress={onViewGroceries}
                >
                    <Text className="text-white font-semibold">View groceries</Text>
                </TouchableOpacity>
            )}
            {recipes.map((recipe, index) => (
                <RecipeCard key={`${recipe.recipe_id}-${index}`} recipe={recipe} onPress={() => onOpenRecipe(recipe)} />
            ))}
        </View>
    );
}
