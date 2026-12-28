import { ListGroup } from '@/components/design/list-group';
import { describeMeal, RecipeImage, type Recipe } from '@/src/features/recipes';
import { Text, TouchableOpacity, View } from 'react-native';

type ReviewRecipesProps = {
    recipes: Recipe[];
    onOpenRecipe: (recipeId: string) => void;
    /** Missing for a locked plan. */
    onChangeRecipe?: (recipeId: string) => void;
    disabled: boolean;
};

/** The plan's recipes. "Change" is a button of its own, so that looking at a recipe never starts a replacement. */
export function ReviewRecipes({ recipes, onOpenRecipe, onChangeRecipe, disabled }: ReviewRecipesProps) {
    return (
        <ListGroup>
            {recipes.map(recipe => (
                <View key={recipe.recipe_id} className="flex-row items-center pr-2">
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`View recipe: ${recipe.name}`}
                        onPress={() => onOpenRecipe(recipe.recipe_id)} className="flex-1 flex-row items-center gap-3 pl-4 py-3.5">
                        <RecipeImage recipe={recipe} />
                        <View className="flex-1 gap-0.5">
                            <Text className="text-label font-semibold text-studio-main">{recipe.name}</Text>
                            <Text className="text-supporting text-studio-muted">{describeMeal(recipe)}</Text>
                        </View>
                    </TouchableOpacity>
                    {onChangeRecipe && (
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Change ${recipe.name}`} disabled={disabled}
                            accessibilityState={{ disabled }} onPress={() => onChangeRecipe(recipe.recipe_id)}
                            className="min-h-[44px] px-3 items-center justify-center">
                            <Text className="text-label font-semibold text-studio-link">Change</Text>
                        </TouchableOpacity>
                    )}
                </View>
            ))}
        </ListGroup>
    );
}
