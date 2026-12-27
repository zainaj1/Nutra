import { isCalendarDay, type CalendarDay } from '@/src/lib/calendar-day';

const REMINDER_TIME = 'T09:00:00';

/** When to remind the user: 9 in the morning, where they are, on each cooking day that is still to come. */
export function findReminderTimes(cookingDays: CalendarDay[], now: Date): Date[] {
    // Without a time zone in the text, the date is read in the user's own.
    return [...new Set(cookingDays)].sort().map(day => new Date(`${day}${REMINDER_TIME}`)).filter(time => time > now);
}

/** The cooking days a plan was made with. A plan from before the app asked has none. */
export function readCookingDays(cookingDates: unknown): CalendarDay[] {
    return Array.isArray(cookingDates) ? cookingDates.filter(isCalendarDay) : [];
}
