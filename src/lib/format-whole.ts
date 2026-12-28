/** 1406.564 becomes "1,407". Rounds for display only: later sums need the exact value. */
export function formatWhole(value: number): string {
    return Math.round(value).toLocaleString('en-US');
}
