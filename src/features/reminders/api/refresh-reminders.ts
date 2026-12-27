import { loadActivePlan, loadNextPlan, loadPlan } from '@/src/features/plan';
import type { GetToken } from '@/src/lib/authenticated-fetch';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { findReminderTimes, readCookingDays } from '../domain/reminder-times';
import { clearReminders, scheduleReminder } from './local-notifications';

let pending: Promise<void> = Promise.resolve();

/** One at a time: two that overlap could each schedule the same day. */
function runInTurn(work: () => Promise<void>): Promise<void> {
    const run = pending.then(work);
    pending = run.catch(() => undefined);
    return run;
}

/**
 * Replace every reminder with those of the locked plans, or remove them all when they are not wanted.
 * When the plans cannot be loaded, the reminders stay as they were.
 */
export function refreshReminders(areWanted: () => Promise<boolean>, getToken: GetToken): Promise<void> {
    return runInTurn(async () => {
        const cookingDays = await areWanted() ? await loadCookingDays(getToken) : [];
        await clearReminders();
        for (const time of findReminderTimes(cookingDays, new Date())) await scheduleReminder(time);
    });
}

export function removeReminders(): Promise<void> {
    return runInTurn(clearReminders);
}

async function loadCookingDays(getToken: GetToken): Promise<CalendarDay[]> {
    // The next plan too: the app may stay closed until after its first cooking day.
    const [active, next] = await Promise.all([loadActivePlan(getToken), loadNextPlan(getToken)]);
    const current = active && !active.isUnfinished ? await loadPlan(getToken, active.id, 'Could not load your cooking days.') : null;
    return [current, next].flatMap(plan => (plan?.status === 'COMPLETED' ? readCookingDays(plan.requirements?.cooking_dates) : []));
}
