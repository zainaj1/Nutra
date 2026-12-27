import type { Plan } from '@/src/features/plan';
import { addDays, DAYS_IN_WEEK, formatDay, isCalendarDay } from '@/src/lib/calendar-day';

/** The row on Today that links to the plan for a later week. */
export function describeNextPlan(plan: Plan): { title: string; description: string } {
    const dates = plan.requirements?.cooking_dates;
    const firstDay: unknown = Array.isArray(dates) ? dates[0] : undefined;
    return { title: isCalendarDay(firstDay) ? describeWeek(firstDay) : 'Your next plan', description: describeStatus(plan) };
}

function describeWeek(firstDay: string): string {
    const options = { month: 'short', day: 'numeric' } as const;
    return `${formatDay(firstDay, options)} – ${formatDay(addDays(firstDay, DAYS_IN_WEEK - 1), options)}`;
}

function describeStatus({ status, accepted_recipe_count: accepted, required_recipe_count: required }: Plan): string {
    if (status === 'COMPLETED') return 'Locked and ready';
    if (status === 'IN_REVIEW') return 'Ready to review and lock';
    return `${accepted} of ${required} recipes chosen`;
}
