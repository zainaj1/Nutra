import { ErrorNotice } from '@/components/error-notice';
import type { HomeRecipesState } from '../hooks/use-home-recipes';
import type { Recipe } from '../types';
import { NoPlan, type NoPlanProps } from './no-plan';
import { RecipeList } from './recipe-list';
import { RecipesLoading } from './recipes-loading';
import { UnfinishedPlanCard } from './unfinished-plan-card';

type HomeRecipesViewProps = NoPlanProps & {
    state: HomeRecipesState;
    onOpenRecipe: (recipe: Recipe) => void;
    onContinuePlan: (planId: string) => void;
    onRetry: () => void;
    onViewGroceries: (planId: string) => void;
};

/** Show the view that matches the state of Home's recipes. */
export function HomeRecipesView({
    state, onOpenRecipe, onSetUp, onPlanWeek, onContinuePlan, onRetry, onViewGroceries,
}: HomeRecipesViewProps) {
    if (state.kind === 'loading') return <RecipesLoading />;
    if (state.kind === 'error') {
        return <ErrorNotice title="Recipes unavailable" message={state.message} action={{ label: 'Retry', onPress: onRetry }} />;
    }
    const { planSetup, recipes, generationId, unfinishedPlanId } = state.result;
    if (unfinishedPlanId) return <UnfinishedPlanCard onContinue={() => onContinuePlan(unfinishedPlanId)} onStartNew={onSetUp} />;
    if (!planSetup || recipes.length === 0) return <NoPlan onSetUp={onSetUp} onPlanWeek={onPlanWeek} />;
    return (
        <RecipeList
            recipes={recipes}
            onOpenRecipe={onOpenRecipe}
            onViewGroceries={generationId ? () => onViewGroceries(generationId) : undefined}
        />
    );
}
