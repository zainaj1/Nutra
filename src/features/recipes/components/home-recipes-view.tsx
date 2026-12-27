import { ErrorNotice } from '@/components/error-notice';
import type { CalendarDay } from '@/src/lib/calendar-day';
import type { HomeRecipesState } from '../hooks/use-home-recipes';
import { MealPlan, type UseSoonLink } from './meal-plan';
import { NoPlan, type NoPlanProps } from './no-plan';
import { RecipesLoading } from './recipes-loading';
import { UnfinishedPlanCard } from './unfinished-plan-card';

type HomeRecipesViewProps = NoPlanProps & {
    state: HomeRecipesState;
    today: CalendarDay;
    groceriesDescription?: string;
    useSoon?: UseSoonLink;
    onOpenRecipe: (planId: string, recipeId: string, occurrenceId?: string) => void;
    onOpenProgress: (day: CalendarDay) => void;
    onContinuePlan: (planId: string) => void;
    onRetry: () => void;
    onViewGroceries: (planId: string) => void;
    onReviewPlan: (planId: string) => void;
};

/** Show the view that matches the state of Home's recipes. */
export function HomeRecipesView({
    state, today, groceriesDescription, useSoon, onOpenRecipe, onOpenProgress, onSetUp, onPlanWeek, onContinuePlan, onRetry, onViewGroceries,
    onReviewPlan,
}: HomeRecipesViewProps) {
    if (state.kind === 'loading') return <RecipesLoading />;
    if (state.kind === 'error') {
        return <ErrorNotice title="Recipes unavailable" message={state.message} action={{ label: 'Retry', onPress: onRetry }} />;
    }
    const { planSetup, recipes, meals, generationId, unfinishedPlanId, isUnfinishedPlanInReview } = state.result;
    if (unfinishedPlanId) {
        const openPlan = isUnfinishedPlanInReview ? onReviewPlan : onContinuePlan;
        return <UnfinishedPlanCard isInReview={Boolean(isUnfinishedPlanInReview)} onContinue={() => openPlan(unfinishedPlanId)} onStartNew={onSetUp} />;
    }
    if (!planSetup || !generationId || recipes.length === 0) return <NoPlan onSetUp={onSetUp} onPlanWeek={onPlanWeek} />;
    return (
        <MealPlan key={generationId} planId={generationId} recipes={recipes} meals={meals} today={today} groceriesDescription={groceriesDescription}
            useSoon={useSoon}
            onOpenRecipe={(recipeId, occurrenceId) => onOpenRecipe(generationId, recipeId, occurrenceId)} onOpenProgress={onOpenProgress}
            onViewGroceries={() => onViewGroceries(generationId)} onReviewPlan={onReviewPlan} onContinuePlan={onContinuePlan} />
    );
}
