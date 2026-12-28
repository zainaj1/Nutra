import { ErrorNotice } from '@/components/error-notice';
import { ListGroup } from '@/components/design/list-group';
import { Text, TouchableOpacity, View } from 'react-native';
import { describePersonalRecipe } from '../domain/format-recipe';
import { useCookingSteps } from '../hooks/use-cooking-steps';
import type { PersonalRecipesState } from '../hooks/use-personal-recipes';
import type { PersonalRecipe } from '../types';
import { RecipeSteps } from './recipe-steps';
import { RecipesLoading } from './recipes-loading';

/** Stands in for a plan's ID where checked steps are kept. No plan has this ID. */
const NO_PLAN = 'personal';

type PersonalRecipePageProps = { recipeId: string; state: PersonalRecipesState; onRetry: () => void; onDelete: () => void };

export function PersonalRecipePage({ recipeId, state: { recipes, error }, onRetry, onDelete }: PersonalRecipePageProps) {
    const recipe = recipes?.find(({ id }) => id === recipeId);
    // A recipe from an earlier visit is still good for cooking when it cannot be loaded again.
    if (recipe) return <WrittenRecipe recipe={recipe} onDelete={onDelete} />;
    if (error) return <ErrorNotice title="Recipe unavailable" message={error} action={{ label: 'Retry', onPress: onRetry }} />;
    if (recipes) return <ErrorNotice title="Recipe not found" message="This recipe was deleted." />;
    return <RecipesLoading />;
}

function WrittenRecipe({ recipe, onDelete }: { recipe: PersonalRecipe; onDelete: () => void }) {
    const instructions = recipe.instructions.map((description, index) => ({ step: index + 1, description }));
    const cooking = useCookingSteps(NO_PLAN, recipe.id, instructions.length);
    return (
        <View className="gap-3">
            <Text accessibilityRole="header" className="text-recipe-title font-bold text-studio-main">{recipe.name}</Text>
            <Text className="text-supporting text-studio-muted">{describePersonalRecipe(recipe)}</Text>
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-3">Ingredients</Text>
            <ListGroup>
                {recipe.ingredients.map((line, index) => <Text key={index} className="px-4 py-3.5 text-body text-studio-main">{line}</Text>)}
            </ListGroup>
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-3">Steps</Text>
            <RecipeSteps recipe={{ instructions, ingridents: [] }} cooking={cooking} />
            <TouchableOpacity accessibilityRole="button" onPress={onDelete} className="self-start min-h-[44px] justify-center mt-3">
                <Text className="text-label font-semibold text-studio-error">Delete recipe</Text>
            </TouchableOpacity>
        </View>
    );
}
