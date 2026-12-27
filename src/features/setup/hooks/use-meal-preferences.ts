import { addDays, DAYS_IN_WEEK, mondayOf, weekFrom, type CalendarDay } from '@/src/lib/calendar-day';
import { useToday } from '@/src/lib/use-today';
import { useState } from 'react';
import { DEFAULT_MEALS_PER_DAY, MEALS_PER_DAY_LIMITS, PEOPLE_LIMITS } from '../domain/setup-limits';

const toggle = (list: string[], item: string) => list.includes(item) ? list.filter(other => other !== item) : [...list, item];

export type CookingWeek = 'this' | 'next';

export function useMealPreferences() {
    const today = useToday();
    const [week, setWeek] = useState<CookingWeek>('this');
    const [chosenDates, setChosenDates] = useState<CalendarDay[]>([]);
    const [meals, setMeals] = useState<string[]>([]);
    const [people, setPeople] = useState(PEOPLE_LIMITS.min);
    const [chosenMealsPerDay, setChosenMealsPerDay] = useState(DEFAULT_MEALS_PER_DAY);
    // Planning another meal can raise the count, but never lowers what the user chose.
    const mealsPerDay = Math.max(chosenMealsPerDay, meals.length);
    const monday = week === 'this' ? mondayOf(today) : addDays(mondayOf(today), DAYS_IN_WEEK);
    const days = weekFrom(monday);
    // The page can stay open past midnight, when a chosen day becomes too late or moves to another week.
    const cookingDates = days.filter(day => day >= today && chosenDates.includes(day));

    function selectWeek(next: CookingWeek) {
        if (next === week) return;
        setWeek(next);
        setChosenDates([]);
    }

    return {
        cookingWeek: { week, days, today, selectedDates: cookingDates },
        cookingDates, meals, people, mealsPerDay, selectWeek,
        toggleCookingDate: (day: CalendarDay) => setChosenDates(dates => toggle(dates, day)),
        toggleMeal: (meal: string) => setMeals(selected => toggle(selected, meal)),
        addPerson: () => setPeople(count => Math.min(PEOPLE_LIMITS.max, count + 1)),
        removePerson: () => setPeople(count => Math.max(PEOPLE_LIMITS.min, count - 1)),
        addMealPerDay: () => setChosenMealsPerDay(Math.min(MEALS_PER_DAY_LIMITS.max, mealsPerDay + 1)),
        removeMealPerDay: () => setChosenMealsPerDay(Math.max(MEALS_PER_DAY_LIMITS.min, meals.length, mealsPerDay - 1)),
        canContinue: cookingDates.length > 0 && meals.length > 0,
    };
}
