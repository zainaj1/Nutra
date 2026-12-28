import type { Plan } from '../types';

/** The server refused to make a recipe because of what recipes cost. Nothing was changed. */
const USAGE_LIMIT_CODES = new Set([
    'skip_limit_reached', 'recipe_limit_reached', 'too_many_failed_recipes', 'daily_limit_reached',
]);

/** Few enough left that the user should choose which recipes to skip. */
const FEW_SKIPS = 3;

export function isUsageLimit(code: string | undefined): boolean {
    return code !== undefined && USAGE_LIMIT_CODES.has(code);
}

export function canSkip(plan: Plan): boolean {
    // Older servers do not count skips.
    return plan.skip_allowance?.left !== 0;
}

/** What to say about the skips left, or undefined while there are plenty. */
export function describeSkipsLeft({ skip_allowance: allowance }: Plan): string | undefined {
    if (!allowance || allowance.left > FEW_SKIPS) return undefined;
    if (allowance.left > 0) return allowance.left === 1 ? '1 skip left' : `${allowance.left} skips left`;
    const more = allowance.more_at ? ` You can skip again after ${describeMoment(allowance.more_at)}.` : '';
    return `No skips left.${more}`;
}

/** "Mon, Jan 12, 3:05 PM", in the user's own time. */
export function describeMoment(moment: string): string {
    return new Date(moment).toLocaleString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
}
