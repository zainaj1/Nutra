const NOON = 12;
const EVENING_START = 18;

/** Greet by the time on the user's device, and by name when there is one. */
export function formatGreeting(now: Date, firstName?: string | null): string {
    const name = firstName?.trim();
    return `Good ${partOfDay(now.getHours())}${name ? `, ${name}` : ''}!`;
}

function partOfDay(hour: number): string {
    if (hour < NOON) return 'morning';
    return hour < EVENING_START ? 'afternoon' : 'evening';
}
