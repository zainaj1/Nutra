import type { GetToken } from '@/src/lib/authenticated-fetch';
import type { CalendarDay } from '@/src/lib/calendar-day';
import type { LoggableMeal, MealLog } from '../types';
import { deleteMealLog, loadMealLogs, saveMealLog } from './meal-logs-api';

/** What this app knows of a user's logs. A day missing from `loadedDays` is unknown, which is not the same as empty. */
export type KnownLogs = { logs: readonly MealLog[]; loadedDays: ReadonlySet<CalendarDay> };

const NOTHING_KNOWN: KnownLogs = { logs: [], loadedDays: new Set() };
// One copy for every page, so a meal logged on its recipe already counts when the user returns to Today.
const known = new Map<string, KnownLogs>();
const listeners = new Set<() => void>();
/** Counts each user's own changes, to notice when a reply was sent before one of them. */
const changes = new Map<string, number>();

export function subscribeToMealLogs(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function getKnownLogs(userId: string): KnownLogs {
    return known.get(userId) ?? NOTHING_KNOWN;
}

export function isSameMeal(first: LoggableMeal, second: LoggableMeal): boolean {
    return first.generation_id === second.generation_id && first.occurrence_id === second.occurrence_id;
}

/** Replace what is known of these consecutive days with the server's logs. */
export async function refreshMealLogs(userId: string, getToken: GetToken, days: CalendarDay[]): Promise<void> {
    const changesBefore = changes.get(userId);
    const loaded = await loadMealLogs(getToken, days[0], days[days.length - 1]);
    // The reply may lack a meal logged meanwhile, or still have one that was undone.
    if (changes.get(userId) !== changesBefore) return refreshMealLogs(userId, getToken, days);
    const { logs, loadedDays } = getKnownLogs(userId);
    publish(userId, {
        logs: [...logs.filter(log => !days.includes(log.day)), ...loaded],
        loadedDays: new Set([...loadedDays, ...days]),
    });
}

/** Save the log, then show it. Nothing changes on screen if the server refuses. */
export async function logMeal(userId: string, getToken: GetToken, meal: LoggableMeal): Promise<void> {
    const saved = await saveMealLog(getToken, meal);
    changeLogs(userId, logs => [...logs.filter(log => !isSameMeal(log, saved)), saved]);
}

export async function undoMealLog(userId: string, getToken: GetToken, meal: LoggableMeal): Promise<void> {
    await deleteMealLog(getToken, meal);
    changeLogs(userId, logs => logs.filter(log => !isSameMeal(log, meal)));
}

function changeLogs(userId: string, change: (logs: readonly MealLog[]) => MealLog[]): void {
    changes.set(userId, (changes.get(userId) ?? 0) + 1);
    const current = getKnownLogs(userId);
    publish(userId, { ...current, logs: change(current.logs) });
}

function publish(userId: string, next: KnownLogs): void {
    known.set(userId, next);
    listeners.forEach(listener => listener());
}
