import { Text, View } from 'react-native';
import type { HomeRecipesState } from '../hooks/use-home-recipes';
import type { Recipe } from '../types';
import { NoPlanIntro } from './no-plan-intro';
import { RecipeList } from './recipe-list';
import { RecipesLoading } from './recipes-loading';

type HomeRecipesViewProps = {
    state: HomeRecipesState;
    onOpenRecipe: (recipe: Recipe) => void;
    onStartPlan: () => void;
    onViewGroceries: (planId: string) => void;
};

/** Show the view that matches the state of Home's recipes. */
export function HomeRecipesView({ state, onOpenRecipe, onStartPlan, onViewGroceries }: HomeRecipesViewProps) {
    if (state.kind === 'loading') return <RecipesLoading />;
    if (state.kind === 'error') {
        return (
            <View accessibilityRole="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5">
                <Text className="font-bold text-red-800 mb-2">Recipes unavailable</Text>
                <Text className="text-red-800">{state.message}</Text>
            </View>
        );
    }
    const { planSetup, recipes, generationId } = state.result;
    if (!planSetup || recipes.length === 0) return <NoPlanIntro onStart={onStartPlan} />;
    return (
        <RecipeList
            recipes={recipes}
            onOpenRecipe={onOpenRecipe}
            onViewGroceries={generationId ? () => onViewGroceries(generationId) : undefined}
        />
    );
}
