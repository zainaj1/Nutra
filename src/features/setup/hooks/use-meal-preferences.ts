import { addDays, DAYS_IN_WEEK, mondayOf, toCalendarDay, weekFrom, type CalendarDay } from '@/src/lib/calendar-day';
import { useToday } from '@/src/lib/use-today';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadPlanningDefaults } from '../api/planning-defaults-api';
import { loadPrepDraft, savePrepDraft } from '../api/prep-draft';
import { toggled, useMealAnswers } from './use-meal-answers';

export type CookingWeek = 'this' | 'next';

/**
 * The answers about the week to plan. They are kept on the device, so leaving setup loses nothing.
 * Without any, the form starts with the user's planning defaults.
 */
export function useMealPreferences() {
    const { userId, getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const today = useToday();
    const [week, setWeek] = useState<CookingWeek>('this');
    const [chosenDates, setChosenDates] = useState<CalendarDay[]>([]);
    const [isRestored, setIsRestored] = useState(false);
    const [isEdited, setIsEdited] = useState(false);
    const { answers, chosenMealsPerDay, fillIn, ...changes } = useMealAnswers(() => setIsEdited(true));
    const { people, meals, mealsPerDay } = answers;

    const fillInRef = useRef(fillIn);
    useEffect(() => {
        if (!userId) return;
        let active = true;
        void (async () => {
            const draft = await loadPrepDraft(userId);
            // The form works without defaults, so failing to load them is not worth an error.
            const stored = draft ?? await loadPlanningDefaults(tokenRef.current).catch(() => null);
            if (!active) return;
            if (stored) fillInRef.current(stored);
            if (draft) {
                setChosenDates(dates => dates.length > 0 ? dates : draft.cookingDates);
                if (draft.cookingDates.some(day => mondayOf(day) > mondayOf(toCalendarDay(new Date())))) setWeek('next');
            }
            setIsRestored(true);
        })();
        return () => { active = false; };
    }, [userId]);

    useEffect(() => {
        // Saving before the draft is read would replace it. Saving without an edit would turn today's defaults into a
        // draft, which then hides later changes to them.
        if (userId && isRestored && isEdited) void savePrepDraft(userId, { cookingDates: chosenDates, meals, people, mealsPerDay: chosenMealsPerDay });
    }, [userId, isRestored, isEdited, chosenDates, meals, people, chosenMealsPerDay]);

    const monday = week === 'this' ? mondayOf(today) : addDays(mondayOf(today), DAYS_IN_WEEK);
    const days = weekFrom(monday);
    // The page can stay open past midnight, when a chosen day becomes too late or moves to another week.
    const cookingDates = days.filter(day => day >= today && chosenDates.includes(day));

    function selectWeek(next: CookingWeek) {
        if (next === week) return;
        setIsEdited(true);
        setWeek(next);
        setChosenDates([]);
    }

    function toggleCookingDate(day: CalendarDay) {
        setIsEdited(true);
        setChosenDates(dates => toggled(dates, day));
    }

    const isRestoring = Boolean(userId) && !isRestored;
    return {
        cookingWeek: { week, days, today, selectedDates: cookingDates },
        cookingDates, people, meals, mealsPerDay, selectWeek, toggleCookingDate, ...changes,
        canContinue: !isRestoring && cookingDates.length > 0 && meals.length > 0,
    };
}
