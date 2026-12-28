import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { needsRecipe } from '@/src/features/plan';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { Text, View } from 'react-native';
import { describeMeal } from '../domain/format-recipe';
import { describeNextPlan } from '../domain/describe-next-plan';
import { useNextPlan } from '../hooks/use-next-plan';
import type { MealOccurrence, Recipe } from '../types';
import { DatedWeek } from './dated-week';
import { RecipeRows } from './recipe-rows';

/** The link to food at home that needs using soon. */
export type UseSoonLink = { description: string; onPress: () => void };

type MealPlanProps = {
    planId: string;
    recipes: Recipe[];
    /** Empty for a plan without dates, which lists all its recipes instead of one day's. */
    meals: MealOccurrence[];
    today: CalendarDay;
    /** What is left to buy, once known. */
    groceriesDescription?: string;
    /** Food at home that needs using. Left out when there is none. */
    useSoon?: UseSoonLink;
    /** `occurrenceId` says which day's meal it is. A plan without dates has none. */
    onOpenRecipe: (recipeId: string, occurrenceId?: string) => void;
    onOpenProgress: (day: CalendarDay) => void;
    onViewGroceries: () => void;
    onReviewPlan: (planId: string) => void;
    onContinuePlan: (planId: string) => void;
};

/** Today's view of the current plan. */
export function MealPlan({
    planId, recipes, meals, today, groceriesDescription = 'Everything your recipes need', useSoon, onOpenRecipe, onOpenProgress, onViewGroceries, onReviewPlan,
    onContinuePlan,
}: MealPlanProps) {
    const nextPlan = useNextPlan(planId);
    return (
        <View className="gap-3">
            {meals.length > 0
                ? <DatedWeek planId={planId} recipes={recipes} meals={meals} today={today} onOpenMeal={onOpenRecipe} onOpenProgress={onOpenProgress} />
                : <AllMeals recipes={recipes} onOpenRecipe={onOpenRecipe} />}
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-4">Kitchen check</Text>
            <ListGroup>
                <ListRow icon="bag-outline" title="Groceries" description={groceriesDescription}
                    accessibilityLabel="View groceries" showChevron onPress={onViewGroceries} />
                {useSoon && <ListRow icon="time-outline" title="Use soon" showChevron {...useSoon} />}
                <ListRow icon="lock-closed-outline" title="Your prep" description="See or change the recipes of this plan"
                    accessibilityLabel="Open your prep" showChevron onPress={() => onReviewPlan(planId)} />
            </ListGroup>
            {nextPlan && (
                <>
                    <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-4">Coming up</Text>
                    <ListGroup>
                        <ListRow icon="calendar-outline" {...describeNextPlan(nextPlan)} showChevron
                            onPress={() => (needsRecipe(nextPlan) ? onContinuePlan : onReviewPlan)(nextPlan.generation_id)} />
                    </ListGroup>
                </>
            )}
        </View>
    );
}

function AllMeals({ recipes, onOpenRecipe }: Pick<MealPlanProps, 'recipes' | 'onOpenRecipe'>) {
    return (
        <>
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Meal plan</Text>
            <RecipeRows recipes={recipes} describe={recipe => describeMeal(recipe)} onOpenRecipe={onOpenRecipe} />
        </>
    );
}
