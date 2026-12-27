/** Capital letters do not make another address. */
export function isSameEmail(first: string, second: string): boolean {
    return first.trim().toLowerCase() === second.trim().toLowerCase();
}
