import { WeekStrip } from '@/components/design/week-strip';
import { DayPanel, isSameMeal, useDailyTargets, useMealLogs } from '@/src/features/progress';
import { describeDay, formatDay, type CalendarDay } from '@/src/lib/calendar-day';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { findNextMeal, mealsOn, planDays, type PlannedMeal } from '../domain/dated-week';
import { describeMeal, mealLabel } from '../domain/format-recipe';
import type { MealOccurrence, Recipe } from '../types';
import { NextMealCard } from './next-meal-card';
import { RecipeRows } from './recipe-rows';

type DatedWeekProps = {
    planId: string;
    recipes: Recipe[];
    /** At least one meal. */
    meals: MealOccurrence[];
    today: CalendarDay;
    onOpenMeal: (recipeId: string, occurrenceId: string) => void;
    onOpenProgress: (day: CalendarDay) => void;
};

/** The plan's seven days, and the meals of the chosen one. */
export function DatedWeek({ planId, recipes, meals, today, onOpenMeal, onOpenProgress }: DatedWeekProps) {
    const days = planDays(meals);
    const { state: logs, retry: retryLogs } = useMealLogs(days);
    const { state: targets, retry: retryTargets } = useDailyTargets();
    const [chosenDay, setChosenDay] = useState<CalendarDay | null>(null);
    // A plan that starts later opens on its first day.
    const day = chosenDay ?? (days.includes(today) ? today : days[0]);
    const isToday = day === today;
    const dayMeals = mealsOn(day, meals, recipes);
    const isLogged = ({ occurrence }: PlannedMeal) => logs.kind === 'ready'
        && logs.logs.some(log => isSameMeal(log, { ...occurrence, generation_id: planId }));
    const featured = isToday ? findNextMeal(dayMeals.filter(meal => !isLogged(meal)), new Date().getHours()) : dayMeals[0];
    const openMeal = ({ occurrence, recipe }: PlannedMeal) => onOpenMeal(recipe.recipe_id, occurrence.occurrence_id);
    const cookingDays = [...new Set(meals.map(meal => meal.cooking_date))];
    return (
        <View className="gap-3">
            <WeekStrip days={days} selectedDays={[day]} onPress={setChosenDay} marked={{ days: cookingDays, meaning: 'cooking day' }} />
            <DayPanel day={day} logs={logs} targets={targets} onRetry={() => { retryLogs(); retryTargets(); }} onPress={() => onOpenProgress(day)} />
            {featured && (
                <>
                    <SectionTitle text={isToday ? 'Up next' : describeDay(day)} />
                    <NextMealCard meal={featured} onPress={() => openMeal(featured)} />
                </>
            )}
            <SectionTitle text="Meal plan" />
            <DayMeals meals={dayMeals} isLogged={isLogged} onOpenMeal={openMeal} />
        </View>
    );
}

type DayMealsProps = { meals: PlannedMeal[]; isLogged: (meal: PlannedMeal) => boolean; onOpenMeal: (meal: PlannedMeal) => void };

function DayMeals({ meals, isLogged, onOpenMeal }: DayMealsProps) {
    if (meals.length === 0) return <Text className="text-supporting text-studio-muted">No meals planned for this day.</Text>;
    // Every meal of a day comes from the same cooking day.
    const { day, cooking_date: cookingDate } = meals[0].occurrence;
    // A recipe is eaten at most once a day.
    const mealOf = new Map(meals.map(meal => [meal.recipe.recipe_id, meal]));
    const describe = (recipe: Recipe) => {
        const meal = mealOf.get(recipe.recipe_id);
        if (!meal) return describeMeal(recipe);
        return isLogged(meal) ? `${mealLabel(meal.occurrence.meal)} · Logged` : describeMeal(recipe, meal.occurrence.meal);
    };
    const open = (recipeId: string) => {
        const meal = mealOf.get(recipeId);
        if (meal) onOpenMeal(meal);
    };
    return (
        <>
            <Text className="text-supporting text-studio-muted">
                {cookingDate === day ? 'Cooking day' : `Cooked on ${formatDay(cookingDate, { weekday: 'long' })}`}
            </Text>
            <RecipeRows recipes={meals.map(meal => meal.recipe)} describe={describe} onOpenRecipe={open} />
        </>
    );
}

function SectionTitle({ text }: { text: string }) {
    return <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-3">{text}</Text>;
}
