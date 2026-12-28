import { ErrorNotice } from '@/components/error-notice';
import { Text, TouchableOpacity, View } from 'react-native';
import { describeTimeAndCalories } from '../domain/format-recipe';
import type { HomeRecipesState } from '../hooks/use-home-recipes';
import { RecipeRows } from './recipe-rows';
import { RecipesLoading } from './recipes-loading';

type RecipeLibraryProps = {
    state: HomeRecipesState;
    onOpenRecipe: (planId: string, recipeId: string) => void;
    onRetry: () => void;
    onGoToToday: () => void;
};

/** The recipes of the current plan. */
export function RecipeLibrary({ state, onOpenRecipe, onRetry, onGoToToday }: RecipeLibraryProps) {
    if (state.kind === 'loading') return <RecipesLoading />;
    if (state.kind === 'error') {
        return <ErrorNotice title="Recipes unavailable" message={state.message} action={{ label: 'Retry', onPress: onRetry }} />;
    }
    const { recipes, generationId } = state.result;
    if (!generationId || recipes.length === 0) return <NoRecipes onGoToToday={onGoToToday} />;
    return (
        <View className="gap-3">
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">This week</Text>
            <RecipeRows recipes={recipes} describe={describeTimeAndCalories} onOpenRecipe={recipeId => onOpenRecipe(generationId, recipeId)} />
        </View>
    );
}

/** Today knows whether to start, continue or introduce a plan, so this only points there. */
function NoRecipes({ onGoToToday }: { onGoToToday: () => void }) {
    return (
        <View className="rounded-group border border-studio-border bg-studio-card p-5">
            <Text accessibilityRole="header" className="text-headline font-semibold text-studio-main mb-2">No recipes this week</Text>
            <Text className="text-supporting text-studio-muted">Your recipes appear here once your plan is ready.</Text>
            <TouchableOpacity accessibilityRole="button" className="self-start mt-5 rounded-button bg-studio-primary px-6 py-4" onPress={onGoToToday}>
                <Text className="text-label font-semibold text-white">Go to Today</Text>
            </TouchableOpacity>
        </View>
    );
}
