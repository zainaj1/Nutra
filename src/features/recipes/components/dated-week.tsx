import { WeekStrip } from '@/components/design/week-strip';
import { DayPanel, isSameMeal, useDailyTargets, useMealLogs } from '@/src/features/progress';
import { describeDay, type CalendarDay } from '@/src/lib/calendar-day';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { findNextMeal, mealsOn, planDays, type PlannedMeal } from '../domain/dated-week';
import { findTrades } from '../domain/meal-trades';
import type { MealOccurrence, Recipe } from '../types';
import { DayMeals } from './day-meals';
import { MealSwapSheet } from './meal-swap-sheet';
import { NextMealCard } from './next-meal-card';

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
    const [swappingId, setSwappingId] = useState<string | null>(null);
    // A plan that starts later opens on its first day.
    const day = chosenDay ?? (days.includes(today) ? today : days[0]);
    const isToday = day === today;
    const dayMeals = mealsOn(day, meals, recipes);
    const isLogged = ({ occurrence }: PlannedMeal) => logs.kind === 'ready'
        && logs.logs.some(log => isSameMeal(log, { ...occurrence, generation_id: planId }));
    const featured = isToday ? findNextMeal(dayMeals.filter(meal => !isLogged(meal)), new Date().getHours()) : dayMeals[0];
    const openMeal = ({ occurrence, recipe }: PlannedMeal) => onOpenMeal(recipe.recipe_id, occurrence.occurrence_id);
    const week = days.flatMap(weekDay => mealsOn(weekDay, meals, recipes));
    // A logged meal keeps its place, so wait until the logs are known.
    const tradesFor = (meal: PlannedMeal) => logs.kind === 'ready' ? findTrades(meal, week, today, isLogged) : [];
    const swapping = week.find(({ occurrence }) => occurrence.occurrence_id === swappingId);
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
            <DayMeals meals={dayMeals} isLogged={isLogged} canSwap={meal => tradesFor(meal).length > 0} onOpenMeal={openMeal}
                onSwap={({ occurrence }) => setSwappingId(occurrence.occurrence_id)} />
            {swapping && (
                <MealSwapSheet key={swappingId} planId={planId} meal={swapping} options={tradesFor(swapping)} onClose={() => setSwappingId(null)} />
            )}
        </View>
    );
}

function SectionTitle({ text }: { text: string }) {
    return <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-3">{text}</Text>;
}
