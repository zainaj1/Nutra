export function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

/** Whether this is text for a moment in time, such as "2026-01-12T09:30:00Z". */
export function isMoment(value: unknown): value is string {
    return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

export function isNonnegativeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
