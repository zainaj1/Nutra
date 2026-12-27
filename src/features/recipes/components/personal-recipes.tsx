import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { ErrorNotice } from '@/components/error-notice';
import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { describePersonalRecipe } from '../domain/format-recipe';
import type { PersonalRecipesState } from '../hooks/use-personal-recipes';
import { RecipeImage } from './recipe-image';

type PersonalRecipesProps = {
    state: PersonalRecipesState;
    onRetry: () => void;
    onCreate: () => void;
    onOpenRecipe: (recipeId: string) => void;
};

/** The recipes the user wrote, apart from those of the plan. */
export function PersonalRecipes({ state: { recipes, error }, onRetry, onCreate, onOpenRecipe }: PersonalRecipesProps) {
    return (
        <View className="gap-3">
            <View className="flex-row flex-wrap items-center justify-between gap-x-3">
                <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Your recipes</Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Create recipe" onPress={onCreate}
                    className="flex-row items-center gap-1.5 min-h-[44px]">
                    <Ionicons name="add" size={20} color={colors.link} />
                    <Text className="text-label font-semibold text-studio-link">Create recipe</Text>
                </TouchableOpacity>
            </View>
            {error && <ErrorNotice title="Your recipes are unavailable" message={error} action={{ label: 'Try again', onPress: onRetry }} />}
            {!recipes && !error && <Text accessibilityState={{ busy: true }} className="text-supporting text-studio-muted">Loading…</Text>}
            {recipes?.length === 0 && <Text className="text-supporting text-studio-muted">Recipes you create are kept here. Only you can see them.</Text>}
            {recipes && recipes.length > 0 && (
                <ListGroup>
                    {recipes.map(recipe => (
                        <ListRow key={recipe.id} title={recipe.name} description={describePersonalRecipe(recipe)}
                            leading={<RecipeImage recipe={{ name: recipe.name, image: '' }} />} accessibilityLabel={`View recipe: ${recipe.name}`}
                            accessibilityHint="Opens ingredients and steps" showChevron onPress={() => onOpenRecipe(recipe.id)} />
                    ))}
                </ListGroup>
            )}
        </View>
    );
}
