import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { addDays, toCalendarDay, type CalendarDay } from './calendar-day';

/** Timers can fire a little early, which would still be the old day. */
const AFTER_MIDNIGHT_MS = 1_000;

/** The user's current day. It changes at midnight, and when the app reopens on another day or in another time zone. */
export function useToday(): CalendarDay {
    const [today, setToday] = useState(() => toCalendarDay(new Date()));

    useEffect(() => {
        const update = () => setToday(toCalendarDay(new Date()));
        const timer = setTimeout(update, millisecondsUntil(addDays(today, 1)) + AFTER_MIDNIGHT_MS);
        // Timers stop while the app is in the background.
        const subscription = AppState.addEventListener('change', update);
        return () => { clearTimeout(timer); subscription.remove(); };
    }, [today]);

    return today;
}

function millisecondsUntil(day: CalendarDay): number {
    return Math.max(0, new Date(`${day}T00:00:00`).getTime() - Date.now());
}
