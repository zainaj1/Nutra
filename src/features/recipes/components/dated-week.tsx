import { WeekStrip } from '@/components/design/week-strip';
import { describeDay, formatDay, type CalendarDay } from '@/src/lib/calendar-day';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { findNextMeal, mealsOn, planDays, type PlannedMeal } from '../domain/dated-week';
import { describeMeal } from '../domain/format-recipe';
import type { MealOccurrence, Recipe } from '../types';
import { NextMealCard } from './next-meal-card';
import { RecipeRows } from './recipe-rows';

type DatedWeekProps = {
    recipes: Recipe[];
    /** At least one meal. */
    meals: MealOccurrence[];
    today: CalendarDay;
    onOpenRecipe: (recipeId: string) => void;
};

/** The plan's seven days, and the meals of the chosen one. */
export function DatedWeek({ recipes, meals, today, onOpenRecipe }: DatedWeekProps) {
    const days = planDays(meals);
    const [chosenDay, setChosenDay] = useState<CalendarDay | null>(null);
    // A plan that starts later opens on its first day.
    const day = chosenDay ?? (days.includes(today) ? today : days[0]);
    const isToday = day === today;
    const dayMeals = mealsOn(day, meals, recipes);
    const featured = isToday ? findNextMeal(dayMeals, new Date().getHours()) : dayMeals[0];
    const cookingDays = [...new Set(meals.map(meal => meal.cooking_date))];
    return (
        <View className="gap-3">
            <WeekStrip days={days} selectedDays={[day]} onPress={setChosenDay} marked={{ days: cookingDays, meaning: 'cooking day' }} />
            {featured && (
                <>
                    <SectionTitle text={isToday ? 'Up next' : describeDay(day)} />
                    <NextMealCard meal={featured} onPress={() => onOpenRecipe(featured.recipe.recipe_id)} />
                </>
            )}
            <SectionTitle text="Meal plan" />
            <DayMeals meals={dayMeals} onOpenRecipe={onOpenRecipe} />
        </View>
    );
}

function DayMeals({ meals, onOpenRecipe }: { meals: PlannedMeal[]; onOpenRecipe: (recipeId: string) => void }) {
    if (meals.length === 0) return <Text className="text-supporting text-studio-muted">No meals planned for this day.</Text>;
    // Every meal of a day comes from the same cooking day.
    const { day, cooking_date: cookingDate } = meals[0].occurrence;
    const mealOf = new Map(meals.map(({ occurrence, recipe }) => [recipe.recipe_id, occurrence.meal]));
    return (
        <>
            <Text className="text-supporting text-studio-muted">
                {cookingDate === day ? 'Cooking day' : `Cooked on ${formatDay(cookingDate, { weekday: 'long' })}`}
            </Text>
            <RecipeRows recipes={meals.map(meal => meal.recipe)} onOpenRecipe={onOpenRecipe}
                describe={recipe => describeMeal(recipe, mealOf.get(recipe.recipe_id))} />
        </>
    );
}

function SectionTitle({ text }: { text: string }) {
    return <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-3">{text}</Text>;
}
