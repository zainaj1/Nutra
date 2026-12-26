/** Return a usable plan ID, or null for a missing one or a "null"/"undefined" that was turned into text. */
export function parsePlanId(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const id = value.trim();
    return id && !['null', 'undefined', 'none'].includes(id.toLowerCase()) ? id : null;
}
