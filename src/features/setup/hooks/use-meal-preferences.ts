import { addDays, DAYS_IN_WEEK, mondayOf, toCalendarDay, weekFrom, type CalendarDay } from '@/src/lib/calendar-day';
import { useToday } from '@/src/lib/use-today';
import { useAuth } from '@clerk/expo';
import { useEffect, useState } from 'react';
import { loadPrepDraft, savePrepDraft } from '../api/prep-draft';
import { DEFAULT_MEALS_PER_DAY, MEALS_PER_DAY_LIMITS, PEOPLE_LIMITS } from '../domain/setup-limits';

const toggle = (list: string[], item: string) => list.includes(item) ? list.filter(other => other !== item) : [...list, item];

export type CookingWeek = 'this' | 'next';

/** The answers about the week to plan. They are kept on the device, so leaving setup loses nothing. */
export function useMealPreferences() {
    const { userId } = useAuth();
    const today = useToday();
    const [week, setWeek] = useState<CookingWeek>('this');
    const [chosenDates, setChosenDates] = useState<CalendarDay[]>([]);
    const [meals, setMeals] = useState<string[]>([]);
    const [people, setPeople] = useState(PEOPLE_LIMITS.min);
    const [chosenMealsPerDay, setChosenMealsPerDay] = useState(DEFAULT_MEALS_PER_DAY);
    const [isRestored, setIsRestored] = useState(false);

    useEffect(() => {
        if (!userId) return;
        let active = true;
        void loadPrepDraft(userId).then(draft => {
            if (!active) return;
            if (draft) {
                // An answer given while the draft was loading is newer.
                setChosenDates(dates => dates.length > 0 ? dates : draft.cookingDates);
                setMeals(selected => selected.length > 0 ? selected : draft.meals);
                setPeople(count => count === PEOPLE_LIMITS.min ? draft.people : count);
                setChosenMealsPerDay(count => count === DEFAULT_MEALS_PER_DAY ? draft.mealsPerDay : count);
                if (draft.cookingDates.some(day => mondayOf(day) > mondayOf(toCalendarDay(new Date())))) setWeek('next');
            }
            setIsRestored(true);
        });
        return () => { active = false; };
    }, [userId]);

    useEffect(() => {
        // Saving sooner would replace the draft with an empty form.
        if (userId && isRestored) void savePrepDraft(userId, { cookingDates: chosenDates, meals, people, mealsPerDay: chosenMealsPerDay });
    }, [userId, isRestored, chosenDates, meals, people, chosenMealsPerDay]);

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
