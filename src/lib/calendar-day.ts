/**
 * A day in the user's own calendar, as the backend writes it: "2026-01-12". It has no time or time zone,
 * so comparing two as text puts them in order.
 */
export type CalendarDay = string;

export const DAYS_IN_WEEK = 7;
const MILLISECONDS_IN_DAY = 86_400_000;
const CALENDAR_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The day it is on the user's device at this moment. */
export function toCalendarDay(moment: Date): CalendarDay {
    // toISOString would give the day in UTC, which differs for part of every day.
    const month = String(moment.getMonth() + 1).padStart(2, '0');
    return `${moment.getFullYear()}-${month}-${String(moment.getDate()).padStart(2, '0')}`;
}

export function isCalendarDay(value: unknown): value is CalendarDay {
    // The second check refuses days that do not exist, such as February 30.
    return typeof value === 'string' && CALENDAR_DAY.test(value) && toCalendarDay(toLocalDate(value)) === value;
}

/** Counting calendar days instead of adding 24 hours keeps this right when the clocks change. */
export function addDays(day: CalendarDay, count: number): CalendarDay {
    const date = toLocalDate(day);
    date.setDate(date.getDate() + count);
    return toCalendarDay(date);
}

/** How many days after the first day the second is. Negative when it is before. */
export function daysBetween(first: CalendarDay, second: CalendarDay): number {
    // Days in UTC always have 24 hours, so this stays right when the clocks change.
    const inUtc = (day: CalendarDay) => {
        const [year, month, date] = day.split('-').map(Number);
        return Date.UTC(year, month - 1, date);
    };
    return (inUtc(second) - inUtc(first)) / MILLISECONDS_IN_DAY;
}

export function weekFrom(firstDay: CalendarDay): CalendarDay[] {
    return Array.from({ length: DAYS_IN_WEEK }, (_, index) => addDays(firstDay, index));
}

/** The Monday on or before this day. */
export function mondayOf(day: CalendarDay): CalendarDay {
    // getDay counts from Sunday, which ends the week here.
    return addDays(day, -((toLocalDate(day).getDay() + 6) % DAYS_IN_WEEK));
}

export function formatDay(day: CalendarDay, options: Intl.DateTimeFormatOptions): string {
    return toLocalDate(day).toLocaleDateString('en-US', options);
}

/** "Monday, January 12" */
export function describeDay(day: CalendarDay): string {
    return formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' });
}

function toLocalDate(day: CalendarDay): Date {
    // Parsing the text directly would read it as midnight in UTC.
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date);
}
