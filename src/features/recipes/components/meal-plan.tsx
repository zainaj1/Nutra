import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { Text, View } from 'react-native';
import { describeMeal } from '../domain/format-recipe';
import type { MealOccurrence, Recipe } from '../types';
import { DatedWeek } from './dated-week';
import { RecipeRows } from './recipe-rows';

type MealPlanProps = {
    recipes: Recipe[];
    /** Empty for a plan without dates, which lists all its recipes instead of one day's. */
    meals: MealOccurrence[];
    today: CalendarDay;
    onOpenRecipe: (recipeId: string) => void;
    onViewGroceries: () => void;
};

/** Today's view of the current plan. */
export function MealPlan({ recipes, meals, today, onOpenRecipe, onViewGroceries }: MealPlanProps) {
    return (
        <View className="gap-3">
            {meals.length > 0
                ? <DatedWeek recipes={recipes} meals={meals} today={today} onOpenRecipe={onOpenRecipe} />
                : <AllMeals recipes={recipes} onOpenRecipe={onOpenRecipe} />}
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-4">Kitchen check</Text>
            <ListGroup>
                <ListRow icon="bag-outline" title="Groceries" description="Everything your recipes need"
                    accessibilityLabel="View groceries" showChevron onPress={onViewGroceries} />
            </ListGroup>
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
