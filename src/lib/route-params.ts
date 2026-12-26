/** A repeated URL parameter arrives as an array; use its first value. */
export function firstParam(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}
