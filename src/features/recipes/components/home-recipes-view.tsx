import { ErrorNotice } from '@/components/error-notice';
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
    if (state.kind === 'error') return <ErrorNotice title="Recipes unavailable" message={state.message} />;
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
