import { addDays, isCalendarDay, mondayOf, toCalendarDay, weekFrom } from '@/src/lib/calendar-day';

// Also run with TZ set to places where clocks change, such as TZ=America/Sao_Paulo.

it('names the day on the device, not the day in UTC', () => {
    expect(toCalendarDay(new Date(2026, 0, 5, 0, 0, 1))).toBe('2026-01-05');
    expect(toCalendarDay(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05');
});

it('steps through every day without skipping or repeating one', () => {
    const start = Date.UTC(2017, 0, 1);
    let day = '2017-01-01';
    // Twelve years include leap days and every clock change in between.
    for (let index = 0; index < 12 * 365; index++) {
        const expected = new Date(start + index * 86_400_000);
        expect(day).toBe(expected.toISOString().slice(0, 10));
        const daysSinceMonday = (expected.getUTCDay() + 6) % 7;
        expect(mondayOf(day)).toBe(new Date(expected.getTime() - daysSinceMonday * 86_400_000).toISOString().slice(0, 10));
        day = addDays(day, 1);
    }
});

it('lists a week across a month and a year', () => {
    expect(weekFrom('2026-12-29')).toEqual([
        '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04',
    ]);
});

it.each(['2026-02-30', '2026-1-5', '2026-01-05T00:00', '', null, 20260105])('refuses %p', value => {
    expect(isCalendarDay(value)).toBe(false);
});
