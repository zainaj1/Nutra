import { randomUUID } from 'expo-crypto';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { fileStorage } from '@/src/lib/file-storage';

export type PlanRequirements = {
    cook_days: number;
    number_of_people: number;
    meals: string[];
    /** Missing from requests saved before the app asked. */
    meals_per_day?: number;
    /**
     * Kept on the device and never sent: the server reads the user's saved choice. It stops a request
     * made with targets from being resumed after the user turned them off, and the reverse.
     */
    without_targets?: true;
    /** The Monday of the cooking week, and each day the user cooks. Missing from requests saved before the app asked. */
    week_start?: CalendarDay;
    cooking_dates?: CalendarDay[];
};
export type PlanCreationIntent = { key: string; requirements?: PlanRequirements; planId?: string };

/** The saved request cannot be used for this plan; only starting a new one helps. */
export class NewPlanRequiredError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'NewPlanRequiredError';
    }
}

function intentFilename(baseUrl: string, userId: string) {
    return `plan-intent-${encodeURIComponent(userId)}-${encodeURIComponent(baseUrl)}.json`;
}

// Serialize read/modify/write operations per account and service within this runtime.
const pendingUpdates = new Map<string, Promise<unknown>>();
function updateIntent<T>(filename: string, operation: () => Promise<T>): Promise<T> {
    const previous = pendingUpdates.get(filename) ?? Promise.resolve();
    const pending = previous.catch(() => undefined).then(operation);
    pendingUpdates.set(filename, pending);
    const release = () => {
        if (pendingUpdates.get(filename) === pending) pendingUpdates.delete(filename);
    };
    void pending.then(release, release);
    return pending;
}

async function readIntent(filename: string): Promise<PlanCreationIntent | undefined> {
    const contents = await fileStorage.read(filename);
    if (contents === undefined) return undefined;
    try {
        const intent = JSON.parse(contents);
        if (!intent || typeof intent.key !== 'string' || !intent.key.trim()
            || (intent.planId !== undefined && (typeof intent.planId !== 'string' || !intent.planId.trim()))
            || (intent.requirements !== undefined && (!intent.requirements
                || !Number.isInteger(intent.requirements.cook_days)
                || !Number.isInteger(intent.requirements.number_of_people)
                || (intent.requirements.meals_per_day != null && !Number.isInteger(intent.requirements.meals_per_day))
                || !Array.isArray(intent.requirements.meals)
                || !intent.requirements.meals.every((meal: unknown) => typeof meal === 'string')))) {
            throw new Error('Invalid intent');
        }
        return intent;
    } catch {
        throw new NewPlanRequiredError('Could not read your saved plan request. Please start a new plan.');
    }
}

async function persist(filename: string, intent: PlanCreationIntent) {
    // Never send a creation request until its idempotency key is safely saved.
    await fileStorage.write(filename, JSON.stringify(intent));
    return intent;
}

export function startNewPlanIntent(baseUrl: string, userId: string): Promise<PlanCreationIntent> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, () => persist(filename, { key: randomUUID() }));
}

export function getPlanIntent(baseUrl: string, userId: string, requirements: PlanRequirements): Promise<PlanCreationIntent> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, async () => {
        return claimIntent(filename, await readIntent(filename) ?? { key: randomUUID() }, requirements);
    });
}

/** Give a new intent its requirements. One that already has others belongs to another plan. */
async function claimIntent(filename: string, intent: PlanCreationIntent, requirements: PlanRequirements) {
    if (!intent.requirements) return persist(filename, { ...intent, requirements });
    if (JSON.stringify(intent.requirements) !== JSON.stringify(requirements)) {
        throw new NewPlanRequiredError('These requirements differ from your saved request. Start a new plan to change them.');
    }
    return intent;
}

/** Replace a finished plan's request with a new one. A request that already replaced it is used instead. */
export function replacePlanIntent(
    baseUrl: string, userId: string, finishedKey: string, requirements: PlanRequirements,
): Promise<PlanCreationIntent> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, async () => {
        const current = await readIntent(filename);
        const intent = current && current.key !== finishedKey ? current : { key: randomUUID() };
        return claimIntent(filename, intent, requirements);
    });
}

export function saveIntentPlan(baseUrl: string, userId: string, intent: PlanCreationIntent, planId: string): Promise<void> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, async () => {
        const current = await readIntent(filename);
        // A late response must not recreate a removed intent or overwrite a newer one.
        if (current?.key === intent.key) await persist(filename, { ...current, planId });
    });
}
